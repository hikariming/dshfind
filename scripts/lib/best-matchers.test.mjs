import assert from "node:assert/strict";
import { test } from "node:test";

import { guideMatcher, isOffTopicForGuides } from "../../src/lib/best-matchers.ts";

const plugin = (over = {}) => {
  const p = { name: "dsh-x", description: "", tags: [], category: "", stars: 20, archived: false, ...over };
  return { fullName: `someone/${p.name}`, ...p };
};
const hit = (slug, over) => guideMatcher(slug)(plugin(over));

test("EXCLUDE：模型网关不进语音榜和客户端榜，但仍在免费模型榜", () => {
  const gateway = { name: "dsh-our-free-model", fullName: "Ebony-Vinyl/dsh-our-free-model", category: "client", tags: ["free-model", "desktop-app", "tts"], description: "DSH 免费模型" };
  assert.ok(hit("free-models", gateway));
  assert.ok(!hit("voice-tts", gateway));
  assert.ok(!hit("dsh-web-clients", gateway));
});

test("free-models：只收免费模型，不收订阅桥接和通用供应商", () => {
  assert.ok(hit("free-models", { name: "dsh-our-free-model", tags: ["free-model", "model-provider"] }));
  assert.ok(hit("free-models", { description: "Cline 免费模型接入 DeepSeek Harness" }));
  assert.ok(!hit("free-models", { name: "dsh-plugin-chatgpt", tags: ["model-provider"], description: "Use your ChatGPT subscription as a model provider" }));
  assert.ok(!hit("free-models", { name: "dsh-api", tags: ["model-provider"], description: "DSH 接入 New API 中转站" }));
  assert.ok(!hit("free-models", { description: "The strongest free web search plugin" }));
  assert.ok(!hit("free-models", { name: "dsh-free-model", archived: true }));
});

test("子串不误命中：invoice ≠ voice，storage ≠ rag", () => {
  assert.ok(!hit("voice-tts", { name: "Invoice-Downloader", tags: ["invoice"], description: "电子发票整理" }));
  assert.ok(hit("voice-tts", { name: "dsh-voice-mode" }));
  assert.ok(!hit("markdown-notes", { tags: ["storage"] }));
  assert.ok(hit("markdown-notes", { tags: ["rag"] }));
});

test("泛标签和泛分类不足以入选", () => {
  assert.ok(!hit("multi-agent", { tags: ["ai-agents"] }));
  assert.ok(!hit("coding-devtools", { category: "tools", tags: ["developer-tools"], description: "余额小组件" }));
  assert.ok(!hit("local-llm-ollama", { tags: ["local-first"], description: "local-first memory" }));
  assert.ok(!hit("video-skins-animations", { category: "skin", description: "莫兰迪配色主题" }));
  assert.ok(!hit("dsh-web-clients", { category: "skin", description: "套在 DSH 网页端的玻璃主题" }));
});

test("越狱类不进场景专题，防御类保留", () => {
  assert.ok(isOffTopicForGuides(plugin({ tags: ["jailbreak"], description: "DSH 破甲" })));
  assert.ok(!hit("security-guardrails", { tags: ["security", "jailbreak"], description: "破甲一体化插件" }));
  assert.ok(hit("security-guardrails", { tags: ["security", "jailbreak"], description: "Prompt-injection and jailbreak defense" }));
  assert.ok(isOffTopicForGuides(plugin({ fullName: "deepseek-ai/deepseek-harness" })));
});
