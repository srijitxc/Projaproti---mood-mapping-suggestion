import { useEffect } from "react";
import { Backdrop } from "./Poster";
import MetaLine from "./MetaLine";
import Card from "./Card";
import { CheckIcon, CloseIcon, PlayIcon, PlusIcon } from "./Icons";

const btn = "inline-flex items-center gap-2 rounded-lg px-5 py-2.5 font-bold";

export default function DetailModal({ t, movies, onClose, onPlay, inList, onToggleList, onOpen }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const more = movies.filter((x) => x.id !== t.id && x.genres.some((g) => t.genres.includes(g))).slice(0, 6);
  const saved = inList(t.id);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-[#05040a]/80 px-3 pb-10"
      style={{ paddingTop: "max(20px, env(safe-area-inset-top, 0px))" }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.title}
        onClick={(e) => e.stopPropagation()}
        className="relative mt-[4vh] w-full max-w-[860px] overflow-hidden rounded-2xl bg-panel"
      >
        <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-bg/70">
          <CloseIcon className="size-4" />
        </button>

        <div className="relative isolate flex min-h-[300px] items-end">
          <Backdrop t={t} />
          <div className="absolute inset-0 -z-[5] bg-gradient-to-t from-panel from-[2%] to-transparent to-70%" />
          <div className="grid gap-3 p-6">
            <h2 className="text-[clamp(28px,5vw,46px)] font-extrabold leading-none">{t.title}</h2>
            <div className="flex flex-wrap gap-2.5">
              <button onClick={() => onPlay(t.id)} className={`${btn} bg-accent text-accent-ink hover:brightness-110`}>
                <PlayIcon className="size-[18px]" /> Play
              </button>
              <button onClick={() => onToggleList(t.id)} className={`${btn} bg-fg/15 hover:bg-fg/25`}>
                {saved ? <CheckIcon className="size-[18px]" /> : <PlusIcon className="size-[18px]" />}
                {saved ? "In My List" : "My List"}
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-5 px-6 pb-7 pt-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="grid gap-3">
            <MetaLine t={t} />
            <p>{t.desc}</p>
          </div>
          <dl className="grid content-start gap-2 text-[13px] text-muted">
            <div><dt className="inline font-medium text-fg">Cast: </dt><dd className="inline">{t.cast?.length ? t.cast.join(", ") : "Not included in this dataset"}</dd></div>
            <div><dt className="inline font-medium text-fg">Genres: </dt><dd className="inline">{t.genres.join(", ")}</dd></div>
            <div><dt className="inline font-medium text-fg">Format: </dt><dd className="inline">{t.type}</dd></div>
          </dl>

          <div className="sm:col-span-2">
            <h3 className="mb-2 text-lg">More like this</h3>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-4">
              {more.map((m) => (
                <Card key={m.id} t={m} onOpen={onOpen} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
