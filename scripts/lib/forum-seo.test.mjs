import assert from "node:assert/strict";
import test from "node:test";

import { countExternalCommercialLinks, isIndexableThread, isSuspectedSpamThread } from "./forum-seo.mjs";

test("counts only non-ecosystem external links as commercial links", () => {
  const md = `
    See https://github.com/deepseek-ai/deepseek-harness and https://dshfind.com/zh/plugins
    and https://www.npmjs.com/package/dsh-foo plus https://spam-site.online/calc
    and https://another.org/guide.
  `;
  assert.equal(countExternalCommercialLinks(md), 2);
});

test("blocks known parasite SEO spam threads and off-topic link farms", () => {
  assert.equal(
    isIndexableThread({
      plugin_full_name: null,
      board: "general",
      title: "Browser Architecture & Practical Guide: FeeStitch (Etsy Fee Calculator for Order Profit)",
      body_md: "Check https://feestitch.online for details.",
    }),
    false,
  );
  assert.equal(
    isSuspectedSpamThread({
      title: "Best Free Wedding Invitations Online 2026",
      text: "Visit https://a.com https://b.com https://c.com for templates.",
      board: "general",
    }),
    true,
  );
  assert.equal(
    isIndexableThread({
      plugin_full_name: "owner/repo",
      board: "plugin",
      title: "owner/repo",
      body_md: "",
    }),
    false,
  );
});

test("allows legitimate DSH community threads", () => {
  const realThreads = [
    {
      title: "注重原生APP体验的DSH远程控制插件：dsh-zen-remote",
      body_md: "分享一个自己写的插件 https://github.com/KyoMio/dsh-zen-remote",
    },
    {
      title: "请问有把DSH 思考内容全部导出的插件吗？",
      body_md: "想把思考过程导出成 Markdown",
    },
    {
      title: "为何如何冷清，社区还要继续努力啊",
      body_md: "希望插件越来越多",
    },
    {
      title: "把 DSH 完整运行时塞进 Android：paopaocat-mobile 的打包与适配笔记（0.14/188MB）",
      body_md: "详情见 https://github.com/zmm863-commits/paopaocat-mobile",
    },
  ];
  for (const t of realThreads) {
    assert.equal(
      isIndexableThread({ plugin_full_name: null, board: "general", ...t }),
      true,
      t.title,
    );
  }
});
