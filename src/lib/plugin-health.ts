/**
 * 插件健康度与分类排名纯函数（零数据源依赖，供详情页、旁车构建、徽章与 Markdown 事实页共用）。
 */
import type { Locale } from "@/i18n/config";

export type HealthStatus = "active" | "slow" | "dormant" | "archived" | "risky";

export interface HealthReport {
  status: HealthStatus;
  daysSincePush: number | null;
  color: string;
}

const HEALTH_COLORS: Record<HealthStatus, string> = {
  active: "#10b981",
  slow: "#f59e0b",
  dormant: "#ef4444",
  archived: "#71717a",
  risky: "#dc2626",
};

const HEALTH_LABELS: Record<HealthStatus, Record<Locale, string>> = {
  active: {
    zh: "活跃维护",
    en: "Active",
    ja: "活発に保守",
    ko: "활발히 유지",
    es: "Activo",
    de: "Aktiv",
    pt: "Ativo",
    fr: "Actif",
    ru: "Активен",
  },
  slow: {
    zh: "更新放缓",
    en: "Slow",
    ja: "更新緩やか",
    ko: "업데이트 둔화",
    es: "Lento",
    de: "Langsam",
    pt: "Lento",
    fr: "Lent",
    ru: "Редкие обновления",
  },
  dormant: {
    zh: "疑似停更",
    en: "Dormant",
    ja: "更新停止気味",
    ko: "업데이트 중단",
    es: "Inactivo",
    de: "Inaktiv",
    pt: "Inativo",
    fr: "Inactif",
    ru: "Неактивен",
  },
  archived: {
    zh: "已归档",
    en: "Archived",
    ja: "アーカイブ済",
    ko: "아카이브됨",
    es: "Archivado",
    de: "Archiviert",
    pt: "Arquivado",
    fr: "Archivé",
    ru: "В архиве",
  },
  risky: {
    zh: "风险警示",
    en: "Risky",
    ja: "要注意",
    ko: "주의 필요",
    es: "Riesgoso",
    de: "Riskant",
    pt: "Arriscado",
    fr: "Risqué",
    ru: "Рискованно",
  },
};

export function assessPluginHealth(
  input: { pushedAt?: string | null; archived?: boolean; isRisky?: boolean },
  nowMs = Date.now(),
): HealthReport {
  const pushedMs = input.pushedAt ? Date.parse(input.pushedAt) : Number.NaN;
  const daysSincePush = Number.isFinite(pushedMs) ? Math.max(0, Math.floor((nowMs - pushedMs) / 86_400_000)) : null;

  if (input.isRisky) return { status: "risky", daysSincePush, color: HEALTH_COLORS.risky };
  if (input.archived) return { status: "archived", daysSincePush, color: HEALTH_COLORS.archived };
  if (daysSincePush === null || daysSincePush > 180) return { status: "dormant", daysSincePush, color: HEALTH_COLORS.dormant };
  if (daysSincePush > 90) return { status: "slow", daysSincePush, color: HEALTH_COLORS.slow };
  return { status: "active", daysSincePush, color: HEALTH_COLORS.active };
}

export function healthLabel(status: HealthStatus, locale: Locale): string {
  return HEALTH_LABELS[status][locale] ?? HEALTH_LABELS[status].en;
}

/** 构造期计算每个分类内的 Star/评分排名：返回 fullName(lowercase) -> [rank, total]。 */
export function computeCategoryRanks(
  plugins: ReadonlyArray<{ fullName: string; category: string; stars: number; score: number | null; isRisky?: boolean }>,
): Map<string, [number, number]> {
  const byCat = new Map<string, Array<{ fullName: string; stars: number; score: number }>>();
  for (const p of plugins) {
    if (!p.category || p.isRisky) continue;
    let list = byCat.get(p.category);
    if (!list) {
      list = [];
      byCat.set(p.category, list);
    }
    list.push({ fullName: p.fullName, stars: p.stars, score: p.score ?? -1 });
  }
  const out = new Map<string, [number, number]>();
  for (const list of byCat.values()) {
    list.sort((a, b) => b.stars - a.stars || b.score - a.score || a.fullName.localeCompare(b.fullName));
    const total = list.length;
    for (let i = 0; i < total; i++) {
      out.set(list[i].fullName.toLowerCase(), [i + 1, total]);
    }
  }
  return out;
}

/** 计算前 X% 百分位（至少 1%）。 */
export function topPercent(rank: number, total: number): number {
  if (total <= 0) return 100;
  return Math.max(1, Math.ceil((rank / total) * 100));
}
