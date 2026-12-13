# Projapoti — Mood-Based Movie Recommendation System

**Projapoti** is a full-stack streaming-style web application that reads your facial expression through your webcam, classifies your mood using a convolutional neural network, maps the dominant emotion to movie genres, and recommends top-rated films from a poster-backed TMDB dataset.

---

## Features

- **Live Camera Mood Scan**: Captures webcam frames over a 10-second scan (`MoodSuggestion.jsx`), detects faces with OpenCV Haar Cascades (`haarcascade_frontalface_default.xml`), and aggregates confidence-weighted emotion predictions.
- **Lightweight Pure-NumPy Inference**: Runs `best_model.keras` using a fused Conv+BatchNorm/Dense+BatchNorm engine in `model_loader.py` (`numpy` + `h5py` only — no TensorFlow runtime required in production).
- **Streaming-Style Browse UI**: Built with React 18, Vite 6, and Tailwind CSS v4 (`projapoti/projapoti`), featuring Trending, Top Rated, Recent, and Genre rows, live search, detail modals, a demo player, and `localStorage` persistence for **My List** and watch progress.
- **Single-Container Production Build**: Multi-stage `Dockerfile` builds the Vite frontend and serves both static assets and the REST API from `backend_server.py` over HTTPS on Render.

---

## Emotion-to-Genre Mapping

| Detected Emotion | Mapped Movie Genres |
| --- | --- |
| **Happy** | Comedy, Adventure, Family |
| **Sad** | Comedy, Romance, Action |
| **Angry** | Action, Thriller |
| **Fear** | Horror, Mystery, Thriller |
| **Disgust** | Dark Comedy, Psychological Thriller |
| **Surprise** | Fantasy, Science Fiction, Adventure |
| **Neutral** | Drama, Comedy, Documentary |

---

## Project Structure

```text
.
├── backend_server.py                    # HTTP API server + production static frontend host
├── model_loader.py                      # Pure-NumPy inference engine for best_model.keras
├── movie_database.py                    # CSV catalog loader & genre-based recommender
├── emotion_mapper.py                    # Emotion-to-genre mapping rules
├── emotion_analyzer.py                  # Emotion log CSV analyzer helpers
├── best_model.keras                     # Pre-trained 48x48 grayscale CNN emotion model
├── haarcascade_frontalface_default.xml  # OpenCV Haar cascade for face detection
├── datasets/
│   ├── movies.csv                       # TMDB movie metadata
│   └── poster.csv                       # Movie poster URLs matched by title
├── projapoti/projapoti/                 # React 18 + Vite + Tailwind CSS v4 frontend
│   ├── src/
│   │   ├── App.jsx
│   │   ├── lib/api.js
│   │   └── components/
│   └── package.json
├── tests/
│   └── test_movie_database.py           # Unit tests for dataset parsing & recommendations
├── requirements.txt                     # Python runtime dependencies
├── Dockerfile                           # Multi-stage Node + Python production build
└── render.yaml                          # Render Blueprint configuration
```

---

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check (`{"status": "ok"}`) |
| `GET` | `/api/catalog` | Returns poster-backed movie catalog from `datasets/movies.csv` & `datasets/poster.csv` |
| `POST` | `/api/analyze-frame` | Accepts `{ "image": "<base64 data URI>" }` and returns `{ faceDetected, emotion, confidence }` |
| `POST` | `/api/recommendations` | Accepts `{ "emotion": "<Label>" }` and returns top 10 matching movies and genres |

---

## Local Development

### Prerequisites

- **Python 3.12+**
- **Node.js 18+** (or 20+)

### 1. Start the Python Backend

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
python backend_server.py
```

The backend listens on `http://0.0.0.0:8000` by default (configurable via `HOST` and `PORT`).

### 2. Start the Projapoti Frontend

In a second terminal:

```bash
cd projapoti/projapoti
npm install
npm run dev
```

In development (`npm run dev`), `src/lib/api.js` connects to `http://127.0.0.1:8000` (override with `VITE_API_URL` if needed).

---

## Run with Docker

Build and run the full production stack (frontend + backend) in a single container:

```bash
docker build -t projapoti .
docker run -p 8000:8000 projapoti
```

Then open `http://localhost:8000`.

---

## Deploy on Render

This repository includes [render.yaml](render.yaml) and [Dockerfile](Dockerfile) for one-click deployment:

1. Push your code to GitHub (`main` branch).
2. In the [Render Dashboard](https://dashboard.render.com/), choose **New +** -> **Blueprint** (or **Web Service**).
3. Select this repository (`srijitxc/Projaproti---mood-mapping-suggestion`).
4. Click **Apply** / **Deploy**. Render builds the Docker image, serves HTTPS automatically (required by browsers for webcam `getUserMedia`), and monitors `/api/health`.

---

## Running Tests

```bash
python -m unittest discover -s tests
```

> **Note:** The video player in the UI is a demo preview; no copyrighted video streams are hosted. Movie metadata and poster links come from the local CSV datasets in `datasets/`.
