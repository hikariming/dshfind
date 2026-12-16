#!/usr/bin/env node
/**
 * 批量调用本机 Claude Code CLI (Sonnet) 为可索引核心插件补齐 zh / en / ja / ko 四语言 description。
 *
 * 特性：
 *   - 断点续传：每批成功立刻落盘 JSONL checkpoint，中断后重跑自动跳过已完成项
 *   - 并发控制：默认 5 路并行（--concurrency=5），每批 40 条（--batch=40）
 *   - 严格校验：自动剥离 markdown 代码围栏、校验四语言齐全、失败自动重试（最多 3 次）
 *   - 导出 D1 批量导入 SQL（--sql-out），支持直接通过 wrangler d1 execute --file 写入
 *
 * 用法：
 *   node scripts/translate-i18n-claude.mjs \
 *     --input=/path/to/candidates.json \
 *     --checkpoint=/path/to/translated.jsonl \
 *     --sql-out=/path/to/import.sql \
 *     [--batch=40] [--concurrency=5] [--model=sonnet]
 */
import { spawn } from "node:child_process";
import fs from "node:fs";

const CLAUDE_BIN = process.env.CLAUDE_BIN || "/Users/peimin/.local/bin/claude";
const LOCALE_NAMES = {
  zh: "Simplified Chinese (简体中文)",
  en: "English",
  ja: "Japanese (日本語)",
  ko: "Korean (한국어)",
  es: "Spanish (Español)",
  de: "German (Deutsch)",
  pt: "Brazilian Portuguese (Português)",
  fr: "French (Français)",
  ru: "Russian (Русский)",
};

const argv = process.argv.slice(2);
const opt = (name, dflt) => {
  const prefix = `--${name}=`;
  const hit = argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : dflt;
};

const LOCALES = opt("locales", "zh,en,ja,ko")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const inputPath = opt("input", "");
const checkpointPath = opt("checkpoint", "");
const sqlOutPath = opt("sql-out", "");
const batchSize = Number(opt("batch", "40"));
const concurrency = Number(opt("concurrency", "5"));
const model = opt("model", "sonnet");

if (!inputPath || !checkpointPath) {
  console.error("Usage: translate-i18n-claude.mjs --input=... --checkpoint=... [--sql-out=...] [--batch=40] [--concurrency=5]");
  process.exit(1);
}

const candidates = JSON.parse(fs.readFileSync(inputPath, "utf8"));

// 读取已有 checkpoint（断点续传）
const doneMap = new Map();
if (fs.existsSync(checkpointPath)) {
  const lines = fs.readFileSync(checkpointPath, "utf8").split("\n").filter(Boolean);
  for (const line of lines) {
    try {
      const rec = JSON.parse(line);
      if (rec?.fullName && LOCALES.every((l) => typeof rec[l] === "string" && rec[l].trim().length > 0)) {
        doneMap.set(rec.fullName, rec);
      }
    } catch {}
  }
}

const pending = candidates.filter((c) => !doneMap.has(c.fullName));
console.log(
  `总候选 ${candidates.length} 个，已完成 ${doneMap.size} 个，本次待翻译 ${pending.length} 个（model=${model}, batch=${batchSize}, concurrency=${concurrency}）`,
);

function buildPrompt(batch) {
  const payload = batch.map((item) => ({
    id: item.fullName,
    name: item.name,
    category: item.category,
    tags: item.tags,
    description: item.description,
  }));

  const langLines = LOCALES.map((l) => `- "${l}": ${LOCALE_NAMES[l] ?? l}`).join("\n");
  const schemaLines = LOCALES.map((l) => `    "${l}": "..."`).join(",\n");

  return `You are a technical localization specialist for dshfind.com, the plugin marketplace for DeepSeek Harness (DSH, built on Cordis).

Translate and localize each plugin's description into natural, concise, SEO-friendly developer copy in all ${LOCALES.length} languages:
${langLines}

Rules:
1. Keep technical terms natural (keep "DeepSeek Harness", "DSH", "Cordis", "MCP", "Agent", "TUI", "CLI", "Skills", plugin repo names as-is).
2. If the source description is already fluent in one of the target languages, keep/lightly polish it for that language and translate faithfully into the others.
3. Keep each localized description concise (1-2 sentences, ideally 20-160 characters, plain text, no markdown links, no emoji spam).
4. Do NOT omit any item. Every input "id" MUST appear as a top-level key in your output JSON.
5. Output ONLY a single valid JSON object with no explanation, no markdown fence, no extra text.

Output schema:
{
  "owner/repo": {
${schemaLines}
  }
}

Input plugins (${payload.length} items):
${JSON.stringify(payload)}`;
}

function runClaude(prompt, timeoutMs = 150_000) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      CLAUDE_BIN,
      ["-p", "--model", model, "--no-session-persistence", "--tools=", "--output-format", "text"],
      { stdio: ["pipe", "pipe", "pipe"] },
    );
    let stdout = "";
    let stderr = "";
    let finished = false;

    const timer = setTimeout(() => {
      if (finished) return;
      finished = true;
      child.kill("SIGKILL");
      reject(new Error(`Claude timeout after ${timeoutMs}ms`));
    }, timeoutMs);

    child.stdout.on("data", (d) => { stdout += d.toString(); });
    child.stderr.on("data", (d) => { stderr += d.toString(); });
    child.on("error", (err) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      if (code !== 0) {
        reject(new Error(`Claude exited ${code}: ${stderr.slice(0, 300)} ${stdout.slice(0, 200)}`));
      } else {
        resolve(stdout);
      }
    });

    child.stdin.write(prompt);
    child.stdin.end();
  });
}

function extractJsonObject(raw) {
  let s = raw.trim();
  // 剥离可能的 ```json ... ``` 围栏
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) s = fence[1].trim();
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error(`No JSON object found in output: ${s.slice(0, 160)}`);
  }
  return JSON.parse(s.slice(start, end + 1));
}

function appendCheckpoint(records) {
  if (records.length === 0) return;
  const chunk = records.map((r) => JSON.stringify(r)).join("\n") + "\n";
  fs.appendFileSync(checkpointPath, chunk, "utf8");
}

async function processBatch(batch, batchIdx, totalBatches) {
  const t0 = Date.now();
  let remaining = batch;
  const collected = [];

  for (let attempt = 1; attempt <= 3 && remaining.length > 0; attempt++) {
    try {
      const raw = await runClaude(buildPrompt(remaining));
      const parsed = extractJsonObject(raw);
      const stillMissing = [];
      for (const item of remaining) {
        const entry = parsed[item.fullName];
        if (
          entry &&
          LOCALES.every((l) => typeof entry[l] === "string" && entry[l].trim().length > 0)
        ) {
          const rec = { fullName: item.fullName };
          for (const l of LOCALES) rec[l] = entry[l].trim().replace(/\s+/g, " ");
          collected.push(rec);
          doneMap.set(rec.fullName, rec);
        } else {
          stillMissing.push(item);
        }
      }
      remaining = stillMissing;
      if (remaining.length > 0 && attempt < 3) {
        console.log(`  [batch ${batchIdx + 1}/${totalBatches}] 重试漏项 ${remaining.length} 条 (attempt ${attempt + 1})…`);
      }
    } catch (err) {
      console.warn(
        `  ⚠️ [batch ${batchIdx + 1}/${totalBatches}] attempt ${attempt} 失败: ${String(err.message).slice(0, 180)}`,
      );
      if (attempt < 3) await new Promise((r) => setTimeout(r, 3000 * attempt));
    }
  }

  appendCheckpoint(collected);
  const sec = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(
    `✅ [batch ${batchIdx + 1}/${totalBatches}] 完成 ${collected.length}/${batch.length} 条（${sec}s）| 累计 ${doneMap.size}/${candidates.length}`,
  );
  return remaining;
}

// 切批并发跑
const batches = [];
for (let i = 0; i < pending.length; i += batchSize) {
  batches.push(pending.slice(i, i + batchSize));
}

const failedItems = [];
let cursor = 0;
async function worker() {
  while (cursor < batches.length) {
    const idx = cursor++;
    const missed = await processBatch(batches[idx], idx, batches.length);
    if (missed.length) failedItems.push(...missed);
  }
}

const tStart = Date.now();
await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, batches.length)) }, () => worker()));

// 如果还有零星漏网，最后单独补跑一轮小批次
if (failedItems.length > 0) {
  console.log(`\n🔁 补扫遗漏条目 ${failedItems.length} 条…`);
  for (let i = 0; i < failedItems.length; i += 20) {
    await processBatch(failedItems.slice(i, i + 20), 0, 1);
  }
}

const totalMin = ((Date.now() - tStart) / 60000).toFixed(1);
console.log(`\n🎉 全部翻译阶段结束：累计完成 ${doneMap.size}/${candidates.length} 个插件（耗时 ${totalMin} 分钟）`);

// 导出批量 D1 Upsert SQL（只写 description，保留已有 intro / highlights，且绝不覆盖已有 description！）
if (sqlOutPath) {
  const now = new Date().toISOString();
  const sqlStr = (s) => `'${String(s).replace(/'/g, "''")}'`;
  const stmts = [];
  for (const rec of doneMap.values()) {
    for (const loc of LOCALES) {
      stmts.push(
        `INSERT INTO plugin_i18n (full_name, locale, description, updated_at) VALUES (${sqlStr(rec.fullName)}, ${sqlStr(loc)}, ${sqlStr(rec[loc])}, ${sqlStr(now)}) ON CONFLICT(full_name, locale) DO UPDATE SET description = COALESCE(NULLIF(plugin_i18n.description, ''), excluded.description), updated_at = excluded.updated_at;`,
      );
    }
  }
  fs.writeFileSync(sqlOutPath, stmts.join("\n") + "\n", "utf8");
  console.log(`📦 已生成 D1 批量导入 SQL：${stmts.length} 条 UPSERT → ${sqlOutPath}`);
}
