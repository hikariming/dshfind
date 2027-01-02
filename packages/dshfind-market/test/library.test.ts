import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { grouped, makeBackup, readBackup, updateTarget } from "../src/client/library.ts";
// @ts-expect-error 宿主侧是纯 JS
import { find, parsePicks, recall, terms } from "../src/find.js";
// @ts-expect-error 宿主侧是纯 JS
import { openState } from "../src/state.js";

const v = (version: string, extra = {}) => ({ version, tags: [], prerelease: version.includes("-"), bundle: true, ...extra });
test("更新目标：跳过不兼容、弃用和预发布", () => {
  assert.equal(updateTarget("1.0.0", [v("2.0.0", { incompatible: {} }), v("1.3.0-rc.1"), v("1.2.0", { deprecated: "x" }), v("1.1.0")]), "1.1.0");
  assert.equal(updateTarget("1.3.0-rc.1", [v("1.3.0-rc.2")]), "1.3.0-rc.2");
  assert.equal(updateTarget("1.0.0", []), undefined);
});
test("备份：本地和 Git 来源只记名字，坏文件被拒绝", () => {
  const b = (name: string, source?: string) => ({ name, version: "1.0.0", official: false, installed: true, enabled: true, source });
  const state = { favorites: [], notes: {}, groups: {} };
  const backup = makeBackup([b("a", "a@^1.0.0"), b("local", "file:/Users/me/x"), b("g", "github:o/r"), b("dshfind-market")], state, "0.4.0", new Date(0));
  assert.deepEqual(backup.plugins.map((p) => p.name), ["a"]);
  assert.deepEqual(backup.manual, ["local", "g"]);
  assert.ok(!JSON.stringify(backup).includes("/Users/me"));
  assert.equal(readBackup(JSON.stringify(backup)).plugins.length, 1);
  for (const bad of ["{}", JSON.stringify({ ...backup, plugins: [{ name: "a@file:/etc", version: "1.0.0" }] }), JSON.stringify({ ...backup, plugins: [{ name: "a", version: "git+ssh://x" }] })]) assert.throws(() => readBackup(bad));
  assert.deepEqual(grouped([b("a"), b("z")], { z: "工作" }).map(([g]) => g), ["工作", ""]);
});
test("本机数据：并发修改都保留，坏文件不会被覆盖", async () => {
  const file = join(await mkdtemp(join(tmpdir(), "dshf-")), "s", "state.json");
  const state = openState(file);
  await Promise.all([state.update({ kind: "favorite", name: "a", on: true }), state.update({ kind: "favorite", name: "b", on: true }), state.update({ kind: "note", name: "a", text: "为了通知" })]);
  assert.deepEqual(await state.read(), { favorites: ["b", "a"], notes: { a: "为了通知" }, groups: {}, remind: true });
  await state.update({ kind: "merge", state: { favorites: ["c", "../x"], notes: { a: "旧" } } });
  assert.deepEqual((await state.read()).favorites, ["b", "a", "c"]);
  assert.equal((await state.read()).notes.a, "为了通知");
  await assert.rejects(state.update({ kind: "favorite", name: "__proto__", on: true }));
  await writeFile(file, "{broken");
  await assert.rejects(state.update({ kind: "favorite", name: "d", on: true }));
  assert.equal(await readFile(file, "utf8"), "{broken");
});
const catalog = [
  { name: "dsh-notify", title: "Notify", description: "Desktop notification when a task finishes" }, { name: "dsh-theme", description: "漂亮的主题" }, { name: "dsh-sql", description: "database client" },
];
test("AI 找：中文需求能召回英文插件，模型只能选候选", async () => {
  assert.equal(recall(catalog, terms("任务完成时发通知的插件"))[0].name, "dsh-notify");
  assert.deepEqual(parsePicks('```json\n{"picks":[{"id":"p1","why":"好"},{"id":"p9"},{"id":"p1"}]}\n```', catalog), [{ name: "dsh-notify", title: "Notify", why: "好" }]);
  let prompt = "";
  const llm = { async *stream(o: { messages: { content: { text: string }[] }[] }) { prompt = o.messages[0].content[0].text; yield { type: "text-delta", text: '{"picks":[{"id":"p1","why":"ok"}]}' }; yield { type: "finish", reason: { kind: "stop" } }; } };
  const selection = { provider: "p", model: "m" };
  const picks = await find({ llm, selection }, { request: "通知", installed: ["dsh-sql"], zh: true }, undefined, async () => catalog);
  assert.equal(picks[0].name, "dsh-notify");
  assert.ok(!prompt.includes("dsh-sql"), "搜索不把已装插件告诉模型");
  await assert.rejects(find({ selection }, { request: "x" }, undefined, async () => catalog), { code: "no-model" });
  const broken = { async *stream() { yield { type: "finish", reason: { kind: "error", failure: { code: "MISSING_CREDENTIAL" } } }; } };
  await assert.rejects(find({ llm: broken, selection }, { request: "通知" }, undefined, async () => catalog), { code: "no-model" });
});
