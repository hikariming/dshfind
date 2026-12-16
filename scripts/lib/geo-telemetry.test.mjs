import assert from "node:assert/strict";
import test from "node:test";

import { classifyTrafficSource } from "./geo-telemetry.mjs";

test("detects AI search and training crawlers", () => {
  assert.deepEqual(classifyTrafficSource("Mozilla/5.0 (compatible; OAI-SearchBot/1.0)", ""), {
    kind: "ai_bot",
    source: "oai-searchbot",
  });
  assert.deepEqual(classifyTrafficSource("Mozilla/5.0 (compatible; Bytespider)", ""), {
    kind: "ai_bot",
    source: "bytespider",
  });
  assert.deepEqual(classifyTrafficSource("PerplexityBot/1.0", ""), {
    kind: "ai_bot",
    source: "perplexitybot",
  });
});

test("detects traditional search engine crawlers", () => {
  assert.deepEqual(classifyTrafficSource("Mozilla/5.0 (compatible; Googlebot/2.1)", ""), {
    kind: "se_bot",
    source: "googlebot",
  });
  assert.deepEqual(classifyTrafficSource("Mozilla/5.0 (compatible; Baiduspider/2.0)", ""), {
    kind: "se_bot",
    source: "baiduspider",
  });
});

test("detects human AI referrals and organic search referrals", () => {
  const chrome = "Mozilla/5.0 Chrome/130.0.0.0 Safari/537.36";
  assert.deepEqual(classifyTrafficSource(chrome, "https://chatgpt.com/"), {
    kind: "ai_ref",
    source: "chatgpt",
  });
  assert.deepEqual(classifyTrafficSource(chrome, "https://chat.deepseek.com/a/chat/s/123"), {
    kind: "ai_ref",
    source: "deepseek",
  });
  assert.deepEqual(classifyTrafficSource(chrome, "https://www.doubao.com/chat/1"), {
    kind: "ai_ref",
    source: "doubao",
  });
  assert.deepEqual(classifyTrafficSource(chrome, "https://www.google.co.jp/"), {
    kind: "se_ref",
    source: "google",
  });
  assert.deepEqual(classifyTrafficSource(chrome, "https://www.baidu.com/link?url=abc"), {
    kind: "se_ref",
    source: "baidu",
  });
});

test("ignores direct traffic and internal navigation", () => {
  const chrome = "Mozilla/5.0 Chrome/130.0.0.0 Safari/537.36";
  assert.equal(classifyTrafficSource(chrome, ""), null);
  assert.equal(classifyTrafficSource(chrome, "https://dshfind.com/zh/plugins"), null);
  assert.equal(classifyTrafficSource(chrome, "https://github.com/deepseek-ai/deepseek-harness"), null);
});
