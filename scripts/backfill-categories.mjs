#!/usr/bin/env node
/**
 * 按最新分类规则（scripts/lib/categories.mjs）批量回填 D1 中尚未分类的插件。
 * 只更新 (category IS NULL OR category = '') AND category_manual = 0 的行，绝不覆盖人工或已有分类。
 *
 * 用法：
 *   pnpm exec node scripts/backfill-categories.mjs [--dry-run]
 *   CLOUDFLARE_ACCOUNT_ID=... node scripts/backfill-categories.mjs --wrangler --sql-out /tmp/backfill-cat.sql
 */
import { writeFileSync } from "node:fs";

import { classifyPlugin } from "./lib/categories.mjs";
import { openDb } from "./lib/db.mjs";
import { openWranglerDb } from "./lib/wrangler-db.mjs";

const argv = process.argv.slice(2);
const dryRun = argv.includes("--dry-run");
const sqlOutIdx = argv.indexOf("--sql-out");
const sqlOut = sqlOutIdx >= 0 ? argv[sqlOutIdx + 1] : null;
const client = argv.includes("--wrangler") ? openWranglerDb() : openDb();

const { rows } = await client.execute(
  `SELECT full_name, name, description, tags
     FROM plugins
    WHERE is_present = 1 AND is_offtopic = 0 AND is_risky = 0
      AND (category IS NULL OR category = '')
      AND COALESCE(category_manual, 0) = 0`,
);

const updates = [];
const byCat = {};
for (const r of rows) {
  let tags = [];
  try {
    tags = r.tags ? JSON.parse(String(r.tags)) : [];
  } catch {
    tags = [];
  }
  const cat = classifyPlugin({
    name: String(r.name ?? ""),
    description: String(r.description ?? ""),
    tags: Array.isArray(tags) ? tags : [],
  });
  if (!cat) continue;
  byCat[cat] = (byCat[cat] ?? 0) + 1;
  updates.push({ cat, fullName: String(r.full_name) });
}

console.log(`扫描未分类插件 ${rows.length} 条，命中新规则 ${updates.length} 条：`, byCat);

const sqlStr = (s) => `'${s.replace(/'/g, "''")}'`;

if (sqlOut) {
  // 按分类聚合为 IN (...) 批量 UPDATE，每批 100 条，大幅减少 D1 语句数
  const grouped = new Map();
  for (const u of updates) {
    const list = grouped.get(u.cat) ?? [];
    list.push(u.fullName);
    grouped.set(u.cat, list);
  }
  const stmts = [];
  for (const [cat, names] of grouped) {
    for (let i = 0; i < names.length; i += 100) {
      const slice = names.slice(i, i + 100).map(sqlStr).join(",");
      stmts.push(
        `UPDATE plugins SET category = ${sqlStr(cat)} WHERE (category IS NULL OR category = '') AND COALESCE(category_manual, 0) = 0 AND full_name IN (${slice});`,
      );
    }
  }
  writeFileSync(sqlOut, stmts.join("\n") + "\n");
  console.log(`已写出 ${stmts.length} 条批量 UPDATE 到 ${sqlOut}`);
} else if (dryRun) {
  console.log("--dry-run，未写库。");
} else if (updates.length > 0) {
  const BATCH = 200;
  for (let i = 0; i < updates.length; i += BATCH) {
    const stmts = updates.slice(i, i + BATCH).map((u) => ({
      sql: `UPDATE plugins SET category = ? WHERE full_name = ? AND (category IS NULL OR category = '') AND COALESCE(category_manual, 0) = 0`,
      args: [u.cat, u.fullName],
    }));
    await client.batch(stmts, "write");
  }
  console.log("分类回填完成。");
}
