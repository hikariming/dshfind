import assert from "node:assert/strict";
import test from "node:test";

import { packPlugin, pluginDefaults, serializeSnapshot, unpackPlugin } from "./plugin-snapshot.mjs";

const full = {
  ...pluginDefaults("acme/widget"),
  description: "A widget",
  tags: ["dsh-plugin"],
  language: "TypeScript",
  stars: 42,
  pushedAt: "2026-12-01T00:00:00Z",
  isFeatured: true,
  featuredBoost: false,
  downloads: { channel: "npm", total: 100 },
};

test("默认值字段不落盘，读回后完整还原", () => {
  const row = packPlugin(full);
  assert.deepEqual(Object.keys(row), ["fullName", "description", "tags", "language", "stars", "pushedAt", "isFeatured", "featuredBoost", "downloads"]);
  assert.deepEqual(unpackPlugin(row), full);
});

test("name / owner / url 与 fullName 推出的不一致时照实保留", () => {
  const odd = { ...pluginDefaults("acme/widget"), name: "Widget", url: "https://example.com/widget" };
  const row = packPlugin(odd);
  assert.equal(row.name, "Widget");
  assert.equal(row.url, "https://example.com/widget");
  assert.equal("owner" in row, false);
  assert.deepEqual(unpackPlugin(row), odd);
});

test("空的可选字段不写，全默认的插件只剩 fullName", () => {
  assert.deepEqual(packPlugin({ ...pluginDefaults("a/b"), downloads: null, featuredBoost: undefined }), { fullName: "a/b" });
});

test("读回对象的键序固定：默认字段在前，可选字段在后", () => {
  assert.deepEqual(Object.keys(unpackPlugin(packPlugin(full))).slice(-2), ["featuredBoost", "downloads"]);
  assert.equal(Object.keys(unpackPlugin({ fullName: "a/b" }))[0], "name");
});

test("整份快照是合法 JSON，一行一个插件", () => {
  const text = serializeSnapshot({ languages: ["TypeScript"], authorCount: 2, plugins: [full, pluginDefaults("a/b")] });
  const parsed = JSON.parse(text);
  assert.deepEqual(parsed.languages, ["TypeScript"]);
  assert.equal(parsed.authorCount, 2);
  assert.deepEqual(parsed.plugins.map(unpackPlugin), [full, pluginDefaults("a/b")]);
  assert.equal(text.split("\n").length, 5);
});
