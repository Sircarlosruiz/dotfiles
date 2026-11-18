# zsh

Config de zsh para macOS y Linux (en Windows, dentro de WSL): Oh My Zsh con el tema `half-life`,
PATH ordenado y sin duplicados, y alias.

| Archivo | Qué es |
| --- | --- |
| `zshrc` | La config común. No tiene rutas de ninguna máquina |
| `install.mjs` | Hace que `~/.zshrc` la cargue |

## Instalar

```bash
node zsh/install.mjs
node zsh/install.mjs --dry-run   # solo muestra qué cambiaría
```

Deja un `~/.zshrc` corto que carga la config común con `source`. Lo que había se guarda como
`~/.zshrc.bak-dotfiles-<fecha>`; de ahí se pasa a mano lo que sea solo de esa máquina.

`~/.zshrc` es la parte de la máquina: lo que va arriba del `source` (como el bloque de
`conda init`, para que conda quede detrás de Homebrew en el PATH) y lo que agregan los
instaladores debajo. Por eso no hay `--capture`: lo común se edita directo en `zsh/zshrc`.

Requiere [Oh My Zsh](https://ohmyz.sh) en `~/.oh-my-zsh`; sin él la config carga igual, sin tema ni
plugins.

## Cómo está armado

- **Homebrew:** carga el primero que exista (Apple Silicon, Intel o Linux). En una Mac Apple
  Silicon con un Homebrew Intel viejo en `/usr/local`, solo carga el nativo; el Intel corre con
  Rosetta.
- **PATH:** se arma antes de Oh My Zsh, para que sus plugins (`uv`, `docker`) encuentren los
  comandos. `typeset -U` quita duplicados y `(N-/)` descarta las carpetas que no existen, así la
  misma lista sirve en cualquier máquina. El orden es la prioridad: cargo, libpq, `~/.local/bin`,
  Homebrew, pnpm, nvm y luego conda y el sistema.
- **`/usr/local/aws-cli` va al final:** trae un archivo `Python` (una librería de AWS) que, como el
  disco de macOS no distingue mayúsculas, tapaba al comando `python`.
- **nvm se carga al primer uso.** Cargar `nvm.sh` cuesta ~0,3 s por terminal. El `bin` de la
  versión por defecto entra al PATH directamente (ahí viven `n8n`, `serverless`…), así que todo
  sigue disponible; el comando `nvm` carga nvm la primera vez que se usa.
- **`EDITOR`** es `nvim` si está instalado, si no `vim`.

## Arranque

Con la limpieza, una terminal nueva pasó de ~0,95 s a ~0,49 s en esta Mac. Lo que más cuesta ahora es
`conda` (~0,2 s), que está en `~/.zshrc` porque su ruta depende de la máquina.
