#!/usr/bin/env node
// Status line de Claude Code: carpeta (rama) | modelo | contexto%
// Colores del tema half-life de oh-my-zsh, para que combine con el prompt.
//
// Antes era un script de bash con jq; en node funciona igual en macOS, Linux y
// Windows sin depender de jq. Solo necesita git para la rama.

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const color = (n, text) => `\x1b[38;5;${n}m${text}\x1b[0m`;
const LIME = 118;
const TURQUOISE = 81;
const PURPLE = 135;
const ORANGE = 166;

function git(dir, ...args) {
  const r = spawnSync('git', ['-C', dir, '--no-optional-locks', ...args], { encoding: 'utf8', windowsHide: true });
  return r.status === 0 ? r.stdout.trim() : '';
}

function isDir(dir) {
  try {
    return fs.statSync(dir).isDirectory();
  } catch {
    return false;
  }
}

function render(input) {
  const dir = input.workspace?.current_dir || input.cwd || '';
  const model = input.model?.display_name || '';
  const used = input.context_window?.used_percentage;

  let out = color(LIME, path.basename(dir || process.cwd()));
  if (dir && isDir(dir)) {
    // Rama, o el commit corto si el HEAD esta suelto.
    const branch = git(dir, 'symbolic-ref', '--short', '-q', 'HEAD') || git(dir, 'rev-parse', '--short', 'HEAD');
    if (branch) out += ` ${color(TURQUOISE, `(${branch})`)}`;
  }
  if (model) out += ` | ${color(PURPLE, model)}`;
  if (used != null && used !== '') out += ` | ${color(ORANGE, `${Math.round(Number(used))}%`)}`;
  return out;
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => (raw += chunk));
process.stdin.on('end', () => {
  let input = {};
  try {
    input = JSON.parse(raw);
  } catch {}
  process.stdout.write(render(input));
});
