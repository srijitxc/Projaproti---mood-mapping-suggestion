# Projapoti

A Netflix-style streaming interface built with React 18, Vite and Tailwind CSS v4.
The browse catalog and poster artwork load from the repository's `datasets/movies.csv`
and `datasets/poster.csv`. The player is a demo (no video is streamed).

## Run it

Start the movie/emotion API from the repository root in one terminal:

```bash
.venv\Scripts\python.exe backend_server.py
```

Then start this frontend in another terminal:

```bash
npm install
npm run dev      # Vite prints the local URL
npm run build    # production build in dist/
npm run preview  # serve the build locally
```

Node 18 or newer is required. The catalog and mood-suggestion button use the API at `http://127.0.0.1:8000` by default;
set `VITE_API_URL` to override it.

## What's inside

```
src/
  App.jsx                 views (home, series, films, my list, search) and app state
  hooks/useLocalStorage.js  persists My List and watch progress
  lib/api.js              shared API URL
  lib/utils.js            gradients, time formatting
  components/
    Navbar, Hero, Row, Card, Poster, MetaLine, DetailModal, Player, MoodSuggestion, Icons, Logo
  index.css               Tailwind import and design tokens (@theme)
```

## Customising

- Colours and fonts live in the `@theme` block in `src/index.css`. Tailwind turns them into
  utilities such as `bg-panel`, `text-muted` and `font-display`.
- Update the CSV files in `datasets/` to change the movies and poster artwork shown by the app.
- The backend joins poster records to movie rows by title and returns only matching films.
