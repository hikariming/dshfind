/**
 * 云备份：把备份文件放到用户自己的 WebDAV 或 GitHub Gist。
 * 浏览器受跨域限制连不上大多数 WebDAV，所以由 Host 侧发请求。
 * 密码和 token 默认不落盘；用户勾选「记住」才写进 0600 文件，且只对保存时的地址和账号有效。
 */
import { chmod, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { dataFile } from "./state.js";

export const FILENAME = "dshfind-market-backup.json";
const LIMIT = 2_000_000;
const fail = (code, extra) => Object.assign(new Error(code), { code, extra });

/** 备份里有多少东西；不是本市场的备份返回 undefined。 */
export function summary(text) {
  try {
    const value = JSON.parse(text);
    if (value?.format !== "dshfind-market-backup/1" || !Array.isArray(value.plugins)) return undefined;
    const size = (v) => (v && typeof v === "object" ? Object.keys(v).length : 0);
    return { createdAt: String(value.createdAt ?? ""), plugins: value.plugins.length,
      items: value.plugins.length + size(value.manual) + size(value.state?.favorites) + size(value.state?.notes) + size(value.state?.groups) };
  } catch { return undefined; }
}

async function request(url, options, signal) {
  let response;
  try { response = await fetch(url, { ...options, signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)].filter(Boolean)) }); } catch { throw fail("network"); }
  if (response.status === 401 || response.status === 403) throw fail("auth");
  return response;
}
async function bodyOf(response) {
  if (Number(response.headers.get("content-length")) > LIMIT) throw fail("too-big");
  const text = await response.text();
  if (text.length > LIMIT) throw fail("too-big");
  return text;
}

function webdav({ url, username, secret }, signal) {
  let target;
  try { target = new URL(url); } catch { throw fail("bad-url"); }
  if (!/^https?:$/.test(target.protocol) || target.username || target.password) throw fail("bad-url");
  if (!target.pathname.endsWith(".json")) target.pathname = `${target.pathname.replace(/\/+$/, "")}/${FILENAME}`;
  const headers = { authorization: `Basic ${Buffer.from(`${username}:${secret}`).toString("base64")}` };
  const folder = new URL(".", target);
  return {
    async read() {
      const response = await request(target, { headers }, signal);
      // 坚果云等在文件夹不存在时返回 409
      if (response.status === 404 || response.status === 409) return undefined;
      if (!response.ok) throw fail("server", response.status);
      return bodyOf(response);
    },
    async write(content) {
      const put = () => request(target, { method: "PUT", headers: { ...headers, "content-type": "application/json" }, body: content }, signal);
      let response = await put();
      if (response.status === 404 || response.status === 409) {
        await request(folder, { method: "MKCOL", headers }, signal);
        response = await put();
      }
      if (!response.ok) throw fail("server", response.status);
    },
  };
}

function gist({ secret }, signal, api) {
  const headers = { authorization: `Bearer ${secret}`, accept: "application/vnd.github+json", "user-agent": "dshfind-market", "content-type": "application/json" };
  const call = async (path, options) => {
    const response = await request(`${api}${path}`, { ...options, headers }, signal);
    if (!response.ok) throw fail("server", response.status);
    return response.json();
  };
  /** 按文件名找，换电脑时不用记 Gist 编号。 */
  let known;
  const locate = () => (known ??= (async () => {
    for (let page = 1; page <= 5; page++) {
      const list = await call(`/gists?per_page=100&page=${page}`);
      const hit = list.find((g) => g.files?.[FILENAME]);
      if (hit) return hit.id;
      if (list.length < 100) return undefined;
    }
    return undefined;
  })());
  return {
    async read() {
      const id = await locate();
      if (!id) return undefined;
      const file = (await call(`/gists/${encodeURIComponent(id)}`)).files?.[FILENAME];
      if (!file || file.truncated) throw fail("too-big");
      return file.content;
    },
    async write(content) {
      const id = await locate();
      const files = { [FILENAME]: { content } };
      await (id ? call(`/gists/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ files }) })
        : call("/gists", { method: "POST", body: JSON.stringify({ description: "dshfind Market backup", public: false, files }) }));
    },
  };
}

export function openCloud({ file = dataFile("cloud.json"), gistApi = "https://api.github.com" } = {}) {
  const stored = async () => { try { return JSON.parse(await readFile(file, "utf8")); } catch { return undefined; } };
  const same = (a, b) => a?.kind === b.kind && (b.kind === "gist" || (a.url === b.url && a.username === b.username));
  const remember = async (value) => {
    await mkdir(dirname(file), { recursive: true });
    const temp = `${file}.${process.pid}.tmp`;
    await writeFile(temp, JSON.stringify(value), { mode: 0o600 });
    await chmod(temp, 0o600).catch(() => { /* 不支持权限位的文件系统 */ });
    await rename(temp, file);
  };
  return {
    /** 只告诉界面「已记住」，不把密码送回浏览器。 */
    async config() {
      const value = await stored();
      return value ? { kind: value.kind, url: value.url, username: value.username, remembered: true } : { remembered: false };
    },
    async run(input, signal) {
      if (input?.action === "forget") { await rm(file, { force: true }); return {}; }
      const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
      const target = { kind: input?.kind === "gist" ? "gist" : "webdav", url: text(input?.url, 2000), username: text(input?.username, 300) };
      const saved = await stored();
      const secret = (typeof input?.secret === "string" ? input.secret.trim() : "") || (same(saved, target) ? saved.secret : "");
      if (!secret) throw fail("no-secret");
      const store = target.kind === "gist" ? gist({ secret }, signal, gistApi) : webdav({ ...target, secret }, signal);
      const remote = await store.read();
      let result;
      if (input.action === "load") {
        if (remote === undefined) throw fail("empty");
        if (!summary(remote)) throw fail("foreign");
        result = { content: remote };
      } else if (input.action === "save") {
        const mine = summary(input.content);
        if (!mine || input.content.length > LIMIT) throw fail("bad-content");
        const theirs = remote === undefined ? undefined : summary(remote) ?? { items: Infinity };
        // 新电脑上还没装几个插件就点上传，会把云端那份好的冲掉
        if (theirs && theirs.items > mine.items && input.force !== true) throw fail("smaller", { createdAt: theirs.createdAt, plugins: theirs.plugins, mine: mine.plugins });
        await store.write(input.content);
        result = { saved: true };
      } else throw fail("bad-action");
      if (input.remember === true) await remember({ ...target, secret });
      else if (same(saved, target)) await rm(file, { force: true });
      return result;
    },
  };
}
