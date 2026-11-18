#!/usr/bin/env node
// Conecta la config global de git con la de este repo, o captura la de vuelta.
//
//   node git/install.mjs              ~/.gitconfig incluye git/config y usa git/ignore
//   node git/install.mjs --capture    mueve a git/config lo que se agrego en ~/.gitconfig
//   node git/install.mjs --dry-run    muestra lo que cambiaria sin escribir nada
//
// Nada se copia: ~/.gitconfig apunta a los archivos del repo con include.path y
// core.excludesFile, asi que editar git/config se nota al instante. ~/.gitconfig
// queda como la parte de la maquina: identidad, credenciales y las dos rutas.
// Funciona igual en macOS, Linux y Windows.

import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = dirname(fileURLToPath(import.meta.url));
const args = new Set(process.argv.slice(2));
const CAPTURE = args.has('--capture');
const DRY = args.has('--dry-run');

// Barras normales: git las acepta en Windows y no hay que escaparlas.
const slash = (p) => p.replaceAll('\\', '/');
const CONFIG = slash(join(REPO, 'config'));
const IGNORE = slash(join(REPO, 'ignore'));

// Lo que nunca sale de ~/.gitconfig: identidad, credenciales, rutas de la
// maquina y URLs, que a veces llevan un token dentro.
const LOCAL_ONLY = /^(user|include|includeif|credential|http|url|safe)\.|^core\.excludesfile$/i;

function git(...a) {
  const r = spawnSync('git', a, { encoding: 'utf8', windowsHide: true });
  if (r.error) {
    console.error('git no esta en el PATH.');
    process.exit(1);
  }
  return { ok: r.status === 0, out: r.stdout.trim(), err: r.stderr.trim() };
}

// Solo ~/.gitconfig, sin seguir el include: si no, lo del repo pareceria local.
const globalAll = (key) => {
  const r = git('config', '--global', '--no-includes', '--get-all', key);
  return r.ok ? r.out.split('\n') : [];
};
// "clave=valor" por linea; las claves vienen en minusculas.
const list = (...where) => git('config', ...where, '--list').out.split('\n').filter(Boolean)
  .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]);

let backedUp = false;
function change(label, ...gitArgs) {
  console.log(`  ~ ${label}`);
  if (DRY) return;
  const file = process.env.GIT_CONFIG_GLOBAL || join(homedir(), '.gitconfig');
  if (!CAPTURE && !backedUp && existsSync(file)) {
    copyFileSync(file, `${file}.bak-dotfiles-${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}`);
    backedUp = true;
  }
  const r = git(...gitArgs);
  if (!r.ok) throw new Error(`git ${gitArgs.join(' ')}: ${r.err}`);
}

function install() {
  console.log(`${REPO} -> ~/.gitconfig${DRY ? ' (dry-run)' : ''}\n`);

  if (globalAll('include.path').map(slash).includes(CONFIG)) console.log(`  = include.path ${CONFIG}`);
  else change(`include.path ${CONFIG}`, 'config', '--global', '--add', 'include.path', CONFIG);

  const excludes = globalAll('core.excludesFile')[0];
  if (excludes && slash(excludes) === IGNORE) console.log(`  = core.excludesFile ${IGNORE}`);
  else change(`core.excludesFile ${IGNORE}${excludes ? ` (antes ${excludes})` : ''}`, 'config', '--global', 'core.excludesFile', IGNORE);

  // Lo que ahora llega por el include sobra en ~/.gitconfig si vale lo mismo.
  // Si vale otra cosa gana el repo, porque el include se lee despues.
  for (const [key, value] of list('--file', CONFIG)) {
    const local = globalAll(key);
    if (!local.length) continue;
    if (local.length === 1 && local[0] === value) change(`${key} quitado de ~/.gitconfig (ya viene del repo)`, 'config', '--global', '--unset', key);
    else console.log(`  ! ${key}: ~/.gitconfig dice "${local.join(', ')}" y el repo "${value}"; gana el repo`);
  }

  const xdgIgnore = join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'git', 'ignore');
  if (existsSync(xdgIgnore)) console.log(`\n${xdgIgnore} ya no se lee (core.excludesFile manda); se puede borrar.`);
  const missing = ['user.name', 'user.email'].filter((key) => !git('config', '--global', key).ok);
  if (missing.length) {
    console.log('\nFalta la identidad en esta maquina (no se versiona):');
    for (const key of missing) console.log(`  git config --global ${key} "..."`);
  }
}

function capture() {
  console.log(`~/.gitconfig -> ${CONFIG}${DRY ? ' (dry-run)' : ''}\n`);
  const seen = new Set();
  let moved = 0;
  for (const [key, value] of list('--global', '--no-includes')) {
    if (LOCAL_ONLY.test(key)) continue;
    // Una clave repetida (multivalor) se agrega en vez de reemplazarse.
    const add = seen.has(key) ? ['--add'] : [];
    if (!seen.has(key) && !DRY) git('config', '--file', CONFIG, '--unset-all', key);
    seen.add(key);
    change(`${key} = ${value}`, 'config', '--file', CONFIG, ...add, key, value);
    moved++;
  }
  for (const key of seen) change(`${key} quitado de ~/.gitconfig`, 'config', '--global', '--unset-all', key);
  if (!moved) console.log('  = nada nuevo en ~/.gitconfig');
}

if (CAPTURE) capture();
else install();
