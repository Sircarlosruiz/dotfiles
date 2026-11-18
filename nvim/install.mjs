#!/usr/bin/env node
// Enlaza la carpeta de config de Neovim a esta carpeta del repo.
//
//   node nvim/install.mjs             instala
//   node nvim/install.mjs --dry-run   muestra lo que cambiaria sin escribir nada
//
// Enlace y no copia: lazy.nvim reescribe lazy-lock.json al actualizar plugins y
// asi el cambio cae directo en el repo, sin tener que capturarlo.
//   macOS/Linux: $XDG_CONFIG_HOME/nvim (~/.config/nvim), symlink
//   Windows:     %LOCALAPPDATA%\nvim, junction (no pide administrador)
// Si ya habia una config ahi, se mueve a nvim.bak-dotfiles-<fecha> al lado.

import { existsSync, lstatSync, mkdirSync, realpathSync, renameSync, symlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WIN = process.platform === 'win32';
const REPO = dirname(fileURLToPath(import.meta.url));
const DRY = process.argv.includes('--dry-run');
const TARGET = WIN
  ? join(process.env.LOCALAPPDATA, 'nvim')
  : join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'nvim');

console.log(`${REPO} <- ${TARGET}${DRY ? ' (dry-run)' : ''}\n`);

let exists = false;
try {
  exists = !!lstatSync(TARGET);
} catch {}

if (exists && existsSync(TARGET) && realpathSync(TARGET) === realpathSync(REPO)) {
  console.log('  = nvim ya apunta al repo');
  process.exit(0);
}

const backup = `${TARGET}.bak-dotfiles-${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}`;
console.log(`  ${exists ? '~' : '+'} nvim -> ${REPO}`);
if (exists) console.log(`    lo que habia pasa a ${backup}`);
if (DRY) process.exit(0);

if (exists) renameSync(TARGET, backup);
mkdirSync(dirname(TARGET), { recursive: true });
symlinkSync(REPO, TARGET, WIN ? 'junction' : 'dir');
console.log('\nAbre nvim: lazy.nvim instala lo que falte la primera vez.');
