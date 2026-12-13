import { useRef } from "react";
import Card from "./Card";
import { ChevronLeft, ChevronRight } from "./Icons";

export default function Row({ title, movies, onOpen, ranked = false, progress }) {
  const track = useRef(null);
  const scroll = (dir) =>
    track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.85, behavior: "smooth" });

  if (!movies.length) return null;

  return (
    <section className="mt-7" aria-label={title}>
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-xl font-bold">{title}</h2>
        <div className="hidden gap-1.5 sm:flex">
          <button onClick={() => scroll(-1)} aria-label={`Scroll ${title} left`} className="grid size-8 place-items-center rounded-full bg-panel-2 hover:bg-line">
            <ChevronLeft className="size-4" />
          </button>
          <button onClick={() => scroll(1)} aria-label={`Scroll ${title} right`} className="grid size-8 place-items-center rounded-full bg-panel-2 hover:bg-line">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
      <div ref={track} className="scrollbar-thin flex snap-x snap-proximity gap-3 overflow-x-auto px-0.5 pb-3.5 pt-1.5">
        {movies.map((movie, i) => (
          <Card
            key={movie.id}
            t={movie}
            onOpen={onOpen}
            rank={ranked ? i + 1 : null}
            progress={progress ? progress[movie.id] : null}
            className="w-[clamp(132px,17vw,190px)]"
          />
        ))}
      </div>
    </section>
  );
}
