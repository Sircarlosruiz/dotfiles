-- Python: LSP (pyright), Conda/venv selection, Jupyter helpers

-- Ejecuta con molten la celda `# %%` donde está el cursor
local function run_cell()
  local lines = vim.api.nvim_buf_get_lines(0, 0, -1, false)
  local first, last = vim.api.nvim_win_get_cursor(0)[1], #lines
  while first > 1 and not lines[first]:match("^# %%%%") do
    first = first - 1
  end
  local header = lines[first]:match("^# %%%%.*")
  if header and (header:find("[markdown]", 1, true) or header:find("[raw]", 1, true)) then
    vim.notify("La celda actual no es de código", vim.log.levels.WARN)
    return
  end
  if header then
    first = first + 1
  end
  for i = first, #lines do
    if lines[i]:match("^# %%%%") then
      last = i - 1
      break
    end
  end
  while last >= first and lines[last]:match("^%s*$") do
    last = last - 1
  end
  if last >= first then
    vim.fn.MoltenEvaluateRange(first, last)
  end
end

return {
  -- Ensure Python tools
  {
    "mason.nvim",
    opts = function(_, opts)
      opts.ensure_installed = opts.ensure_installed or {}
      vim.list_extend(opts.ensure_installed, {
        "pyright",
      })
    end,
  },

  -- LSP servers and settings
  {
    "neovim/nvim-lspconfig",
    opts = function(_, opts)
      opts.servers = opts.servers or {}
      opts.servers.pyright = vim.tbl_deep_extend("force", opts.servers.pyright or {}, {
        settings = {
          python = {
            analysis = {
              typeCheckingMode = "standard",
              autoImportCompletions = true,
              diagnosticMode = "workspace",
            },
          },
        },
      })
    end,
  },

  -- Virtual env / Conda selector (works with venv & conda envs)
  {
    "linux-cultist/venv-selector.nvim",
    dependencies = {
      { "nvim-telescope/telescope.nvim", dependencies = { "nvim-lua/plenary.nvim" } },
    },
    ft = "python",
    cmd = { "VenvSelect", "VenvSelectCache" },
    opts = {
      options = {},
      search = {},
    },
    keys = {
      { "<leader>cv", ":VenvSelect<CR>", desc = "Select Virtualenv/Conda" },
    },
  },

  -- Abre los .ipynb como Python con celdas `# %%` y los guarda de vuelta como .ipynb
  {
    "GCBallesteros/jupytext.nvim",
    lazy = false,
    opts = { style = "percent" },
  },

  -- Ejecuta celdas en un kernel de Jupyter y muestra la salida inline
  {
    "benlubas/molten-nvim",
    build = ":UpdateRemotePlugins",
    ft = { "python", "markdown", "quarto" },
    init = function()
      vim.g.molten_image_provider = "none" -- los gráficos no se dibujan en la terminal
      vim.g.molten_auto_open_output = false
      vim.g.molten_virt_text_output = true
      vim.g.molten_wrap_output = true
    end,
    keys = {
      { "<leader>m", "", desc = "+jupyter", mode = { "n", "v" } },
      { "<leader>mn", "<cmd>MoltenInit<CR>", desc = "Molten Init Kernel" },
      { "<leader>mm", run_cell, desc = "Molten Run Cell (# %%)" },
      { "<leader>mr", "<cmd>MoltenEvaluateOperator<CR>", desc = "Molten Eval Operator" },
      { "<leader>mr", ":<C-u>MoltenEvaluateVisual<CR>gv", desc = "Molten Eval Selection", mode = "v" },
      { "<leader>ml", "<cmd>MoltenEvaluateLine<CR>", desc = "Molten Eval Line" },
      { "<leader>mc", "<cmd>MoltenReevaluateCell<CR>", desc = "Molten Re-eval Cell" },
      { "<leader>mo", "<cmd>noautocmd MoltenEnterOutput<CR>", desc = "Molten Open Output" },
      { "<leader>mq", "<cmd>MoltenInterrupt<CR>", desc = "Molten Interrupt" },
    },
  },
}
