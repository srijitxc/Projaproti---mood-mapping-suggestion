import { useCallback, useEffect, useRef, useState } from "react";
import { CloseIcon } from "./Icons";
import { API_URL } from "../lib/api";

const SCAN_SECONDS = 10;

function posterUrl(movie) {
  const poster = movie.poster_url || movie.poster_path;
  if (!poster) return null;
  return /^https?:\/\//i.test(poster)
    ? poster
    : `https://image.tmdb.org/t/p/w500${poster}`;
}

export default function MoodSuggestion({ onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const requestRef = useRef(null);
  const activeRef = useRef(false);
  const [scanning, setScanning] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(SCAN_SECONDS);
  const [status, setStatus] = useState("Preparing your camera...");
  const [error, setError] = useState("");
  const [emotion, setEmotion] = useState("");
  const [genres, setGenres] = useState([]);
  const [movies, setMovies] = useState([]);

  const releaseCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const scanMood = useCallback(async () => {
    activeRef.current = true;
    setError("");
    setMovies([]);
    setEmotion("");
    setGenres([]);
    setScanning(true);
    setSecondsLeft(SCAN_SECONDS);
    setStatus("Allow camera access, then look at the camera...");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access is not available in this browser.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (!activeRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      if (!videoRef.current) throw new Error("The camera preview could not be started.");
      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      const detected = [];
      const started = Date.now();
      while (activeRef.current && Date.now() - started < SCAN_SECONDS * 1000) {
        setSecondsLeft(Math.max(0, Math.ceil(SCAN_SECONDS - (Date.now() - started) / 1000)));
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");
        if (!canvas || !context || !videoRef.current) {
          throw new Error("The camera frame could not be captured.");
        }

        canvas.width = 320;
        canvas.height = 240;
        context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

        const controller = new AbortController();
        requestRef.current = controller;
        let response;
        try {
          response = await fetch(`${API_URL}/api/analyze-frame`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ image: canvas.toDataURL("image/jpeg", 0.65) }),
            signal: controller.signal,
          });
        } finally {
          if (requestRef.current === controller) requestRef.current = null;
        }
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Frame analysis failed.");
        if (!activeRef.current) return;
        if (result.faceDetected) detected.push(result);
        setStatus(result.faceDetected ? `Detected ${result.emotion}` : "No face detected");
        await new Promise((resolve) => window.setTimeout(resolve, 700));
      }

      if (!activeRef.current) return;
      if (!detected.length) throw new Error("No face was detected during the scan.");

      const totals = detected.reduce((scores, item) => {
        scores[item.emotion] = (scores[item.emotion] || 0) + item.confidence;
        return scores;
      }, {});
      const dominantEmotion = Object.entries(totals).sort((a, b) => b[1] - a[1])[0][0];
      setStatus(`Finding movies for ${dominantEmotion.toLowerCase()}...`);

      const controller = new AbortController();
      requestRef.current = controller;
      let response;
      try {
        response = await fetch(`${API_URL}/api/recommendations`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ emotion: dominantEmotion }),
          signal: controller.signal,
        });
      } finally {
        if (requestRef.current === controller) requestRef.current = null;
      }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Movie recommendations failed.");
      if (!activeRef.current) return;

      setEmotion(result.emotion);
      setGenres(result.genres || []);
      setMovies(result.movies || []);
      setStatus("Your recommendations are ready.");
    } catch (scanError) {
      if (activeRef.current && scanError.name !== "AbortError") {
        setError(scanError.message || "The mood scan could not be completed.");
        setStatus("Mood scan stopped.");
      }
    } finally {
      if (activeRef.current) {
        releaseCamera();
        activeRef.current = false;
        setScanning(false);
      }
    }
  }, [releaseCamera]);

  useEffect(() => {
    const timer = window.setTimeout(() => void scanMood(), 0);
    return () => {
      window.clearTimeout(timer);
      activeRef.current = false;
      requestRef.current?.abort();
      releaseCamera();
    };
  }, [releaseCamera, scanMood]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-[#05040a]/85 p-3"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Suggest movies by mood"
        onClick={(event) => event.stopPropagation()}
        className="relative my-4 max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-line bg-panel p-5 shadow-2xl sm:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close mood suggestions"
          className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-bg/70 text-muted hover:text-fg"
        >
          <CloseIcon className="size-4" />
        </button>

        <div className="mb-5 pr-10">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-accent">Your mood, your movie</p>
          <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">Mood-based suggestions</h2>
          <p className="mt-2 text-sm text-muted">
            Camera frames are sent to the configured emotion API; your detected mood is used to find matching movies.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-[minmax(0,1.1fr)_minmax(240px,.9fr)]">
          <div className="relative aspect-video overflow-hidden rounded-xl border border-line bg-bg">
            <video
              ref={videoRef}
              muted
              playsInline
              className={`h-full w-full object-cover ${scanning ? "" : "hidden"}`}
            />
            {!scanning && (
              <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-panel-2 to-bg text-center">
                <div>
                  <div className="text-5xl text-accent">◎</div>
                  <p className="mt-2 text-sm text-muted">Camera preview is off</p>
                </div>
              </div>
            )}
            {scanning && <div className="pointer-events-none absolute inset-x-0 top-0 h-1 animate-pulse bg-accent shadow-[0_0_22px_5px_rgba(245,179,1,.5)]" />}
            <canvas ref={canvasRef} hidden />
          </div>

          <div className="flex flex-col justify-center">
            {movies.length ? (
              <>
                <p className="text-sm text-muted">We detected</p>
                <p className="mt-1 font-display text-3xl font-extrabold text-accent">{emotion}</p>
                <p className="mt-2 text-sm text-muted">{genres.join(" · ")}</p>
                <p className="mt-4 text-sm">{status}</p>
              </>
            ) : (
              <>
                <p className="font-bold">{scanning ? `Scanning · ${secondsLeft}s` : "Ready to try again?"}</p>
                <p className="mt-2 text-sm text-muted">{status}</p>
                {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
                {!scanning && (
                  <button
                    type="button"
                    onClick={() => void scanMood()}
                    className="mt-5 w-fit rounded-lg bg-accent px-5 py-2.5 font-bold text-accent-ink hover:brightness-110"
                  >
                    Try mood scan again
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {movies.length > 0 && (
          <section className="mt-7" aria-label="Mood-based movie recommendations">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.16em] text-muted">Curated for you</p>
                <h3 className="text-xl font-bold">Because you feel {emotion.toLowerCase()}</h3>
              </div>
              <button
                type="button"
                onClick={() => void scanMood()}
                className="rounded-lg border border-line px-3 py-2 text-sm font-bold hover:bg-panel-2"
              >
                Scan again
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              {movies.map((movie, index) => {
                const poster = posterUrl(movie);
                return (
                  <article key={movie.id || `${movie.title}-${index}`} className="overflow-hidden rounded-xl border border-line bg-bg">
                    <div className="relative aspect-[2/3] bg-panel-2">
                      <div className="absolute inset-0 grid place-items-center font-display text-3xl font-extrabold text-accent/70">
                        PF
                      </div>
                      {poster && (
                        <img
                          src={poster}
                          alt=""
                          loading="lazy"
                          className="absolute inset-0 h-full w-full object-cover"
                          onError={(event) => { event.currentTarget.style.display = "none"; }}
                        />
                      )}
                    </div>
                    <div className="p-2.5">
                      <h4 className="truncate text-sm font-bold" title={movie.title}>{movie.title}</h4>
                      <p className="mt-1 flex items-center justify-between gap-1 text-xs text-muted">
                        <span>★ {Number(movie.vote_average || 0).toFixed(1)}</span>
                        <span>{movie.release_date?.slice(0, 4) || "—"}</span>
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </section>
    </div>
  );
}
