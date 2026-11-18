#!/usr/bin/env node
// Hace que ~/.zshrc cargue la config comun de este repo (zsh/zshrc).
//
//   node zsh/install.mjs             instala
//   node zsh/install.mjs --dry-run   muestra lo que cambiaria sin escribir nada
//
// zshrc no se copia ni se enlaza: ~/.zshrc lo carga con `source`. Asi los
// cambios en el repo se ven en la siguiente terminal, y lo que agregan los
// instaladores (conda, nvm, pnpm...) cae en ~/.zshrc, que es de la maquina,
// en vez de ensuciar el repo. Por eso no hay --capture.
//
// Solo macOS y Linux: en Windows zsh no existe fuera de WSL.

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.platform === 'win32') {
  console.log('zsh no aplica en Windows: usa este instalador dentro de WSL.');
  process.exit(0);
}

const REPO = dirname(fileURLToPath(import.meta.url));
const DRY = process.argv.includes('--dry-run');
const ZSHRC = join(process.env.ZDOTDIR || homedir(), '.zshrc');
const COMMON = join(REPO, 'zshrc');

// Con $HOME en vez de la ruta absoluta si el repo esta dentro del home.
const rel = relative(homedir(), COMMON);
const SOURCE_LINE = `source "${rel.startsWith('..') ? COMMON : `$HOME/${rel}`}"`;

const STUB = `# ~/.zshrc: solo lo de esta maquina. La config comun esta en
# ${COMMON} (repo dotfiles).
#
# Lo que deba ir ANTES de la config comun va arriba de la linea \`source\`: por
# ejemplo el bloque de \`conda init\`, para que Homebrew, uv y cargo queden por
# delante de conda en el PATH.

${SOURCE_LINE}

# Lo que agreguen los instaladores (nvm, pnpm, conda...) queda aqui debajo.
`;

// La config comun tiene que parsear antes de que la cargue cada terminal nueva.
const check = spawnSync('zsh', ['-n', COMMON], { encoding: 'utf8' });
if (check.error) console.log('zsh no esta instalado: no se pudo validar zshrc.');
else if (check.status !== 0) {
  console.error(`zsh/zshrc tiene errores de sintaxis:\n${check.stderr}`);
  process.exit(1);
}

const current = existsSync(ZSHRC) ? readFileSync(ZSHRC, 'utf8') : null;
console.log(`${COMMON} <- ${ZSHRC}${DRY ? ' (dry-run)' : ''}\n`);

if (current?.split('\n').some((line) => line.trim() === SOURCE_LINE)) {
  console.log('  = .zshrc ya carga la config comun');
  process.exit(0);
}

console.log(`  ${current === null ? '+' : '~'} .zshrc`);
if (DRY) process.exit(0);

if (current !== null) {
  const backup = `${ZSHRC}.bak-dotfiles-${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}`;
  writeFileSync(backup, current);
  console.log(`\nTu .zshrc anterior quedo en ${backup}.`);
  console.log('Pasa al nuevo lo que sea solo de esta maquina (conda, rutas propias...).');
}
writeFileSync(ZSHRC, STUB);
