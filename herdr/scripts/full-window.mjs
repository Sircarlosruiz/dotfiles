// nvim (herdr-nvim) o lazygit (herdr-lazygit) a pantalla completa: un pane con
// zoom que ocupa toda la pestana en vez de un split al lado del pane actual. Al
// cerrarlo, el zoom se va con el y la pestana vuelve a su layout.
//
//   node full-window.mjs nvim      -> prefix+i
//   node full-window.mjs lazygit   -> prefix+g
//
// La tecla hace de interruptor, como las acciones originales de los plugins:
//   - no hay pane en la pestana    -> lo abre con zoom
//   - lo hay, pero sin el foco     -> le da el foco con zoom
//   - lo hay y tiene el foco       -> lo cierra
//
// herdr-lazygit se abre ya con zoom: `plugin pane open` acepta placement "zoomed".
// herdr-nvim no deja elegir: su accion toggle siempre abre un split (y antes
// mueve los demas panes), asi que se invoca tal cual, se espera a que termine y
// luego se hace zoom sobre su pane.
//
// Va como type = "shell": herdr pasa el pane enfocado en HERDR_ACTIVE_PANE_ID.

import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';

const HERDR = process.env.HERDR_BIN_PATH || 'herdr';

// label = titulo del pane en el manifiesto de cada plugin; herdr lo pone como label.
const TARGETS = {
  nvim: { plugin: 'chmarax.herdr-nvim', label: 'nvim sidebar' },
  lazygit: { plugin: 'herdr-lazygit', label: 'Git' },
};

// La accion de herdr-nvim arranca un nvim por pestana; la primera vez tarda.
const ACTION_TIMEOUT_MS = 20_000;
const RUNNING = new Set(['running', 'pending', 'queued', 'started']);

function herdr(...args) {
  const out = execFileSync(HERDR, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const res = out.trim() ? JSON.parse(out) : null;
  if (res?.error) throw new Error(`herdr ${args.slice(0, 3).join(' ')}: ${JSON.stringify(res.error)}`);
  return res?.result;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const listPanes = () => herdr('pane', 'list')?.panes ?? [];

const zoom = (paneId) => herdr('pane', 'zoom', paneId, '--on');

// `plugin action invoke` vuelve en cuanto lanza la accion; su log dice cuando acaba.
async function invokeAndWait(plugin, action) {
  const { log } = herdr('plugin', 'action', 'invoke', action, '--plugin', plugin);
  const deadline = Date.now() + ACTION_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const logs = herdr('plugin', 'log', 'list', '--plugin', plugin, '--limit', '20')?.logs ?? [];
    const entry = logs.find((l) => l.log_id === log.log_id);
    if (entry && !RUNNING.has(entry.status)) {
      if (entry.status !== 'succeeded') {
        throw new Error(`${plugin}.${action} ${entry.status}: ${(entry.stderr || '').trim().slice(0, 300)}`);
      }
      return;
    }
    await sleep(100);
  }
  throw new Error(`${plugin}.${action} no termino en ${ACTION_TIMEOUT_MS / 1000}s`);
}

async function open(name, active) {
  if (name === 'lazygit') {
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
    return;
  }
  await invokeAndWait(TARGETS.nvim.plugin, 'toggle');
  const sidebar = listPanes().find((p) => p.tab_id === active.tab_id && p.label === TARGETS.nvim.label);
  if (sidebar) zoom(sidebar.pane_id);
}

async function close(name, pane) {
  if (name === 'lazygit') {
    herdr('plugin', 'pane', 'close', pane.pane_id);
    return;
  }
  // Por la accion del plugin: ademas de cerrar el pane olvida su estado. El nvim
  // de la pestana sigue vivo, asi que buffers y cursor se conservan.
  await invokeAndWait(TARGETS.nvim.plugin, 'toggle');
}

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
  console.error('uso: node full-window.mjs nvim|lazygit');
  process.exit(2);
}

try {
  const panes = listPanes();
  const activeId = process.env.HERDR_ACTIVE_PANE_ID || process.env.HERDR_PANE_ID;
  const active = panes.find((p) => p.pane_id === activeId) || panes.find((p) => p.focused);
  if (!active) throw new Error('no encuentro el pane enfocado');

  const existing = panes.find((p) => p.tab_id === active.tab_id && p.label === TARGETS[name].label);
  if (!existing) await open(name, active);
  else if (existing.pane_id === active.pane_id) await close(name, existing);
  else zoom(existing.pane_id);
} catch (error) {
  console.error(error.message);
  notify(`${name}: ${error.message}`);
  process.exitCode = 1;
}
