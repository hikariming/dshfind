import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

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
