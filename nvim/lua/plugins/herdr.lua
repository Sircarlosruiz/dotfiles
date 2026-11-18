-- herdr-nvim: anotaciones de código que se envían al agente de herdr
-- https://github.com/ChmaraX/herdr-nvim
-- Prefijo <leader>h (el extra claudecode de LazyVim ya ocupa <leader>a*):
--   <leader>hc  comentar línea / selección
--   <leader>hl  listar comentarios (⏎ editar, d borrar)
--   <leader>hs  pegar comentarios en el input del agente
--   <leader>hS  enviar comentarios al agente (submit)
--   <leader>hi  insertar `path:línea` en el cursor del agente
return {
  {
    "ChmaraX/herdr-nvim",
    event = "VeryLazy",
    cmd = "Herdr",
    opts = { prefix = "<leader>h" },
  },
  {
    "folke/which-key.nvim",
    optional = true,
    opts = {
      spec = {
        { "<leader>h", group = "herdr", mode = { "n", "x" } },
      },
    },
  },
}
