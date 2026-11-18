# dotfiles

Configuración personal para macOS, Linux y Windows. Cada carpeta es un programa con su propio
instalador en node, el mismo en los tres sistemas, y el repo no guarda rutas de ninguna máquina.

| Programa | Qué hay |
| --- | --- |
| [herdr](herdr/) | Gestor de terminales para agentes de IA: tema, atajos, scripts y plugins |
| [Claude](claude/) | Claude Code: ajustes, status line y skills propias (`backlog`, `story`, `pair`) |
| [git](git/) | Config global y ignore global; la identidad se queda en la máquina |
| [zsh](zsh/) | Oh My Zsh, PATH ordenado y alias (macOS, Linux y WSL) |
| [nvim](nvim/) | Neovim con LazyVim: tema solarized-osaka, LSP, DAP, tests y navegación con herdr |
| [scripts](scripts/) | `git-sweep`: worktrees y ramas olvidadas por los agentes en todos tus repos |

## Instalar

```bash
git clone <este repo> ~/dev/dotfiles
cd ~/dev/dotfiles
node herdr/install.mjs
node claude/install.mjs
node git/install.mjs
node zsh/install.mjs
node nvim/install.mjs
node scripts/install.mjs
```

Cada instalador guarda lo que reemplaza como `*.bak-dotfiles-<fecha>` y acepta `--dry-run`. Los que
copian archivos (herdr) o mezclan ajustes (claude, git) tienen además `--capture`, que trae al repo lo
que se cambió en vivo; los que enlazan (nvim, scripts, skills de claude) no lo necesitan.
