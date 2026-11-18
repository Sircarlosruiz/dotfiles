-- Keymaps are automatically loaded on the VeryLazy event
-- Default keymaps that are always set: https://github.com/LazyVim/LazyVim/blob/main/lua/lazyvim/config/keymaps.lua
-- Add any additional keymaps here

vim.keymap.set(
  "n",
  "<leader>sx",
  require("telescope.builtin").resume,
  { noremap = true, silent = true, desc = "Resume" }
)

-- vim-herdr-navigation: <C-h/j/k/l> entre splits de nvim y panes de herdr.
-- Va aquí (después de los keymaps por defecto de LazyVim) para sobrescribir sus <C-h/j/k/l>.
require("config.herdr-navigation")
