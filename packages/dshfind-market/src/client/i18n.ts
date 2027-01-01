const zh = {
  nav: "插件市场", title: "dshfind 插件市场", back: "返回列表", cancel: "取消", close: "关闭", confirmTitle: "安装 {name}", installing: "正在安装，可以先去做别的…",
  applied: "已安装并启用。", restart: "已安装，重启 DSH 后生效。", inactive: "已安装，但被你的配置停用了，可以去插件页查看。", notInstalled: "没有装上。",
  unconfirmed: "和 DSH 的连接断了，不确定有没有装上，请到插件页查看。", builds: "这个插件需要运行下面这些包的安装脚本。脚本会在你的电脑上执行，信任它们再继续。", allowBuilds: "允许并安装",
  tab: "dshfind 市场", browse: "逛插件", checkup: "升级体检", search: "搜索插件、作者或功能", all: "全部",
  recommended: "推荐", stars: "Star 最多", updated: "最近更新", compatibleOnly: "隐藏不兼容", sort: "排序", category: "分类",
  loading: "正在读取 dshfind 目录…", failed: "目录读取失败，请检查网络。", retry: "重试", empty: "没有找到插件，换个词试试。",
  count: "{n} 个插件", more: "再看 30 个", view: "查看", installed: "已安装", manage: "管理",
  ok: "兼容", incompatible: "不兼容", unknown: "未声明兼容性", install: "安装 {v}", installRisk: "仍要安装 {v}",
  reading: "正在查询可用版本…", versionFailed: "查不到 npm 版本，下面按目录中的最新版判断。",
  older: "最新版 {latest} 不支持你的 DSH {host}，已为你选了兼容的 {v}。", noVersion: "没有声明兼容 DSH {host} 的版本，可以看看下面功能相近的插件。",
  undeclared: "作者没有声明支持哪些 DSH 版本，装上后不一定能用。", trust: "第三方插件会在 DSH 进程里运行，不受工作区沙箱限制。请确认来源可信再安装。",
  source: "安装来源", author: "作者", code: "源代码", page: "在 dshfind 查看", archived: "仓库已归档，作者不再维护。", risky: "dshfind 风险提示",
  alternatives: "功能相近的插件", alternativesNote: "按分类和功能描述匹配，且声明兼容 DSH {host}。功能不一定完全相同，换之前请先看介绍。",
  noAlternatives: "暂时没找到足够接近的替代品。", shared: "相似点：{words}",
  target: "目标 DSH 版本", current: "{v}（当前）", run: "开始体检", running: "正在检查…", intro: "选一个 DSH 版本，看看已装的第三方插件升级后还能不能用。",
  privacy: "已装清单只在本机比对，不会上传。只有 dshfind 目录里的公开插件会向 npm 查询版本，其他包名不会发出去。",
  basis: "结论来自作者声明的版本范围，没有实际运行测试。", none: "没有安装第三方插件。", bundlesFailed: "读不到已安装插件，请稍后重试。",
  breaks: "升级后会坏", update: "需要更新", fine: "可以用", unsure: "无法确定", to: "更新到 {v}", openUpdate: "去更新",
  unlisted: "不在 dshfind 目录里，没有联网查询。", local: "从本地或 Git 安装，请自行确认。", undeclaredShort: "作者没有声明支持的 DSH 版本。", unreadable: "没查到已装版本的信息。",
  summary: "DSH {host}：{breaks} 个会坏，{update} 个需要更新，{unknown} 个无法确定，{ok} 个可以用", hostUnknown: "读不到当前 DSH 版本，暂时无法判断兼容性。",
};
export type Key = keyof typeof zh;
const en: Record<Key, string> = {
  nav: "Plugin Market", title: "dshfind Plugin Market", back: "Back to list", cancel: "Cancel", close: "Close", confirmTitle: "Install {name}", installing: "Installing. You can keep working…",
  applied: "Installed and enabled.", restart: "Installed. Restart DSH to start using it.", inactive: "Installed, but your configuration keeps it off. Check the Plugins page.", notInstalled: "It was not installed.",
  unconfirmed: "The connection to DSH dropped, so the result is unknown. Check the Plugins page.", builds: "This plugin needs to run install scripts from the packages below. They run on your computer, so continue only if you trust them.", allowBuilds: "Allow and install",
  tab: "dshfind Market", browse: "Browse", checkup: "Upgrade check", search: "Search plugins, authors, or features", all: "All",
  recommended: "Recommended", stars: "Most stars", updated: "Recently updated", compatibleOnly: "Hide incompatible", sort: "Sort", category: "Category",
  loading: "Loading the dshfind directory…", failed: "Could not load the directory. Check your network.", retry: "Retry", empty: "No plugins found. Try another word.",
  count: "{n} plugins", more: "Show 30 more", view: "View", installed: "Installed", manage: "Manage",
  ok: "Compatible", incompatible: "Incompatible", unknown: "Compatibility not declared", install: "Install {v}", installRisk: "Install {v} anyway",
  reading: "Looking up versions…", versionFailed: "Could not read npm versions. Using the latest version in the directory.",
  older: "The latest version, {latest}, does not support your DSH {host}. Selected {v}, which does.", noVersion: "No version declares support for DSH {host}. See similar plugins below.",
  undeclared: "The author does not declare which DSH versions are supported, so it may not work.", trust: "Third-party plugins run inside the DSH process, outside the workspace sandbox. Install only from sources you trust.",
  source: "Installs from", author: "Author", code: "Source code", page: "View on dshfind", archived: "The repository is archived and no longer maintained.", risky: "dshfind risk note",
  alternatives: "Similar plugins", alternativesNote: "Matched by category and description, and declared compatible with DSH {host}. Features may differ, so read the description before switching.",
  noAlternatives: "No close enough alternative found yet.", shared: "In common: {words}",
  target: "Target DSH version", current: "{v} (current)", run: "Run check", running: "Checking…", intro: "Pick a DSH version to see whether your third-party plugins will still work after upgrading.",
  privacy: "Your installed list is compared on this device and never uploaded. Only public plugins in the dshfind directory are looked up on npm; other package names are not sent.",
  basis: "Results use the version ranges authors declare. Nothing was actually run.", none: "No third-party plugins installed.", bundlesFailed: "Could not read installed plugins. Try again later.",
  breaks: "Will break", update: "Needs update", fine: "Works", unsure: "Not sure", to: "Update to {v}", openUpdate: "Go to update",
  unlisted: "Not in the dshfind directory, so nothing was looked up online.", local: "Installed from a local path or Git. Check it yourself.", undeclaredShort: "The author does not declare supported DSH versions.", unreadable: "No information found for the installed version.",
  summary: "DSH {host}: {breaks} will break, {update} need an update, {unknown} not sure, {ok} work", hostUnknown: "Could not read your DSH version, so compatibility is unknown.",
};
export type T = (key: Key, values?: Record<string, string | number>) => string;
export function translator(language: string): T {
  const dict = language.toLowerCase().startsWith("zh") ? zh : en;
  return (key, values = {}) => dict[key].replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ""));
}
