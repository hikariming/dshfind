/**
 * sync-plugins-db 的增量写库判定（纯函数，便于单测）。
 *
 * 目的：把每日 D1 写入量从 ~34 万行（每天 2 次 × 4 万行全量重写）压低 90%+：
 * - plugins 表仅在业务字段实际变化、或软删仓复活（is_present=0 -> 1）时才写；
 * - plugin_snapshots 仅在指标（stars / contributors / pushed_at）变化、首次收录、
 *   或达到周期心跳（star>0 每 7 天，star=0 按仓库名哈希错峰 7–13 天）时才写，
 *   确保 7 日增速在无变化满 7 天后准确归零，又避免 4 万仓每天重复写静态快照。
 */

/** 简单确定性字符串哈希，用来把 0-star 仓库的心跳错峰分散到 7–13 天，避免同一天集中写入。 */
function stableHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 计算两个 YYYY-MM-DD 日期之间的天数差（today - prevDate）。无效日期返回 Infinity。 */
export function daysBetween(prevDate, today) {
  if (!prevDate || !today) return Number.POSITIVE_INFINITY;
  const a = Date.parse(`${prevDate}T00:00:00Z`);
  const b = Date.parse(`${today}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return Number.POSITIVE_INFINITY;
  return Math.floor((b - a) / 86_400_000);
}

/**
 * 仓库在指标完全未变时的快照心跳间隔（天）：
 * - stars > 0：固定 7 天，保证 7 日增速曲线按精确 7 天窗口自然回落到 0；
 * - stars === 0：7–13 天错峰（均摊每日写入），0 star 仓没有正增速回落问题。
 */
export function heartbeatIntervalDays(fullName, stars) {
  if ((stars ?? 0) > 0) return 7;
  return 7 + (stableHash(fullName) % 7);
}

/**
 * 判断一条插件记录是否需要执行 plugins 表 UPSERT。
 * prev 为库内现有行（缺省表示新收录仓库）；next 为本轮 GitHub 拉回的规范化字段。
 */
export function pluginRowChanged(prev, next) {
  if (!prev) return true;
  if (Number(prev.is_present ?? 0) !== 1) return true;

  const effectiveCategory = Number(prev.category_manual ?? 0) === 1 ? String(prev.category ?? "") : next.category;
  const effectiveInsider = next.is_insider === 1 ? 1 : Number(prev.is_insider ?? 0);
  const effectiveContributors = next.contributors !== null ? next.contributors : (prev.contributors == null ? null : Number(prev.contributors));
  const prevContributors = prev.contributors == null ? null : Number(prev.contributors);

  return (
    String(prev.name ?? "") !== next.name ||
    String(prev.owner ?? "") !== next.owner ||
    String(prev.url ?? "") !== next.url ||
    String(prev.description ?? "") !== next.description ||
    String(prev.tags ?? "[]") !== next.tags ||
    String(prev.language ?? "") !== next.language ||
    Number(prev.stars ?? 0) !== next.stars ||
    prevContributors !== effectiveContributors ||
    String(prev.pushed_at ?? "") !== next.pushed_at ||
    Number(prev.archived ?? 0) !== next.archived ||
    String(prev.category ?? "") !== effectiveCategory ||
    Number(prev.is_insider ?? 0) !== effectiveInsider
  );
}

/**
 * 判断是否需要写今天的 plugin_snapshots 行。
 * prevPlugin 为库内 plugins 现有行；latestSnapshotDate 为最近一次快照日期（YYYY-MM-DD 或 null）。
 */
export function snapshotDue({ prevPlugin, latestSnapshotDate, today, fullName, stars, contributors, pushedAt }) {
  // 新仓库或缺少近期快照：必写
  if (!prevPlugin || !latestSnapshotDate) return true;

  // 指标发生任何变化：立即记录今日快照（同日若已写过也会被 INSERT OR REPLACE 更新）
  const prevStars = Number(prevPlugin.stars ?? 0);
  const prevContrib = prevPlugin.contributors == null ? null : Number(prevPlugin.contributors);
  const prevPushed = String(prevPlugin.pushed_at ?? "");
  const metricsChanged =
    prevStars !== stars ||
    (contributors !== null && prevContrib !== contributors) ||
    prevPushed !== pushedAt;
  if (metricsChanged) return true;

  // 同日已写过且指标未变：直接跳过
  const gap = daysBetween(latestSnapshotDate, today);
  if (gap <= 0) return false;

  // 指标未变时按心跳间隔写一条，保证 7 日增速自然归零
  return gap >= heartbeatIntervalDays(fullName, stars);
}
