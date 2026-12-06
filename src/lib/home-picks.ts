/**
 * 首页三条 rail 的候选池。数据在同目录的 home-picks.json
 * （scripts/gen-plugins-real.mjs 生成，请勿手改；口径见生成脚本末尾的注释）。
 */
import raw from "./home-picks.json?raw";
import type { HomePick } from "./types";

const data = JSON.parse(raw) as {
  railSize: number;
  editorPool: HomePick[];
  trendingPicks: HomePick[];
  newcomerPicks: HomePick[];
};

/** 编辑推荐候选池（有编辑短评的项目，置顶推荐排前）。首页 6 张一批，「换一批」在池内轮换。 */
export const editorPool = data.editorPool;

/** 本周飙升：近 7 天 star 增长最快、且不在编辑推荐池里的项目。 */
export const trendingPicks = data.trendingPicks;

/** 新面孔：最近收录且已确认是 DSH 插件的项目。 */
export const newcomerPicks = data.newcomerPicks;

/** 首页每条 rail 一次展示几张——「换一批」按这个数切片。 */
export const RAIL_SIZE = data.railSize;
