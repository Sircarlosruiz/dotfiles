# herdr

Config de [herdr](https://herdr.dev) para macOS, Linux y Windows: tema `tokyo-night`, sidebar con
métricas de uso de los agentes, atajos para nvim, lazygit, lazysql y un explorador lateral (yazi).

| Archivo | Qué es |
| --- | --- |
| `config.toml` | Plantilla de la config. Lo que depende de la máquina va como `{{node}}`, `{{herdr_dir}}` y `{{shell}}` |
| `scripts/` | Scripts en node que usan los atajos |
| `yazi-side/` | Config de yazi solo para el explorador lateral (dos columnas) |
| `plugins.txt` | Plugins a instalar, con su origen en GitHub |
| `install.mjs` | Instalador en ambos sentidos, igual en los tres sistemas |

## Instalar

```bash
node herdr/install.mjs            # pregunta antes de instalar cada plugin
node herdr/install.mjs --yes      # sin preguntar
node herdr/install.mjs --dry-run  # solo muestra qué cambiaría
```

Copia todo a la carpeta de config de herdr, rellena la plantilla y recarga el servidor:

| Sistema | Carpeta | `{{node}}` | `{{shell}}` |
| --- | --- | --- | --- |
| macOS / Linux | `$XDG_CONFIG_HOME/herdr` (`~/.config/herdr`) | ruta absoluta de `node` | `zsh`, o tu `$SHELL` |
| Windows | `%APPDATA%\herdr` | `node` | `pwsh.exe`, o `powershell.exe` |

`node` va con ruta absoluta en Unix porque los atajos corren con el `PATH` del servidor de herdr,
que puede no incluir el node de Homebrew, mise o nvm. Se puede forzar con `HERDR_NODE`,
`HERDR_SHELL` o `HERDR_CONFIG_PATH`.

Antes de escribir valida la config generada con `herdr config check`, y lo que había y cambia se
guarda como `*.bak-dotfiles-<fecha>`. Los plugins ya instalados se saltan.

## Guardar cambios hechos en vivo

Si cambias la config directamente en `~/.config/herdr` (o un plugin la toca), tráela de vuelta:

```bash
node herdr/install.mjs --capture
git diff herdr/
```

Hace lo inverso: copia `config.toml`, `scripts/` y `yazi-side/` al repo y vuelve a poner los
`{{...}}` en vez de las rutas de esta máquina. Avisa si queda alguna ruta tuya en `config.toml` y
si los plugins instalados no coinciden con `plugins.txt`, que se edita a mano.

## Atajos

`prefix` es `Ctrl+B`.

| Tecla | Hace |
| --- | --- |
| `Ctrl+1..9` / `Ctrl+Shift+1..9` | ir al espacio / agente N |
| `Ctrl+Shift+J/K` | espacio siguiente / anterior |
| `Ctrl+Shift+H/L` | pestaña anterior / siguiente |
| `Ctrl+Shift+,/.` | agente anterior / siguiente |
| `prefix+1..9` | ir a la pestaña N |
| `Alt+H/J/K/L` | moverse entre splits de nvim y panes de herdr |
| `prefix+K` | barra de comandos (herdr-bar) |
| `prefix+I` | nvim de herdr-nvim a pantalla completa |
| `prefix+Shift+I` | nvim en el proyecto; en un pane de Claude, el del último archivo que editó |
| `prefix+F` | abrir un archivo de la salida del agente |
| `prefix+G` | lazygit a pantalla completa |
| `prefix+Shift+G` | lazygit en su propia pestaña |
| `prefix+Ctrl+G` | lazygit en popup |
| `prefix+Shift+S` | lazysql con la base de datos del proyecto (busca en los `.env`) |
| `prefix+Shift+F` | explorador yazi a la derecha (la misma tecla lo cierra) |
| `prefix+Shift+C` | shell en popup |
| `prefix+Shift+Z` | grafo de sesiones (zoetrope) |
| `prefix+=` | igualar el tamaño de los panes |
| `Ctrl+Shift+U` / `Ctrl+Shift+M` | límites de uso / refrescar métricas |
| `prefix+N` / `prefix+D` | nuevo worktree / quitar worktree |
| `prefix+Alt+G` | abrir un worktree que ya existe |
| `prefix+Shift+D` | cerrar espacio |
| `prefix+E` / `prefix+Shift+E` | modo copia / editar scrollback en `$EDITOR` |
| `Ctrl+P` | ir a una sesión con fzf, también las de otras máquinas (le quita `Ctrl+P` a los panes) |
| `prefix+T` / `prefix+A` | tablero de tsk / captura rápida |
| `prefix+Shift+A` / `prefix+,` | radar: activos ↔ recientes / ajustes |
| `prefix+Shift+B` | mostrar u ocultar herdr-sidebar |

## Requisitos

- [herdr](https://herdr.dev) 0.9+ y Node.js
- `fzf`, `nvim`, `lazygit`, [`lazysql`](https://github.com/jorgerojas26/lazysql) y `yazi` para sus
  atajos (el instalador avisa de los que faltan)
- Para compilar plugins: `bash`, `perl` (equalize-panes) y `cargo` (tmdview)
- [tsk](https://gettsk.sh) para `herdr-tsk`: el instalador corre `tsk setup herdr`; sin tsk solo avisa

## Windows

Solo `herdr-nvim`, `herdr-bar`, `herdr-radar` y `herdr-sidebar` soportan Windows; herdr rechaza el
resto y sus atajos quedan sin efecto. Los scripts sí son multiplataforma (`side-files.mjs` busca yazi en la ruta de winget). Esta
parte no está probada todavía en un Windows real.

## Créditos

`goto.mjs`, `lazysql-here.mjs`, `nvim-here.mjs`, `side-files.mjs` y `yazi-side/` vienen de
[fazt/dotfiles](https://github.com/fazt/dotfiles/tree/master/herdr) (commit `cba21bb`), con
cambios.
