import assert from "node:assert/strict";
import { mkdtemp, readFile, stat } from "node:fs/promises";
import http from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { mirror, shotsOf } from "../src/client/media.ts";
import { fromChangelog, fromReleases, plain, versionOf } from "../src/client/notes.ts";
import { isTheme } from "../src/client/theme.ts";
import { prune } from "../src/client/updates.ts";
// @ts-expect-error 宿主侧是纯 JS
import { FILENAME, openCloud } from "../src/cloud.js";

test("截图：去掉徽章、标识、收款码和外站图，相对路径补全", () => {
  const md = `![b](https://img.shields.io/x) ![logo](assets/logo.png) ![](docs/a.png) <img alt="微信交流群" src="docs/q.png"> ![x](https://evil.example/t.png)
![](./docs/a.png) <img src="https://github.com/user-attachments/assets/1-2">`;
  assert.deepEqual(shotsOf(md, "o/logo-tool"), ["https://raw.githubusercontent.com/o/logo-tool/HEAD/docs/a.png", "https://github.com/user-attachments/assets/1-2"]);
  assert.equal(mirror("https://raw.githubusercontent.com/o/r/HEAD/docs/a.png"), "https://cdn.jsdelivr.net/gh/o/r@HEAD/docs/a.png");
  assert.equal(mirror("https://github.com/user-attachments/assets/1"), undefined);
});
test("更新说明：只取区间内、只认自己的标签", () => {
  assert.equal(versionOf("v1.2.3", "p"), "1.2.3");
  assert.equal(versionOf("@s/p@1.2.3-rc.1", "@s/p"), "1.2.3-rc.1");
  assert.equal(versionOf("p-v1.2.3", "@s/p"), "1.2.3");
  assert.equal(versionOf("other@1.2.3", "p"), undefined);
  const r = (tag_name: string) => ({ tag_name, body: `改了 ${tag_name}` });
  assert.deepEqual(fromReleases([r("v1.0.0"), r("v1.1.0"), r("v1.2.0"), r("v1.3.0"), r("x@1.1.5")], "p", "1.0.0", "1.2.0").map((n) => n.version), ["1.2.0", "1.1.0"]);
  assert.deepEqual(fromChangelog("# 更新\n## [1.2.0] - 2026\n- **新**\n### Fixed\n- a\n## v1.1.0\nb\n## 1.0.0\nc", "1.0.0", "1.2.0"), [{ version: "1.2.0", text: "• 新\nFixed\n• a" }, { version: "1.1.0", text: "b" }]);
  assert.equal(plain('<img src=x onerror=1>[a](javascript:1) ![i](u)'), "a");
});
test("主题：管理器和商店不算，更新过的不再提醒", () => {
  const p = (name: string, category: string) => ({ name, metadata: { category }, versions: [] });
  assert.ok(isTheme("dsh-bloom", p("dsh-bloom", "skin")));
  assert.ok(!isTheme("dsh-skin-market", p("dsh-skin-market", "skin")));
  assert.ok(!isTheme("dsh-theme-x", p("dsh-theme-x", "tools")));
  assert.ok(isTheme("my-theme-a", undefined));
  const b = (name: string, version: string) => ({ name, version, official: false, installed: true });
  assert.deepEqual(Object.keys(prune({ a: { from: "1.0.0", to: "2.0.0" }, b: { from: "1.0.0", to: "2.0.0" }, c: { from: "1.0.0", to: "2.0.0" } }, [b("a", "1.0.0"), b("b", "2.0.0")])), ["a"]);
});

const backup = (n: number) => JSON.stringify({ format: "dshfind-market-backup/1", createdAt: "2027-01-01", plugins: Array.from({ length: n }, (_, i) => ({ name: `p${i}`, version: "1.0.0" })) });
const serve = async (handler: (q: http.IncomingMessage, body: string) => [number, string?]) => {
  const server = http.createServer((q, r) => { let b = ""; q.on("data", (d) => b += d).on("end", () => { const [status, body] = handler(q, b); r.writeHead(status, { "content-type": "application/json" }).end(body); }); });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  return { url: `http://127.0.0.1:${(server.address() as { port: number }).port}`, close: () => server.close() };
};
const code = (expected: string) => (error: { code?: string }) => error.code === expected;

test("WebDAV：建文件夹、防覆盖、密码只对原地址有效", async () => {
  const files = new Map<string, string>(); const folders = new Set(["/"]);
  const dav = await serve((q, body) => {
    if (q.headers.authorization !== `Basic ${Buffer.from("me:pw").toString("base64")}`) return [401];
    if (q.method === "MKCOL") { folders.add(q.url!); return [201]; }
    if (q.method === "PUT") { if (!folders.has(q.url!.replace(/[^/]+$/, ""))) return [409]; files.set(q.url!, body); return [201]; }
    return files.has(q.url!) ? [200, files.get(q.url!)] : [404];
  });
  const file = join(await mkdtemp(join(tmpdir(), "dshf-")), "cloud.json");
  const cloud = openCloud({ file });
  const base = { kind: "webdav", url: `${dav.url}/dsh`, username: "me" };
  try {
    await assert.rejects(cloud.run({ ...base, action: "save", secret: "bad", content: backup(3) }), code("auth"));
    await assert.rejects(cloud.run({ ...base, action: "load", secret: "pw" }), code("empty"));
    await cloud.run({ ...base, action: "save", secret: "pw", content: backup(3), remember: true });
    assert.ok(files.has(`/dsh/${FILENAME}`));
    if (process.platform !== "win32") assert.equal((await stat(file)).mode & 0o777, 0o600);
    assert.ok(!JSON.stringify(await cloud.config()).includes("pw"));
    await assert.rejects(cloud.run({ ...base, action: "save", content: backup(1), remember: true }), code("smaller"));
    await assert.rejects(cloud.run({ ...base, url: "https://other.example/", action: "load" }), code("no-secret"));
    await cloud.run({ ...base, action: "save", content: backup(1), remember: true, force: true });
    assert.equal(JSON.parse((await cloud.run({ ...base, action: "load", remember: true })).content).plugins.length, 1);
    await cloud.run({ action: "forget" });
    await assert.rejects(readFile(file), { code: "ENOENT" });
    await assert.rejects(cloud.run({ ...base, url: "file:///etc", action: "load", secret: "x" }), code("bad-url"));
  } finally { dav.close(); }
});
test("Gist：首次新建私密，之后更新同一个", async () => {
  const gists: { id: string; public: boolean; files: Record<string, { content: string }> }[] = [{ id: "old", public: true, files: { "x.txt": { content: "" } } }];
  const api = await serve((q, body) => {
    if (q.headers.authorization !== "Bearer tok") return [401, "{}"];
    if (q.method === "POST") { gists.push({ id: "new", ...JSON.parse(body) }); return [201, "{}"]; }
    const hit = gists.find((g) => q.url === `/gists/${g.id}`);
    if (q.method === "PATCH") { Object.assign(hit!.files, JSON.parse(body).files); return [200, "{}"]; }
    return [200, JSON.stringify(hit ?? gists)];
  });
  const cloud = openCloud({ file: join(await mkdtemp(join(tmpdir(), "dshf-")), "cloud.json"), gistApi: api.url });
  try {
    for (const n of [1, 2]) await cloud.run({ kind: "gist", action: "save", secret: "tok", content: backup(n) });
    assert.equal(gists.length, 2); assert.equal(gists[1].public, false);
    assert.equal(JSON.parse((await cloud.run({ kind: "gist", action: "load", secret: "tok" })).content).plugins.length, 2);
    assert.deepEqual(await cloud.config(), { remembered: false });
  } finally { api.close(); }
});
