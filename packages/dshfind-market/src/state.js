/** 收藏、备注、分组：只存在本机 DSH 目录里。所有改动走 reduce，多个窗口同时改也不会互相覆盖。 */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

const LIMIT = 2000;
const NAME = /^(?:@[a-z0-9~_.-]+\/)?[a-z0-9~_.-]+$/i;
const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const validName = (name) => typeof name === "string" && name.length <= 214 && NAME.test(name) && !["__proto__", "constructor", "prototype"].includes(name);

/** 读入的内容可能来自手改文件或别人的备份，逐项校验。 */
export function clean(raw) {
  const map = (value, max) => Object.fromEntries(Object.entries(value && typeof value === "object" ? value : {})
    .filter(([name]) => validName(name)).map(([name, v]) => [name, text(v, max)]).filter(([, v]) => v).slice(0, LIMIT));
  return {
    favorites: [...new Set((Array.isArray(raw?.favorites) ? raw.favorites : []).filter(validName))].slice(0, LIMIT),
    notes: map(raw?.notes, 300),
    groups: map(raw?.groups, 40),
    // 更新提醒默认开
    remind: raw?.remind !== false,
  };
}

export function reduce(state, op) {
  if (op?.kind === "merge") {
    const other = clean(op.state);
    // 合并备份时以本机已有的内容为准
    return clean({ favorites: [...state.favorites, ...other.favorites], notes: { ...other.notes, ...state.notes }, groups: { ...other.groups, ...state.groups }, remind: state.remind });
  }
  if (op?.kind === "remind") return clean({ ...state, remind: op.on === true });
  if (!validName(op?.name)) throw new Error("invalid name");
  if (op.kind === "favorite") {
    const rest = state.favorites.filter((n) => n !== op.name);
    return clean({ ...state, favorites: op.on ? [op.name, ...rest] : rest });
  }
  if (op.kind === "note") return clean({ ...state, notes: { ...state.notes, [op.name]: op.text } });
  if (op.kind === "group") return clean({ ...state, groups: { ...state.groups, [op.name]: op.text } });
  throw new Error("invalid operation");
}

export const dataFile = (name) => join(process.env.DSH_HOME || join(homedir(), ".dsh"), "dshfind-market", name);

export function openState(file = dataFile("state.json")) {
  let queue = Promise.resolve();
  const read = async () => {
    let raw;
    try { raw = await readFile(file, "utf8"); } catch (error) { if (error.code === "ENOENT") return clean(); throw error; }
    // 文件坏了就报错，不能当成空的再覆盖掉
    return clean(JSON.parse(raw));
  };
  const update = (op) => {
    const run = queue.then(async () => {
      const next = reduce(await read(), op);
      await mkdir(dirname(file), { recursive: true });
      const temp = `${file}.${process.pid}.tmp`;
      await writeFile(temp, JSON.stringify(next, null, 2));
      await rename(temp, file);
      return next;
    });
    queue = run.catch(() => {});
    return run;
  };
  return { read, update };
}
