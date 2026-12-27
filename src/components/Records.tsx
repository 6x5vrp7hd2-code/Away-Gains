/** A new strength record, shown when a workout ends, and the weekly set targets. */
import { useState } from 'react';
import { formatDate } from '../lib/engine';
import type { WorkoutLogs } from '../lib/engine';
import type { Group } from '../lib/library';
import { bestSingle, visits } from '../lib/tracking';
import { Icon } from './Art';
import { LineChart } from './Charts';
import { MedalFace } from './Medals';
import { MoveDemo } from './MoveDemo';
import { num } from './ui';

export const Cup = () => (
  <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
    <circle cx="16" cy="16" r="15" fill="#2B1D06" stroke="#CF9A2B" strokeWidth="2" />
    <path d="M11 8h10v5.5a5 5 0 0 1-10 0ZM11 9.5H7.8c0 3 1.2 5 3.5 5.3M21 9.5h3.2c0 3-1.2 5-3.5 5.3M16 18.5V22M12.5 23.5h7" fill="none" stroke="#FFDF86" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** One page per record. `logs` already includes today. */
export function NewRecords({ names, logs, iso, onClose }: { names: string[]; logs: WorkoutLogs; iso: string; onClose: () => void }) {
  const [i, setI] = useState(0);
  const name = names[i];
  const points = visits(logs, name).filter((v) => v.iso <= iso).map((v) => ({ iso: v.iso, y: Math.round(Math.max(0, ...v.sets.map(bestSingle)) * 10) / 10 })).filter((p) => p.y > 0);
  const now = points[points.length - 1]?.y ?? 0;
  const was = Math.max(0, ...points.slice(0, -1).map((p) => p.y));
  return (
    <div role="dialog" aria-modal="true" aria-label="New strength record" className="fixed inset-0 z-50 overflow-y-auto bg-carbon text-white">
      <div className="rays relative mx-auto flex min-h-full w-full max-w-md flex-col px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(28px,env(safe-area-inset-top))]">
        <div className="flex flex-col items-center text-center">
          <MedalFace m={{ metal: 'gold', badge: 'peak', face: String(Math.round(now)), earned: true, group: 'Strength' }} size={148} />
          <h2 className="display mt-4 text-3xl leading-tight">New strength record</h2>
        </div>
        <div key={name} className="mt-6 overflow-hidden rounded-xl border border-rail bg-plate">
          <div className="relative">
            <MoveDemo name={name} bare />
            <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(8,8,8,.86) 0%, rgba(8,8,8,.35) 55%, rgba(8,8,8,0) 80%), linear-gradient(0deg, #131313 0%, rgba(19,19,19,0) 38%)' }} />
            <div className="absolute inset-x-4 top-4">
              <p className="max-w-[60%] font-bold leading-tight">{name}</p>
              <p className="text-sm text-steel">Estimated best single</p>
            </div>
            <p className="absolute bottom-3 left-4"><span className="display text-6xl">{num(now)}</span> <span className="text-xl font-semibold">kg</span></p>
          </div>
          <div className="px-4 pb-4">
            <p className="mb-3 font-semibold text-amber">{num(Math.round((now - was) * 10) / 10)} kg more than your last best</p>
            <LineChart points={points} unit="kg" label={name} quiet />
          </div>
        </div>
        <button type="button" onClick={() => (i + 1 < names.length ? setI(i + 1) : onClose())} className="mt-6 min-h-[56px] w-full rounded bg-amber text-lg font-bold text-carbon hover:bg-white">{i + 1 < names.length ? `Next record (${i + 2} of ${names.length})` : 'See my workout'}</button>
        <p className="mt-3 text-center text-sm text-dim">{formatDate(iso)}</p>
      </div>
    </div>
  );
}

const TEAMS: { name: string; groups: Group[]; colour: string; deep: string }[] = [
  { name: 'Push', groups: ['Chest', 'Shoulders', 'Triceps'], colour: '#EFA21C', deep: '#3D2B0C' },
  { name: 'Pull', groups: ['Back', 'Biceps', 'Forearms'], colour: '#F2EFEA', deep: '#373532' },
  { name: 'Legs', groups: ['Quads', 'Hamstrings', 'Glutes', 'Calves'], colour: '#D9662B', deep: '#3A1D0F' },
  { name: 'Core', groups: ['Core', 'Lower back'], colour: '#8FA3B0', deep: '#232A2F' }
];
const arc = (from: number, to: number, r: number, c = 100): string => {
  const p = (a: number) => `${c + r * Math.sin(a)} ${c - r * Math.cos(a)}`;
  return `M${p(from)}A${r} ${r} 0 ${to - from > Math.PI ? 1 : 0} 1 ${p(to)}`;
};

/** Sets done against the sets planned this week, for each part of the body. */
export function SetTargets({ done, plan, dates }: { done: Record<Group, number>; plan: Record<Group, number>; dates: string }) {
  const [open, setOpen] = useState('');
  const teams = TEAMS.map((t) => ({ ...t, plan: t.groups.reduce((n, g) => n + plan[g], 0), done: t.groups.reduce((n, g) => n + done[g], 0) })).filter((t) => t.plan || t.done);
  const goal = teams.reduce((n, t) => n + t.plan, 0);
  const got = teams.reduce((n, t) => n + Math.min(t.done, t.plan), 0);
  const slice = (Math.PI * 2) / (teams.length || 1);
  return (
    <div>
      <p className="text-dim">{dates}</p>
      <svg viewBox="0 0 200 200" className="mx-auto my-5 block w-60" role="img" aria-label={`${goal ? Math.round((got / goal) * 100) : 0}% of this week’s sets done`}>
        {/* A weight plate, with the week's progress round the rim */}
        <circle cx="100" cy="100" r="74" fill="#101010" stroke="#262523" strokeWidth="1.5" />
        <circle cx="100" cy="100" r="66" fill="none" stroke="#1C1B1A" strokeWidth="6" />
        {teams.map((t, i) => {
          const a = i * slice + 0.075;
          const z = (i + 1) * slice - 0.075;
          const k = t.plan ? Math.min(1, t.done / t.plan) : 1;
          return (
            <g key={t.name} fill="none" strokeWidth="13" strokeLinecap="round">
              <path d={arc(a, z, 89)} stroke={t.deep} />
              {k > 0 && <path d={arc(a, a + Math.max(0.02, (z - a) * k), 89)} stroke={t.colour} />}
            </g>
          );
        })}
        <text x="100" y="109" textAnchor="middle" fontSize="40" fontWeight="800" fill="#fff" fontFamily="Montserrat, sans-serif">{goal ? Math.round((got / goal) * 100) : 0}%</text>
        <text x="100" y="130" textAnchor="middle" fontSize="11.5" fill="#ABA7A1">of your sets</text>
      </svg>
      <ul className="space-y-2">
        {teams.map((t) => {
          const left = Math.max(0, Math.ceil(t.plan - t.done));
          return (
            <li key={t.name} className="rounded-lg bg-raised">
              <button type="button" aria-expanded={open === t.name} onClick={() => setOpen(open === t.name ? '' : t.name)} className="flex w-full items-center gap-4 px-4 py-3 text-left">
                <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="none" stroke={t.deep} strokeWidth="7" />{t.done > 0 && <circle cx="20" cy="20" r="15" fill="none" stroke={t.colour} strokeWidth="7" strokeDasharray={`${Math.min(1, t.plan ? t.done / t.plan : 1) * 94.2} 95`} transform="rotate(-90 20 20)" />}</svg>
                <span className="flex-1"><span className="block font-semibold">{t.name}</span><span className="text-sm tabular-nums text-dim"><span className="font-semibold text-white">{num(t.done)}</span> of {num(t.plan)} sets</span></span>
                <span className="text-center"><span className="block font-semibold tabular-nums">{left || <Icon name="check" />}</span>{left > 0 && <span className="text-sm text-dim">to go</span>}</span>
                <Icon name="right" className={`h-4 w-4 text-dim ${open === t.name ? '-rotate-90' : 'rotate-90'}`} />
              </button>
              {open === t.name && (
                <ul className="space-y-3 px-4 pb-4">
                  {t.groups.filter((g) => plan[g] || done[g]).map((g) => (
                    <li key={g}>
                      <div className="flex justify-between text-sm"><span>{g}</span><span className="tabular-nums">{num(done[g])} of {num(plan[g])}</span></div>
                      <div className="mt-1 h-2 rounded-full bg-carbon"><div className="h-2 rounded-full" style={{ background: t.colour, width: `${plan[g] ? Math.min(100, (done[g] / plan[g]) * 100) : 100}%` }} /></div>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-dim">A set counts as one for the main muscle and half for muscles that help.</p>
    </div>
  );
}
