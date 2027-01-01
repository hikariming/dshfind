import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

import { compareCatalogOrder, readAllByFullName } from "./paged-read.mjs";

/** 真 SQLite，保证比的是数据库自己的排序口径。 */
function fixture(n) {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("CREATE TABLE plugins (full_name TEXT PRIMARY KEY, stars INT, is_risky INT, is_featured INT, featured_boost INT)");
  const insert = sqlite.prepare("INSERT INTO plugins VALUES (?,?,?,?,?)");
  const prefixes = ["a", "B", "_", "Z", "z", "0", "a-b", "a.b"];
  for (let i = 0; i < n; i++) {
    insert.run(`${prefixes[i % 8]}/r${i}`, (i * 7) % 5, i % 11 === 0 ? 1 : 0, i % 3 === 0 ? 1 : 0, i % 6 === 0 ? 0 : 1);
  }
  let calls = 0;
  return { db: { execute: async (sql) => (calls++, { rows: sqlite.prepare(sql).all() }) }, sqlite, calls: () => calls };
}

test("分页结果排序后与单条 SQL 的 ORDER BY 完全一致", async () => {
  for (const n of [0, 1, 49, 50, 51, 100, 237]) {
    const { db, sqlite, calls } = fixture(n);
    const rows = await readAllByFullName(db, (cursor) => `SELECT * FROM plugins WHERE ${cursor}`, { pageSize: 50 });
    rows.sort(compareCatalogOrder);
    const expected = sqlite
      .prepare("SELECT * FROM plugins ORDER BY is_risky ASC, is_featured * featured_boost DESC, stars DESC, full_name")
      .all();
    assert.deepEqual(rows, expected);
    assert.equal(calls(), Math.floor(n / 50) + 1);
  }
});

test("游标不合法时报错，不拼进 SQL", async () => {
  const db = { execute: async () => ({ rows: [{ full_name: "a/b' OR 1=1" }] }) };
  await assert.rejects(readAllByFullName(db, (c) => `SELECT 1 WHERE ${c}`, { pageSize: 1 }), /不是合法的 full_name/);
});

test("自家插件有推荐标记时排第一；没标记、被降权或有风险时不插队", () => {
  const row = (full_name, stars, is_featured, featured_boost = 1, is_risky = 0) => ({ full_name, stars, is_featured, featured_boost, is_risky });
  const order = (house) => [row("a/big", 9000, 1), row("b/plain", 5000, 0), house].sort(compareCatalogOrder).map((r) => r.full_name);
  assert.deepEqual(order(row("hikariming/dshfind", 400, 1)), ["hikariming/dshfind", "a/big", "b/plain"]);
  for (const house of [row("hikariming/dshfind", 400, 0), row("hikariming/dshfind", 400, 1, 0), row("hikariming/dshfind", 400, 1, 1, 1)])
    assert.deepEqual(order(house), ["a/big", "b/plain", "hikariming/dshfind"]);
});
