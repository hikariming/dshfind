/** 截图条、主题封面与大图查看。 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { T } from "./i18n.ts";
import { mirror } from "./media.ts";
import { loadShots } from "./net.ts";

/** 加载失败先换镜像，再失败或者尺寸太小（多半是图标）就不显示。 */
function Shot({ src, alt, onGone, onReady }: { src: string; alt: string; onGone: () => void; onReady?: (url: string) => void }): ReactNode {
  const [url, setUrl] = useState(src);
  return <img src={url} alt={alt} loading="lazy" referrerPolicy="no-referrer"
    onError={() => { const other = mirror(src); if (other && url !== other) setUrl(other); else onGone(); }}
    onLoad={(e) => { const { naturalWidth: w, naturalHeight: h } = e.currentTarget; if (w < 320 || h < 120) onGone(); else onReady?.(url); }} />;
}

export function Shots({ repo, title, t }: { repo: string; title: string; t: T }): ReactNode {
  const [all, setAll] = useState<string[]>([]);
  const [ready, setReady] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<number>();
  useEffect(() => {
    let live = true;
    loadShots(repo).then((list) => { if (live) setAll(list); }, () => { /* 截图只是补充 */ });
    return () => { live = false; };
  }, [repo]);
  if (all.length === 0) return null;
  const usable = all.filter((src) => ready[src]);
  return (
    <section aria-label={t("shots")} className={usable.length ? "" : "dshf-wait"}>
      <ul className="dshf-shots">{all.map((src) => <li key={src} hidden={!ready[src] && usable.length > 0}>
        <button type="button" aria-label={t("enlarge", { name: title })} disabled={!ready[src]} onClick={() => setOpen(usable.indexOf(src))}>
          <Shot src={src} alt="" onGone={() => setAll((list) => list.filter((s) => s !== src))} onReady={(url) => setReady((r) => ({ ...r, [src]: url }))} />
        </button></li>)}</ul>
      {open !== undefined && usable[open] && <Lightbox images={usable.map((src) => ready[src])} at={open} title={title} move={setOpen} close={() => setOpen(undefined)} t={t} />}
    </section>
  );
}

function Lightbox({ images, at, title, move, close, t }: { images: string[]; at: number; title: string; move: (at: number) => void; close: () => void; t: T }): ReactNode {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const go = (step: number): void => move((at + step + images.length) % images.length);
  return (
    <dialog ref={ref} className="dshf dshf-light" aria-label={title} onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
      <img src={images[at]} alt={`${title} ${at + 1}/${images.length}`} referrerPolicy="no-referrer" />
      <div className="dshf-row">
        {images.length > 1 && <><button type="button" className="dshf-btn" onClick={() => go(-1)}>{t("previous")}</button><span>{at + 1} / {images.length}</span><button type="button" className="dshf-btn" onClick={() => go(1)}>{t("next")}</button></>}
        <button type="button" className="dshf-btn" autoFocus onClick={close}>{t("close")}</button>
      </div>
    </dialog>
  );
}

/** 滚到才去读 README，没有合适的图就显示占位色块。 */
export function Cover({ repo, name }: { repo: string | undefined; name: string }): ReactNode {
  const ref = useRef<HTMLSpanElement>(null);
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    if (!repo || !ref.current) return;
    let live = true;
    const watch = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      watch.disconnect();
      loadShots(repo).then((shots) => { if (live) setList(shots); }, () => { /* 保留占位 */ });
    }, { rootMargin: "200px" });
    watch.observe(ref.current);
    return () => { live = false; watch.disconnect(); };
  }, [repo]);
  return <span ref={ref} className="dshf-cover"><span aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
    {list[0] && <Shot key={list[0]} src={list[0]} alt="" onGone={() => setList((l) => l.slice(1))} />}</span>;
}
