#!/usr/bin/env node
/**
 * IndexNow 自动推送脚本 —— 把核心更新页面即时通知 Bing / Yandex / Naver / Seznam 等搜索引擎。
 *
 * 用法：
 *   node scripts/push-indexnow.mjs [--dry-run] [--limit=2000] [--since-hours=48]
 *
 * Key 验证文件位于 apps/web/public/<INDEXNOW_KEY>.txt，必须已部署到 https://dshfind.com/<INDEXNOW_KEY>.txt。
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { isOffTopicForGuides } from "../src/lib/best-matchers.ts";
import { isPolicyExcluded } from "../src/lib/plugin-indexing.ts";
import { hasCuratedIntro } from "../src/lib/plugin-seo-curated.ts";
import { unpackPlugin } from "./lib/plugin-snapshot.mjs";

const HOST = "dshfind.com";
const SITE_URL = `https://${HOST}`;
const INDEXNOW_KEY = "dshfind9a7c3e1b5f2d8a4c6e0b3f9a";
const KEY_LOCATION = `${SITE_URL}/${INDEXNOW_KEY}.txt`;
const ENDPOINT = "https://api.indexnow.org/indexnow";
const LOCALES = ["zh", "en", "ja", "ko", "es", "de", "pt", "fr", "ru"];

const argv = process.argv.slice(2);
const dryRun = argv.includes("--dry-run");
const optNum = (name, fallback) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? Number(hit.slice(name.length + 3)) : fallback;
};
const limit = Math.min(10_000, Math.max(1, optNum("limit", 2000)));
const sinceHours = optNum("since-hours", 0); // 0 表示不限时间，按星标与活跃度取 Top

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const rawSnapshot = JSON.parse(readFileSync(resolve(root, "src/lib/plugins-real.json"), "utf8"));
const rawPlugins = rawSnapshot.plugins.map(unpackPlugin);
const { editorial } = JSON.parse(readFileSync(resolve(root, "src/lib/plugin-i18n.json"), "utf8"));
/** 该语言有本站介绍才进索引（与 plugin-indexing.ts 的 isIndexablePluginPage 同口径），noindex 的页面不推 */
const hasIntro = (fullName, l) => Boolean(editorial[fullName]?.intro?.[l]) || hasCuratedIntro(fullName, l);

// 从静态快照中挑出高价值核心插件（星标 >= 10 或官方/精选，且非风险）
const cutoffMs = sinceHours > 0 ? Date.now() - sinceHours * 3_600_000 : 0;
const corePlugins = rawPlugins
  .filter((p) => {
    const stars = Number(p.stars ?? 0);
    const featured = Boolean(p.isFeatured || p.isOfficial);
    if (p.isRisky || isPolicyExcluded(p.fullName) || isOffTopicForGuides(p)) return false;
    if (!featured && stars < 10) return false;
    if (cutoffMs > 0) {
      const pushed = Date.parse(p.pushedAt || "");
      return Number.isFinite(pushed) && pushed >= cutoffMs;
    }
    return true;
  })
  .sort((a, b) => Number(b.starGrowth ?? 0) - Number(a.starGrowth ?? 0) || Number(b.stars ?? 0) - Number(a.stars ?? 0));

const urls = new Set();

// 1. 全站核心聚合页（9 语）
for (const l of LOCALES) {
  urls.add(`${SITE_URL}/${l}`);
  urls.add(`${SITE_URL}/${l}/plugins`);
  urls.add(`${SITE_URL}/${l}/trending`);
  urls.add(`${SITE_URL}/${l}/best`);
  urls.add(`${SITE_URL}/${l}/stats`);
}

// 2. 核心与最新飙升插件详情页（优先推 en/zh/ja/ko/es/de/pt/fr/ru）
for (const p of corePlugins) {
  if (urls.size >= limit) break;
  const fullName = p.fullName;
  if (!fullName) continue;
  for (const l of LOCALES) {
    if (urls.size >= limit) break;
    if (!hasIntro(fullName, l)) continue;
    urls.add(`${SITE_URL}/${l}/plugins/${fullName}`);
  }
}

const urlList = [...urls].slice(0, limit);
console.log(`IndexNow 准备推送 ${urlList.length} 条 URL（host=${HOST}, dryRun=${dryRun}）`);

if (dryRun) {
  console.log("示例前 10 条：\n  " + urlList.slice(0, 10).join("\n  "));
  process.exit(0);
}

const res = await fetch(ENDPOINT, {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: HOST,
    key: INDEXNOW_KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  }),
});

const body = await res.text().catch(() => "");
if (res.ok || res.status === 202) {
  console.log(`✅ IndexNow 推送成功：HTTP ${res.status}（${urlList.length} 条）`);
} else {
  console.error(`⚠️ IndexNow 返回 HTTP ${res.status}: ${body.slice(0, 300)}`);
  process.exit(1);
}
