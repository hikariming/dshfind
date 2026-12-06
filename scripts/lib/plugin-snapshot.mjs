/**
 * 插件静态快照（src/lib/plugins-real.json）的落盘格式，生成端（scripts/gen-plugins-real.mjs）
 * 与读取端（src/lib/plugins-real.ts）共用。
 *
 * 快照是数据不是代码：一行一个插件的 JSON，与默认值相同的字段不落盘。
 * 3.7 万行里绝大多数字段都是默认值（未评分、非推荐、无风险……），name / owner / url
 * 又都能从 fullName 推出，照实全写会让文件大出一倍多。
 */

/** 一行快照的默认值；键序即读回对象的键序。 */
export function pluginDefaults(fullName) {
  const slash = fullName.indexOf("/");
  return {
    name: fullName.slice(slash + 1),
    owner: fullName.slice(0, slash),
    fullName,
    url: `https://github.com/${fullName}`,
    description: "",
    tags: [],
    language: "",
    stars: 0,
    contributors: null,
    starGrowth: 0,
    contributorGrowth: null,
    pushedAt: "",
    archived: false,
    category: "",
    score: null,
    isFeatured: false,
    isInsider: false,
    isOfficial: false,
    isRisky: false,
    riskNote: null,
  };
}

const isDefault = (value, fallback) => (Array.isArray(fallback) ? Array.isArray(value) && value.length === 0 : value === fallback);

/** 去掉与默认值相同的字段；fullName 永远保留，undefined / null 的可选字段不写。 */
export function packPlugin(plugin) {
  const defaults = pluginDefaults(plugin.fullName);
  const row = { fullName: plugin.fullName };
  for (const [key, value] of Object.entries(plugin)) {
    if (key === "fullName" || value === undefined) continue;
    if (key in defaults ? isDefault(value, defaults[key]) : value === null) continue;
    row[key] = value;
  }
  return row;
}

/** packPlugin 的逆运算。 */
export function unpackPlugin(row) {
  return { ...pluginDefaults(row.fullName), ...row };
}

/** 整份快照的文本：合法 JSON，一行一个插件——每日同步的 git diff 只动变了的那几行。 */
export function serializeSnapshot({ languages, authorCount, plugins }) {
  return `{"languages":${JSON.stringify(languages)},"authorCount":${authorCount},"plugins":[\n${plugins
    .map((p) => JSON.stringify(packPlugin(p)))
    .join(",\n")}\n]}\n`;
}
