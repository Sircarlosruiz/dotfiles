# scripts

Scripts propios. `install.mjs` los enlaza en `~/.local/bin` (macOS y Linux), que `zsh/zshrc` ya
pone en el PATH; al ser enlaces, un cambio en el repo vale al instante. En Windows se corren con
Git Bash.

```bash
node scripts/install.mjs
```

## git-sweep

Busca en todos tus repos el trabajo que dejan los agentes: worktrees olvidados y ramas sin
fusionar. lazygit muestra un repo a la vez; esto los recorre todos y lista solo los que tienen
algo pendiente.

```
$ git-sweep
bfashion/ecommerce   wt=1  huerfanos=0  sin-fusionar=6  sin-remoto=5  sucio=6
    ~/dev/bfashion/ecommerce/.claude/worktrees/bolt-114  8993dd5 [agent-product-search]
fintech/argus_core   wt=0  huerfanos=0  sin-fusionar=1  sin-remoto=0  sucio=6

2 repos con pendientes: 1 worktrees (0 huerfanos), 7 ramas sin fusionar, 5 sin remoto
```

| Columna | Qué cuenta |
| --- | --- |
| `wt` | Worktrees aparte del principal |
| `huerfanos` | Worktrees cuya carpeta ya no existe; se limpian con `git -C <repo> worktree prune` |
| `sin-fusionar` | Ramas sin fusionar en `main` (o `master`) |
| `sin-remoto` | De esas, las que no tienen upstream: la única copia está en tu disco |
| `sucio` | Archivos con cambios sin commitear |

Opciones: `--prunable` lista solo los repos con huérfanos y `--json` da la salida para una status
line u otro script.

Busca en `~/dev`, `~/projects` y `~/code` (las que existan), o en las carpetas que se le pasen o
en `$GIT_SWEEP_ROOTS` (separadas por `:`). Baja hasta `$GIT_SWEEP_DEPTH` niveles (3) para
encontrar repos anidados como `~/dev/fintech/argus_core`, sin entrar en un repo ya encontrado ni
en carpetas ocultas o `node_modules`. Solo lee: usa `--no-optional-locks` para no bloquear el
índice de un repo donde un agente está trabajando.

Basado en [`scripts/git-sweep` de fazt/dotfiles](https://github.com/fazt/dotfiles/tree/master/scripts),
con búsqueda anidada, rutas relativas en vez de nombres sueltos y JSON escapado.
