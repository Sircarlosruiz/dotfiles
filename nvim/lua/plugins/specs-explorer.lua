-- specsmd.nvim se carga desde una copia local del repo specs.md. En una maquina
-- sin esa carpeta el plugin se omite en vez de dar error al arrancar. `cond` y
-- no `enabled`: asi lazy no lo da por desinstalado si se abre en otro equipo.
local dir = vim.fn.expand("~/dev/specs.md/nvim-extension")

return {
  "specs-explorer",
  dir = dir,
  cond = vim.fn.isdirectory(dir) == 1,
  dependencies = {
    "MunifTanjim/nui.nvim",
    "nvim-tree/nvim-web-devicons",
  },
  keys = {
    { "<leader>se", "<cmd>SpecsExplorer<cr>", desc = "Specs Explorer" },
  },
  config = function()
    require("specsmd").setup({})
  end,
}
