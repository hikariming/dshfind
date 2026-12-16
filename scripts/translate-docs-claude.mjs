#!/usr/bin/env node
/**
 * 批量调用本机 Claude Code CLI (Sonnet) 将 73 篇英文官方文档翻译到新语种（es / de / pt / fr / ru）。
 *
 * 关键优化（沿用 docs/seo-plan.md §7.1）：
 *   - 自动把 `<!-- BEGIN GENERATED cordis-surface --> ... <!-- END GENERATED cordis-surface -->`
 *     代码块替换为 `<!-- KEEP-GENERATED-N -->` 占位符，翻译后再原样回填，省 ~42% 翻译量且代码零走样。
 *   - JSONL 断点续传：每完成一篇立即落盘，中断重跑自动续接。
 *   - 自动生成 D1 批量 UPSERT SQL（is_translated = 1），可直接 wrangler d1 execute --file 导入。
 *
 * 用法：
 *   node scripts/translate-docs-claude.mjs \
 *     --input=/path/to/docs-en-raw.json \
 *     --checkpoint=/path/to/docs-5loc.jsonl \
 *     --sql-out=/path/to/docs-5loc-import.sql \
 *     --locales=es,de,pt,fr,ru [--concurrency=6] [--model=sonnet]
 */
import { spawn } from "node:child_process";
import fs from "node:fs";

const CLAUDE_BIN = process.env.CLAUDE_BIN || "/Users/peimin/.local/bin/claude";
const LOCALE_NAMES = {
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

const inputPath = opt("input", "");
const checkpointPath = opt("checkpoint", "");
const sqlOutPath = opt("sql-out", "");
const locales = opt("locales", "es,de,pt,fr,ru").split(",").map((s) => s.trim()).filter(Boolean);
const concurrency = Number(opt("concurrency", "6"));
const model = opt("model", "sonnet");

if (!inputPath || !checkpointPath) {
  console.error("Missing --input or --checkpoint");
  process.exit(1);
}

const rawJson = JSON.parse(fs.readFileSync(inputPath, "utf8"));
const enDocs = Array.isArray(rawJson) && rawJson[0]?.results ? rawJson[0].results : rawJson;

const GEN_BLOCK_RE = /<!--\s*BEGIN GENERATED[^>]*-->[\s\S]*?<!--\s*END GENERATED[^>]*-->/g;

function stripGenerated(body) {
  const blocks = [];
  const stripped = body.replace(GEN_BLOCK_RE, (m) => {
    const idx = blocks.length;
    blocks.push(m);
    return `<!-- KEEP-GENERATED-${idx} -->`;
  });
  return { stripped, blocks };
}

function restoreGenerated(body, blocks) {
  let out = body;
  for (let i = 0; i < blocks.length; i++) {
    const token = `<!-- KEEP-GENERATED-${i} -->`;
    if (out.includes(token)) {
      out = out.replace(token, () => blocks[i]);
    } else {
      // 如果模型丢失占位符，安全追加在文末避免丢 API 块
      out = `${out.trimEnd()}\n\n${blocks[i]}\n`;
    }
  }
  return out;
}

// 读 checkpoint
const doneMap = new Map();
const keyOf = (section, slug, locale) => `${section}/${slug}::${locale}`;
if (fs.existsSync(checkpointPath)) {
  for (const line of fs.readFileSync(checkpointPath, "utf8").split("\n").filter(Boolean)) {
    try {
      const rec = JSON.parse(line);
      if (rec?.section && rec?.slug && rec?.locale && rec?.title && rec?.body) {
        doneMap.set(keyOf(rec.section, rec.slug, rec.locale), rec);
      }
    } catch {}
  }
}

// 构造全部 (doc, locale) 任务
const tasks = [];
for (const doc of enDocs) {
  for (const loc of locales) {
    if (!doneMap.has(keyOf(doc.section, doc.slug, loc))) {
      tasks.push({ doc, loc });
    }
  }
}

console.log(
  `官方文档总任务 ${enDocs.length * locales.length} 篇（${enDocs.length} × ${locales.length} 语），已完成 ${doneMap.size}，待翻译 ${tasks.length}（concurrency=${concurrency}）`,
);

function runClaude(prompt, timeoutMs = 240_000) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      CLAUDE_BIN,
      ["-p", "--model", model, "--no-session-persistence", "--tools=", "--output-format", "text"],
      { stdio: ["pipe", "pipe", "pipe"] },
    );
    let stdout = "";
    let stderr = "";
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      child.kill("SIGKILL");
      reject(new Error(`Timeout after ${timeoutMs}ms`));
    }, timeoutMs);
    child.stdout.on("data", (d) => { stdout += d.toString(); });
    child.stderr.on("data", (d) => { stderr += d.toString(); });
    child.on("close", (code) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (code !== 0) reject(new Error(`Exit ${code}: ${stderr.slice(0, 300)}`));
      else resolve(stdout);
    });
    child.stdin.write(prompt);
    child.stdin.end();
  });
}

const DELIM_TITLE = "===DSHFIND_TITLE===";
const DELIM_SUMMARY = "===DSHFIND_SUMMARY===";
const DELIM_BODY = "===DSHFIND_BODY===";

function buildDocPrompt(doc, loc, strippedBody) {
  const langName = LOCALE_NAMES[loc] ?? loc;
  return `You are a senior technical documentation translator translating official DeepSeek Harness (DSH / Cordis) documentation into idiomatic ${langName}.

Rules:
1. Preserve ALL Markdown structure (headings, tables, lists, links, inline code, fenced code blocks).
2. Do NOT translate code identifiers, CLI commands, file paths, JSON keys, URLs, or brand terms ("DeepSeek Harness", "DSH", "Cordis", "MCP").
3. Preserve EVERY \`<!-- KEEP-GENERATED-N -->\` placeholder EXACTLY as-is on its own line.
4. Translate title, summary (1-2 concise sentences), and body faithfully into natural developer ${langName}.
5. Output using EXACTLY these 3 delimiters and nothing before the first delimiter:
${DELIM_TITLE}
<translated title>
${DELIM_SUMMARY}
<translated summary>
${DELIM_BODY}
<translated markdown body>

Source Title: ${doc.title}
Source Summary: ${doc.summary ?? ""}
Source Markdown Body:
${strippedBody}`;
}

function parseDelimited(raw, fallbackSummary) {
  const iT = raw.indexOf(DELIM_TITLE);
  const iS = raw.indexOf(DELIM_SUMMARY);
  const iB = raw.indexOf(DELIM_BODY);
  if (iT === -1 || iS === -1 || iB === -1 || !(iT < iS && iS < iB)) {
    throw new Error(`Missing delimiters in output: ${raw.slice(0, 140)}`);
  }
  const title = raw.slice(iT + DELIM_TITLE.length, iS).trim().replace(/\s+/g, " ");
  const summary = raw.slice(iS + DELIM_SUMMARY.length, iB).trim().replace(/\s+/g, " ") || fallbackSummary || "";
  const body = raw.slice(iB + DELIM_BODY.length).trim();
  if (!title || body.length < 30) {
    throw new Error(`Empty title or too-short body (${body.length} chars)`);
  }
  return { title, summary, body };
}

let completed = 0;
let cursor = 0;
const failed = [];

async function worker() {
  while (cursor < tasks.length) {
    const { doc, loc } = tasks[cursor++];
    const { stripped, blocks } = stripGenerated(String(doc.body));
    const t0 = Date.now();
    let ok = false;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const raw = await runClaude(buildDocPrompt(doc, loc, stripped), 240_000);
        const parsed = parseDelimited(raw, doc.summary);
        const restoredBody = restoreGenerated(parsed.body, blocks);
        const rec = {
          section: doc.section,
          slug: doc.slug,
          locale: loc,
          title: parsed.title,
          summary: parsed.summary,
          body: restoredBody,
          source_path: doc.source_path,
          source_sha: doc.source_sha,
          source_hash: doc.source_hash,
          nav_order: doc.nav_order,
        };
        doneMap.set(keyOf(doc.section, doc.slug, loc), rec);
        fs.appendFileSync(checkpointPath, JSON.stringify(rec) + "\n", "utf8");
        completed++;
        const sec = ((Date.now() - t0) / 1000).toFixed(1);
        if (completed % 10 === 0 || completed === tasks.length) {
          console.log(`✅ 进度 ${doneMap.size}/${enDocs.length * locales.length} | 最新: ${doc.section}/${doc.slug} [${loc}] (${sec}s)`);
        }
        ok = true;
        break;
      } catch (err) {
        console.warn(`⚠️ ${doc.section}/${doc.slug} [${loc}] attempt ${attempt}: ${String(err.message).slice(0, 160)}`);
        if (attempt < 3) await new Promise((r) => setTimeout(r, 3000 * attempt));
      }
    }
    if (!ok) failed.push(`${doc.section}/${doc.slug} [${loc}]`);
  }
}

const tStart = Date.now();
await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, tasks.length)) }, () => worker()));

const mins = ((Date.now() - tStart) / 60000).toFixed(1);
console.log(`\n🎉 文档翻译阶段完成：${doneMap.size}/${enDocs.length * locales.length} 篇（耗时 ${mins} 分钟，失败 ${failed.length} 篇）`);
if (failed.length) console.log("失败列表:", failed);

if (sqlOutPath) {
  const now = new Date().toISOString();
  const sqlStr = (s) => (s == null ? "NULL" : `'${String(s).replace(/'/g, "''")}'`);
  const stmts = [];
  for (const rec of doneMap.values()) {
    stmts.push(
      `INSERT INTO docs_pages (section, slug, locale, title, summary, body, source_path, source_sha, source_hash, is_translated, nav_order, updated_at) VALUES (${sqlStr(rec.section)}, ${sqlStr(rec.slug)}, ${sqlStr(rec.locale)}, ${sqlStr(rec.title)}, ${sqlStr(rec.summary)}, ${sqlStr(rec.body)}, ${sqlStr(rec.source_path)}, ${sqlStr(rec.source_sha)}, ${sqlStr(rec.source_hash)}, 1, ${Number(rec.nav_order ?? 0)}, ${sqlStr(now)}) ON CONFLICT(section, slug, locale) DO UPDATE SET title = excluded.title, summary = excluded.summary, body = excluded.body, source_path = excluded.source_path, source_sha = excluded.source_sha, source_hash = excluded.source_hash, is_translated = 1, nav_order = excluded.nav_order, updated_at = excluded.updated_at;`,
    );
  }
  fs.writeFileSync(sqlOutPath, stmts.join("\n") + "\n", "utf8");
  console.log(`📦 已写出文档导入 SQL：${stmts.length} 条 → ${sqlOutPath}`);
}
