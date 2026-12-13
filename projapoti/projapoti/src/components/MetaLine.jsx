export default function MetaLine({ t }) {
  return (
    <div className="flex flex-wrap items-center gap-2.5 text-[13px] tabular-nums text-muted">
      <span className="font-bold text-good">★ {Number(t.vote_average || 0).toFixed(1)} / 10</span>
      <span>{t.year}</span>
      <span>{t.runtime}</span>
    </div>
  );
}
