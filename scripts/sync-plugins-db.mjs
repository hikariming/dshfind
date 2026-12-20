#!/usr/bin/env node
/**
 * 每日同步：GitHub topic `dsh-plugin` 的公开仓库指标 → D1。
 *
 * 用法：
 *   pnpm sync:db                       # 本地（.env.local + gh CLI token）
 *   pnpm sync:db --only owner/repo     # 只同步点名的仓库（可重复传）
 *   GITHUB_TOKEN=... node scripts/sync-plugins-db.mjs   # CI（GitHub Actions）
 *
 * 写三张表：
 *   plugins           当前态（upsert；摘掉 topic 的仓库软删 is_present=0，保住快照历史）
 *   plugin_snapshots  每日快照（(full_name, snapshot_date) 主键，同日重跑幂等）
 *   sync_runs         运维日志
 *
 * 贡献者数不在 search API 里，需逐仓库调 /contributors?per_page=1&anon=1
 * 并解析 Link header 的 last 页码（约 1000 次调用，并发 10，core API 限额 5000/时够用）。
 */
import { execFileSync } from "node:child_process";
import { openDb } from "./lib/db.mjs";
import { pickBatch } from "./lib/npm-discovery.mjs";
import { readFileSync } from "node:fs";

import { TOPIC, pluginTags } from "./lib/topics.mjs";
import { classifyPlugin } from "./lib/categories.mjs";
import { pluginRowChanged, snapshotDue } from "./lib/sync-diff.mjs";

const API = "https://api.github.com";
const CONCURRENCY = 10;

/**
 * 贡献者数是唯一按仓库逐个打 core API 的字段（1 次/仓），生态已过万仓，
 * 而 core 限额只有 5000/小时——整轮要跨 3 个限额窗口，约 3 小时。
 * 急着刷前台数据时用 --skip-contributors 只走 search API（约 2 分钟）：
 * upsert 里 contributors 是 COALESCE(excluded, 原值)，传 null 即保留上一轮的数。
 */
const SKIP_CONTRIBUTORS = process.argv.includes("--skip-contributors");

/**
 * 点名同步单个仓库（与 probe-install / probe-downloads / probe-badge 的 --only 同义），
 * 给「某个插件涨得快、等不到夜间全量」的场景补数据。
 *
 * 这一轮**不是完整的一轮**：跳过 topic 全量搜索，也必须跳过「摘 topic 软删」——
 * 软删的判据是「不在本轮名单里」，拿一份点名名单去执行会把全库清成 is_present=0。
 * sync_runs 因此记 ok-only，运维日志里一眼能看出它没刷全库。
 */
const ONLY = process.argv.flatMap((a, i, argv) =>
  a === "--only" && argv[i + 1] ? [argv[i + 1]] : [],
);

/**
 * 内测组织白名单：这些 owner 的仓库每日同步自动标 is_insider=1。
 * 只加标不摘标——手动标过内测的其他仓库不受影响。
 */
const INSIDER_OWNERS = new Set(["omdsh-dev"]);

/**
 * 手动收录名单：topic 搜索抓不到的生态仓库——没挂 dsh-plugin topic 的，
 * 以及单日新仓超 1000 被 search API 截断漏掉的（如 omdsh-dev/dsh-office）。
 * 每轮逐仓库单独抓取并入库，并因此免于「摘 topic 软删」；topic 搜索能抓到后可从这里移除。
 */
const MANUAL_REPOS = [
  // 挂的是 deepseek-harness 而非 dsh-plugin，topic 搜索抓不到
  "platonai/dsh-browser4",
  "CocoSgt/dsh-inspector",
  "CocoSgt/dsh-skills",
  "CocoSgt/dsh-attachments",
  "omdsh-dev/dsh-office",
  // 挂着 dsh-plugin topic 但搜索切片一直没捞到（2026-08-25 核实）
  "flaqai/open-deepseek-harness-desktop",
  // 改名前叫 huiliyi37/dsh-tianshu-build，新名只挂 dsh / dsh-harness，topic 搜索抓不到；
  // 旧名下的评分 64 与 star 历史等它进库后用 scripts/rename-plugin.mjs 迁过去
  "huiliyi37/oh-my-tianshu",
  // 挂着 dsh-plugin topic（单独查询能命中），但一直没入库：该 topic 全量 23109 个仓库，
  // 远超单查询 1000 上限，这个 2025-05 创建的老仓在密集窗口被截断。
  // 插件本体在 monorepo 子目录 dsh-plugin/（pnpm-workspace.yaml 已声明），
  // npm 包 @cloudbase/dsh-plugin 带 dsh.bundle，probe-install 下探可识别。
  "TencentCloudBase/CloudBase-AI-Toolkit",
  // 挂着 dsh-plugin topic 但一直没入库（#99、#59，2026-12-08 核实 API 仍 404）。
  // 插件都在不进 workspaces 的子目录（examples/dsh-memory-plugin、adapters/dsh/plugin），
  // 靠 probe-install 的整树扫描识别。
  "volcengine/OpenViking",
  "tinqiao-oss/engramory",
  // GitHub 仓是 fork（parent Hakunm/dsh-workspace），仓库搜索默认排除 fork，topic 搜索抓不到（#97）；
  // npm 包 dsh-remote-bridge 的 repository 回链本仓
  "westanke/dsh-remote-bridge",
];

/**
 * npm 发现名单（scripts/discover-npm.mjs 生成）：npm 上挂了 dsh-plugin / dsh-bundle
 * 关键词、但 GitHub topic 搜索没捞到的仓库。库里已有的每轮都抓（否则会被软删），
 * 库里没有的每轮最多补 NPM_NEW_PER_RUN 个——慢慢进站，不冲 Actions 的 1000 次/时配额。
 */
const NPM_NEW_PER_RUN = Number(process.env.NPM_NEW_PER_RUN ?? 100);

function npmDiscoveredRepos() {
  try {
    const url = new URL("./data/npm-discovered.json", import.meta.url);
    return JSON.parse(readFileSync(url, "utf8")).repos.map((e) => e.repo);
  } catch {
    return [];
  }
}

// ---------- 凭据 ----------

function githubToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  try {
    return execFileSync("gh", ["auth", "token"], { encoding: "utf8" }).trim();
  } catch {
    throw new Error("需要 GITHUB_TOKEN 环境变量，或本地已登录 gh CLI");
  }
}

function db() {
  return openDb(); // 变量校验在 openDb 里
}

// ---------- GitHub 抓取 ----------

const TOKEN = githubToken();

async function gh(path, attempt = 0) {
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    });
  } catch (err) {
    // 连接被对端掐断 / 超时这类网络抖动：整轮要打几千次请求，一次断线不该让全部作废。
    if (attempt >= 6) throw err;
    console.warn(`  ⚠ 网络错误（${err?.cause?.code ?? err?.message}），${attempt + 1}/6 次重试`);
    await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
    return gh(path, attempt + 1);
  }
  // search API 只有 30 次/分钟，创建时间二分切到秒之后请求数明显变多，撞限流是常态。
  // 只在确实是限流时重试（429，或 403 且配额已归零），普通 403 权限错误照旧原样返回。
  // 二级限流（secondary rate limit）是 403 且 remaining 不为 0，只能靠响应体 / retry-after 识别；
  // 漏掉它会让 searchPage 直接抛错、整轮 sync 作废（10-27、10-29 两次就是这样挂的）。
  const secondary =
    res.status === 403 &&
    (res.headers.has("retry-after") ||
      /secondary rate limit/i.test(await res.clone().text().catch(() => "")));
  const limited =
    res.status === 429 ||
    (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0") ||
    secondary;
  if (limited && attempt < 6) {
    const retryAfter = Number(res.headers.get("retry-after"));
    const reset = Number(res.headers.get("x-ratelimit-reset"));
    const waitMs = retryAfter
      ? retryAfter * 1000
      : secondary
        ? 60_000
        : reset
        ? Math.max(0, reset * 1000 - Date.now()) + 1000
        : 60_000;
    // 上限 65 分钟而不是 2 分钟：search API 一分钟就恢复，但贡献者数走的 core API
    // 要等整点窗口重置（最长 1 小时）。等 2 分钟重试 6 次只撑 12 分钟，第 5000 次调用
    // 之后的仓库会整批落空（COALESCE 保留旧值，看不出失败，但贡献者数就再也不更新了）。
    const wait = Math.min(Math.max(waitMs, 1000), 65 * 60_000);
    console.warn(`  ⏳ 触发限流，等待 ${Math.ceil(wait / 1000)}s 重试（第 ${attempt + 1} 次）`);
    await new Promise((r) => setTimeout(r, wait));
    return gh(path, attempt + 1);
  }
  return res;
}

async function searchPage(q, page) {
  const res = await gh(
    `/search/repositories?q=${q}&per_page=100&page=${page}`,
  );
  if (!res.ok) throw new Error(`search API ${res.status}: ${await res.text()}`);
  return res.json();
}

/** 单个查询全量翻页；调用方需保证该查询的结果数 < 1000（search API 硬上限）。 */
async function fetchAllPages(q) {
  const all = [];
  for (let page = 1; page <= 10; page++) {
    const body = await searchPage(q, page);
    all.push(...body.items);
    if (body.items.length < 100) break;
  }
  return all;
}

/**
 * search API 每个查询最多吐 1000 条，topic 仓库数早已超过上限——
 * 超限后不仅漏新仓库，漏掉的还会被误判成「摘了 topic」软删。
 * 所以按仓库创建时间递归二分：哪个区间结果数逼近 1000 就对半切，直到每片都能全量翻完。
 *
 * 切片精度是「秒」而不是「天」：生态高峰期单日新增已经超过 1000 个仓库，
 * 切到天就切不动了，只能截断——同一秒内建满 1000 个仓库则不可能发生。
 * 带 token 也只会返回公开库，但 is:public 显式兜底。
 */
async function fetchRepos() {
  const all = [];
  // 点名轮次：逐仓库直接抓，不碰 search API。点名却抓不到就是错，不静默跳过。
  if (ONLY.length) {
    for (const full of ONLY) {
      const res = await gh(`/repos/${full}`);
      if (!res.ok) throw new Error(`--only ${full} 抓取失败：${res.status} ${await res.text()}`);
      all.push(await res.json());
    }
    return all;
  }
  // GitHub search 的 created: 接受 ISO 8601 时间戳，精度到秒
  const stamp = (d) => `${d.toISOString().slice(0, 19)}Z`;
  async function walk(from, to) {
    const q = `topic:${TOPIC}+is:public+created:${stamp(from)}..${stamp(to)}`;
    const first = await searchPage(q, 1);
    if (first.total_count < 900) {
      all.push(...first.items);
      if (first.total_count > first.items.length) {
        for (let page = 2; page <= 10; page++) {
          const body = await searchPage(q, page);
          all.push(...body.items);
          if (body.items.length < 100) break;
        }
      }
      return;
    }
    // 区间已缩到 1 秒还超限时只能截断收 1000 条，翻页收满并明说
    if (to.getTime() - from.getTime() < 1000) {
      console.warn(`  ⚠️ ${q} 单秒超 1000 仓库，只能收前 1000`);
      all.push(...(await fetchAllPages(q)));
      return;
    }
    // 对齐到秒，避免毫秒残留让左右两片在 stamp() 下退化成同一个查询
    const mid = new Date(Math.floor((from.getTime() + to.getTime()) / 2000) * 1000);
    await walk(from, mid);
    await walk(new Date(mid.getTime() + 1000), to);
  }
  await walk(new Date("2008-01-01T00:00:00Z"), new Date());
  // 同名仓库可能来自不同作者，用 full_name 去重；切片边界重叠也靠这里兜底
  const seen = new Set();
  const deduped = all.filter((r) => !seen.has(r.full_name) && seen.add(r.full_name));
  // 已收下的仓库名（小写）：下面两份补抓名单按它判重，不必每个名字都线性扫一遍全量列表
  const seenLower = new Set(deduped.map((r) => r.full_name.toLowerCase()));
  const keep = (repo) => {
    deduped.push(repo);
    seen.add(repo.full_name);
    seenLower.add(repo.full_name.toLowerCase());
  };
  // 手动收录：topic 搜索之外逐仓库补抓；进了 repos 列表就同样参与快照与软删保护
  for (const full of MANUAL_REPOS) {
    if (seenLower.has(full.toLowerCase())) continue;
    const res = await gh(`/repos/${full}`);
    if (!res.ok) {
      console.warn(`  ⚠️ 手动收录 ${full} 抓取失败（${res.status}），本轮跳过`);
      continue;
    }
    keep(await res.json());
  }
  // npm 发现名单：已入库的全抓，新的限量补
  const names = npmDiscoveredRepos().filter((n) => !seenLower.has(n.toLowerCase()));
  if (names.length) {
    const known = new Set(
      (await client.execute("SELECT lower(full_name) AS f FROM plugins")).rows.map((r) => r.f),
    );
    const { have, fresh } = pickBatch(
      names,
      known,
      NPM_NEW_PER_RUN,
      Math.floor(Date.now() / 86_400_000) * NPM_NEW_PER_RUN,
    );
    console.log(`  npm 发现名单：已入库 ${have.length} 个，本轮候选 ${fresh.length}（共 ${names.length - have.length} 个未入库，成功 ${NPM_NEW_PER_RUN} 个即停）`);
    let added = 0;
    const haveSet = new Set(have);
    for (const full of [...have, ...fresh]) {
      if (!haveSet.has(full) && added >= NPM_NEW_PER_RUN) break;
      const res = await gh(`/repos/${full}`);
      if (!res.ok) {
        console.warn(`  ⚠️ npm 发现 ${full} 抓取失败（${res.status}），本轮跳过`);
        continue;
      }
      const repo = await res.json();
      // 改名/转移后 API 会重定向到新名，别重复入库
      if (!seen.has(repo.full_name)) {
        keep(repo);
        if (!haveSet.has(full)) added++;
      }
    }
  }
  return deduped;
}

/**
 * 单仓库贡献者数。失败返回 null（计入 failures，但不炸整轮）。
 * per_page=1 时 Link header 的 last 页码即总数；无 Link 说明只有 0/1 页。
 */
async function contributorCount(fullName) {
  try {
    const res = await gh(`/repos/${fullName}/contributors?per_page=1&anon=1`);
    if (res.status === 204) return 0; // 空仓库
    if (!res.ok) return null; // 403（列表过大）/ 404 等
    const link = res.headers.get("link") ?? "";
    const m = link.match(/[?&]page=(\d+)>;\s*rel="last"/);
    if (m) return Number(m[1]);
    const rows = await res.json();
    return Array.isArray(rows) ? rows.length : null;
  } catch {
    return null;
  }
}

/**
 * sync_runs 的 id 由脚本算好再绑进 INSERT，不交给两库各自的 AUTOINCREMENT。
 *
 * 双写的 INSERT 不带 id 时，Turso 与 D1 各按自己的 sqlite_sequence 发号，
 * 而两个序列早已不同（Turso 侧被历史运行推到 9000+，D1 是 dump 导入后从 32 起）——
 * 同一条运维日志会落成不同 id，check-db-consistency 的 MAX(id) 每晚都报漂移。
 * 读走 Turso（权威），显式发号后两库存的是同一行；显式 rowid 入库还会把
 * 两边的 sqlite_sequence 一起顶到同一个值，序列从此不再分叉。
 */
async function nextSyncRunId(client) {
  const rs = await client.execute("SELECT IFNULL(MAX(id), 0) + 1 AS id FROM sync_runs");
  return Number(rs.rows[0].id);
}

/** 简单并发池：不引依赖，顺序无关。 */
async function mapPool(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

// ---------- DDL ----------

const DDL = [
  `CREATE TABLE IF NOT EXISTS plugins (
    full_name      TEXT PRIMARY KEY,
    name           TEXT NOT NULL,
    owner          TEXT NOT NULL,
    url            TEXT NOT NULL,
    description    TEXT NOT NULL DEFAULT '',
    tags           TEXT NOT NULL DEFAULT '[]',
    language       TEXT NOT NULL DEFAULT '',
    stars          INTEGER NOT NULL DEFAULT 0,
    contributors   INTEGER,
    pushed_at      TEXT NOT NULL DEFAULT '',
    archived       INTEGER NOT NULL DEFAULT 0,
    first_seen_at  TEXT NOT NULL,
    last_synced_at TEXT NOT NULL,
    is_present     INTEGER NOT NULL DEFAULT 1,
    is_offtopic    INTEGER NOT NULL DEFAULT 0,  -- 蹭热度/与 DSH 无关，站点不展示（运营手工标记）
    is_insider     INTEGER NOT NULL DEFAULT 0,  -- 作者是内测用户
    is_featured    INTEGER NOT NULL DEFAULT 0,  -- 优质项目，插件页置顶
    featured_boost INTEGER NOT NULL DEFAULT 1,  -- 0 = 编辑推荐只留标记与徽标，不再置顶（运营降权，见 flag-plugin.mjs --boost）
    is_official    INTEGER NOT NULL DEFAULT 0,  -- 官方出品（DeepSeek 官方或官方生态组织）
    is_risky       INTEGER NOT NULL DEFAULT 0,  -- 风险/可疑（假冒官方仓库等，运营手工标记），仍展示但沉底并挂警示
    risk_note      TEXT,                        -- 风险说明（如指向被假冒的官方仓库链接），详情页展示
    category        TEXT NOT NULL DEFAULT '',   -- 分类 slug（枚举见 scripts/lib/categories.mjs），'' = 未分类
    category_manual INTEGER NOT NULL DEFAULT 0, -- 1 = 运营手工定的分类，自动分类不覆盖
    is_plugin        INTEGER,                   -- 1 = 确认是 DSH 插件（package.json 含 dsh.bundle），0 = 确认非插件，NULL = 未探测
    is_plugin_manual INTEGER NOT NULL DEFAULT 0, -- 1 = 运营手工定的插件归属，自动管道不覆盖
    score           INTEGER,                    -- 综合评分 0-100（scripts/lib/scoring.mjs），NULL = 未评
    score_detail    TEXT,                       -- 评分明细 JSON（分项/权重/AI 点评）
    scored_at       TEXT,                       -- 上次评分时间
    score_version   TEXT                        -- 评分算法版本
  )`,
  `CREATE TABLE IF NOT EXISTS plugin_i18n (
    full_name   TEXT NOT NULL,
    locale      TEXT NOT NULL,   -- zh / en / ja / ko
    description TEXT,            -- 卡片短描述（人工翻译，覆盖 GitHub 原文）
    intro       TEXT,            -- 详情页长介绍
    highlights  TEXT,            -- 亮点 JSON 数组
    updated_at  TEXT NOT NULL,
    PRIMARY KEY (full_name, locale)
  )`,
  `CREATE TABLE IF NOT EXISTS plugin_snapshots (
    full_name     TEXT NOT NULL,
    snapshot_date TEXT NOT NULL,
    stars         INTEGER NOT NULL,
    contributors  INTEGER,
    pushed_at     TEXT,
    PRIMARY KEY (full_name, snapshot_date)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_snapshots_date ON plugin_snapshots(snapshot_date)`,
  `CREATE TABLE IF NOT EXISTS sync_runs (
    id                   INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at           TEXT NOT NULL,
    finished_at          TEXT,
    status               TEXT NOT NULL,
    repo_count           INTEGER,
    contributor_failures INTEGER,
    error                TEXT
  )`,
];

/** 已有库的增量迁移；列已存在时 SQLite 会报 duplicate column，忽略即可。 */
const MIGRATIONS = [
  `ALTER TABLE plugins ADD COLUMN category TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE plugins ADD COLUMN category_manual INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE plugins ADD COLUMN score INTEGER`,
  `ALTER TABLE plugins ADD COLUMN score_detail TEXT`,
  `ALTER TABLE plugins ADD COLUMN scored_at TEXT`,
  `ALTER TABLE plugins ADD COLUMN score_version TEXT`,
  `ALTER TABLE plugins ADD COLUMN is_official INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE plugins ADD COLUMN install_cmd TEXT`, // 详情页安装命令覆盖（与语言无关，运营维护）
  // 安装方式探测（scripts/probe-install.mjs 填，规则见 scripts/lib/install.mjs）：
  // package.json / npm / GitHub Releases 的客观事实，最后三列是据此推出的结论。
  `ALTER TABLE plugins ADD COLUMN pkg_name TEXT`,
  `ALTER TABLE plugins ADD COLUMN pkg_version TEXT`,
  `ALTER TABLE plugins ADD COLUMN pkg_private INTEGER`,
  `ALTER TABLE plugins ADD COLUMN has_bundle INTEGER`, // package.json 声明了 dsh.bundle
  `ALTER TABLE plugins ADD COLUMN has_prepare INTEGER`,
  `ALTER TABLE plugins ADD COLUMN entry_needs_build INTEGER`, // 入口指向 lib/ dist/ 等构建产物
  `ALTER TABLE plugins ADD COLUMN npm_published INTEGER`,
  `ALTER TABLE plugins ADD COLUMN release_tgz_url TEXT`,
  `ALTER TABLE plugins ADD COLUMN release_tag TEXT`,
  `ALTER TABLE plugins ADD COLUMN release_prerelease INTEGER`,
  `ALTER TABLE plugins ADD COLUMN release_asset_name TEXT`,
  `ALTER TABLE plugins ADD COLUMN release_asset_size INTEGER`,
  `ALTER TABLE plugins ADD COLUMN release_asset_digest TEXT`,
  `ALTER TABLE plugins ADD COLUMN release_etag TEXT`, // 条件请求用：release 没变时 304 不计配额
  `ALTER TABLE plugins ADD COLUMN install_kind TEXT`, // release / npm / git / build-required / not-installable
  `ALTER TABLE plugins ADD COLUMN install_cmd_auto TEXT`, // 推导出的命令；install_cmd 为空时用它
  `ALTER TABLE plugins ADD COLUMN install_probed_at TEXT`,
  `ALTER TABLE plugins ADD COLUMN is_risky INTEGER NOT NULL DEFAULT 0`, // 风险/可疑（运营手工标记）
  `ALTER TABLE plugins ADD COLUMN risk_note TEXT`,
  `ALTER TABLE plugins ADD COLUMN is_plugin INTEGER`, // 1 = 确认是 DSH 插件（dsh.bundle），0 = 确认非插件，NULL = 未探测
  `ALTER TABLE plugins ADD COLUMN is_plugin_manual INTEGER NOT NULL DEFAULT 0`, // 1 = 人工标记，自动管道不覆盖
];

// ---------- 主流程 ----------

const client = db();
const startedAt = new Date().toISOString();

try {
  for (const sql of DDL) await client.execute(sql);
  for (const sql of MIGRATIONS) {
    try {
      await client.execute(sql);
    } catch (err) {
      if (!/duplicate column/i.test(String(err?.message ?? err))) throw err;
    }
  }

  console.log(
    ONLY.length ? `点名拉取 ${ONLY.join(", ")}…` : `拉取 topic:${TOPIC} 仓库…`,
  );
  const repos = await fetchRepos();
  console.log(`  ${repos.length} 个仓库`);

  let contributors;
  let failures = 0;
  if (SKIP_CONTRIBUTORS) {
    console.log("跳过贡献者数（--skip-contributors），沿用上一轮的值");
    contributors = new Array(repos.length).fill(null);
  } else {
    console.log(`逐仓库抓贡献者数（并发 ${CONCURRENCY}）…`);
    contributors = await mapPool(repos, CONCURRENCY, (r) =>
      contributorCount(r.full_name),
    );
    failures = contributors.filter((c) => c === null).length;
    console.log(`  完成，失败 ${failures} 个`);
  }

  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  // 增量 diff 预加载：读一次库内现状（D1 读比写便宜 1000 倍），只对真正有变化的仓库写 plugins，
  // 只对指标变化或满心跳周期的仓库写 plugin_snapshots，把每日 D1 写入量压低 90%+。
  const existingPlugins = new Map();
  const latestSnapshots = new Map();
  if (!ONLY.length) {
    const snapSince = new Date(Date.now() - 15 * 86_400_000).toISOString().slice(0, 10);
    const [pRs, sRs] = await Promise.all([
      client.execute(
        `SELECT full_name, name, owner, url, description, tags, language, stars,
                contributors, pushed_at, archived, is_present, category, category_manual, is_insider
         FROM plugins`,
      ),
      client.execute({
        sql: `SELECT full_name, MAX(snapshot_date) AS snapshot_date
              FROM plugin_snapshots
              WHERE snapshot_date >= ?
              GROUP BY full_name`,
        args: [snapSince],
      }),
    ]);
    for (const row of pRs.rows) existingPlugins.set(String(row.full_name), row);
    for (const row of sRs.rows) latestSnapshots.set(String(row.full_name), String(row.snapshot_date));
  }

  // 分类每天随仓库描述/topic 重算，但运营手工定的分类（category_manual=1）永不覆盖；
  // 内测白名单组织的仓库自动加 is_insider（只加不摘，手动标的照旧保留）
  const upserts = [];
  const snapshots = [];
  for (let i = 0; i < repos.length; i++) {
    const r = repos[i];
    const tagsJson = JSON.stringify(pluginTags(r.topics));
    const computedCategory = classifyPlugin({
      name: r.name,
      description: r.description ?? "",
      tags: pluginTags(r.topics),
    });
    const nextRow = {
      name: r.name,
      owner: r.owner.login,
      url: r.html_url,
      description: (r.description ?? "").trim(),
      tags: tagsJson,
      language: r.language ?? "",
      stars: r.stargazers_count ?? 0,
      contributors: contributors[i],
      pushed_at: r.pushed_at ?? "",
      archived: r.archived ? 1 : 0,
      category: computedCategory,
      is_insider: INSIDER_OWNERS.has(r.owner.login.toLowerCase()) ? 1 : 0,
    };

    const prev = ONLY.length ? undefined : existingPlugins.get(r.full_name);
    if (ONLY.length || pluginRowChanged(prev, nextRow)) {
      upserts.push({
        sql: `INSERT INTO plugins
                (full_name, name, owner, url, description, tags, language, stars,
                 contributors, pushed_at, archived, first_seen_at, last_synced_at, is_present, category, is_insider)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
              ON CONFLICT(full_name) DO UPDATE SET
                name = excluded.name, owner = excluded.owner, url = excluded.url,
                description = excluded.description, tags = excluded.tags,
                language = excluded.language, stars = excluded.stars,
                contributors = COALESCE(excluded.contributors, plugins.contributors),
                pushed_at = excluded.pushed_at, archived = excluded.archived,
                last_synced_at = excluded.last_synced_at, is_present = 1,
                category = CASE WHEN plugins.category_manual = 1
                                THEN plugins.category ELSE excluded.category END,
                is_insider = CASE WHEN excluded.is_insider = 1 THEN 1 ELSE plugins.is_insider END`,
        args: [
          r.full_name,
          nextRow.name,
          nextRow.owner,
          nextRow.url,
          nextRow.description,
          nextRow.tags,
          nextRow.language,
          nextRow.stars,
          nextRow.contributors,
          nextRow.pushed_at,
          nextRow.archived,
          now,
          now,
          nextRow.category,
          nextRow.is_insider,
        ],
      });
    }

    const latestSnapDate = ONLY.length ? null : (latestSnapshots.get(r.full_name) ?? null);
    if (
      ONLY.length ||
      snapshotDue({
        prevPlugin: prev,
        latestSnapshotDate: latestSnapDate,
        today,
        fullName: r.full_name,
        stars: nextRow.stars,
        contributors: nextRow.contributors,
        pushedAt: nextRow.pushed_at,
      })
    ) {
      snapshots.push({
        sql: `INSERT OR REPLACE INTO plugin_snapshots
                (full_name, snapshot_date, stars, contributors, pushed_at)
              VALUES (?, ?, ?, ?, ?)`,
        args: [
          r.full_name,
          today,
          nextRow.stars,
          nextRow.contributors,
          nextRow.pushed_at,
        ],
      });
    }
  }

  console.log(
    `写库：${upserts.length}/${repos.length} 条插件变更 + ${snapshots.length}/${repos.length} 条快照（跳过无变化行）…`,
  );
  const stmts = [...upserts, ...snapshots];
  for (let i = 0; i < stmts.length; i += 100) {
    await client.batch(stmts.slice(i, i + 100), "write");
  }

  // 全部 upsert 成功后才软删——中途崩溃不会把站点清空。
  // 点名轮次没有全量名单，跳过（见 ONLY 的注释）；只更新 is_present=1 且本轮消失的仓库，避免重复写已软删行。
  if (!ONLY.length) {
    const seen = new Set(repos.map((r) => r.full_name));
    const missing = [];
    for (const [fullName, row] of existingPlugins) {
      if (Number(row.is_present ?? 0) === 1 && !seen.has(fullName)) {
        missing.push({
          sql: `UPDATE plugins SET is_present = 0 WHERE full_name = ? AND is_present = 1`,
          args: [fullName],
        });
      }
    }
    if (missing.length > 0) {
      console.log(`软删摘掉 topic 的仓库：${missing.length} 条…`);
      for (let i = 0; i < missing.length; i += 100) {
        await client.batch(missing.slice(i, i + 100), "write");
      }
    }
  }

  // 跳过贡献者、或只点名了几个仓库的轮次都不算 ok——没刷全，运维日志里要能一眼看出来
  const status = ONLY.length
    ? "ok-only"
    : SKIP_CONTRIBUTORS
      ? "ok-no-contributors"
      : failures === 0
        ? "ok"
        : "partial";
  await client.execute({
    sql: `INSERT INTO sync_runs (id, started_at, finished_at, status, repo_count, contributor_failures)
          VALUES (?, ?, ?, ?, ?, ?)`,
    args: [
      await nextSyncRunId(client),
      startedAt,
      new Date().toISOString(),
      status,
      repos.length,
      failures,
    ],
  });
  console.log(`同步完成：${status}（${repos.length} 仓库，贡献者失败 ${failures}）`);
} catch (err) {
  console.error("同步失败：", err);
  try {
    await client.execute({
      sql: `INSERT INTO sync_runs (id, started_at, finished_at, status, error)
            VALUES (?, ?, ?, 'failed', ?)`,
      args: [
        await nextSyncRunId(client),
        startedAt,
        new Date().toISOString(),
        String(err?.message ?? err),
      ],
    });
  } catch {
    // 连日志都写不进去时只能靠退出码
  }
  process.exit(1);
}
