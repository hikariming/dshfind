/** dshfind 网站上的插件讨论。这里只读；发表要登录网站，所以跳到浏览器里写。 */
import { useEffect, useState, type ReactNode } from "react";
import type { T } from "./i18n.ts";
import { loadDiscussion, type Discussion } from "./net.ts";

const SITE = ["zh", "en", "ja", "ko", "es", "de", "pt", "fr", "ru"];
export function Comments({ repo, language, t }: { repo: string; language: string; t: T }): ReactNode {
  const [data, setData] = useState<Discussion | null>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    // 刚在网站上写完回来时要看得到，所以回到窗口就重读
    const read = (): void => { loadDiscussion(repo).then((d) => { if (live) setData(d); }, () => { if (live) setData((old) => old ?? null); }); };
    read();
    window.addEventListener("focus", read);
    return () => { live = false; window.removeEventListener("focus", read); };
  }, [repo, attempt]);
  const lang = language.toLowerCase().split("-")[0];
  const day = (iso: string): string => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(language); };
  return (
    <section aria-label={t("comments")} className="dshf-comments">
      <div className="dshf-row"><h4 className="dshf-grow">{t("comments")}{data?.comments.length ? ` · ${data.comments.length}` : ""}</h4>
        {data && <span className="dshf-muted">{t("votes", { up: data.up, down: data.down })}</span>}
        <a className="dshf-btn" href={`https://dshfind.com/${SITE.includes(lang) ? lang : "en"}/plugins/${repo}#discussion`} target="_blank" rel="noopener noreferrer">{t("writeComment")}</a></div>
      {data === null && <p role="alert">{t("commentsFailed")} <button type="button" className="dshf-link" onClick={() => { setData(undefined); setAttempt(attempt + 1); }}>{t("retry")}</button></p>}
      {data?.comments.length === 0 && <p className="dshf-muted">{t("noComments")}</p>}
      <ul>{data?.comments.map((c) => <li key={c.id} className="dshf-comment">
        <p className="dshf-muted"><strong>@{c.author.login}</strong> · {day(c.created_at)}{c.kind === "issue" && <> <span className="dshf-tag dshf-warn">{t("issue")}</span></>}</p>
        <p className="dshf-intro">{c.body_md}</p>
      </li>)}</ul>
    </section>
  );
}
