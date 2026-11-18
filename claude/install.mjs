#!/usr/bin/env node
// Instala la config de Claude Code de este repo, o la captura de vuelta.
//
//   node claude/install.mjs              repo -> ~/.claude (instalar)
//   node claude/install.mjs --capture    ~/.claude -> repo (versionar cambios)
//   node claude/install.mjs --dry-run    muestra lo que cambiaria sin escribir nada
//
// Que hace con cada cosa:
//   settings.json  Se mezcla con el de la maquina: las claves del repo ganan y el
//                  resto (hooks, lo que agreguen otras herramientas) se respeta.
//   statusLine     Apunta a statusline.js de este repo, sin copiarlo: el repo es
//                  la unica copia y un cambio se ve en el siguiente repintado.
//   skills/        Cada skill se enlaza en ~/.claude/skills (junction en Windows,
//                  que no pide permisos de administrador).
//
// Respeta CLAUDE_CONFIG_DIR. Funciona igual en macOS, Linux y Windows.

import {
  accessSync, constants, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync,
  statSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WIN = process.platform === 'win32';
const REPO = dirname(fileURLToPath(import.meta.url));
const args = new Set(process.argv.slice(2));
const CAPTURE = args.has('--capture');
const DRY = args.has('--dry-run');

const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude');
const SETTINGS = join(CLAUDE_DIR, 'settings.json');
const SKILLS_DIR = join(CLAUDE_DIR, 'skills');
const STAMP = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
// Lo que se reemplaza se mueve aqui, fuera de skills/: una copia dentro de
// skills/ apareceria como una skill duplicada.
const BACKUP_DIR = join(CLAUDE_DIR, `dotfiles-backup-${STAMP}`);

// Claves de settings.json que no se versionan: los hooks llevan rutas de la
// maquina y los instala cada herramienta (`herdr integration install claude`...),
// y statusLine lo escribe este instalador.
const UNMANAGED = new Set(['hooks', 'statusLine']);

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

// Ruta absoluta de node en macOS/Linux: Claude Code lanzado desde una app de
// escritorio no siempre tiene Homebrew/mise/nvm en el PATH. Barras normales
// siempre: Claude Code corre el comando con un shell POSIX (Git Bash en
// Windows), que se come las barras invertidas y la status line desaparece sin
// ningun error.
const NODE = process.env.CLAUDE_NODE || (WIN ? 'node' : which('node') || process.execPath);
const STATUS_COMMAND = `${NODE} "${join(REPO, 'statusline.js').replaceAll('\\', '/')}"`;

const readJson = (path) => {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    console.error(`No se pudo leer ${path}: ${error.message}`);
    process.exit(1);
  }
};
const toJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Los objetos se mezclan clave a clave; el resto (arrays incluidos) lo pone el repo.
function merge(base, extra) {
  const out = { ...base };
  for (const [key, value] of Object.entries(extra)) {
    out[key] = isObject(value) && isObject(base[key]) ? merge(base[key], value) : value;
  }
  return out;
}

function write(path, content, label) {
  console.log(`  ~ ${label}`);
  if (DRY) return;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

const repoSkills = () => readdirSync(join(REPO, 'skills')).filter((n) => statSync(join(REPO, 'skills', n)).isDirectory());

function linkedToRepo(link, target) {
  try {
    return lstatSync(link).isSymbolicLink() && realpathSync(link) === realpathSync(target);
  } catch {
    return false;
  }
}

function install() {
  console.log(`${REPO} -> ${CLAUDE_DIR}${DRY ? ' (dry-run)' : ''}\n`);

  const live = readJson(SETTINGS);
  const next = merge(live, readJson(join(REPO, 'settings.json')));
  next.statusLine = { ...live.statusLine, type: 'command', command: STATUS_COMMAND };
  if (JSON.stringify(next) === JSON.stringify(live)) {
    console.log('  = settings.json');
  } else {
    if (!DRY && existsSync(SETTINGS)) writeFileSync(`${SETTINGS}.bak-dotfiles-${STAMP}`, readFileSync(SETTINGS));
    write(SETTINGS, toJson(next), `settings.json (statusLine: ${STATUS_COMMAND})`);
  }

  let backedUp = false;
  for (const name of repoSkills()) {
    const target = join(REPO, 'skills', name);
    const link = join(SKILLS_DIR, name);
    if (linkedToRepo(link, target)) {
      console.log(`  = skills/${name}`);
      continue;
    }
    let exists = false;
    try {
      lstatSync(link);
      exists = true;
    } catch {}
    console.log(`  ${exists ? '~' : '+'} skills/${name} -> ${target}`);
    if (DRY) continue;
    if (exists) {
      mkdirSync(join(BACKUP_DIR, 'skills'), { recursive: true });
      renameSync(link, join(BACKUP_DIR, 'skills', name));
      backedUp = true;
    }
    mkdirSync(SKILLS_DIR, { recursive: true });
    symlinkSync(target, link, WIN ? 'junction' : 'dir');
  }
  if (backedUp) console.log(`\nLas skills reemplazadas quedaron en ${BACKUP_DIR}`);
  if (!which('git')) console.log('\nFalta git en el PATH: la status line no mostrara la rama.');
}

function capture() {
  console.log(`${CLAUDE_DIR} -> ${REPO}${DRY ? ' (dry-run)' : ''}\n`);

  // Las claves que ya estan en el repo se actualizan con su valor vivo. Las
  // nuevas solo se avisan: decidir que se versiona es a mano.
  const live = readJson(SETTINGS);
  const repoFile = join(REPO, 'settings.json');
  const repo = readJson(repoFile);
  const next = {};
  for (const key of Object.keys(repo)) {
    if (key in live) {
      next[key] = live[key];
    } else {
      console.log(`  ! ${key}: ya no esta en la config viva (se deja como estaba)`);
      next[key] = repo[key];
    }
  }
  for (const key of Object.keys(live)) {
    if (!(key in repo) && !UNMANAGED.has(key)) console.log(`  ! ${key}: nueva en la config viva; agregala a claude/settings.json si quieres versionarla`);
  }
  const json = toJson(next);
  const home = homedir().replaceAll('\\', '/');
  if (json.replaceAll('\\\\', '/').includes(home)) console.log('  ! settings.json contiene rutas de esta maquina');
  if (json === readFileSync(repoFile, 'utf8')) console.log('  = settings.json');
  else write(repoFile, json, 'settings.json');

  // Una skill enlazada ya escribe en el repo; solo hay que copiar las que
  // siguen siendo carpetas sueltas (maquina donde aun no se instalo).
  for (const name of repoSkills()) {
    const livePath = join(SKILLS_DIR, name);
    if (!existsSync(livePath) || linkedToRepo(livePath, join(REPO, 'skills', name))) {
      console.log(`  = skills/${name}`);
      continue;
    }
    console.log(`  ~ skills/${name} (copiada desde ${livePath})`);
    if (!DRY) cpSync(livePath, join(REPO, 'skills', name), { recursive: true });
  }
}

if (CAPTURE) capture();
else install();
