import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";

import { CATEGORIES } from "./categories.mjs";

test("dshfind-mcp responds to MCP initialize and tools/list over stdio JSON-RPC", () => {
  const input = [
    JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1.0" } } }),
    JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
  ].join("\n") + "\n";

  const res = spawnSync(process.execPath, ["packages/dshfind-mcp/bin/dshfind-mcp.mjs"], {
    input,
    encoding: "utf8",
    timeout: 5000,
  });
  assert.equal(res.status, 0, res.stderr);
  const lines = res.stdout.trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(lines.length, 2);
  assert.equal(lines[0].result.serverInfo.name, "dshfind-mcp");
  const names = lines[1].result.tools.map((t) => t.name);
  assert.deepEqual(names, [
    "dshfind_search",
    "dshfind_inspect",
    "dshfind_compare",
    "dshfind_alternatives",
    "dshfind_trending",
  ]);
});

test("dshfind_search 读取 /v1/plugins 的 data 字段；分类说明与站点分类一致", async () => {
  const server = createServer((req, res) => {
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ data: [{ full_name: "a/b", stars: 5, score: 80, description: "demo" }], echo: req.url }));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const child = spawn(process.execPath, ["packages/dshfind-mcp/bin/dshfind-mcp.mjs"], {
    env: { ...process.env, DSHFIND_API_BASE: `http://127.0.0.1:${server.address().port}` },
  });
  try {
    child.stdin.end(
      [
        JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
        JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "dshfind_search", arguments: { query: "x" } } }),
      ].join("\n") + "\n",
    );
    let out = "";
    for await (const chunk of child.stdout) out += chunk;
    const byId = Object.fromEntries(out.trim().split("\n").map((l) => JSON.parse(l)).map((m) => [m.id, m.result]));
    assert.match(byId[2].content[0].text, /\*\*a\/b\*\* \(★ 5, score 80\/100\)/);
    const category = byId[1].tools[0].inputSchema.properties.category.description;
    assert.ok(category.includes(`(${CATEGORIES.join(", ")})`), category);
  } finally {
    child.kill();
    server.close();
  }
});
