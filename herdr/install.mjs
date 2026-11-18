#!/usr/bin/env node
// Instala la config de herdr de este repo en la maquina, o la captura de vuelta.
//
//   node herdr/install.mjs              repo -> config de herdr (instalar)
//   node herdr/install.mjs --capture    config de herdr -> repo (versionar cambios)
//
// Opciones:
//   --dry-run      muestra lo que cambiaria sin escribir nada
//   --yes          instala los plugins sin pedir confirmacion
//   --no-plugins   no toca los plugins
//
// config.toml del repo es una plantilla: lo que depende de la maquina va como
// {{node}}, {{herdr_dir}} y {{shell}}. Al instalar se rellenan; al capturar se
// vuelven a poner, asi el repo no guarda rutas de ningun equipo concreto.
// Funciona igual en macOS, Linux y Windows; solo necesita node.

import { spawnSync } from 'node:child_process';
import {
  accessSync, constants, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WIN = process.platform === 'win32';
const REPO = dirname(fileURLToPath(import.meta.url));
const args = new Set(process.argv.slice(2));
const CAPTURE = args.has('--capture');
const DRY = args.has('--dry-run');

// Donde lee herdr su config: HERDR_CONFIG_PATH si esta definida; si no,
// %APPDATA%\herdr en Windows y $XDG_CONFIG_HOME/herdr (~/.config/herdr) en el resto.
const CONFIG_FILE = process.env.HERDR_CONFIG_PATH
  || join(WIN ? process.env.APPDATA : process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'herdr', 'config.toml');
const DEST = dirname(CONFIG_FILE);

// Carpetas que se copian tal cual, ademas de config.toml.
const DIRS = ['scripts', 'yazi-side'];

function which(cmd) {
  const exts = WIN ? (process.env.PATHEXT || '.EXE;.CMD;.BAT').split(';') : [''];
  for (const dir of (process.env.PATH || '').split(delimiter)) {
    for (const ext of dir ? exts : []) {
      const path = join(dir, cmd + ext);
      try {
        accessSync(path, constants.X_OK);
        if (statSync(path).isFile()) return path;
      } catch {}
    }
  }
  return null;
}

// Lo unico que cambia de una maquina a otra.
const VARS = {
  // Ruta absoluta en macOS/Linux: los atajos corren con el PATH del servidor de
  // herdr, que puede no incluir node si viene de Homebrew, mise o nvm. En Windows
  // basta el nombre: el instalador de node lo deja en el PATH del sistema.
  node: process.env.HERDR_NODE || (WIN ? 'node' : which('node') || process.execPath),
  // Barras normales tambien en Windows: node las acepta y no hay que escaparlas.
  herdr_dir: DEST.replaceAll('\\', '/'),
  // Shell del popup flotante (prefix+shift+c).
  shell: process.env.HERDR_SHELL
    || (WIN ? (which('pwsh') ? 'pwsh.exe' : 'powershell.exe') : which('zsh') ? 'zsh' : basename(process.env.SHELL || 'bash')),
};

function render(template) {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    if (!(key in VARS)) throw new Error(`config.toml usa {{${key}}}, que install.mjs no conoce`);
    return VARS[key];
  });
}

// Inverso de render, solo en las lineas `command = ...`, que es donde estan.
function unrender(config) {
  return config.split('\n').map((line) => {
    if (!/^\s*command\s*=/.test(line)) return line;
    return line
      .replaceAll(VARS.herdr_dir, '{{herdr_dir}}')
      .replace(`= '${VARS.node} "`, `= '{{node}} "`)
      .replace(`= "${VARS.shell}"`, '= "{{shell}}"');
  }).join('\n');
}

const read = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

function listFiles(root) {
  const files = ['config.toml'];
  for (const dir of DIRS) {
    const abs = join(root, dir);
    if (!existsSync(abs)) continue;
    for (const name of readdirSync(abs).sort()) {
      // Sin los *.bak-* que deja este mismo instalador: --capture los traeria al repo.
      if (!name.startsWith('.') && !name.includes('.bak-') && statSync(join(abs, name)).isFile()) {
        files.push(`${dir}/${name}`);
      }
    }
  }
  return files;
}

const STAMP = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
let changed = 0;

// Escribe solo si cambia. Al instalar, lo que habia se guarda como .bak-dotfiles-*;
// al capturar no hace falta, el repo ya tiene git.
function put(path, content, label) {
  const old = existsSync(path) ? read(path) : null;
  if (old === content) {
    console.log(`  = ${label}`);
    return;
  }
  changed++;
  console.log(`  ${old === null ? '+' : '~'} ${label}`);
  if (DRY) return;
  mkdirSync(dirname(path), { recursive: true });
  if (old !== null && !CAPTURE) writeFileSync(`${path}.bak-dotfiles-${STAMP}`, old);
  writeFileSync(path, content);
}

const herdr = (...a) => spawnSync('herdr', a, { encoding: 'utf8', windowsHide: true });
const HAS_HERDR = !!which('herdr');

// Valida la config ya rellenada antes de tocar la de verdad.
function checkConfig(config) {
  if (!HAS_HERDR) return;
  const tmp = mkdtempSync(join(tmpdir(), 'herdr-dotfiles-'));
  const file = join(tmp, 'config.toml');
  writeFileSync(file, config);
  const r = spawnSync('herdr', ['config', 'check'], {
    encoding: 'utf8',
    windowsHide: true,
    env: { ...process.env, HERDR_CONFIG_PATH: file },
  });
  rmSync(tmp, { recursive: true, force: true });
  if (r.status !== 0) {
    console.error(`herdr config check fallo con la config generada:\n${r.stdout}${r.stderr}`);
    process.exit(1);
  }
}

// plugins.txt: "<id> <origen>" por linea; lo que va tras # es comentario.
function wantedPlugins() {
  return read(join(REPO, 'plugins.txt')).split('\n')
    .map((line) => line.replace(/#.*/, '').trim().split(/\s+/))
    .filter(([id, source]) => id && source)
    .map(([id, source]) => ({ id, source }));
}

function installedPlugins() {
  const out = herdr('plugin', 'list').stdout || '';
  return new Map([...out.matchAll(/^- (\S+) .*\[(\w+):([^\]@]+)/gm)].map((m) => [m[1], `${m[2]}:${m[3]}`]));
}

function syncPlugins() {
  if (args.has('--no-plugins')) return;
  if (!HAS_HERDR) {
    console.log('\nherdr no esta en el PATH: plugins omitidos.');
    return;
  }
  const wanted = wantedPlugins();
  const installed = installedPlugins();
  console.log('\nplugins');

  if (CAPTURE) {
    // plugins.txt se edita a mano; aqui solo se avisa de lo que no coincide.
    for (const { id } of wanted) if (!installed.has(id)) console.log(`  ! ${id}: esta en plugins.txt pero no instalado`);
    for (const [id, source] of installed) {
      if (!wanted.some((p) => p.id === id)) console.log(`  ! ${id} (${source}): instalado, falta en plugins.txt`);
    }
    return;
  }

  for (const { id, source } of wanted) {
    if (installed.has(id)) {
      console.log(`  = ${id}`);
      continue;
    }
    // herdr-tsk no esta en GitHub: lo genera y registra el propio tsk.
    if (source === 'tsk' && !which('tsk')) {
      console.log(`  ! ${id}: falta tsk (https://gettsk.sh); instalalo y vuelve a correr esto`);
      continue;
    }
    console.log(`  + ${id} (${source})`);
    if (DRY) continue;
    const cmd = source === 'tsk'
      ? ['tsk', ['setup', 'herdr']]
      : ['herdr', ['plugin', 'install', source, ...(args.has('--yes') ? ['--yes'] : [])]];
    const r = spawnSync(...cmd, {
      stdio: 'inherit',
      windowsHide: true,
    });
    if (r.status !== 0) console.log(`    no se pudo instalar ${id} (¿no soporta esta plataforma?)`);
  }
}

function capture() {
  if (!existsSync(CONFIG_FILE)) {
    console.error(`No hay config de herdr en ${CONFIG_FILE}`);
    process.exit(1);
  }
  console.log(`${DEST} -> ${REPO}${DRY ? ' (dry-run)' : ''}`);
  for (const file of listFiles(DEST)) {
    let content = read(join(DEST, file));
    if (file === 'config.toml') {
      content = unrender(content);
      // Una ruta de esta maquina que siga ahi no funcionara en otra.
      const home = homedir().replaceAll('\\', '/');
      content.split('\n').forEach((line, i) => {
        if (!line.trimStart().startsWith('#') && line.replaceAll('\\', '/').includes(home)) {
          console.log(`  ! config.toml:${i + 1} sigue teniendo una ruta de esta maquina`);
        }
      });
    }
    put(join(REPO, file), content, file);
  }
  syncPlugins();
}

function install() {
  console.log(`${REPO} -> ${DEST}${DRY ? ' (dry-run)' : ''}`);
  console.log(`  node: ${VARS.node}\n  shell: ${VARS.shell}\n`);
  const config = render(read(join(REPO, 'config.toml')));
  checkConfig(config);
  for (const file of listFiles(REPO)) {
    put(join(DEST, file), file === 'config.toml' ? config : read(join(REPO, file)), file);
  }
  syncPlugins();

  // El servidor relee config.toml en caliente; si no esta corriendo, no pasa nada.
  if (!DRY && changed && HAS_HERDR) herdr('server', 'reload-config');

  const missing = ['fzf', 'nvim', 'lazygit', 'lazysql', 'yazi'].filter((bin) => !which(bin));
  if (missing.length) console.log(`\nFaltan en el PATH (sus atajos no funcionaran): ${missing.join(', ')}`);
}

if (CAPTURE) capture();
else install();
