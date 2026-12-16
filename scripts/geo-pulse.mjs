#!/usr/bin/env node
/**
 * SEO & GEO 周度健康脉冲监测脚本（只读，复用本地 Wrangler OAuth）。
 * 对比最近 7 天 vs 之前 7 天的搜索引擎抓取量、边缘缓存命中率、404/5xx 与重点国家请求变化。
 *
 * 用法：node scripts/geo-pulse.mjs
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ZONE_ID = "2d8a4ba5b07eac14a98ef2f20e9ac1bd";
const cfgPath = path.join(os.homedir(), ".wrangler/config/default.toml");
const toml = fs.readFileSync(cfgPath, "utf8");
const m = toml.match(/oauth_token\s*=\s*"([^"]+)"/);
if (!m) {
  console.error("未在 ~/.wrangler/config/default.toml 找到 oauth_token，请先运行 wrangler login");
  process.exit(1);
}
const TOKEN = m[1];

async function queryRange(since, until) {
  const query = `
    query($zoneTag: string!, $since: Date!, $until: Date!) {
      viewer {
        zones(filter: { zoneTag: $zoneTag }) {
          httpRequests1dGroups(limit: 20, filter: { date_geq: $since, date_leq: $until }, orderBy: [date_ASC]) {
            dimensions { date }
            sum {
              requests
              cachedRequests
              pageViews
              responseStatusMap { edgeResponseStatus requests }
              browserMap { uaBrowserFamily pageViews }
              countryMap { clientCountryName requests }
            }
          }
        }
      }
    }
  `;
  const res = await fetch("https://api.cloudflare.com/client/v4/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { zoneTag: ZONE_ID, since, until } }),
  });
  const json = await res.json();
  if (json.errors?.length) throw new Error(JSON.stringify(json.errors));
  const days = json.data?.viewer?.zones?.[0]?.httpRequests1dGroups ?? [];
  const agg = { requests: 0, cached: 0, pv: 0, s404: 0, s5xx: 0, bots: {}, countries: {} };
  for (const d of days) {
    agg.requests += d.sum.requests;
    agg.cached += d.sum.cachedRequests;
    agg.pv += d.sum.pageViews;
    for (const s of d.sum.responseStatusMap ?? []) {
      if (s.edgeResponseStatus === 404) agg.s404 += s.requests;
      if (s.edgeResponseStatus >= 500 && s.edgeResponseStatus < 600) agg.s5xx += s.requests;
    }
    for (const b of d.sum.browserMap ?? []) {
      if (/Bot$/i.test(b.uaBrowserFamily)) {
        agg.bots[b.uaBrowserFamily] = (agg.bots[b.uaBrowserFamily] ?? 0) + b.pageViews;
      }
    }
    for (const c of d.sum.countryMap ?? []) {
      if (["US", "CN", "JP", "KR", "SG", "DE"].includes(c.clientCountryName)) {
        agg.countries[c.clientCountryName] = (agg.countries[c.clientCountryName] ?? 0) + c.requests;
      }
    }
  }
  return agg;
}

const fmtDate = (ms) => new Date(ms).toISOString().slice(0, 10);
const now = Date.now();
const curSince = fmtDate(now - 7 * 86400_000);
const curUntil = fmtDate(now - 1 * 86400_000);
const prevSince = fmtDate(now - 14 * 86400_000);
const prevUntil = fmtDate(now - 8 * 86400_000);

const [prev, cur] = await Promise.all([queryRange(prevSince, prevUntil), queryRange(curSince, curUntil)]);
const delta = (a, b) => (a === 0 ? "n/a" : `${b >= a ? "+" : ""}${(((b - a) / a) * 100).toFixed(1)}%`);

console.log(`\n=== dshfind.com SEO & GEO 7日对比 (${prevSince}..${prevUntil} → ${curSince}..${curUntil}) ===`);
console.log(`总请求:       ${prev.requests.toLocaleString()} → ${cur.requests.toLocaleString()} (${delta(prev.requests, cur.requests)})`);
console.log(
  `缓存命中率:   ${((prev.cached / Math.max(1, prev.requests)) * 100).toFixed(1)}% → ${((cur.cached / Math.max(1, cur.requests)) * 100).toFixed(1)}%`,
);
console.log(`404 请求:     ${prev.s404.toLocaleString()} → ${cur.s404.toLocaleString()} (${delta(prev.s404, cur.s404)})`);
console.log(`5xx 错误:     ${prev.s5xx.toLocaleString()} → ${cur.s5xx.toLocaleString()} (${delta(prev.s5xx, cur.s5xx)})`);
console.log("\n搜索引擎爬虫 PV:");
const botKeys = new Set([...Object.keys(prev.bots), ...Object.keys(cur.bots)]);
for (const k of [...botKeys].sort()) {
  const a = prev.bots[k] ?? 0;
  const b = cur.bots[k] ?? 0;
  console.log(`  ${k.padEnd(14)} ${String(a).padStart(7)} → ${String(b).padStart(7)} (${delta(a, b)})`);
}
console.log("\n核心市场请求:");
for (const k of ["US", "CN", "JP", "KR", "SG", "DE"]) {
  const a = prev.countries[k] ?? 0;
  const b = cur.countries[k] ?? 0;
  console.log(`  ${k.padEnd(6)} ${String(a).padStart(9)} → ${String(b).padStart(9)} (${delta(a, b)})`);
}
console.log("\n提示：实时观察 AI 爬虫与 AI 引荐点击（ChatGPT/Perplexity/DeepSeek/豆包/Kimi）：");
console.log('  npx wrangler tail dshfind-web --search "geo_seo"');
