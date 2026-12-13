import { useEffect, useRef, useState } from "react";
import { Backdrop } from "./Poster";
import { formatTime, parseMinutes } from "../lib/utils";
import { ChevronLeft, PauseIcon, PlayIcon, SkipBack, SkipForward } from "./Icons";

const DEMO_SPEED = 30; // seconds of "film" per real second, so the progress bar visibly moves

export default function Player({ t, episode, start = 0, onClose, onProgress }) {
  const total = (t.eps ? 45 : parseMinutes(t.runtime)) * 60;
  const [pos, setPos] = useState(Math.floor(total * start));
  const [playing, setPlaying] = useState(true);
  const posRef = useRef(pos);
  posRef.current = pos;

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setPos((p) => Math.min(total, p + DEMO_SPEED)), 1000);
    return () => clearInterval(id);
  }, [playing, total]);

  useEffect(() => {
    if (pos >= total) setPlaying(false);
  }, [pos, total]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Save progress when the player closes.
  useEffect(() => () => onProgress(t.id, posRef.current / total), []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = () => setPlaying((p) => !p);
  const ctl = "grid size-9 place-items-center rounded-full hover:bg-white/15";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Playing ${t.title}`}
      className="fixed inset-0 z-[90] isolate flex flex-col justify-between bg-black"
      style={{
        padding:
          "max(16px, env(safe-area-inset-top, 0px)) max(16px, env(safe-area-inset-right, 0px)) max(16px, env(safe-area-inset-bottom, 0px)) max(16px, env(safe-area-inset-left, 0px))",
      }}
    >
      <Backdrop t={t} />

      <div className="flex items-center gap-3">
        <button onClick={onClose} aria-label="Back to browsing" className="grid size-10 place-items-center rounded-full bg-white/15">
          <ChevronLeft className="size-[18px]" />
        </button>
        <div>
          <b>{t.title}</b>
          {episode ? <span className="text-[#cfc9dc]"> · Episode {episode}</span> : null}
        </div>
      </div>

      <div className="grid justify-items-center gap-2.5 text-center">
        <h2 className="text-[clamp(28px,6vw,56px)] font-extrabold">{t.title}</h2>
        <button onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="grid size-[76px] place-items-center rounded-full bg-white/15">
          {playing ? <PauseIcon className="size-8" /> : <PlayIcon className="size-8" />}
        </button>
        <p className="text-xs text-[#cfc9dc]">Demo player: no video is streamed. Time runs at 30x so you can see the progress bar move.</p>
      </div>

      <div className="grid gap-2.5">
        <input
          id="scrub"
          className="scrub w-full"
          type="range"
          min="0"
          max={total}
          value={pos}
          onChange={(e) => setPos(+e.target.value)}
          aria-label="Seek"
        />
        <div className="flex items-center gap-3 text-[13px] tabular-nums">
          <button onClick={toggle} aria-label={playing ? "Pause" : "Play"} className={ctl}>
            {playing ? <PauseIcon className="size-5" /> : <PlayIcon className="size-5" />}
          </button>
          <button onClick={() => setPos((p) => Math.max(0, p - 600))} aria-label="Back 10 seconds (demo scale)" className={ctl}>
            <SkipBack className="size-5" />
          </button>
          <button onClick={() => setPos((p) => Math.min(total, p + 600))} aria-label="Forward 10 seconds (demo scale)" className={ctl}>
            <SkipForward className="size-5" />
          </button>
          <span>{formatTime(pos)} / {formatTime(total)}</span>
          <span className="ml-auto text-[#cfc9dc]">{t.rating}</span>
        </div>
      </div>
    </div>
  );
}
