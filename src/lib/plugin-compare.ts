/**
 * 插件 A vs B 竞品横向对比矩阵数据层（/[locale]/compare/[pair]）。
 * 只在 9 大分类内部选取头部活跃插件两两配对（每类 Top 6 → 最多 135 对 × 4 语言 = 540 页），
 * 严格避免低质量笛卡尔积薄页，全部构建期预渲染进 CF Assets。
 */
import type { Locale } from "@/i18n/config";
import { fmtTpl, getExtraLocale } from "@/i18n/extra";
import { PLUGIN_CATEGORIES, type PluginCategory } from "./categories";
import { formatDownloads } from "./downloads";
import { isPolicyExcluded } from "./plugin-indexing";
import { realPlugins } from "./plugins-real";
import type { FaqItem } from "./structured-data";
import type { RealPlugin } from "./types";

export interface ComparePair {
  slug: string;
  category: PluginCategory;
  a: RealPlugin;
  b: RealPlugin;
}

const TOP_PER_CATEGORY = 6;
const MIN_STARS_FOR_COMPARE = 15;

function toSlugPart(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

let cachedPairs: ComparePair[] | null = null;
let cachedBySlug: Map<string, ComparePair> | null = null;
let cachedByPlugin: Map<string, ComparePair[]> | null = null;

function buildPairs(): ComparePair[] {
  if (cachedPairs) return cachedPairs;
  const usedSlugs = new Set<string>();
  const out: ComparePair[] = [];

  for (const cat of PLUGIN_CATEGORIES) {
    const candidates = realPlugins
      .filter(
        (p) =>
          p.category === cat &&
          !p.isRisky &&
          !isPolicyExcluded(p.fullName) &&
          !p.archived &&
          (p.isFeatured || p.isOfficial || p.stars >= MIN_STARS_FOR_COMPARE),
      )
      .slice(0, TOP_PER_CATEGORY);

    for (let i = 0; i < candidates.length; i++) {
      for (let j = i + 1; j < candidates.length; j++) {
        // 确定性顺序：Star 更高（或字典序靠前）的放前面，不产镜像重复页
        const [a, b] = [candidates[i], candidates[j]];
        const baseA = toSlugPart(a.name) || toSlugPart(a.fullName);
        const baseB = toSlugPart(b.name) || toSlugPart(b.fullName);
        let slug = `${baseA}-vs-${baseB}`;
        if (baseA === baseB || usedSlugs.has(slug)) {
          slug = `${toSlugPart(a.owner)}-${baseA}-vs-${toSlugPart(b.owner)}-${baseB}`;
        }
        if (usedSlugs.has(slug)) continue;
        usedSlugs.add(slug);
        out.push({ slug, category: cat, a, b });
      }
    }
  }

  cachedPairs = out;
  cachedBySlug = new Map(out.map((p) => [p.slug, p]));
  cachedByPlugin = new Map();
  for (const pair of out) {
    const ka = pair.a.fullName.toLowerCase();
    const kb = pair.b.fullName.toLowerCase();
    const la = cachedByPlugin.get(ka) ?? [];
    la.push(pair);
    cachedByPlugin.set(ka, la);
    const lb = cachedByPlugin.get(kb) ?? [];
    lb.push(pair);
    cachedByPlugin.set(kb, lb);
  }
  return out;
}

export function listComparePairs(): ComparePair[] {
  return buildPairs();
}

export function getComparePair(slug: string): ComparePair | null {
  buildPairs();
  return cachedBySlug!.get(slug) ?? null;
}

/** 某插件参与的对比页（供详情页旁车与交叉内链使用） */
export function comparePairsForPlugin(fullName: string, limit = 4): ComparePair[] {
  buildPairs();
  return (cachedByPlugin!.get(fullName.toLowerCase()) ?? []).slice(0, limit);
}

/** 同分类除 A/B 外的其他活跃替代方案 */
export function alternativePluginsFor(pair: ComparePair, limit = 6): RealPlugin[] {
  return realPlugins
    .filter(
      (p) =>
        p.category === pair.category &&
        !p.isRisky &&
        !isPolicyExcluded(p.fullName) &&
        !p.archived &&
        p.fullName !== pair.a.fullName &&
        p.fullName !== pair.b.fullName,
    )
    .slice(0, limit);
}

export interface CompareVerdict {
  summary: string;
  chooseA: string;
  chooseB: string;
  faqs: FaqItem[];
}

export function buildCompareVerdict(pair: ComparePair, locale: Locale, catLabel: string): CompareVerdict {
  const { a, b } = pair;
  const starWinner = a.stars >= b.stars ? a : b;
  const dlA = a.downloads?.total ?? 0;
  const dlB = b.downloads?.total ?? 0;
  const dlWinner = dlA > dlB ? a : dlB > dlA ? b : null;
  const growthWinner = a.starGrowth > b.starGrowth ? a : b.starGrowth > a.starGrowth ? b : null;
  const scoreWinner =
    a.score != null && b.score != null && a.score !== b.score
      ? a.score > b.score
        ? a
        : b
      : a.score != null && b.score == null
        ? a
        : b.score != null && a.score == null
          ? b
          : null;
  const fresher = a.pushedAt >= b.pushedAt ? a : b;

  const extra = getExtraLocale(locale);
  if (extra) {
    const ui = extra.ui;
    const summary = fmtTpl(ui.compareVerdictTpl, {
      a: a.name,
      b: b.name,
      starsA: a.stars.toLocaleString("en-US"),
      starsB: b.stars.toLocaleString("en-US"),
      cat: catLabel,
      starWinner: starWinner.name,
      fresher: fresher.name,
    });
    return {
      summary,
      chooseA: fmtTpl(ui.compareChooseA, { a: a.name, lang: a.language || "DSH" }),
      chooseB: fmtTpl(ui.compareChooseB, { b: b.name, lang: b.language || "DSH" }),
      faqs: [
        { question: fmtTpl(ui.compareFaqQ1, { a: a.name, b: b.name }), answer: summary },
        {
          question: fmtTpl(ui.compareFaqQ2, { a: a.name, b: b.name }),
          answer: fmtTpl(ui.compareFaqA2, {
            a: a.name,
            b: b.name,
            dateA: a.pushedAt.slice(0, 10) || "-",
            dateB: b.pushedAt.slice(0, 10) || "-",
            fresher: fresher.name,
          }),
        },
        {
          question: fmtTpl(ui.compareFaqQ3, { a: a.name, b: b.name }),
          answer: fmtTpl(ui.compareFaqA3, { cat: catLabel }),
        },
      ],
    };
  }

  const dlSummaryEn = dlWinner
    ? `${dlWinner.name} leads tracked downloads (${formatDownloads(dlWinner.downloads!.total)}).`
    : "Neither repository has dominant tracked registry downloads yet.";
  const scoreSummaryEn = scoreWinner
    ? `${scoreWinner.name} holds the higher dshfind quality score (${scoreWinner.score}/100).`
    : "Both repositories have comparable dshfind quality status.";

  if (locale === "zh") {
    const dlTxt = dlWinner
      ? `累计下载量方面 ${dlWinner.name} 领先（${formatDownloads(dlWinner.downloads!.total)}）`
      : "两者均以 GitHub 源码/社区安装为主";
    const scoreTxt = scoreWinner ? `，dshfind 综合质量评分 ${scoreWinner.name} 更高（${scoreWinner.score} 分）` : "";
    const growthTxt = growthWinner && growthWinner.starGrowth > 0 ? `；近 7 天势头更猛的是 ${growthWinner.name}（+${growthWinner.starGrowth}★）` : "";
    const summary = `${a.name}（${a.stars.toLocaleString("en-US")}★）与 ${b.name}（${b.stars.toLocaleString("en-US")}★）同属 DeepSeek Harness「${catLabel}」热门插件。社区关注度上 ${starWinner.name} 占优，${dlTxt}${scoreTxt}${growthTxt}。`;
    const chooseA = `如果你更看重 ${a.stars >= b.stars ? "更高的社区 Star 基数" : "特定功能切入点"}${a.language ? `、偏好 ${a.language} 技术栈` : ""}${a.pushedAt >= b.pushedAt ? "以及更近的提交活跃度" : ""}，建议优先试用 ${a.name}。`;
    const chooseB = `如果你更看重 ${b.starGrowth > a.starGrowth ? "近期快速上升的新锐势头" : dlB > dlA ? "更高的实测下载装机量" : "差异化的交互与设计思路"}${b.language ? `、偏好 ${b.language} 生态` : ""}，建议重点对比 ${b.name}。`;
    return {
      summary,
      chooseA,
      chooseB,
      faqs: [
        {
          question: `${a.name} 和 ${b.name} 哪个更好用？`,
          answer: summary,
        },
        {
          question: `${a.name} 与 ${b.name} 哪一个维护更活跃？`,
          answer: `根据最新同步记录，${a.name} 最近推送于 ${a.pushedAt.slice(0, 10) || "未知"}，${b.name} 最近推送于 ${b.pushedAt.slice(0, 10) || "未知"}，当前更新更近的是 ${fresher.name}。`,
        },
        {
          question: `DeepSeek Harness 可以同时安装 ${a.name} 和 ${b.name} 吗？`,
          answer: `由于两者同属「${catLabel}」分类，功能或快捷键可能存在重叠。建议先在测试配置中逐个安装对比，确认无冲突后再按需保留最契合你工作流的一款。`,
        },
      ],
    };
  }

  if (locale === "ja") {
    const summary = `${a.name}（${a.stars.toLocaleString("en-US")}★）と ${b.name}（${b.stars.toLocaleString("en-US")}★）はいずれも DeepSeek Harness の「${catLabel}」分野で人気のプラグインです。スター数では ${starWinner.name} がリードし、直近の更新は ${fresher.name} が最新です。`;
    const chooseA = `${a.stars >= b.stars ? "豊富なコミュニティ実績" : "独自機能"}${a.language ? `や ${a.language} 製スタック` : ""}を重視する場合は ${a.name} が有力候補です。`;
    const chooseB = `${b.starGrowth > a.starGrowth ? "直近の急成長トレンド" : dlB > dlA ? "高い実測ダウンロード実績" : "別アプローチの設計"}${b.language ? `・${b.language} 環境` : ""}を重視する場合は ${b.name} を検討してください。`;
    return {
      summary,
      chooseA,
      chooseB,
      faqs: [
        { question: `${a.name} と ${b.name} はどちらを選ぶべきですか？`, answer: summary },
        {
          question: `${a.name} と ${b.name} で更新が活発なのはどちらですか？`,
          answer: `最新同期時点で ${a.name} の最終更新は ${a.pushedAt.slice(0, 10) || "-"}、${b.name} は ${b.pushedAt.slice(0, 10) || "-"} となっており、${fresher.name} がより直近に更新されています。`,
        },
        {
          question: `${a.name} と ${b.name} を同時に導入しても大丈夫ですか？`,
          answer: `同じ「${catLabel}」カテゴリのため一部機能が重複する可能性があります。まず個別に試用してワークフローに合う方を選ぶのがおすすめです。`,
        },
      ],
    };
  }

  if (locale === "ko") {
    const summary = `${a.name}(${a.stars.toLocaleString("en-US")}★)과 ${b.name}(${b.stars.toLocaleString("en-US")}★)은 모두 DeepSeek Harness '${catLabel}' 카테고리의 인기 플러그인입니다. 스타 수는 ${starWinner.name} 쪽이 높고, 최근 커밋은 ${fresher.name}이(가) 더 최신입니다.`;
    const chooseA = `${a.stars >= b.stars ? "검증된 커뮤니티 규모" : "특화된 기능"}${a.language ? `와 ${a.language} 기술 스택` : ""}을 중시한다면 ${a.name}을 우선 검토하세요.`;
    const chooseB = `${b.starGrowth > a.starGrowth ? "최근 빠른 성장세" : dlB > dlA ? "높은 누적 다운로드 수치" : "다른 설계 철학"}${b.language ? `과 ${b.language} 생태계` : ""}를 선호한다면 ${b.name}이 좋은 선택입니다.`;
    return {
      summary,
      chooseA,
      chooseB,
      faqs: [
        { question: `${a.name} vs ${b.name}, 어떤 플러그인이 더 나은가요?`, answer: summary },
        {
          question: `${a.name}과 ${b.name} 중 어느 쪽이 더 활발히 유지보수되나요?`,
          answer: `최신 동기화 기준 ${a.name}의 마지막 푸시는 ${a.pushedAt.slice(0, 10) || "-"}, ${b.name}은 ${b.pushedAt.slice(0, 10) || "-"}로 ${fresher.name}의 업데이트가 더 최근입니다.`,
        },
        {
          question: `${a.name}과 ${b.name}을 동시에 설치할 수 있나요?`,
          answer: `같은 '${catLabel}' 카테고리 플러그인이므로 기능이 일부 겹칠 수 있습니다. 하나씩 테스트해 보고 워크플로에 가장 맞는 플러그인을 남기는 것을 권장합니다.`,
        },
      ],
    };
  }

  const summary = `Both ${a.name} (${a.stars.toLocaleString("en-US")} stars) and ${b.name} (${b.stars.toLocaleString("en-US")} stars) are leading DeepSeek Harness ${catLabel} plugins. ${starWinner.name} leads in GitHub stars, ${dlSummaryEn} ${scoreSummaryEn}`;
  const chooseA = `Choose ${a.name} if you prioritize ${a.stars >= b.stars ? "larger community adoption" : "its focused feature set"}${a.language ? `, a ${a.language} codebase` : ""}${a.pushedAt >= b.pushedAt ? ", and newer commits" : ""}.`;
  const chooseB = `Choose ${b.name} if you want ${b.starGrowth > a.starGrowth ? "faster recent momentum" : dlB > dlA ? "higher verified download volume" : "an alternative UX approach"}${b.language ? ` built in ${b.language}` : ""}.`;
  return {
    summary,
    chooseA,
    chooseB,
    faqs: [
      { question: `Which is better for DeepSeek Harness: ${a.name} or ${b.name}?`, answer: summary },
      {
        question: `Which plugin is more actively maintained, ${a.name} or ${b.name}?`,
        answer: `${a.name} was last pushed on ${a.pushedAt.slice(0, 10) || "unknown"} and ${b.name} on ${b.pushedAt.slice(0, 10) || "unknown"}, making ${fresher.name} the more recently updated repository.`,
      },
      {
        question: `Can I install ${a.name} and ${b.name} together in DSH?`,
        answer: `Because both belong to the ${catLabel} category, overlapping commands or UI slots are possible. Test them one at a time and keep the one that fits your workflow best.`,
      },
    ],
  };
}
