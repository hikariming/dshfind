import { outcomeOf } from "../src/client/install.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { recommender, search, type Plugin } from "../src/client/catalog.ts";
import { checkup, type Bundle } from "../src/client/checkup.ts";
import { bestVersion, judge } from "../src/client/compat.ts";

const plugin = (name: string, description: string, dsh?: string, stars = 0, category = "memory"): Plugin => ({
  name, description, repository: { url: `https://github.com/a/${name}` }, metadata: { category, sortKeys: { stars } },
  versions: [{ version: "1.0.0", publishTimestamp: 1, ...(dsh ? { engines: { dsh } } : {}) }],
});

test("engines.dsh 优先于 peer；都没有则未知", () => {
  assert.equal(judge({ version: "1.0.0", engines: { dsh: ">=0.4.0-rc.1" }, peerDependencies: { "@deepseek-ai/dsh-x": "^0.1.0" } }, "0.4.0-rc.2"), "ok");
  assert.equal(judge({ version: "1.0.0", peerDependencies: { "@deepseek-ai/dsh-x": "^0.3.0" } }, "0.4.0-rc.2"), "incompatible");
  assert.equal(judge({ version: "1.0.0", engines: { node: ">=22" }, peerDependencies: { react: "*" } }, "0.4.0-rc.2"), "unknown");
  assert.equal(judge({ version: "1.0.0", engines: { dsh: "workspace:*" } }, "0.4.0-rc.2"), "incompatible");
});

test("选兼容版本：稳定版优先，跳过弃用版", () => {
  const engines = { dsh: "^0.3.0-rc.1" };
  const versions = [
    { version: "3.0.0", engines: { dsh: "^0.4.0-rc.1" } }, { version: "2.2.0", engines, deprecated: "bad" },
    { version: "2.1.0-beta.1", engines }, { version: "2.0.0", engines }, { version: "1.0.0" },
  ];
  assert.equal(bestVersion(versions, "0.3.0-rc.5"), "2.0.0");
  assert.equal(bestVersion(versions, "0.5.0"), undefined);
});

test("搜索：名称命中排在描述命中前，可隐藏不兼容", () => {
  const list = [plugin("a", "long memory store", "^0.3.0", 900), plugin("memory-kit", "x", "^0.4.0-rc.1", 1)];
  const query = { text: "memory", category: "", sort: "recommended" as const, compatibleOnly: false };
  assert.deepEqual(search(list, query, "0.4.0-rc.2").map((p) => p.name), ["memory-kit", "a"]);
  assert.deepEqual(search(list, { ...query, compatibleOnly: true }, "0.4.0-rc.2").map((p) => p.name), ["memory-kit"]);
});

test("替代品只推荐同类、兼容、确实相似的插件", () => {
  const filler = Array.from({ length: 40 }, (_, i) => plugin(`filler${i}`, `unrelated topic${i}`, ">=0.4.0-rc.1"));
  const target = plugin("old", "session recall with vector embeddings", "^0.3.0");
  const list = [target, plugin("good", "vector embeddings for session recall", ">=0.4.0-rc.1"),
    plugin("stale", "vector embeddings for session recall", "^0.3.0", 999), plugin("silent", "vector embeddings session recall"), ...filler];
  assert.deepEqual(recommender(list)(target, "0.4.0-rc.2").map((a) => a.plugin.name), ["good"]);
});

test("体检：四种结论，且目录外与本地包不联网", async () => {
  const asked: string[] = [];
  const listed = ["fine", "stale", "dead", "silent", "linked"].map((n) => plugin(n, n));
  const bundle = (name: string, extra: Partial<Bundle> = {}): Bundle => ({ name, version: "1.0.0", official: false, installed: true, ...extra });
  const old = { version: "1.0.0", engines: { dsh: "^0.3.0" } };
  const data: Record<string, object[]> = {
    fine: [{ version: "1.0.0", engines: { dsh: ">=0.3.0" } }], stale: [old, { version: "1.1.0", engines: { dsh: ">=0.4.0-rc.1" } }],
    dead: [old], silent: [{ version: "1.0.0" }],
  };
  const results = await checkup(
    [...Object.keys(data).map((n) => bundle(n)), bundle("@company/secret"), bundle("linked", { source: "link:/tmp/x" }), bundle("official", { official: true })],
    listed, "0.4.0-rc.2", async (name) => { asked.push(name); return data[name] as never; },
  );
  const got = Object.fromEntries(results.map((r) => [r.name, r.to ?? r.reason ?? r.status]));
  assert.deepEqual(got, { dead: "breaks", stale: "1.1.0", "@company/secret": "unlisted", linked: "local", silent: "undeclared", fine: "ok" });
  assert.deepEqual(asked.sort(), ["dead", "fine", "silent", "stale"]);
});

test("安装结果：断线不算失败，待批准脚本要列出来", () => {
  assert.deepEqual(outcomeOf({ ok: false }), { kind: "unconfirmed" });
  assert.deepEqual(outcomeOf({ ok: true, value: { application: "applied" } }), { kind: "applied" });
  assert.deepEqual(outcomeOf({ ok: true, value: { application: "restart-required" } }), { kind: "restart" });
  assert.deepEqual(outcomeOf({ ok: true, value: { application: "overridden" } }), { kind: "inactive" });
  assert.deepEqual(outcomeOf({ ok: true, value: { application: "failed", pendingBuilds: ["a@1"], error: { code: "operation-error" } } }), { kind: "builds", names: ["a@1"] });
  assert.deepEqual(outcomeOf({ ok: true, value: { application: "failed", error: { code: "not-bundle" } } }), { kind: "failed", reason: "not-bundle" });
});
