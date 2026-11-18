# git

Config global de git para macOS, Linux y Windows.

| Archivo | Qué es |
| --- | --- |
| `config` | Ajustes comunes (`init.defaultBranch = main`) |
| `ignore` | Lo que se ignora en todos los repos: ajustes locales de Claude Code |
| `install.mjs` | Instalador en ambos sentidos |

## Instalar

```bash
node git/install.mjs
node git/install.mjs --dry-run   # solo muestra qué cambiaría
```

No copia nada: deja en `~/.gitconfig` dos rutas hacia este repo.

```ini
[include]
	path = ~/dev/dotfiles/git/config
[core]
	excludesFile = ~/dev/dotfiles/git/ignore
```

Así, editar `git/config` o `git/ignore` se nota al instante. `~/.gitconfig` queda como la parte de
la máquina: identidad (`user.name`, `user.email`), credenciales y esas dos rutas. Si una clave del
repo ya estaba en `~/.gitconfig` con el mismo valor, la quita para no tenerla dos veces. El
original se guarda como `~/.gitconfig.bak-dotfiles-<fecha>`.

En una máquina nueva avisa si falta la identidad:

```bash
git config --global user.name "..."
git config --global user.email "..."
```

## Guardar cambios hechos en vivo

`git config --global x y` escribe en `~/.gitconfig`, no en el repo. Para traerlo:

```bash
node git/install.mjs --capture
```

Mueve esas claves a `git/config` y las quita de `~/.gitconfig`. Nunca mueve `user.*`, `credential.*`,
`http.*`, `url.*` (a veces llevan un token), `safe.*` ni `include*`.
