export default function Logo() {
  return (
    <div className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-wide text-accent" aria-label="Projapoti">
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
        <path
          d="M16 15c-3-7-10-9-13-6 0 5 3 9 8 9zM16 15c3-7 10-9 13-6 0 5-3 9-8 9zM16 17c-5 0-8 4-7 9 4 1 7-1 7-5zM16 17c5 0 8 4 7 9-4 1-7-1-7-5z"
          fill="currentColor"
        />
      </svg>
      Projapoti
    </div>
  );
}
