/** The dashboard: where you are in the 70 days, today's training, progress, challenges and food. */
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { KB_LOG, daysBetween, formatDate } from '../lib/engine';
import type { DayPlan, Outing, SetEntry, Track, UserProfile, WorkoutLogs } from '../lib/engine';
import { burned } from '../lib/challenges';
import type { Medal } from '../lib/challenges';
import { bestSingle, doneNames, started, visits } from '../lib/tracking';
import { Icon } from './Art';
import { LineChart } from './Charts';
import { ChallengeRows, MedalSheet } from './Medals';
import { Choice, Sheet, cleanLong, num } from './ui';

const kindOf = (d: DayPlan, logs: WorkoutLogs, today: string): 'done' | 'missed' | 'plan' | 'travel' | 'rest' => {
  const l = logs[d.iso] ?? {};
  if (Object.values(l).some(started)) return 'done';
  if (d.travel && !d.session && d.kb == null) return 'travel';
  if (!d.session && d.kb == null) return 'rest';
  return d.iso < today ? 'missed' : 'plan';
};
const FILL = { done: 'bg-amber', missed: 'bg-rail', plan: 'border border-amber/70', travel: 'border border-dashed border-white/50', rest: 'bg-raised' };

/** All 70 days at once: weeks across, weekdays down. */
export function PlanMap({ schedule, logs, today, onOpen }: { schedule: DayPlan[]; logs: WorkoutLogs; today: string; onOpen: () => void }) {
  const travel = schedule.some((d) => d.travel);
  const done = schedule.filter((d) => kindOf(d, logs, today) === 'done').length;
  return (
    <button type="button" onClick={onOpen} aria-label={`Open your 70-day plan. ${done} days done.`} className="block w-full text-left">
      <span className="grid grid-cols-[18px_repeat(10,minmax(0,1fr))] gap-[5px]">
        <span />
        {Array.from({ length: 10 }, (_, w) => <span key={w} className="text-center text-xs text-dim">{w + 1}</span>)}
        {Array.from({ length: 7 }, (_, r) => [
          <span key={`d${r}`} className="self-center text-xs text-dim">{schedule[r].weekday.slice(0, 1)}</span>,
          ...Array.from({ length: 10 }, (_, w) => {
            const d = schedule[w * 7 + r];
            const k = kindOf(d, logs, today);
            return <span key={d.iso} className={`grid h-[22px] place-items-center rounded-[4px] ${FILL[k]} ${d.iso === today ? 'outline outline-2 outline-offset-1 outline-white' : ''}`}>{k === 'done' && <Icon name="check" className="h-3.5 w-3.5 text-carbon" />}</span>;
          })
        ])}
      </span>
      <span className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-dim">
        {([['done', 'Done'], ['plan', 'To do'], ['missed', 'Missed'], ['rest', 'Rest'], ...(travel ? [['travel', 'Travel']] : [])] as [keyof typeof FILL, string][]).map(([k, t]) => (
          <span key={k} className="flex items-center gap-1.5"><span className={`h-3 w-3 rounded-[3px] ${FILL[k]}`} />{t}</span>
        ))}
      </span>
    </button>
  );
}

/** Sessions done against the plan, day by day across the 70 days. */
export function PlanChart({ schedule, logs, today }: { schedule: DayPlan[]; logs: WorkoutLogs; today: string }) {
  const [at, setAt] = useState<number | null>(null);
  const { plan, you, now } = useMemo(() => {
    let a = 0;
    let b = 0;
    const plan = schedule.map((d) => (a += (d.session ? 1 : 0) + (d.kb != null ? 1 : 0)));
    const now = Math.max(-1, Math.min(69, daysBetween(schedule[0].iso, today)));
    const you = schedule.slice(0, now + 1).map((d) => (b += Object.entries(logs[d.iso] ?? {}).filter(([k, l]) => started(l) && (k === KB_LOG || !k.startsWith('own_'))).length));
    return { plan, you, now };
  }, [schedule, logs, today]);
  const W = 340;
  const H = 178;
  const L = 28;
  const top = Math.ceil(Math.max(plan[69], you[now] ?? 0, 10) / 10) * 10;
  const x = (i: number) => L + (i / 69) * (W - L - 10);
  const y = (v: number) => 10 + (1 - v / top) * (H - 36);
  const path = (v: number[]) => v.map((q, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(q).toFixed(1)}`).join('');
  const i = at ?? Math.max(0, now);
  const mine = you[Math.min(i, you.length - 1)] ?? 0;
  // Today's sessions are not missed until the day is over.
  const due = i === now ? Math.min(plan[i], Math.max(plan[i - 1] ?? 0, mine)) : plan[i];
  const gap = mine - due;
  const pick = (e: { clientX: number; currentTarget: SVGSVGElement }) => {
    const b = e.currentTarget.getBoundingClientRect();
    setAt(Math.max(0, Math.min(69, Math.round((((e.clientX - b.left) / b.width) * W - L) / ((W - L - 10) / 69)))));
  };
  return (
    <div>
      <p aria-live="polite" className="flex items-baseline justify-between gap-3">
        <span><span className="display text-4xl">{i <= now ? mine : plan[i]}</span> <span className="font-semibold">{i <= now ? `of ${due} sessions` : 'sessions planned'}</span></span>
        <span className="text-sm text-dim">Day {i + 1}</span>
      </p>
      <p className="text-sm text-dim">{i > now ? formatDate(schedule[i].iso) : gap >= 0 ? (gap ? `${gap} ahead of plan` : 'On plan') : `${-gap} behind plan`}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 block w-full" role="img" aria-label={`Sessions done against the plan: ${you[now] ?? 0} done, ${plan[Math.max(0, now)]} planned by today, ${plan[69]} planned in all`} style={{ touchAction: 'pan-y' }} onPointerDown={pick} onPointerMove={pick} onPointerLeave={() => setAt(null)}>
        {[0, 0.5, 1].map((k) => (
          <g key={k}>
            <line x1={L} x2={W - 10} y1={y(top * k)} y2={y(top * k)} stroke="#34322F" />
            <text x={L - 6} y={y(top * k) + 4} textAnchor="end" fontSize="11" fill="#ABA7A1">{top * k}</text>
          </g>
        ))}
        {[1, 14, 28, 42, 56, 70].map((d) => <text key={d} x={x(d - 1)} y={H - 6} textAnchor={d === 1 ? 'start' : d === 70 ? 'end' : 'middle'} fontSize="11" fill="#ABA7A1">{d === 1 ? 'Day 1' : d}</text>)}
        {you.length > 0 && <path d={`${path(you)}L${x(now)} ${y(0)}L${x(0)} ${y(0)}Z`} fill="#EFA21C" opacity="0.16" />}
        <path d={path(plan)} fill="none" stroke="#CFCBC4" strokeWidth="2" strokeDasharray="5 4" />
        {you.length > 1 && <path d={path(you)} fill="none" stroke="#EFA21C" strokeWidth="2.5" strokeLinejoin="round" />}
        {at !== null && <line x1={x(i)} x2={x(i)} y1="10" y2={H - 26} stroke="#ABA7A1" />}
        {now >= 0 && <circle cx={x(Math.min(i, now))} cy={y(mine)} r="5" fill="#EFA21C" stroke="#131313" strokeWidth="2" />}
      </svg>
      <p className="mt-1 flex gap-5 text-sm"><span className="flex items-center gap-2"><span className="h-0.5 w-5 bg-amber" />You</span><span className="flex items-center gap-2"><span className="w-5 border-t-2 border-dashed border-steel" />Plan</span></p>
    </div>
  );
}

/** Sessions, strength or weight on one card. */
export function ProgressChart({ schedule, logs, today, track }: { schedule: DayPlan[]; logs: WorkoutLogs; today: string; track: Track }) {
  const [show, setShow] = useState<'plan' | 'strength' | 'weight'>('plan');
  const lift = useMemo(() => {
    const all = doneNames(logs).map((n) => {
      const list = visits(logs, n);
      const line = (f: (s: SetEntry) => number) => list.map((v) => ({ iso: v.iso, y: Math.round(Math.max(0, ...v.sets.map(f)) * 10) / 10 })).filter((q) => q.y > 0);
      // Sets of more than 12 give no fair estimate, so those exercises show the heaviest weight.
      const single = line(bestSingle);
      return single.length ? { n, what: 'estimated best single lift', p: single } : { n, what: 'heaviest weight', p: line((s) => Number(s.kg) || 0) };
    });
    return all.sort((a, b) => b.p.length - a.p.length)[0];
  }, [logs]);
  const weight = track.body.flatMap((b) => (b.weight ? [{ iso: b.iso, y: b.weight }] : []));
  return (
    <div className="card p-4">
      <div className="mb-4"><Choice<'plan' | 'strength' | 'weight'> label="Progress chart" value={show} options={[{ id: 'plan', label: 'Sessions' }, { id: 'strength', label: 'Strength' }, { id: 'weight', label: 'Weight' }]} onChange={setShow} /></div>
      {show === 'plan' && <PlanChart schedule={schedule} logs={logs} today={today} />}
      {show === 'strength' && (lift?.p.length ? <><p className="mb-1 text-sm text-dim">{lift.n}, {lift.what}</p><LineChart key={lift.n} points={lift.p} unit="kg" label={lift.n} /></> : <p className="py-8 text-center text-dim">Log a set with a weight and your strength line starts here.</p>)}
      {show === 'weight' && (weight.length ? <LineChart points={weight} unit="kg" label="Weight" /> : <p className="py-8 text-center text-dim">Add your weight in Progress, Body, and your line starts here.</p>)}
    </div>
  );
}

const KINDS = [{ id: 'walk', label: 'Walk' }, { id: 'run', label: 'Run' }, { id: 'ride', label: 'Ride' }] as const;

/** Today's steps, walks and runs. */
export function ActivitySheet({ track, setTrack, today, onClose }: { track: Track; setTrack: (t: Track) => void; today: string; onClose: () => void }) {
  const [steps, setSteps] = useState(String(track.steps[today] ?? ''));
  const [kind, setKind] = useState<Outing['kind']>('walk');
  const [km, setKm] = useState('');
  const [mins, setMins] = useState('');
  // Kept here until Save, so a new medal waits for the form to close.
  const [outings, setOutings] = useState(track.outings);
  const mine = outings.map((o, i) => ({ o, i })).filter((x) => x.o.iso === today);
  const ok = Number(km) >= 0.1 && Number(km) <= 500 && Number(mins) >= 1 && Number(mins) <= 2880;
  const entry: Outing = { iso: today, kind, km: Number(km), mins: Number(mins) };
  const save = () => {
    const next = { ...track.steps };
    const n = Math.min(150000, Number(steps) || 0);
    if (n) next[today] = n;
    else delete next[today];
    // A run typed in but not yet added is saved too.
    setTrack({ ...track, steps: next, outings: ok ? [...outings, entry] : outings });
    onClose();
  };
  return (
    <Sheet title="Log activity" onClose={onClose} foot={<button type="button" onClick={save} className="min-h-[56px] w-full rounded bg-amber text-lg font-bold text-carbon hover:bg-white">Save</button>}>
      <label className="block"><span className="mb-1 block font-semibold">Steps today</span><input className="field" inputMode="numeric" value={steps} placeholder="From your phone or watch" onChange={(e) => setSteps(cleanLong(e.target.value, false))} /></label>
      <h2 className="mb-3 mt-8 text-xl">Add a walk, run or ride</h2>
      <Choice<Outing['kind']> label="Kind" value={kind} options={[...KINDS]} onChange={setKind} />
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="block text-dim"><span className="mb-1 block">Distance (km)</span><input className="field" inputMode="decimal" value={km} onChange={(e) => setKm(cleanLong(e.target.value, true))} /></label>
        <label className="block text-dim"><span className="mb-1 block">Minutes</span><input className="field" inputMode="numeric" value={mins} onChange={(e) => setMins(cleanLong(e.target.value, false))} /></label>
      </div>
      <button type="button" disabled={!ok} onClick={() => { setOutings([...outings, entry]); setKm(''); setMins(''); }} className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded bg-raised font-semibold hover:bg-rail disabled:opacity-40"><Icon name="plus" /> Add</button>
      {mine.length > 0 && (
        <ul className="card mt-4 divide-y divide-rail px-4">
          {mine.map(({ o, i }) => (
            <li key={i} className="flex items-center gap-3 py-2"><span className="flex-1"><span className="font-semibold">{KINDS.find((k) => k.id === o.kind)?.label}</span> {o.km} km, {o.mins} min</span><button type="button" aria-label="Remove" onClick={() => setOutings(outings.filter((_, j) => j !== i))} className="grid h-11 w-11 place-items-center text-dim hover:text-white"><Icon name="trash" /></button></li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-sm text-dim">The app cannot read your watch, so type in the figures it shows.</p>
    </Sheet>
  );
}

export function Dashboard({ profile, schedule, logs, track, setTrack, today, challenges, won, training, food, day, onPlan, onProgress, onMedals }: {
  profile: UserProfile;
  schedule: DayPlan[];
  logs: WorkoutLogs;
  track: Track;
  setTrack: (t: Track) => void;
  today: string;
  challenges: Medal[];
  /** Medals earned so far, newest first. */
  won: Medal[];
  training: ReactNode;
  food: ReactNode;
  day: DayPlan;
  onPlan: () => void;
  onProgress: () => void;
  onMedals: () => void;
}) {
  const [activity, setActivity] = useState(false);
  const [medal, setMedal] = useState<Medal | null>(null);
  const n = Math.max(1, Math.min(70, daysBetween(schedule[0].iso, today) + 1));
  const steps = track.steps[today] ?? 0;
  const aim = day.type === 'shift' && profile.planType === 'away' ? profile.workSteps : profile.homeSteps;
  const kcal = burned(profile.weightKg, logs, track.outings, today);
  const C = 2 * Math.PI * 40;
  const head = (title: string, more: string, go: () => void) => (
    <div className="mb-3 flex items-baseline justify-between gap-3"><h2 className="text-2xl">{title}</h2><button type="button" onClick={go} className="-my-2 min-h-[44px] font-semibold text-dim hover:text-white">{more}</button></div>
  );
  return (
    <div className="mx-auto max-w-2xl space-y-7">
      <header className="flex items-center gap-4">
        <svg viewBox="0 0 96 96" className="h-24 w-24 shrink-0" role="img" aria-label={`Day ${n} of 70`}>
          <circle cx="48" cy="48" r="40" fill="none" stroke="#34322F" strokeWidth="8" />
          <circle cx="48" cy="48" r="40" fill="none" stroke="#EFA21C" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(n / 70) * C} ${C}`} transform="rotate(-90 48 48)" />
          <text x="48" y="52" textAnchor="middle" fontSize="27" fontWeight="800" fill="#fff" fontFamily="Montserrat, sans-serif">{n}</text>
          <text x="48" y="66" textAnchor="middle" fontSize="11" fill="#ABA7A1">of 70</text>
        </svg>
        <div>
          <h1 className="display text-3xl sm:text-4xl">Dashboard</h1>
          <p className="mt-1 text-dim">{day.weekday}, {formatDate(day.iso)} · Week {day.week}</p>
        </div>
      </header>

      {training}

      <section>
        {head('Your 70-day plan', 'Open plan', onPlan)}
        <div className="card p-4"><PlanMap schedule={schedule} logs={logs} today={today} onOpen={onPlan} /></div>
      </section>

      <section>
        {head('Progress', 'See all', onProgress)}
        <ProgressChart schedule={schedule} logs={logs} today={today} track={track} />
      </section>

      <section>
        <h2 className="mb-3 text-2xl">Today</h2>
        <div className="card mb-3 p-4">
          <div className="grid grid-cols-2 gap-4">
            <div><p className="text-sm text-dim">Steps</p><p><span className="display text-3xl">{num(steps)}</span></p><p className="text-sm text-dim">of {num(aim)}</p><div className="mt-2 h-1.5 rounded-full bg-rail"><div className="h-1.5 rounded-full bg-amber" style={{ width: `${Math.min(100, (steps / Math.max(1, aim)) * 100)}%` }} /></div></div>
            <div><p className="text-sm text-dim">Exercise calories</p><p><span className="display text-3xl">{num(kcal)}</span></p><p className="text-sm text-dim">kcal burned</p></div>
          </div>
          <button type="button" onClick={() => setActivity(true)} className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded bg-raised font-semibold hover:bg-rail"><Icon name="plus" /> Log steps, a walk or a run</button>
        </div>
        {food}
      </section>

      <section>
        {head('Challenges', 'All medals', onMedals)}
        <div className="card p-4">
          <ChallengeRows list={challenges} onOpen={setMedal} />
          {won.length > 0 && <p className="mt-4 border-t border-rail pt-3 text-sm text-dim">Latest medal: <span className="font-semibold text-white">{won[0].name}</span></p>}
        </div>
      </section>
      {activity && <ActivitySheet track={track} setTrack={setTrack} today={today} onClose={() => setActivity(false)} />}
      {medal && <MedalSheet m={medal} onClose={() => setMedal(null)} />}
    </div>
  );
}
