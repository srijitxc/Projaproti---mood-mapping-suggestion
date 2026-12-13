import Logo from "./Logo";
import { SearchIcon } from "./Icons";

const TABS = [
  ["home", "Home"],
  ["trending", "Trending"],
  ["films", "Films"],
  ["list", "My List"],
];

export default function Navbar({ view, onView, query, onQuery, listCount }) {
  return (
    <header
      className="sticky z-50 flex flex-wrap items-center gap-x-5 gap-y-2.5 bg-gradient-to-b from-bg from-60% to-transparent py-3"
      style={{ top: "env(safe-area-inset-top, 0px)" }}
    >
      <Logo />
      <nav className="flex flex-wrap gap-1" aria-label="Browse">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            onClick={() => onView(key)}
            aria-current={!query && view === key}
            className="rounded-full px-3 py-1.5 font-medium text-muted hover:text-fg aria-[current=true]:bg-panel-2 aria-[current=true]:text-fg"
          >
            {label}
            {key === "list" && listCount ? ` (${listCount})` : ""}
          </button>
        ))}
      </nav>
      <label className="flex min-w-0 basis-full items-center gap-2 rounded-full border border-line bg-panel px-3.5 py-1.5 focus-within:border-accent sm:ml-auto sm:basis-auto">
        <SearchIcon className="size-4 text-muted" />
        <input
          id="search"
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Titles, genres, people"
          aria-label="Search"
          className="w-full min-w-0 bg-transparent text-fg outline-none placeholder:text-muted sm:w-40"
        />
      </label>
    </header>
  );
}
