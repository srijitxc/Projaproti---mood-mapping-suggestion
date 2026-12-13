import { useState } from "react";
import { grad } from "../lib/utils";

function Shape({ t }) {
  const c = `hsl(${t.h1 + 20} 80% 60% / .35)`;
  const c2 = `hsl(${t.h2 - 20} 80% 55% / .3)`;
  const styles = {
    circle: { width: "90%", aspectRatio: "1", borderRadius: "50%", top: "-18%", right: "-30%", background: c },
    rings: { width: "100%", aspectRatio: "1", borderRadius: "50%", top: "-10%", right: "-25%", background: `repeating-radial-gradient(circle, ${c} 0 6px, transparent 6px 16px)` },
    stripes: { inset: 0, background: `repeating-linear-gradient(115deg, ${c2} 0 10px, transparent 10px 28px)` },
    grid: { inset: 0, background: `linear-gradient(${c2} 1px, transparent 1px) 0 0/22px 22px, linear-gradient(90deg, ${c2} 1px, transparent 1px) 0 0/22px 22px` },
    peaks: { left: 0, right: 0, bottom: 0, height: "62%", background: `hsl(${t.h2} 50% 10% / .75)`, clipPath: "polygon(0 100%, 0 55%, 22% 20%, 38% 50%, 58% 8%, 80% 48%, 100% 30%, 100% 100%)" },
  };
  return <div className="absolute -z-10" style={styles[t.shape]} />;
}

/** Full-bleed gradient art used behind the hero, modal header and player. */
export function Backdrop({ t, glyph = false }) {
  const image = t.poster_url?.replace("/original/", "/w780/");
  return (
    <>
      <div className="absolute inset-0 -z-20 overflow-hidden" style={{ background: grad(t) }}>
        {image ? (
          <img
            src={image}
            alt=""
            className="h-full w-full object-cover object-[center_30%]"
            onError={(event) => { event.currentTarget.style.display = "none"; }}
          />
        ) : (
          <div className="absolute inset-0"><Shape t={t} /></div>
        )}
      </div>
      {glyph && (
        <div
          className="pointer-events-none absolute -right-[4%] -top-[10%] -z-10 aspect-square w-[70%] rounded-full opacity-50"
          style={{ background: `radial-gradient(circle, hsl(${t.h1 + 20} 90% 60% / .55), transparent 65%)` }}
        />
      )}
    </>
  );
}

export default function Poster({ t, rank }) {
  const image = t.poster_url?.replace("/original/", "/w500/");
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = image && !imageFailed;
  return (
    <div
      className="relative flex aspect-[2/3] flex-col justify-end overflow-hidden rounded-[10px] border border-white/10 p-3"
      style={{ background: grad(t) }}
    >
      {showImage ? (
        <img
          src={image}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className="absolute inset-0">
          <Shape t={t} />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
      {rank != null && (
        <div className="absolute right-2 top-1 z-10 font-display text-[56px] font-extrabold leading-none text-white/90 drop-shadow-lg">
          {rank}
        </div>
      )}
      {!showImage && (
        <>
          <div className="relative z-10 text-[10px] font-bold opacity-80">{t.type}</div>
          <div className="relative z-10 font-display text-[clamp(16px,2vw,22px)] font-extrabold leading-[1.02]">{t.title}</div>
        </>
      )}
    </div>
  );
}
