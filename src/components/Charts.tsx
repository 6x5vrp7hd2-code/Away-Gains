import { useEffect, useRef, useState } from 'react';
import { formatDate } from '../lib/engine';

/** Round steps for an axis. */
const scale = (lo: number, hi: number): number[] => {
  const span = hi - lo || Math.max(1, hi * 0.1);
  const raw = span / 3;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x >= raw) ?? raw;
  const from = Math.floor(lo / step) * step;
  const out: number[] = [];
  for (let v = from; v < hi + step * 0.999; v += step) out.push(Math.round(v * 100) / 100);
  return out.length > 1 ? out : [from, from + step];
};
const useWidth = () => {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(330);
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const fit = () => setW(Math.max(220, el.clientWidth));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return { box, w };
};
const say = (v: number) => (Math.round(v * 10) / 10).toLocaleString('en-GB');

let made = 0;
/** One measure over time. Touch or hover to read any point; it shows the latest until then. */
export function LineChart({ points, unit, label, quiet = false }: { points: { iso: string; y: number }[]; unit: string; label: string; /** Leaves out the figure above the chart until a point is touched. */ quiet?: boolean }) {
  const { box, w } = useWidth();
  const [at, setAt] = useState<number | null>(null);
  if (!points.length) return null;
  const H = 200;
  const L = 40;
  const R = 12;
  const ys = points.map((p) => p.y);
  const ticks = scale(Math.min(...ys), Math.max(...ys));
  const t = points.map((p) => Date.parse(p.iso));
  const x = (i: number) => (points.length === 1 ? (L + w - R) / 2 : L + ((t[i] - t[0]) / (t[t.length - 1] - t[0] || 1)) * (w - L - R));
  const y = (v: number) => 12 + (1 - (v - ticks[0]) / (ticks[ticks.length - 1] - ticks[0])) * (H - 40);
  const i = Math.min(at ?? points.length - 1, points.length - 1);
  const [id] = useState(() => `area${(made += 1)}`);
  // Up to five dates, evenly spread.
  const n = Math.min(points.length, w > 300 ? 5 : 4);
  const dates = points.length === 1 ? [] : Array.from({ length: n }, (_, k) => t[0] + ((t[t.length - 1] - t[0]) * k) / (n - 1));
  const dx = (d: number) => L + ((d - t[0]) / (t[t.length - 1] - t[0] || 1)) * (w - L - R);
  const day = (d: number) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const pick = (e: { clientX: number; currentTarget: SVGSVGElement }) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setAt(points.reduce((b, _, j) => (Math.abs(x(j) - px) < Math.abs(x(b) - px) ? j : b), 0));
  };
  return (
    <div ref={box}>
      <p aria-live="polite" className={quiet && at === null ? 'hidden' : ''}>
        <span className="display text-3xl">{say(points[i].y)}</span> <span className="font-semibold">{unit}</span> <span className="text-sm text-dim">{formatDate(points[i].iso)}</span>
      </p>
      <svg width={w} height={H} role="img" aria-label={`${label}: ${points.map((p) => `${formatDate(p.iso)} ${say(p.y)} ${unit}`).join(', ')}`} className="mt-2 block" style={{ touchAction: 'pan-y' }} onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setAt(null)}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={w - R} y1={y(v)} y2={y(v)} stroke="#34322F" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="#ABA7A1">{say(v)}</text>
          </g>
        ))}
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#EFA21C" stopOpacity="0.38" /><stop offset="1" stopColor="#EFA21C" stopOpacity="0" /></linearGradient></defs>
        {dates.map((d) => <line key={d} x1={dx(d)} x2={dx(d)} y1={12} y2={H - 28} stroke="#242321" />)}
        {points.length > 1 && <path d={`M${x(0)} ${H - 28}${points.map((p, j) => `L${x(j)} ${y(p.y)}`).join('')}L${x(points.length - 1)} ${H - 28}Z`} fill={`url(#${id})`} />}
        {at !== null && <line x1={x(i)} x2={x(i)} y1={12} y2={H - 28} stroke="#ABA7A1" />}
        <polyline points={points.map((p, j) => `${x(j)},${y(p.y)}`).join(' ')} fill="none" stroke="#EFA21C" strokeWidth="2.5" strokeLinejoin="round" />
        {points.map((p, j) => (j === i || points.length <= 12) && <circle key={p.iso} cx={x(j)} cy={y(p.y)} r={j === i ? 5.5 : 4} fill="#EFA21C" stroke="#131313" strokeWidth="2" />)}
        {points.length === 1 && <text x={x(0)} y={H - 6} textAnchor="middle" fontSize="12" fill="#ABA7A1">{formatDate(points[0].iso)}</text>}
        {dates.map((d, k) => <text key={d} x={dx(d)} y={H - 6} textAnchor={k === 0 ? 'start' : k === dates.length - 1 ? 'end' : 'middle'} fontSize="12" fill="#ABA7A1">{day(d)}</text>)}
      </svg>
    </div>
  );
}

/** One bar per plan week. Tap a bar to read it. */
export function WeekBars({ values, now, unit, label }: { values: number[]; now: number; unit: (n: number) => string; label: string }) {
  const { box, w } = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const H = 150;
  const top = Math.max(1, ...values);
  const i = at ?? now;
  const gap = w / values.length;
  const bar = Math.min(24, gap - 6);
  return (
    <div ref={box}>
      <p aria-live="polite">
        <span className="display text-3xl">{say(values[i])}</span> <span className="font-semibold">{unit(values[i])}</span> <span className="text-sm text-dim">Week {i + 1}{i === now ? ', this week' : ''}</span>
      </p>
      <svg width={w} height={H} role="img" aria-label={`${label}: ${values.map((v, j) => `week ${j + 1} ${say(v)}`).join(', ')}`} className="mt-2 block">
        <line x1={0} x2={w} y1={H - 22} y2={H - 22} stroke="#34322F" />
        {values.map((v, j) => {
          const h = v ? Math.max(4, (v / top) * (H - 34)) : 0;
          const x = gap * j + (gap - bar) / 2;
          return (
            <g key={j} onPointerDown={() => setAt(j)} onPointerEnter={() => setAt(j)} onPointerLeave={(e: { pointerType: string }) => e.pointerType === 'mouse' && setAt(null)}>
              <rect x={gap * j} y={0} width={gap} height={H} fill="transparent" />
              {h > 0 && <path d={`M${x} ${H - 22}v${-(h - 4)}q0 -4 4 -4h${bar - 8}q4 0 4 4v${h - 4}z`} fill={j === i ? '#EFA21C' : '#8A6320'} />}
              <text x={gap * j + gap / 2} y={H - 6} textAnchor="middle" fontSize="12" fontWeight={j === i ? 700 : 400} fill={j === i ? '#fff' : '#ABA7A1'}>{j + 1}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
