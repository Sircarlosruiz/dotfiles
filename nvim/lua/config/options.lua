-- Options are automatically loaded before lazy.nvim startup
-- Default options that are always set: https://github.com/LazyVim/LazyVim/blob/main/lua/lazyvim/config/options.lua
-- Add any additional options here
vim.opt.winbar = "%=%m %f"

vim.opt.fileformat = "unix"
vim.opt.clipboard = "unnamedplus"

-- Detect the operating system and configure the default shell
local sysname = vim.loop.os_uname().sysname
if sysname == "Windows_NT" then
  -- Use PowerShell on Windows for shell commands
  vim.opt.shell = "pwsh"
else
  -- Use the user's shell if defined, otherwise fall back to bash
  vim.opt.shell = os.getenv("SHELL") or "/bin/bash"
end

vim.env.PATH = vim.env.PATH .. ":/opt/mssql-tools18/bin"

-- Python provider: venv dedicado a Neovim si existe (pynvim, jupyter_client, jupytext).
--   uv venv ~/.virtualenvs/neovim
--   uv pip install --python ~/.virtualenvs/neovim/bin/python pynvim jupyter_client jupytext nbformat
-- Si no existe, se usa Anaconda (fix for Python provider ENOEXEC error).
local nvim_venv_bin = vim.fn.expand("~/.virtualenvs/neovim/bin")
if vim.fn.executable(nvim_venv_bin .. "/python") == 1 then
  vim.g.python3_host_prog = nvim_venv_bin .. "/python"
  -- Al final del PATH: expone `jupytext` sin tapar el python del proyecto
  vim.env.PATH = vim.env.PATH .. ":" .. nvim_venv_bin
else
  vim.g.python3_host_prog = "/opt/anaconda3/bin/python3"
end
