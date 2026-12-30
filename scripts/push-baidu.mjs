#!/usr/bin/env node
/**
 * 百度搜索资源平台主动推送脚本 —— 把 /zh/ 核心插件页与专题页每日推送给百度。
 *
 * 用法：
 *   BAIDU_PUSH_TOKEN=xxx node scripts/push-baidu.mjs [--dry-run] [--limit=500]
 *
 * 未配置 BAIDU_PUSH_TOKEN 时友好提示并退出 0，不阻断 CI 主同步流程。
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { isOffTopicForGuides } from "../src/lib/best-matchers.ts";
import { isPolicyExcluded } from "../src/lib/plugin-indexing.ts";
import { hasCuratedIntro } from "../src/lib/plugin-seo-curated.ts";
import { unpackPlugin } from "./lib/plugin-snapshot.mjs";

const SITE_URL = "https://dshfind.com";
const token = (process.env.BAIDU_PUSH_TOKEN ?? "").trim();
const argv = process.argv.slice(2);
const dryRun = argv.includes("--dry-run");
const optNum = (name, fallback) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? Number(hit.slice(name.length + 3)) : fallback;
};
const limit = Math.min(2000, Math.max(1, optNum("limit", 500)));

if (!token && !dryRun) {
  console.log("ℹ️ 未配置 BAIDU_PUSH_TOKEN，跳过百度主动推送（在 GitHub Secrets 配置后自动生效）。");
  process.exit(0);
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const rawSnapshot = JSON.parse(readFileSync(resolve(root, "src/lib/plugins-real.json"), "utf8"));
const rawPlugins = rawSnapshot.plugins.map(unpackPlugin);
const { editorial } = JSON.parse(readFileSync(resolve(root, "src/lib/plugin-i18n.json"), "utf8"));
/** 该语言有本站介绍才进索引（与 plugin-indexing.ts 的 isIndexablePluginPage 同口径），noindex 的页面不推 */
const hasIntro = (fullName, l) => Boolean(editorial[fullName]?.intro?.[l]) || hasCuratedIntro(fullName, l);

const urls = new Set([
  `${SITE_URL}/zh`,
  `${SITE_URL}/zh/plugins`,
  `${SITE_URL}/zh/trending`,
  `${SITE_URL}/zh/best`,
  `${SITE_URL}/zh/stats`,
  `${SITE_URL}/zh/learn/cordis`,
]);

const ranked = rawPlugins
  .filter((p) => !p.isRisky && !isPolicyExcluded(p.fullName) && !isOffTopicForGuides(p) && (p.isFeatured || p.isOfficial || Number(p.stars ?? 0) >= 10))
  .sort((a, b) => Number(b.starGrowth ?? 0) - Number(a.starGrowth ?? 0) || Number(b.stars ?? 0) - Number(a.stars ?? 0));

for (const p of ranked) {
  if (urls.size >= limit) break;
  if (p.fullName && hasIntro(p.fullName, "zh")) urls.add(`${SITE_URL}/zh/plugins/${p.fullName}`);
}

const list = [...urls].slice(0, limit);
console.log(`百度主动推送准备提交 ${list.length} 条 /zh/ URL（dryRun=${dryRun}）`);

if (dryRun) {
  console.log("示例前 10 条：\n  " + list.slice(0, 10).join("\n  "));
  process.exit(0);
}

const endpoint = `http://data.zz.baidu.com/urls?site=${encodeURIComponent(SITE_URL)}&token=${encodeURIComponent(token)}`;
const res = await fetch(endpoint, {
  method: "POST",
  headers: { "Content-Type": "text/plain" },
  body: list.join("\n"),
});
const text = await res.text().catch(() => "");
if (res.ok) {
  console.log(`✅ 百度主动推送成功：${text.slice(0, 300)}`);
} else {
  console.error(`⚠️ 百度主动推送失败 HTTP ${res.status}: ${text.slice(0, 300)}`);
  process.exit(1);
}
