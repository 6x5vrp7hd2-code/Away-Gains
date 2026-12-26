import type { ReactNode } from 'react';
import { STILLS } from '../assets/moves';
import { stillName } from '../lib/moves';

interface ArtProps {
  className?: string;
}

export type IconName =
  | 'setup' | 'food' | 'train' | 'calendar' | 'booklet' | 'plus' | 'minus' | 'check' | 'left' | 'right'
  | 'chart' | 'clock' | 'today' | 'download' | 'upload' | 'reset' | 'print' | 'trash';

const ICONS: Record<IconName, ReactNode> = {
  setup: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5" />,
  food: <path d="M4 12h16a8 8 0 0 1-16 0ZM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4" />,
  train: <path d="M3 9.5v5M6 6.5v11M18 6.5v11M21 9.5v5M6 12h12" />,
  calendar: <path d="M4 6h16v14H4zM4 10.5h16M8 3.5V7M16 3.5V7M8 15h2M14 15h2" />,
  booklet: <path d="M12 6v14M12 6C9 4 6 4 3 5v13c3-1 6-1 9 2 3-3 6-3 9-2V5c-3-1-6-1-9 1Z" />,
  chart: <path d="M4 20V4M4 20h16M8.5 16v-4M13 16V8M17.5 16v-6" />,
  clock: <path d="M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM12 7.5V12l3 2.5" />,
  today: <path d="M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-5h4v5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  left: <path d="m14.5 5-7 7 7 7" />,
  right: <path d="m9.5 5 7 7-7 7" />,
  download: <path d="M12 4v11M7 10.5l5 5 5-5M4 20h16" />,
  upload: <path d="M12 16V5M7 9.5l5-5 5 5M4 20h16" />,
  reset: <path d="M5 5v5h5M5.5 10a7.5 7.5 0 1 1-1 5" />,
  print: <path d="M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z" />,
  trash: <path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" />
};

export function Icon({ name, className = 'h-5 w-5' }: ArtProps & { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Exercise pictures                                                   */
/* ------------------------------------------------------------------ */

/** A still from the 3D demo, for the printed logbook. */
export function FormFigure({ movement, className }: ArtProps & { movement: string }) {
  const src = STILLS[stillName(movement)];
  if (!src) return null;
  return (
    <span className={`guide ${className ?? ''}`}>
      <img src={src} alt={`How to do it: ${movement}`} />
    </span>
  );
}
