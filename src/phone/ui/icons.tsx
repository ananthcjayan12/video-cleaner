import React from 'react';

/** Line icons of the v2 kit: 24 × 24, stroke 1.8, round ends. The same drawings as the mock-ups. */
const PATHS = {
  home: <path d="m3 10 9-7 9 7v10H3zM9 20v-6h6v6" />,
  film: <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M3 9h18M8 4l4 5m3-5 4 5m-9 3 5 3-5 3z" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  chart: <path d="M4 4v16h16M8 15v-3m5 3V9m5 6V6" />,
  user: <><circle cx="12" cy="8" r="3.5" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></>,
  doc: <path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6" />,
  image: <><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="8" cy="9" r="1" /><path d="m4 17 5-4 3 2 4-5 5 5" /></>,
  mic: <><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11v1a7 7 0 0 0 14 0v-1m-7 8v3" /></>,
  send: <path d="m3 10 18-7-7 18-3-8-8-3zm8 3L21 3" />,
  play: <path d="m9 5 11 7-11 7z" />,
  check: <path d="m5 12 4 4L19 6" />,
  pause: <path d="M8 5v14M16 5v14" />,
  undo: <path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" />,
  redo: <path d="m15 14 5-5-5-5m5 5H9a5 5 0 0 0 0 10h3" />,
  refresh: <path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4m-4 5a8 8 0 0 0 14.9 3M20 20v-4h-4" />,
  minus: <path d="M5 12h14" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  down: <path d="m6 9 6 6 6-6" />,
  back: <path d="m15 5-7 7 7 7" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  more: <path d="M5 12h.1m6.9 0h.1m6.9 0h.1" strokeWidth="3" />,
  bell: <path d="M5 17h14l-2-3V9A5 5 0 0 0 7 9v5zm5 3a2 2 0 0 0 4 0" />,
  camera: <path d="M3 6h11v12H3zM14 12l6-4v8z" />,
  upload: <path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6" />,
  sparkle: <path d="m12 3 2.7 6.3L21 12l-6.3 2.7L12 21l-2.7-6.3L3 12l6.3-2.7z" />,
  stick: <><circle cx="12" cy="6" r="3" /><path d="M12 9v6m-6-4 6 2 6-2m-6 4-4 6m4-6 4 6" /></>,
  clips: <><rect x="3" y="5" width="13" height="14" rx="3" /><path d="m16 10 5-3v10l-5-3" /></>,
  link: <path d="M10 13l4-4m-6 6-1 1a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4 0m2 8a3 3 0 0 0 4 0l4-4a3 3 0 0 0-4-4l-1 1" />,
  warning: <path d="m12 3 10 18H2zM12 9v4m0 4h.1" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.1" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  circle: <circle cx="12" cy="12" r="9" />,
  trash: <path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  cut: <><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="m8 8 12 12M8 16 20 4" /></>,
  captions: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M7 11h4m2 0h4M7 15h10" /></>,
  split: <path d="M12 3v18M5 8l-3 4 3 4m14-8 3 4-3 4M2 12h6m8 0h6" />,
  speed: <><path d="M4 18a9 9 0 1 1 16 0" /><path d="m12 14 4-5" /></>,
  volume: <path d="M4 9v6h4l5 4V5L8 9zm12 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12" />,
  mute: <path d="M4 9v6h4l5 4V5L8 9zm12 1 5 5m0-5-5 5" />,
  music: <><circle cx="7" cy="17" r="3" /><circle cx="17" cy="15" r="3" /><path d="M10 17V5l10-2v12" /></>,
  text: <path d="M5 6V4h14v2M12 4v16m-3 0h6" />,
  look: <><circle cx="9" cy="10" r="5" /><circle cx="15" cy="10" r="5" /><circle cx="12" cy="15" r="5" /></>,
  crop: <path d="M6 2v16h16M2 6h16v16" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>,
  swap: <path d="M4 8h13l-3-3m6 11H7l3 3" />,
  freeze: <path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2m-6 16 3-2 3 2" />,
  transition: <><rect x="2" y="6" width="9" height="12" rx="2" /><rect x="13" y="6" width="9" height="12" rx="2" /><path d="M9 12h6" /></>,
  left: <path d="m14 6-6 6 6 6" />,
  right: <path d="m10 6 6 6-6 6" />,
  layers: <path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5" />,
  flip: <path d="M12 3v18M8 7l-5 10h5zm8 0 5 10h-5z" />,
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[name]}</svg>;
}

export function IgGlyph() {
  return <svg className="ui-ig" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>;
}

export function YtGlyph() {
  return <svg className="ui-yt" viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="5" width="22" height="14" rx="5" fill="#D92D20" /><path d="m10 8 6 4-6 4z" fill="white" /></svg>;
}
