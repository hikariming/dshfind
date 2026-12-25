#!/usr/bin/env node
/**
 * dshfind-mcp — Zero-dependency MCP Server (stdio JSON-RPC 2.0) for dshfind.com.
 *
 * Exposes 5 tools so AI coding agents (DSH, Claude Code, Cursor, Codex) can:
 *   1. dshfind_search       — Search 39,000+ DeepSeek Harness plugins by keyword/category
 *   2. dshfind_inspect      — Fetch quality score, health status, rank, install command & docs
 *   3. dshfind_compare      — Compare two plugins side-by-side
 *   4. dshfind_alternatives — Find actively maintained alternatives to any top/archived plugin
 *   5. dshfind_trending     — Discover weekly rising stars, newcomers, and high-score hidden gems
 */
import readline from "node:readline";

const SITE_BASE = process.env.DSHFIND_SITE_BASE || "https://dshfind.com";
const API_BASE = process.env.DSHFIND_API_BASE || "https://api.dshfind.com";
const PROTOCOL_VERSION = "2024-11-05";

const TOOLS = [
  {
    name: "dshfind_search",
    description: "Search DeepSeek Harness (DSH) plugins indexed on dshfind.com by keyword and optional category.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search keywords (e.g. 'mcp', 'memory', 'browser', 'free model')" },
        category: { type: "string", description: "Optional category slug (skin, ui, agent, memory, client, channel, tools, fun, resource)" },
        limit: { type: "number", description: "Max results to return (1-20, default 10)" },
      },
      required: ["query"],
    },
  },
  {
    name: "dshfind_inspect",
    description: "Inspect a specific DSH plugin: returns dshfind quality score, maintenance health, category rank, install command, AI review, and alternatives.",
    inputSchema: {
      type: "object",
      properties: {
        repo: { type: "string", description: "GitHub repository in 'owner/repo' format (e.g. 'omdsh-dev/dsh-mnemon')" },
      },
      required: ["repo"],
    },
  },
  {
    name: "dshfind_compare",
    description: "Compare two DeepSeek Harness (DSH) plugins side-by-side using live dshfind fact sheets.",
    inputSchema: {
      type: "object",
      properties: {
        repo_a: { type: "string", description: "First plugin in 'owner/repo' format" },
        repo_b: { type: "string", description: "Second plugin in 'owner/repo' format" },
      },
      required: ["repo_a", "repo_b"],
    },
  },
  {
    name: "dshfind_alternatives",
    description: "Find actively maintained, higher-rated, or faster-growing alternatives to a popular or archived DSH plugin.",
    inputSchema: {
      type: "object",
      properties: {
        repo: { type: "string", description: "Target plugin in 'owner/repo' format or short repo name (e.g. 'dsh-mnemon' or 'MemTensor/MemOS')" },
      },
      required: ["repo"],
    },
  },
  {
    name: "dshfind_trending",
    description: "Get trending DeepSeek Harness (DSH) plugins: weekly rising stars, verified newcomers, or active high-score hidden gems.",
    inputSchema: {
      type: "object",
      properties: {
        section: {
          type: "string",
          enum: ["weeklyRising", "newcomers", "hiddenGems"],
          description: "Which leaderboard to fetch (default: weeklyRising)",
        },
        limit: { type: "number", description: "Number of plugins to return (1-30, default 10)" },
      },
    },
  },
];

let altCache = null;
let trendingCache = null;

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { "user-agent": "dshfind-mcp/0.1.0", accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.json();
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { "user-agent": "dshfind-mcp/0.1.0", accept: "text/markdown, text/plain" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.text();
}

function cleanRepo(raw) {
  const s = String(raw || "").trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, "");
  const parts = s.split("/");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  return `${parts[0]}/${parts[1]}`;
}

async function runTool(name, args = {}) {
  if (name === "dshfind_search") {
    const q = String(args.query || "").trim();
    const limit = Math.min(20, Math.max(1, Number(args.limit) || 10));
    const params = new URLSearchParams({ q, per_page: String(limit) });
    if (args.category) params.set("category", String(args.category).trim());
    const data = await fetchJson(`${API_BASE}/v1/plugins?${params.toString()}`);
    const items = data.data || [];
    if (!items.length) return `No plugins matched "${q}". Browse all at ${SITE_BASE}/en/plugins`;
    const lines = items.slice(0, limit).map((p, i) => {
      const fn = p.fullName || p.full_name;
      const stars = p.stars ?? 0;
      const growth = p.starGrowth ?? p.star_growth ?? 0;
      const score = p.score != null ? `score ${p.score}/100` : "unscored";
      const desc = (p.description || "").replace(/\s+/g, " ").slice(0, 140);
      return `${i + 1}. **${fn}** (★ ${stars}${growth > 0 ? ` +${growth}/w` : ""}, ${score})\n   ${desc}\n   ${SITE_BASE}/en/plugins/${fn}`;
    });
    return `Found ${data.total ?? items.length} DSH plugins for "${q}", showing ${lines.length}:\n\n${lines.join("\n\n")}`;
  }

  if (name === "dshfind_inspect") {
    const repo = cleanRepo(args.repo);
    if (!repo) return "Invalid repo format. Expected 'owner/repo', e.g. 'omdsh-dev/dsh-mnemon'.";
    return await fetchText(`${SITE_BASE}/md/plugins/${repo}.md`);
  }

  if (name === "dshfind_compare") {
    const a = cleanRepo(args.repo_a);
    const b = cleanRepo(args.repo_b);
    if (!a || !b) return "Invalid repo format. Both repo_a and repo_b must be in 'owner/repo' format.";
    const [mdA, mdB] = await Promise.all([
      fetchText(`${SITE_BASE}/md/plugins/${a}.md`).catch((e) => `Failed to fetch ${a}: ${e.message}`),
      fetchText(`${SITE_BASE}/md/plugins/${b}.md`).catch((e) => `Failed to fetch ${b}: ${e.message}`),
    ]);
    return `# Comparison: ${a} vs ${b}\n\n## Plugin A\n\n${mdA}\n\n---\n\n## Plugin B\n\n${mdB}`;
  }

  if (name === "dshfind_alternatives") {
    const raw = String(args.repo || "").trim().toLowerCase();
    if (!raw) return "Please provide a plugin repo name (e.g. 'omdsh-dev/dsh-mnemon' or 'dsh-mnemon').";
    altCache ??= await fetchJson(`${SITE_BASE}/api/alternatives.json`);
    const byRepo = altCache.byRepo || {};
    let entry = byRepo[raw];
    if (!entry) {
      entry = Object.values(byRepo).find(
        (x) => !raw.includes("/") && (x.slug === raw || x.name.toLowerCase() === raw),
      );
    }
    if (!entry) {
      return `No precomputed alternatives page for "${args.repo}". Try dshfind_search with its category or keywords, or browse ${SITE_BASE}/en/alternatives`;
    }
    const rows = entry.alternatives.map(
      (a, i) =>
        `${i + 1}. **${a.fullName}** (★ ${a.stars}${a.starGrowth > 0 ? ` +${a.starGrowth}/w` : ""}, score ${a.score ?? "N/A"}, health: ${a.health})\n   Reasons: ${a.reasons.join(", ")}\n   ${a.url}`,
    );
    return `# Alternatives to ${entry.name} (${entry.category}, health: ${entry.health})\nFull comparison: ${entry.url}\n\n${rows.join("\n\n")}`;
  }

  if (name === "dshfind_trending") {
    const section = ["weeklyRising", "newcomers", "hiddenGems"].includes(args.section) ? args.section : "weeklyRising";
    const limit = Math.min(30, Math.max(1, Number(args.limit) || 10));
    trendingCache ??= await fetchJson(`${SITE_BASE}/api/trending.json`);
    const list = (trendingCache[section] || []).slice(0, limit);
    if (!list.length) return `No entries found in ${section}.`;
    const rows = list.map(
      (p, i) =>
        `${i + 1}. **${p.fullName}** (★ ${p.stars}${p.starGrowth > 0 ? ` +${p.starGrowth}/w` : ""}, score ${p.score ?? "N/A"}, ${p.health})\n   ${(p.description || "").slice(0, 140)}\n   ${p.url}`,
    );
    return `# dshfind Trending — ${section} (${trendingCache.generatedAt || "latest"})\nBrowse all: ${SITE_BASE}/en/trending\n\n${rows.join("\n\n")}`;
  }

  throw new Error(`Unknown tool: ${name}`);
}

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }

  const { id, method, params } = req;
  if (method === "notifications/initialized") return;

  try {
    if (method === "initialize") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: { name: "dshfind-mcp", version: "0.1.0" },
        },
      });
    } else if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
    } else if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    } else if (method === "tools/call") {
      const text = await runTool(params?.name, params?.arguments);
      send({
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text }] },
      });
    } else if (id !== undefined) {
      send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    if (id !== undefined) {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
        },
      });
    }
  }
});
