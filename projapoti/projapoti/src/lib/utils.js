export const grad = (t) => `linear-gradient(155deg, hsl(${t.h1} 62% 40%), hsl(${t.h2} 58% 16%))`;

export const parseMinutes = (runtime) => {
  const m = /^(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?$/i.exec(runtime);
  return m && (m[1] || m[2]) ? +(m[1] || 0) * 60 + +(m[2] || 0) : 45;
};

export const formatTime = (seconds) => {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const x = s % 60;
  return (h ? `${h}:${String(m).padStart(2, "0")}` : `${m}`) + `:${String(x).padStart(2, "0")}`;
};
