/** 更新说明：装的版本到新版本之间改了什么。点开才查。 */
import { useEffect, useState, type ReactNode } from "react";
import type { T } from "./i18n.ts";
import { loadNotes } from "./net.ts";
import type { Note } from "./notes.ts";

export function Notes({ name, repo, from, to, t }: { name: string; repo: string | undefined; from: string; to: string; t: T }): ReactNode {
  const [notes, setNotes] = useState<Note[]>();
  useEffect(() => {
    let live = true;
    loadNotes(name, repo, from, to).then((n) => { if (live) setNotes(n); });
    return () => { live = false; };
  }, [name, repo, from, to]);
  return (
    <div className="dshf-note dshf-changes">
      {notes === undefined ? <p role="status">{t("readingNotes")}</p> : notes.length === 0 ? <p>{t("noNotes")}</p>
        : notes.map((n) => <section key={n.version}><h4>{n.version}</h4><p className="dshf-intro">{n.text}</p></section>)}
      {repo && <p><a href={`https://github.com/${repo}/releases`} target="_blank" rel="noopener noreferrer">{t("onGithub")}</a></p>}
    </div>
  );
}
