/**
 * 本站自家插件（packages/dshfind-market）所在仓库。有推荐标记时排在所有置顶推荐之前（运营决定）：
 * 目录快照、DSH 索引源、首页编辑推荐、插件页各排序共用。取消置顶用 flag-plugin.mjs --boost=0。
 */
export const HOUSE_PLUGIN = "hikariming/dshfind";

export const isHousePlugin = (fullName: string): boolean => fullName.toLowerCase() === HOUSE_PLUGIN;
