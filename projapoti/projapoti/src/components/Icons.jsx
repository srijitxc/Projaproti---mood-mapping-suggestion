const base = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" };

export const PlayIcon = (p) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}><path d="M7 4.5v15l13-7.5z" /></svg>
);
export const PauseIcon = (p) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}><path d="M6 4h4v16H6zM14 4h4v16h-4z" /></svg>
);
export const PlusIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth="2.4" aria-hidden="true" {...p}><path d="M12 5v14M5 12h14" /></svg>
);
export const CheckIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth="2.4" aria-hidden="true" {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);
export const InfoIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth="2" aria-hidden="true" {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.1" /></svg>
);
export const CloseIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth="2.4" aria-hidden="true" {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const ChevronLeft = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth="2.4" aria-hidden="true" {...p}><path d="M15 5l-7 7 7 7" /></svg>
);
export const ChevronRight = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth="2.4" aria-hidden="true" {...p}><path d="M9 5l7 7-7 7" /></svg>
);
export const SearchIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth="2.2" aria-hidden="true" {...p}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
);
export const SkipBack = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth="2" aria-hidden="true" {...p}>
    <path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4" />
    <text x="8.2" y="15.5" fontSize="7" fill="currentColor" stroke="none">10</text>
  </svg>
);
export const SkipForward = (p) => (
  <svg viewBox="0 0 24 24" {...base} strokeWidth="2" aria-hidden="true" {...p}>
    <path d="M20 12a8 8 0 1 1-3-6.2M20 4v4h-4" />
    <text x="8.2" y="15.5" fontSize="7" fill="currentColor" stroke="none">10</text>
  </svg>
);
