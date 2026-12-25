# dshfind-mcp

Zero-dependency **Model Context Protocol (MCP)** server for [dshfind.com](https://dshfind.com) — let your AI coding agent (DeepSeek Harness, Claude Code, Cursor, Codex) search, inspect, compare, and discover **39,000+ DeepSeek Harness (DSH) plugins** directly from the terminal.

## Tools Included

| Tool | Description |
| :--- | :--- |
| `dshfind_search` | Search DSH plugins by keyword and category (`memory`, `mcp`, `agent`, `tools`, `ui`, `channels`, etc.) |
| `dshfind_inspect` | Get independent quality score, maintenance health, category rank, install command & AI review |
| `dshfind_compare` | Compare two DSH plugins side-by-side |
| `dshfind_alternatives` | Find actively maintained alternatives to popular or archived plugins |
| `dshfind_trending` | Discover weekly rising stars, verified newcomers, and high-score hidden gems |

## Quick Start

### Claude Code / Cursor / Codex (`mcpServers` JSON)

```json
{
  "mcpServers": {
    "dshfind": {
      "command": "npx",
      "args": ["-y", "dshfind-mcp"]
    }
  }
}
```

### Run directly from source (Node 20+)

```bash
node packages/dshfind-mcp/bin/dshfind-mcp.mjs
```

## License

MIT · Powered by [dshfind.com](https://dshfind.com)
