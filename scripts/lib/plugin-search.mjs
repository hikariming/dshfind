/** 补全与列表共用的检索串。仅索引 buildInstall 已核验的带作用域 npm 包名。 */
export function suggestHayFor(p) {
  const hay = (p.full_name + " " + p.description + " " + p.tags.join(" ")).toLowerCase();
  const method = p.install.methods?.find(
    (m) => m.kind === "npm" && m.verification === "verified" && m.spec?.startsWith("@"),
  );
  if (!method) return hay;

  // 同名时仅增加一个字符。异名用换行隔开，保留原检索串与列表末尾语言字段的边界。
  const spec = method.spec.toLowerCase();
  return spec.slice(1) === p.full_name.toLowerCase() ? "@" + hay : spec + "\n" + hay;
}
