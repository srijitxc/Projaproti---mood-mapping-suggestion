import { useCallback, useEffect, useMemo, useState } from "react";
import useLocalStorage from "./hooks/useLocalStorage";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Row from "./components/Row";
import Card from "./components/Card";
import DetailModal from "./components/DetailModal";
import Player from "./components/Player";
import MoodSuggestion from "./components/MoodSuggestion";
import { API_URL } from "./lib/api";

const grid = "mt-3 grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-4";
const pageTitle = "mt-4 text-3xl";
const empty = "my-12 rounded-2xl border border-dashed border-line p-8 text-center text-muted";
const PAGE_SIZE = 48;

function normalizeMovie(movie) {
  const id = Number(movie.id);
  const minutes = Number(movie.runtime);
  const year = movie.release_date?.slice(0, 4);
  const seed = Math.abs(id);
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return {
    ...movie,
    id,
    type: "Film",
    year: year || "Release date unknown",
    runtime: minutes > 0
      ? hours > 0 ? `${hours}h ${remainingMinutes}m` : `${minutes}m`
      : "Runtime unavailable",
    genres: Array.isArray(movie.genres) ? movie.genres : [],
    h1: (seed * 47) % 360,
    h2: (seed * 97 + 180) % 360,
    shape: "circle",
    desc: movie.overview || "No synopsis is available for this film.",
    cast: [],
  };
}

export default function App() {
  const [view, setView] = useState("home");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState(null);
  const [playing, setPlaying] = useState(null);
  const [moodSuggestionOpen, setMoodSuggestionOpen] = useState(false);
  const [catalog, setCatalog] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [list, setList] = useLocalStorage("projapoti.dataset-v2.list", []);
  const [progress, setProgress] = useLocalStorage("projapoti.dataset-v2.progress", {});

  useEffect(() => {
    const controller = new AbortController();
    setCatalogLoading(true);
    setCatalogError("");

    fetch(`${API_URL}/api/catalog`, { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Movie catalog could not be loaded.");
        if (!Array.isArray(result.movies)) throw new Error("The movie catalog response was invalid.");
        return result.movies;
      })
      .then((movies) => {
        setCatalog(
          movies
            .map(normalizeMovie)
            .filter((movie) => Number.isSafeInteger(movie.id) && movie.title && movie.poster_url)
        );
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setCatalogError(error.message || "Movie catalog could not be loaded.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCatalogLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  useEffect(() => {
    if (catalogLoading || !catalog.length) return;
    const validIds = new Set(catalog.map((movie) => movie.id));
    setList((ids) => ids.filter((id) => validIds.has(Number(id))));
    setProgress((saved) =>
      Object.fromEntries(Object.entries(saved).filter(([id]) => validIds.has(Number(id))))
    );
  }, [catalog, catalogLoading, setList, setProgress]);

  useEffect(() => {
    document.body.style.overflow = openId || playing || moodSuggestionOpen ? "hidden" : "";
  }, [openId, playing, moodSuggestionOpen]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, view]);

  const closeMoodSuggestion = useCallback(() => setMoodSuggestionOpen(false), []);
  const movieById = useMemo(
    () => Object.fromEntries(catalog.map((movie) => [movie.id, movie])),
    [catalog]
  );
  const trending = useMemo(
    () => [...catalog].sort((a, b) => b.popularity - a.popularity),
    [catalog]
  );
  const topRated = useMemo(
    () => catalog
      .filter((movie) => movie.vote_count >= 100 && movie.vote_average > 0)
      .sort((a, b) => b.vote_average - a.vote_average || b.vote_count - a.vote_count),
    [catalog]
  );
  const recent = useMemo(
    () => catalog
      .filter((movie) => movie.release_date)
      .sort((a, b) => b.release_date.localeCompare(a.release_date)),
    [catalog]
  );
  const genreRows = useMemo(() => {
    const counts = new Map();
    for (const movie of catalog) {
      for (const genre of movie.genres) counts.set(genre, (counts.get(genre) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([genre]) => ({
        title: `${genre} films`,
        movies: trending.filter((movie) => movie.genres.includes(genre)).slice(0, 18),
      }));
  }, [catalog, trending]);

  const results = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return null;
    return catalog.filter((movie) =>
      `${movie.title} ${movie.genres.join(" ")} ${movie.overview}`.toLowerCase().includes(search)
    );
  }, [catalog, query]);
  const listMovies = list.map((id) => movieById[id]).filter(Boolean);
  const continueMovies = Object.keys(progress)
    .map(Number)
    .map((id) => movieById[id])
    .filter(Boolean);

  const inList = (id) => list.includes(id);
  const toggleList = (id) =>
    setList((items) => (items.includes(id) ? items.filter((item) => item !== id) : [...items, id]));
  const play = (id, episode) => {
    setOpenId(null);
    const position = progress[id];
    setPlaying({ id, episode, start: position && position < 0.97 ? position : 0 });
  };
  const saveProgress = (id, position) =>
    setProgress((saved) => {
      const next = { ...saved };
      if (position > 0.02 && position < 0.97) next[id] = position;
      else delete next[id];
      return next;
    });
  const changeView = (nextView) => {
    setQuery("");
    setView(nextView);
  };
  const renderGrid = (movies) => (
    <>
      <div className={grid}>
        {movies.slice(0, visibleCount).map((movie) => (
          <Card key={movie.id} t={movie} onOpen={setOpenId} />
        ))}
      </div>
      {movies.length > visibleCount && (
        <button
          type="button"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
          className="mx-auto mt-7 block rounded-full border border-line px-5 py-2.5 font-bold hover:bg-panel-2"
        >
          Load more films
        </button>
      )}
    </>
  );

  let body;
  if (catalogLoading) {
    body = <div className={empty}>Loading your poster-backed movie collection…</div>;
  } else if (catalogError) {
    body = (
      <div role="alert" className={empty}>
        <p>{catalogError}</p>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="mt-4 rounded-full bg-accent px-5 py-2.5 font-bold text-accent-ink"
        >
          Retry
        </button>
      </div>
    );
  } else if (results) {
    body = (
      <>
        <h1 className={pageTitle}>Results for “{query}”</h1>
        {results.length ? renderGrid(results) : (
          <div className={empty}>Nothing matches “{query}”. Try a movie title or genre.</div>
        )}
      </>
    );
  } else if (view === "list") {
    body = (
      <>
        <h1 className={pageTitle}>My List</h1>
        {listMovies.length ? renderGrid(listMovies) : (
          <div className={empty}>Your list is empty. Add films using the My List button.</div>
        )}
      </>
    );
  } else if (view === "trending") {
    body = (
      <>
        <h1 className={pageTitle}>Trending in your collection</h1>
        {renderGrid(trending)}
      </>
    );
  } else if (view === "films") {
    body = (
      <>
        <h1 className={pageTitle}>All poster-backed films</h1>
        {renderGrid(trending)}
      </>
    );
  } else {
    const featured = trending.slice(0, 5);
    body = (
      <>
        <Hero movies={featured} onPlay={play} onOpen={setOpenId} inList={inList} onToggleList={toggleList} />
        {continueMovies.length > 0 && (
          <Row title="Continue watching" movies={continueMovies} onOpen={setOpenId} progress={progress} />
        )}
        <Row title="Trending now" movies={trending.slice(0, 18)} onOpen={setOpenId} ranked />
        <Row title="Top rated" movies={topRated.slice(0, 18)} onOpen={setOpenId} />
        <Row title="Recently released" movies={recent.slice(0, 18)} onOpen={setOpenId} />
        {listMovies.length > 0 && <Row title="My List" movies={listMovies} onOpen={setOpenId} />}
        {genreRows.map((row) => (
          <Row key={row.title} title={row.title} movies={row.movies} onOpen={setOpenId} />
        ))}
      </>
    );
  }

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-[60] bg-bg" style={{ height: "env(safe-area-inset-top, 0px)" }} />
      <Navbar view={view} onView={changeView} query={query} onQuery={setQuery} listCount={listMovies.length} />
      <main>{body}</main>
      <footer className="mb-8 mt-14 border-t border-line pt-4 text-xs text-muted">
        Films and posters are loaded from your movies.csv and poster.csv datasets. Playback remains a demo; no video is streamed.
      </footer>

      {openId && !playing && movieById[openId] && (
        <DetailModal
          t={movieById[openId]}
          movies={catalog}
          onClose={() => setOpenId(null)}
          onPlay={play}
          inList={inList}
          onToggleList={toggleList}
          onOpen={setOpenId}
        />
      )}
      {playing && movieById[playing.id] && (
        <Player
          key={`${playing.id}-${playing.episode || 0}`}
          t={movieById[playing.id]}
          episode={playing.episode}
          start={playing.start}
          onClose={() => setPlaying(null)}
          onProgress={saveProgress}
        />
      )}
      {!openId && !playing && !moodSuggestionOpen && (
        <button
          type="button"
          onClick={() => setMoodSuggestionOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 font-bold text-accent-ink shadow-[0_8px_32px_rgba(245,179,1,.28)] transition hover:-translate-y-0.5 hover:brightness-110"
          style={{ bottom: "max(1.25rem, env(safe-area-inset-bottom, 0px))" }}
          aria-label="Suggest movies by mood"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.5a7 7 0 0 0-4.5 12.36c.7.58 1.1 1.25 1.1 2.14h6.8c0-.89.4-1.56 1.1-2.14A7 7 0 0 0 12 3.5Z" />
            <path strokeLinecap="round" d="M9.5 21h5M10 18h4M9 10.5c.7 1 1.7 1.5 3 1.5s2.3-.5 3-1.5" />
          </svg>
          Suggest by mood
        </button>
      )}
      {moodSuggestionOpen && <MoodSuggestion onClose={closeMoodSuggestion} />}
    </>
  );
}
