/**
 * 按主键分页读全表：内部 D1 路由由 Worker 代执行，一次返回 4 万多行宽表会超出 Worker 内存，
 * 对外表现为 HTTP 503（2026-12-15 起 sync-plugins 连红一周）。
 *
 * 用 keyset（full_name > 上一页末尾）而不是 OFFSET：走主键索引，不必每页重排全表，
 * 翻页途中有行变动也不会错位漏行。SQL 里 ORDER BY 的展示序由调用方在内存里用
 * compareCatalogOrder 还原。
 */
import { isHousePlugin } from "../../src/lib/house-plugin.ts";

export const PAGE_SIZE = 8000;

/** 游标直接拼进 SQL（--wrangler 只读通道不收参数），所以只放行合法的 owner/repo。 */
const FULL_NAME = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

/**
 * @param db openDb() / openWranglerDb()
 * @param {(cursor: string) => string} buildSql 传入游标条件（首页为 "1 = 1"），返回不含 ORDER BY / LIMIT 的 SELECT
 * @param {{ key?: string, pageSize?: number }} [opts] key 是 full_name 的列引用，联表时写 "p.full_name"
 */
export async function readAllByFullName(db, buildSql, { key = "full_name", pageSize = PAGE_SIZE } = {}) {
  const out = [];
  let cursor = "1 = 1";
  for (;;) {
    const { rows } = await db.execute(`${buildSql(cursor)}\nORDER BY ${key} LIMIT ${pageSize}`);
    out.push(...rows);
    if (rows.length < pageSize) return out;
    const last = String(rows.at(-1).full_name);
    if (!FULL_NAME.test(last)) throw new Error(`分页游标不是合法的 full_name：${last}`);
    cursor = `${key} > '${last}'`;
  }
}

/**
 * 目录展示序，等价于
 * ORDER BY is_risky ASC, is_featured * featured_boost DESC, stars DESC, full_name
 * 唯一例外：自家插件在置顶组里排第一（见 src/lib/house-plugin.ts）。
 */
export function compareCatalogOrder(a, b) {
  const pinned = (r) => Number(r.is_featured) * Number(r.featured_boost);
  const house = (r) => pinned(r) * Number(isHousePlugin(String(r.full_name)));
  return (
    Number(a.is_risky) - Number(b.is_risky) ||
    pinned(b) - pinned(a) ||
    house(b) - house(a) ||
    Number(b.stars) - Number(a.stars) ||
    Buffer.compare(Buffer.from(String(a.full_name)), Buffer.from(String(b.full_name)))
  );
}
