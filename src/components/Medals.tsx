/** Medals: struck like a weight plate, with a rim, an engraved ring and a raised face. */
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { MEDAL_GROUPS } from '../lib/challenges';
import type { Badge, Medal, Metal } from '../lib/challenges';
import { formatDate } from '../lib/engine';
import { Sheet, num } from './ui';

const METAL: Record<Metal, [string, string, string, string, string]> = {
  // light, mid, dark, face, ink
  bronze: ['#F3C49A', '#B4713C', '#4E2A12', '#2A170C', '#F0B98A'],
  silver: ['#FFFFFF', '#A9AFB6', '#3C4147', '#1C1F23', '#E9EDF1'],
  gold: ['#FFF1B8', '#CF9A2B', '#5C3D08', '#2B1D06', '#FFDF86'],
  amber: ['#FFD79A', '#EFA21C', '#7A4300', '#0C0B0A', '#FFB53A']
};
const ICON: Record<Badge, ReactNode> = {
  dumbbell: <path d="M-17 -7v14M-12 -10v20M12 -10v20M17 -7v14M-12 0h24" />,
  kettlebell: <path d="M-7 -4c-3-8 1-12 7-12s10 4 7 12M-9 1a9.5 9.5 0 1 0 18 0c-1-4-5-6-9-6s-8 2-9 6Z" />,
  shoe: <path d="M-16 -8v13h32c1-6-4-7-8-8l-9-7c-2 3-6 4-9 1l-1-3ZM-16 9h32M-2 -4l3-3M3 -1l3-3" />,
  walk: <path d="M2 -14a2.6 2.6 0 1 0 .1 0M0 -8l-2 9 5 5 2 8M-2 1l-2 6-5 6M0 -7l-6 3-1 6M1 -6l4 5 5 2" />,
  run: <path d="M5 -14a2.6 2.6 0 1 0 .1 0M2 -9l-4 9 6 4 0 9M-2 0l-4 5-8 0M2 -9l-7 0-4 5M3 -7l4 5 6 -1" />,
  ride: <path d="M-10 -1a7 7 0 1 0 .1 0M10 -1a7 7 0 1 0 .1 0M-10 6l5-11h9l6 11M-5 -5l5 11 4-11M2 -9h4" />,
  flame: <path d="M1 -16c2 6 9 9 9 18a10 10 0 0 1-20 0c0-5 3-7 5-11 1 3 2 4 4 5 1-4 1-8 2-12Z" />,
  week: <path d="M-14 -9h28v22h-28ZM-14 -3h28M-7 -13v6M7 -13v6M-6 4l4 4 8-8" />,
  peak: <path d="M-17 11 -4 -10l6 9 4-5 11 17ZM-4 -10v-6l7 3-7 3" />,
  star: <path d="M0 -15 4.4 -5 15 -4 7 3 9.5 14 0 8.4 -9.5 14 -7 3 -15 -4 -4.4 -5Z" />
};

let count = 0;
export function MedalFace({ m, size = 96 }: { m: Pick<Medal, 'metal' | 'badge' | 'face' | 'earned' | 'group'>; size?: number }) {
  const [id] = useState(() => `medal${(count += 1)}`);
  const [hi, mid, lo, dish, ink] = m.earned ? METAL[m.metal] : ['#3A3835', '#2A2826', '#1A1918', '#131211', '#4A4743'];
  const u = (n: string) => `url(#${id}${n})`;
  const ring = m.group === 'Monthly challenges' ? 'MONTHLY CHALLENGE  •  AWAY GAINS  •' : 'NO EXCUSES  •  AWAY GAINS  •';
  const long = m.face.length > 3 ? 27 : m.face.length > 2 ? 34 : 42;
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={`${id}a`} x1="0.15" y1="0" x2="0.85" y2="1"><stop offset="0" stopColor={hi} /><stop offset="0.34" stopColor={mid} /><stop offset="0.52" stopColor={hi} /><stop offset="0.72" stopColor={mid} /><stop offset="1" stopColor={lo} /></linearGradient>
        <linearGradient id={`${id}b`} x1="0.85" y1="1" x2="0.15" y2="0"><stop offset="0" stopColor={hi} /><stop offset="0.5" stopColor={mid} /><stop offset="1" stopColor={lo} /></linearGradient>
        <radialGradient id={`${id}c`} cx="0.36" cy="0.26" r="0.95"><stop offset="0" stopColor={m.earned ? mid : '#1F1D1C'} stopOpacity={m.earned ? 0.55 : 1} /><stop offset="0.6" stopColor={dish} /><stop offset="1" stopColor="#050505" /></radialGradient>
        <linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={hi} /><stop offset="0.55" stopColor={ink} /><stop offset="1" stopColor={mid} /></linearGradient>
        <path id={`${id}e`} d="M100 100m-73.5 0a73.5 73.5 0 1 1 147 0a73.5 73.5 0 1 1 -147 0" />
        <filter id={`${id}f`} x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2.4" stdDeviation="1.3" floodColor="#000" floodOpacity="0.85" /></filter>
      </defs>
      {/* Knurled edge, like the grip of a bar */}
      <circle cx="100" cy="100" r="95" fill={u('a')} />
      <circle cx="100" cy="100" r="92.5" fill="none" stroke={lo} strokeOpacity="0.75" strokeWidth="5" strokeDasharray="2.1 2.74" />
      <circle cx="100" cy="100" r="88.5" fill={u('b')} />
      <circle cx="100" cy="100" r="85.5" fill={m.earned ? dish : '#161514'} />
      <text fontSize="11.2" fontWeight="800" letterSpacing="2.1" fill={ink} fontFamily="Montserrat, sans-serif"><textPath href={`#${id}e`} textLength="452">{ring}</textPath></text>
      <circle cx="100" cy="100" r="67.5" fill={u('a')} />
      <circle cx="100" cy="100" r="63" fill={u('b')} />
      <circle cx="100" cy="100" r="60.5" fill={u('c')} />
      <g filter={m.earned ? u('f') : undefined}>
        <g transform="translate(100 74) scale(1.18)" fill="none" stroke={u('d')} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">{ICON[m.badge]}</g>
        <text x="100" y={m.face.length > 3 ? 132 : 135} textAnchor="middle" fontSize={long} fontWeight="800" letterSpacing="-1.5" fill={u('d')} fontFamily="Montserrat, sans-serif">{m.face}</text>
      </g>
      {m.earned && <path d="M46 62A66 66 0 0 1 118 36L104 58A44 44 0 0 0 64 78Z" fill="#fff" opacity="0.13" />}
    </svg>
  );
}

const amount = (m: Medal) => `${num(Math.round(Math.min(m.now, m.goal) * 10) / 10)} of ${num(m.goal)} ${m.unit}`;

/** One medal, large. Drag to tilt it. */
function MedalSheet({ m, onClose, fresh = false }: { m: Medal; onClose: () => void; fresh?: boolean }) {
  const [turn, setTurn] = useState({ x: -8, y: -24 });
  const from = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const t = window.setTimeout(() => setTurn({ x: 0, y: 0 }), 60);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <Sheet title={fresh ? 'New medal' : 'Medal'} onClose={onClose}>
      <div className="flex flex-col items-center pt-6 text-center">
        <div
          style={{ perspective: '900px', touchAction: 'none' }}
          className="cursor-grab"
          onPointerDown={(e: { clientX: number; clientY: number; pointerId: number; currentTarget: HTMLElement }) => {
            from.current = { x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e: { clientX: number; clientY: number }) => {
            if (!from.current) return;
            setTurn({ y: Math.max(-50, Math.min(50, (e.clientX - from.current.x) * 0.45)), x: Math.max(-40, Math.min(40, (from.current.y - e.clientY) * 0.4)) });
          }}
          onPointerUp={() => { from.current = null; setTurn({ x: 0, y: 0 }); }}
          onPointerCancel={() => { from.current = null; setTurn({ x: 0, y: 0 }); }}
        >
          <div className="medal-turn" style={{ transform: `rotateX(${turn.x}deg) rotateY(${turn.y}deg)`, transition: from.current ? 'none' : undefined }}>
            <MedalFace m={m} size={280} />
          </div>
        </div>
        <h2 className="display mt-8 text-4xl">{m.name}</h2>
        <p className="mt-3 max-w-xs text-lg text-dim">{m.how}</p>
        {m.earned ? (
          <p className="mt-3 font-semibold text-amber">Earned{m.on ? ` ${formatDate(m.on, true)}` : ''}{m.extra ? ` · ${m.extra}` : ''}</p>
        ) : (
          <div className="mt-5 w-full max-w-xs">
            <div className="h-2.5 rounded-full bg-rail"><div className="h-2.5 rounded-full bg-amber" style={{ width: `${Math.min(100, (m.now / m.goal) * 100)}%` }} /></div>
            <p className="mt-2 font-semibold">{amount(m)}</p>
          </div>
        )}
        {fresh && <button type="button" onClick={onClose} className="mt-8 min-h-[56px] w-full max-w-xs rounded bg-amber text-lg font-bold text-carbon hover:bg-white">Close</button>}
      </div>
    </Sheet>
  );
}

/** Shows each new medal once. */
export function NewMedals({ list, onSeen }: { list: Medal[]; onSeen: (id: string) => void }) {
  return list.length ? <MedalSheet key={list[0].id} m={list[0]} fresh onClose={() => onSeen(list[0].id)} /> : null;
}

/** This month's challenges as rows with their progress. */
export function ChallengeRows({ list, onOpen }: { list: Medal[]; onOpen: (m: Medal) => void }) {
  return (
    <ul className="space-y-3">
      {list.map((m) => (
        <li key={m.id}>
          <button type="button" onClick={() => onOpen(m)} className="flex w-full items-center gap-3 text-left">
            <MedalFace m={m} size={56} />
            <span className="min-w-0 flex-1">
              <span className="flex justify-between gap-3 text-sm"><span className="font-semibold">{m.name}</span><span className={m.earned ? 'font-semibold text-amber' : 'text-dim'}>{m.earned ? 'Earned' : `${Math.floor(Math.min(1, m.now / m.goal) * 100)}%`}</span></span>
              <span className="mt-1.5 block h-2 rounded-full bg-rail"><span className="block h-2 rounded-full bg-amber" style={{ width: `${Math.min(100, (m.now / m.goal) * 100)}%` }} /></span>
              <span className="mt-1 block text-sm text-dim">{amount(m)}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function MedalWall({ list }: { list: Medal[] }) {
  const [open, setOpen] = useState<Medal | null>(null);
  const won = list.filter((m) => m.earned).length;
  return (
    <>
      <p className="text-dim">{won} of {list.length} medals earned</p>
      {MEDAL_GROUPS.map((g) => (
        <section key={g}>
          <h2 className="mb-4 text-2xl">{g}</h2>
          <ul className="grid grid-cols-3 gap-x-2 gap-y-6 sm:grid-cols-5">
            {list.filter((m) => m.group === g).map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => setOpen(m)} aria-label={`${m.name}, ${m.earned ? 'earned' : amount(m)}`} className="flex w-full flex-col items-center text-center">
                  <MedalFace m={m} size={98} />
                  <span className={`mt-2 text-sm font-semibold leading-tight ${m.earned ? '' : 'text-dim'}`}>{m.name}</span>
                  <span className="mt-0.5 text-xs text-dim">{m.earned ? m.extra ?? (m.on ? formatDate(m.on) : 'Earned') : `${Math.floor(Math.min(1, m.now / m.goal) * 100)}%`}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-sm text-dim">Calories are estimates for logged exercise, on top of what you burn at rest.</p>
      {open && <MedalSheet m={open} onClose={() => setOpen(null)} />}
    </>
  );
}
export { MedalSheet };
