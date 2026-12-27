/** Small pieces shared by every screen. */
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { STILLS } from '../assets/moves';
import { stillName } from '../lib/moves';
import type { Macros, SetEntry } from '../lib/engine';
import { Icon } from './Art';
import type { IconName } from './Art';
import { MoveDemo, hasDemo, stepsFor } from './MoveDemo';

export const num = (v: number): string => v.toLocaleString('en-GB');

export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      {title && <h2 className="mb-4 text-2xl sm:text-3xl">{title}</h2>}
      {children}
    </section>
  );
}

/** A closed section that opens when tapped, for anything people need only now and then. */
export function More({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="more card" open={open}>
      <summary className="flex min-h-[64px] cursor-pointer items-center justify-between gap-4 px-5 text-lg font-semibold sm:px-6">
        {title}
        <Icon name="right" className="chevron h-5 w-5 shrink-0" />
      </summary>
      <div className="px-5 pb-6 pt-1 sm:px-6">{children}</div>
    </details>
  );
}

export function Button({
  children, onClick, kind = 'plain', icon, label
}: {
  children?: ReactNode;
  onClick: () => void;
  kind?: 'main' | 'plain';
  icon?: IconName;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded px-5 py-2 font-semibold ${
        kind === 'main' ? 'bg-amber text-carbon hover:bg-white' : 'bg-raised text-white hover:bg-rail'
      }`}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

export function Choice<T extends string | number>({
  options, value, onChange, label
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o.id)}
          type="button"
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
          className={`min-h-[48px] rounded px-4 py-2 font-semibold ${
            o.id === value ? 'bg-white text-carbon' : 'bg-raised text-white hover:bg-rail'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Keeps what you type while you type it, and only saves values inside the limits. */
export function NumberField({
  label, value, limits, onChange, step = 1
}: {
  label: string;
  value: number;
  limits: readonly [number, number];
  onChange: (v: number) => void;
  step?: number;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);

  const parsed = Number(text);
  const valid = text.trim() !== '' && parsed >= limits[0] && parsed <= limits[1];
  return (
    <label className="block text-dim">
      <span className="mb-1 block">{label}</span>
      <input
        className="field"
        inputMode={step < 1 ? 'decimal' : 'numeric'}
        value={text}
        aria-invalid={!valid}
        onChange={(e) => {
          const next = cleanLong(e.target.value, step < 1);
          setText(next);
          const n = Number(next);
          if (next !== '' && !next.endsWith('.') && n >= limits[0] && n <= limits[1]) onChange(n);
        }}
        onBlur={() => {
          if (!valid) setText(String(value));
        }}
      />
      {!valid && (
        <span className="mt-1 block text-amber">
          Enter {num(limits[0])} to {num(limits[1])}
        </span>
      )}
    </label>
  );
}

export const cleanLong = (raw: string, decimals: boolean): string => {
  const s = raw.replace(',', '.').replace(decimals ? /[^\d.]/g : /\D/g, '');
  const [a, b] = s.split('.');
  return (b === undefined ? a : `${a}.${b.slice(0, 1)}`).slice(0, 6);
};

export const restSeconds = (rest: string): number => {
  const n = parseFloat(rest);
  if (!n) return 90;
  return Math.round(/min/.test(rest) ? n * 60 : n);
};

/** "4 × 8–10" gives 8 to 10 reps; "3 × 30 sec" gives seconds. */
export const target = (setsReps: string): { lo: number; hi: number; unit: string } => {
  const m = setsReps.match(/×\s*(\d+)(?:\s*[–-]\s*(\d+))?/);
  const lo = m ? Number(m[1]) : 10;
  const hi = m && m[2] ? Number(m[2]) : lo;
  return { lo, hi, unit: /sec/.test(setsReps) ? 'seconds' : /side/.test(setsReps) ? 'reps each side' : 'reps' };
};

export const clock = (s: number): string => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export const setText = (s: SetEntry, timed = false): string => (s.kg ? `${s.kg} kg × ${s.reps}${timed ? ' sec' : ''}` : `${s.reps} ${timed ? 'sec' : 'reps'}`);
/** The rep target in words. */
export const goalText = (setsReps: string): string => {
  if (/max/.test(setsReps)) return 'as many reps as you can';
  const g = target(setsReps);
  return `${g.lo === g.hi ? g.lo : `${g.lo} to ${g.hi}`} ${g.unit}`;
};

/** A button that opens a looping animation of the movement, with its coaching cue. */
export function WatchHow({ name, cue, text = 'Watch how' }: { name: string; cue?: string; text?: string }) {
  const [open, setOpen] = useState(false);
  if (!hasDemo(name)) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="mt-2 inline-flex min-h-[40px] items-center gap-2 rounded bg-raised px-3 text-sm font-semibold text-amber hover:bg-rail">
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path d="M8 5v14l11-7z" fill="currentColor" />
        </svg>
        {text}
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label={`How to do ${name}`} className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 sm:items-center">
          <div className="max-h-[92svh] w-full max-w-md overflow-y-auto rounded bg-plate p-4">
            <div className="mb-3 flex items-start justify-between gap-3">
              <h3 className="display text-2xl leading-tight">{name}</h3>
              <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] shrink-0 rounded bg-raised px-4 font-semibold hover:bg-rail">
                Close
              </button>
            </div>
            <MoveDemo name={name} className="w-full" hint />
            {stepsFor(name).length > 0 ? (
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-dim">
                {stepsFor(name).map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
            ) : (
              cue && <p className="mt-3 text-dim">{cue}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/** Calories, protein, carbs and fat of one meal, in four boxes. */
export function MealMacros({ m, about = false }: { m: Macros; about?: boolean }) {
  const cells: [string, string][] = [
    [num(Math.round(m.kcal)), 'kcal'],
    [`${Math.round(m.protein)} g`, 'protein'],
    [`${Math.round(m.carbs)} g`, 'carbs'],
    [`${Math.round(m.fat)} g`, 'fat']
  ];
  return (
    <dl aria-label={about ? 'Aim for about' : 'In this meal'} className="grid grid-cols-4 gap-1 text-center">
      {cells.map(([value, name]) => (
        <div key={name} className="flex flex-col-reverse rounded bg-raised py-1.5">
          <dt className="text-xs text-dim">{name}</dt>
          <dd className="font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A full-screen page over the app. Escape or the back button closes it. */
export function Sheet({ title, onClose, children, foot, back = 'Back', right, flush = false }: { title: string; onClose: () => void; children: ReactNode; foot?: ReactNode; back?: string; right?: ReactNode; /** Lets a picture run to the edges. */ flush?: boolean }) {
  useEffect(() => {
    const was = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = was;
    };
  }, []);
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-40 flex flex-col bg-carbon text-white" onKeyDown={(e: { key: string; stopPropagation: () => void }) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    }}>
      <div className="border-b border-white/10 px-3 pt-[max(8px,env(safe-area-inset-top))]">
        <div className="mx-auto flex min-h-[52px] max-w-2xl items-center gap-2">
          <button type="button" onClick={onClose} className="inline-flex min-h-[44px] items-center gap-1 pr-2 font-semibold text-dim hover:text-white">
            <Icon name="left" /> {back}
          </button>
          <p className="min-w-0 flex-1 truncate text-center font-semibold">{title}</p>
          <div className="flex min-w-[64px] justify-end">{right}</div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain">
        <div className={flush ? 'mx-auto max-w-lg pb-12' : 'mx-auto max-w-2xl px-5 pb-12 pt-5'}>{children}</div>
      </div>
      {foot && <div className="border-t border-white/10 bg-carbon px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3"><div className="mx-auto max-w-2xl">{foot}</div></div>}
    </div>
  );
}

/** Picture of an exercise from its video. */
export const Still = ({ name, className = 'h-14 w-[70px]' }: { name: string; className?: string }) => {
  const src = STILLS[stillName(name)];
  return src ? <img src={src} alt="" loading="lazy" className={`${className} shrink-0 rounded object-cover`} /> : <span className={`${className} shrink-0 rounded bg-raised`} />;
};

/** A row that opens something. */
export function Row({ title, text, onClick, icon, value }: { title: string; text?: string; onClick: () => void; icon?: ReactNode; value?: string }) {
  return (
    <button type="button" onClick={onClick} className="card flex min-h-[64px] w-full items-center gap-4 px-4 py-3 text-left hover:bg-raised">
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-semibold leading-tight">{title}</span>
        {text && <span className="mt-0.5 block text-sm text-dim">{text}</span>}
      </span>
      {value && <span className="shrink-0 font-semibold">{value}</span>}
      <Icon name="right" className="h-5 w-5 shrink-0 text-dim" />
    </button>
  );
}
