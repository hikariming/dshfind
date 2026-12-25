import type { Locale } from "@/i18n/config";

type RankingMode = "default" | "downloads" | "growth" | "score";

/**
 * 专题 FAQ「如何排名」的答案，必须与 best-collections.ts 的 sortPlugins 一致。
 * default = 快照行序：精选优先，再按 Star（scripts/gen-plugins-real.mjs 的 ORDER BY）。
 */
const COPY: Record<Locale, { source: string } & Record<RankingMode, string>> = {
  zh: {
    source: "数据来自 GitHub `dsh-plugin` 主题的定期同步，风险仓库不参与排名。",
    default: "dshfind 精选插件排在前面，其余按 GitHub Star 数从高到低排列。下载量和质量评分仅供对比，不影响名次。",
    downloads: "按累计下载量从高到低排列，下载量相同时比较 Star 数。",
    growth: "按近 7 天新增 Star 数从高到低排列，增量相同时比较 Star 总数。",
    score: "按 dshfind 质量评分从高到低排列，评分相同时比较 Star 数。",
  },
  en: {
    source: "Data is synced regularly from the GitHub `dsh-plugin` topic, and risky repositories are left out.",
    default: "Plugins featured by dshfind come first; the rest are ordered by GitHub stars. Downloads and quality scores are shown for comparison and do not affect the order.",
    downloads: "Plugins are ordered by total downloads, with stars as the tiebreaker.",
    growth: "Plugins are ordered by stars gained in the last 7 days, with total stars as the tiebreaker.",
    score: "Plugins are ordered by dshfind quality score, with stars as the tiebreaker.",
  },
  ja: {
    source: "データは GitHub の `dsh-plugin` トピックから定期的に同期し、リスクのあるリポジトリは除外しています。",
    default: "dshfind の注目プラグインを先に表示し、残りは GitHub スター数の多い順に並べています。ダウンロード数と品質スコアは比較用で、順位には影響しません。",
    downloads: "累計ダウンロード数の多い順です。同数の場合はスター数で比較します。",
    growth: "直近 7 日間に増えたスター数の多い順です。同数の場合は合計スター数で比較します。",
    score: "dshfind 品質スコアの高い順です。同点の場合はスター数で比較します。",
  },
  ko: {
    source: "데이터는 GitHub `dsh-plugin` 토픽에서 정기적으로 동기화하며, 위험 저장소는 제외합니다.",
    default: "dshfind 추천 플러그인을 먼저 보여 주고, 나머지는 GitHub 스타 수가 많은 순으로 정렬합니다. 다운로드 수와 품질 점수는 비교용이며 순위에 영향을 주지 않습니다.",
    downloads: "누적 다운로드 수가 많은 순이며, 같으면 스타 수로 비교합니다.",
    growth: "최근 7일간 늘어난 스타 수가 많은 순이며, 같으면 전체 스타 수로 비교합니다.",
    score: "dshfind 품질 점수가 높은 순이며, 같으면 스타 수로 비교합니다.",
  },
  es: {
    source: "Los datos se sincronizan periódicamente desde el topic `dsh-plugin` de GitHub y se excluyen los repositorios de riesgo.",
    default: "Primero aparecen los plugins destacados por dshfind y el resto se ordena por estrellas de GitHub. Las descargas y la puntuación de calidad sirven para comparar y no afectan al orden.",
    downloads: "Los plugins se ordenan por descargas totales; en caso de empate, por estrellas.",
    growth: "Los plugins se ordenan por estrellas ganadas en los últimos 7 días; en caso de empate, por estrellas totales.",
    score: "Los plugins se ordenan por la puntuación de calidad de dshfind; en caso de empate, por estrellas.",
  },
  pt: {
    source: "Os dados são sincronizados regularmente a partir do tópico `dsh-plugin` do GitHub, e repositórios de risco ficam de fora.",
    default: "Os plugins em destaque no dshfind aparecem primeiro; os demais são ordenados por estrelas no GitHub. Downloads e pontuação de qualidade servem para comparação e não afetam a ordem.",
    downloads: "Os plugins são ordenados pelo total de downloads; em caso de empate, por estrelas.",
    growth: "Os plugins são ordenados pelas estrelas ganhas nos últimos 7 dias; em caso de empate, pelo total de estrelas.",
    score: "Os plugins são ordenados pela pontuação de qualidade do dshfind; em caso de empate, por estrelas.",
  },
  fr: {
    source: "Les données sont synchronisées régulièrement depuis le topic GitHub `dsh-plugin`, et les dépôts à risque sont exclus.",
    default: "Les plugins mis en avant par dshfind apparaissent en premier ; les autres sont classés par nombre d'étoiles GitHub. Les téléchargements et le score de qualité servent à comparer et n'influencent pas l'ordre.",
    downloads: "Les plugins sont classés par nombre total de téléchargements, puis par étoiles en cas d'égalité.",
    growth: "Les plugins sont classés par étoiles gagnées sur les 7 derniers jours, puis par nombre total d'étoiles en cas d'égalité.",
    score: "Les plugins sont classés par score de qualité dshfind, puis par étoiles en cas d'égalité.",
  },
  de: {
    source: "Die Daten werden regelmäßig aus dem GitHub-Topic `dsh-plugin` synchronisiert; riskante Repositories sind ausgeschlossen.",
    default: "Von dshfind hervorgehobene Plugins stehen zuerst, alle weiteren sind nach GitHub-Stars sortiert. Downloads und Qualitätswert dienen dem Vergleich und beeinflussen die Reihenfolge nicht.",
    downloads: "Die Plugins sind nach Gesamtdownloads sortiert, bei Gleichstand nach Stars.",
    growth: "Die Plugins sind nach den in den letzten 7 Tagen gewonnenen Stars sortiert, bei Gleichstand nach der Gesamtzahl der Stars.",
    score: "Die Plugins sind nach dem dshfind-Qualitätswert sortiert, bei Gleichstand nach Stars.",
  },
  ru: {
    source: "Данные регулярно синхронизируются из темы `dsh-plugin` на GitHub, рискованные репозитории исключены.",
    default: "Сначала идут плагины, отмеченные dshfind, остальные отсортированы по числу звёзд на GitHub. Загрузки и оценка качества приведены для сравнения и на порядок не влияют.",
    downloads: "Плагины отсортированы по общему числу загрузок, при равенстве — по звёздам.",
    growth: "Плагины отсортированы по числу звёзд, полученных за последние 7 дней, при равенстве — по общему числу звёзд.",
    score: "Плагины отсортированы по оценке качества dshfind, при равенстве — по звёздам.",
  },
};

export function bestRankingAnswer(locale: Locale, mode: RankingMode = "default"): string {
  const c = COPY[locale];
  const sep = locale === "zh" || locale === "ja" ? "" : " ";
  return `${c[mode]}${sep}${c.source}`;
}
