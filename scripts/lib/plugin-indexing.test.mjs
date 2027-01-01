import assert from "node:assert/strict";
import { test } from "node:test";

import { isIndexablePlugin, isIndexablePluginPage, violatesPublisherPolicy } from "../../src/lib/plugin-indexing.ts";
import { excerptHtml } from "../../src/lib/readme-excerpt.ts";

const p = (over = {}) => ({
  fullName: "a/dsh-x", name: "dsh-x", description: "", tags: [], isRisky: false, isFeatured: false,
  isOfficial: false, stars: 5000, hasIntro: false, downloads: 0, ...over,
});

test("详情页：star 再高，该语言没有本站介绍也不收录", () => {
  assert.equal(isIndexablePlugin(p()), true);
  assert.equal(isIndexablePluginPage(p(), false), false);
  assert.equal(isIndexablePluginPage(p(), true), true);
  assert.equal(isIndexablePluginPage(p({ isRisky: true }), true), false);
});

test("越狱 / NSFW 类不收录，防御类不误伤", () => {
  assert.ok(violatesPublisherPolicy(p({ name: "dsh-purge-new-fork" })));
  assert.ok(violatesPublisherPolicy(p({ description: "一键破甲" })));
  assert.ok(violatesPublisherPolicy(p({ tags: ["nsfw"] })));
  assert.ok(!violatesPublisherPolicy(p({ fullName: "Zenoyxm/dsh-purge-del", name: "dsh-purge-del" })));
  assert.ok(!violatesPublisherPolicy(p({ description: "jailbreak detection and defense" })));
  assert.ok(!violatesPublisherPolicy(p({ fullName: "deepseek-ai/deepseek-harness", name: "deepseek-harness" })));
});

test("README 节选：短文原样返回", () => {
  assert.deepEqual(excerptHtml("<p>hi</p>", 100), { html: "<p>hi</p>", truncated: false });
});

test("README 节选：在块边界截断并补齐外层标签", () => {
  const r = excerptHtml('<div align="center"><p>aaaaaaaaaa</p><img src="x" alt="a>b"><p>bbb</p></div><p>c</p>', 5);
  assert.deepEqual(r, { html: '<div align="center"><p>aaaaaaaaaa</p></div>', truncated: true });
});

test("README 节选：超长单段截在文字中间，不切开实体", () => {
  const r = excerptHtml(`<p><b>${"a".repeat(8)}&#x3C;${"z".repeat(50)}</b></p>`, 5);
  assert.deepEqual(r, { html: "<p><b>aaaaaaaa…</b></p>", truncated: true });
});
