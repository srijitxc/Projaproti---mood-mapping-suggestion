import { useEffect, useState } from "react";
import { Backdrop } from "./Poster";
import MetaLine from "./MetaLine";
import { CheckIcon, InfoIcon, PlayIcon, PlusIcon } from "./Icons";

const btn = "inline-flex items-center gap-2 rounded-lg px-5 py-2.5 font-bold";

export default function Hero({ movies, onPlay, onOpen, inList, onToggleList }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || movies.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % Math.min(movies.length, 5)), 9000);
    return () => clearInterval(id);
  }, [movies.length, paused]);

  if (!movies.length) return null;

  const featured = movies.slice(0, 5);
  const t = featured[index % featured.length];
  const saved = inList(t.id);

  return (
    <section
      aria-label="Featured"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative isolate mt-1 flex min-h-[380px] items-end overflow-hidden rounded-[20px] sm:min-h-[420px]"
    >
      <Backdrop t={t} glyph />
      <div className="absolute inset-0 -z-[5] bg-gradient-to-r from-bg/90 via-bg/50 to-bg/10" />
      <div className="absolute inset-0 -z-[5] bg-gradient-to-t from-bg to-transparent to-40%" />

      <div className="grid max-w-[640px] gap-3.5 p-5 sm:p-10">
        <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-muted">
          <span className="rounded-sm border border-line px-1.5 text-xs text-fg">Featured film</span>
          <span>{t.genres.join(" · ")}</span>
        </div>
        <h1 className="text-[clamp(34px,6vw,68px)] font-extrabold leading-none">{t.title}</h1>
        <MetaLine t={t} />
        <p className="max-w-[52ch] text-[#d9d4e4]">{t.desc}</p>
        <div className="flex flex-wrap gap-2.5">
          <button onClick={() => onPlay(t.id)} className={`${btn} bg-accent text-accent-ink hover:brightness-110`}>
            <PlayIcon className="size-[18px]" /> Play
          </button>
          <button onClick={() => onToggleList(t.id)} className={`${btn} bg-fg/15 hover:bg-fg/25`}>
            {saved ? <CheckIcon className="size-[18px]" /> : <PlusIcon className="size-[18px]" />}
            {saved ? "In My List" : "My List"}
          </button>
          <button onClick={() => onOpen(t.id)} className={`${btn} bg-fg/15 hover:bg-fg/25`}>
            <InfoIcon className="size-[18px]" /> More info
          </button>
        </div>
      </div>

      <div className="absolute bottom-5 right-5 flex gap-1.5">
        {featured.map((movie, i) => (
          <button
            key={movie.id}
            onClick={() => setIndex(i)}
            aria-label={`Show ${movie.title}`}
            aria-current={i === index}
            className="h-2 w-2 rounded-full bg-fg/35 p-0 aria-[current=true]:w-[22px] aria-[current=true]:bg-accent"
          />
        ))}
      </div>
    </section>
  );
}
