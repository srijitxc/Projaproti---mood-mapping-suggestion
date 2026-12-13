import Poster from "./Poster";

export default function Card({ t, onOpen, rank, progress, className = "" }) {
  return (
    <button
      onClick={() => onOpen(t.id)}
      aria-label={`${t.title}, open details`}
      className={`relative shrink-0 snap-start rounded-[10px] text-left transition-transform duration-200 hover:z-10 hover:-translate-y-1 hover:scale-[1.03] motion-reduce:hover:transform-none ${className}`}
    >
      <Poster t={t} rank={rank} />
      <div className="mt-1.5 truncate text-[13px] font-bold text-fg" title={t.title}>
        {t.title}
      </div>
      {progress != null ? (
        <div
          className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-line"
          role="img"
          aria-label={`${Math.round(progress * 100)}% watched`}
        >
          <i className="block h-full bg-accent" style={{ width: `${progress * 100}%` }} />
        </div>
      ) : (
        <div className="truncate text-[12px] text-muted">
          {t.year} · {t.genres[0] || "Uncategorized"}
        </div>
      )}
    </button>
  );
}
