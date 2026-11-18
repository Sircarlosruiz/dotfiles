#!/usr/bin/env node
// Enlaza los scripts de esta carpeta en ~/.local/bin, que ya esta en el PATH
// (zsh/zshrc lo agrega). Al ser enlaces, un cambio en el repo vale al instante.
//
//   node scripts/install.mjs            instala
//   node scripts/install.mjs --dry-run  muestra lo que cambiaria sin escribir nada
//
// macOS y Linux. En Windows los scripts son de bash: correrlos con Git Bash.

import { chmodSync, existsSync, lstatSync, mkdirSync, readdirSync, realpathSync, renameSync, statSync, symlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = dirname(fileURLToPath(import.meta.url));
const DRY = process.argv.includes('--dry-run');
const BIN = process.env.XDG_BIN_HOME || join(homedir(), '.local', 'bin');
const SKIP = new Set(['install.mjs', 'README.md']);

const scripts = readdirSync(REPO).filter((n) => !SKIP.has(n) && !n.startsWith('.') && statSync(join(REPO, n)).isFile());

if (process.platform === 'win32') {
  console.log('En Windows corre los scripts con Git Bash, por ejemplo:');
  for (const name of scripts) console.log(`  bash "${join(REPO, name).replaceAll('\\', '/')}"`);
  process.exit(0);
}

console.log(`${REPO} -> ${BIN}${DRY ? ' (dry-run)' : ''}\n`);
const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);

for (const name of scripts) {
  const target = join(REPO, name);
  const link = join(BIN, name);
  let exists = false;
  try {
    exists = !!lstatSync(link);
  } catch {}
  if (exists && lstatSync(link).isSymbolicLink() && existsSync(link) && realpathSync(link) === realpathSync(target)) {
    console.log(`  = ${name}`);
    continue;
  }
  console.log(`  ${exists ? '~' : '+'} ${name}`);
  if (DRY) continue;
  if (exists) renameSync(link, `${link}.bak-dotfiles-${stamp}`);
  mkdirSync(BIN, { recursive: true });
  chmodSync(target, 0o755);
  symlinkSync(target, link);
}

if (!(process.env.PATH || '').split(delimiter).includes(BIN)) {
  console.log(`\n${BIN} no esta en el PATH de esta terminal: agregalo (zsh/zshrc ya lo hace).`);
}
