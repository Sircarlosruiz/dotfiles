// lazygit (herdr-lazygit) a pantalla completa: un pane con zoom que ocupa toda
// la pestana en vez de un split al lado del pane actual. Al cerrarlo, el zoom se
// va con el y la pestana vuelve a su layout.
//
//   node full-window.mjs lazygit   -> prefix+g
//
// La tecla hace de interruptor, como la accion original del plugin:
//   - no hay pane en la pestana    -> lo abre con zoom
//   - lo hay, pero sin el foco     -> le da el foco con zoom
//   - lo hay y tiene el foco       -> lo cierra
//
// herdr-lazygit se abre ya con zoom: `plugin pane open` acepta placement "zoomed".
// Va como type = "shell": herdr pasa el pane enfocado en HERDR_ACTIVE_PANE_ID.

import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';

const HERDR = process.env.HERDR_BIN_PATH || 'herdr';

// label = titulo del pane en el manifiesto del plugin; herdr lo pone como label.
const TARGETS = {
  lazygit: { plugin: 'herdr-lazygit', label: 'Git' },
};

function herdr(...args) {
  const out = execFileSync(HERDR, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const res = out.trim() ? JSON.parse(out) : null;
  if (res?.error) throw new Error(`herdr ${args.slice(0, 3).join(' ')}: ${JSON.stringify(res.error)}`);
  return res?.result;
}

const listPanes = () => herdr('pane', 'list')?.panes ?? [];

const zoom = (paneId) => herdr('pane', 'zoom', paneId, '--on');

function open(active) {
  const cwd = active.foreground_cwd || active.cwd || process.env.HERDR_ACTIVE_PANE_CWD || homedir();
  herdr(
    'plugin', 'pane', 'open',
    '--plugin', TARGETS.lazygit.plugin,
    '--entrypoint', 'lazygit',
    '--placement', 'zoomed',
    '--target-pane', active.pane_id,
    '--cwd', cwd,
    // Con toda la pantalla, el layout completo de lazygit en vez del compacto.
    '--env', 'HERDR_LAZYGIT_INITIAL_MODE=expanded',
    '--focus',
  );
}

const close = (pane) => herdr('plugin', 'pane', 'close', pane.pane_id);

function notify(message) {
  try {
    execFileSync(HERDR, ['notification', 'show', 'pantalla completa', '--body', message, '--sound', 'none'], {
      stdio: 'ignore',
      timeout: 1000,
    });
  } catch {
    // Si herdr no responde tampoco hay donde avisar; queda en stderr.
  }
}

const name = process.argv[2];
if (!TARGETS[name]) {
  console.error('uso: node full-window.mjs lazygit');
  process.exit(2);
}

try {
  const panes = listPanes();
  const activeId = process.env.HERDR_ACTIVE_PANE_ID || process.env.HERDR_PANE_ID;
  const active = panes.find((p) => p.pane_id === activeId) || panes.find((p) => p.focused);
  if (!active) throw new Error('no encuentro el pane enfocado');

  const existing = panes.find((p) => p.tab_id === active.tab_id && p.label === TARGETS[name].label);
  if (!existing) open(active);
  else if (existing.pane_id === active.pane_id) close(existing);
  else zoom(existing.pane_id);
} catch (error) {
  console.error(error.message);
  notify(`${name}: ${error.message}`);
  process.exitCode = 1;
}
