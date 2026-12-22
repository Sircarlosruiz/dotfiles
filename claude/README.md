# Claude Code

Config personal de [Claude Code](https://claude.com/claude-code): ajustes, status line y skills
propias. Funciona igual en macOS, Linux y Windows.

| Archivo | Qué es |
| --- | --- |
| `settings.json` | La parte portable de `~/.claude/settings.json`: modelo, idioma, permisos, plugins y marketplaces |
| `statusline.js` | Status line: `carpeta (rama) \| modelo \| esfuerzo` con iconos de Nerd Font, colores del tema half-life de oh-my-zsh |
| `skills/` | Skills propias: `backlog`, `story` y `pair` |
| `install.mjs` | Instalador en ambos sentidos |

## Instalar

```bash
node claude/install.mjs             # repo → ~/.claude
node claude/install.mjs --dry-run   # solo muestra qué cambiaría
```

- **`settings.json` se mezcla, no se reemplaza.** Las claves del repo ganan; lo demás que haya en
  la máquina (hooks, cosas que agreguen otras herramientas) se queda. El original se guarda como
  `settings.json.bak-dotfiles-<fecha>`.
- **La status line no se copia.** `statusLine` apunta a `statusline.js` de este repo, así que el
  repo es la única copia y un cambio se ve en el siguiente repintado.
- **Las skills se enlazan** en `~/.claude/skills` (symlink; junction en Windows, que no pide
  administrador). Si ya había una carpeta con ese nombre, se mueve a
  `~/.claude/dotfiles-backup-<fecha>/` y no a `skills/`, donde aparecería como skill duplicada.

Respeta `CLAUDE_CONFIG_DIR`. `CLAUDE_NODE` fuerza la ruta de node.

## Guardar cambios hechos en vivo

Las skills enlazadas ya escriben en el repo. Para `settings.json` (p. ej. después de activar un
plugin o cambiar de modelo con `/config`):

```bash
node claude/install.mjs --capture
git diff claude/
```

Actualiza las claves que ya están en `claude/settings.json` con su valor actual y avisa de las
claves nuevas, que se agregan a mano si se quieren versionar.

## Qué no se versiona

| Qué | Por qué |
| --- | --- |
| `hooks` | Llevan rutas absolutas y los instala cada herramienta: `herdr integration install claude`, impeccable, codebase-memory… |
| `settings.local.json`, `~/.claude.json` | Hooks de herramientas, sesión, cuenta y credenciales |
| Skills de terceros (`herdr`, `impeccable`, `codebase-memory`, `synced`, `~/.agents/skills`) | Las instala y actualiza su herramienta |
| Plugins | Solo se versiona cuáles están activos (`enabledPlugins`); Claude Code los descarga solo |

## Status line

Antes era `~/.claude/statusline-command.sh` (bash + `jq`). Esta versión en node ya no muestra
el porcentaje de contexto y no necesita `jq`, que en Windows casi nunca está. La rama sale de `git`, porque
Claude Code no la manda en el JSON.

Va con ruta absoluta de node en macOS/Linux, por si Claude Code se lanza desde una app sin el
`PATH` de Homebrew/mise/nvm. Y siempre con barras normales: Claude Code corre el comando con un
shell POSIX (Git Bash en Windows) que se come las barras invertidas, y entonces la status line
desaparece sin dar ningún error. Para depurarla:

```bash
echo '{"workspace":{"current_dir":"'$PWD'"},"model":{"display_name":"Opus"},"effort":{"level":"high"}}' | node claude/statusline.js
```

## Skills

Un flujo de tres pasos, todas con `disable-model-invocation` (solo se usan a mano):

| Skill | Hace |
| --- | --- |
| `/backlog` | Convierte una idea en 10–15 historias de usuario verticales, sin criterios ni implementación |
| `/story` | Toma una historia, le pone 2–3 criterios de aceptación y un mini plan para aprobar |
| `/pair` | Pair programming con TDD sobre una historia refinada: un test, el código mínimo, y para. Nunca hace commit |

Para agregar una skill nueva: crea `claude/skills/<nombre>/SKILL.md` y vuelve a correr el instalador.

## Créditos

La idea de apuntar la status line al repo en vez de copiarla, y de parchear solo esa clave de
`settings.json`, viene de [fazt/dotfiles](https://github.com/fazt/dotfiles/tree/master/claude).
