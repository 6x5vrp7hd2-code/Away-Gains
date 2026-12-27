/** Progress: totals, strength, benchmarks, muscles, body and past workouts. */
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { LIMITS, MEASURES, SESSION_SHORT, addDays, daysBetween, formatDate } from '../lib/engine';
import type { BodyEntry, DayPlan, LogKey, Measure, Movement, Photos, Track, UserProfile, WorkoutLogs } from '../lib/engine';
import { GROUPS, GROUP_OF, exercise, isTimed } from '../lib/library';
import { best, bestSingle, byWeek, doneNames, isLogged, lastTrained, milestone, muscleSets, pastWorkouts, plannedSets, started, totals, visits } from '../lib/tracking';
import type { Mark } from '../lib/tracking';
import { muscleFilm } from '../lib/moves';
import type { Muscle } from '../lib/rig';
import type { Medal } from '../lib/challenges';
import { LineChart, WeekBars } from './Charts';
import { ProgressChart } from './Dashboard';
import { MedalWall } from './Medals';
import { ExerciseSheet } from './Library';
import { MuscleFigure } from './MoveDemo';
import { SetTargets } from './Records';
import { Icon } from './Art';
import { PhotosPanel } from './Photos';
import { Button, Choice, Still, cleanLong, num, setText } from './ui';

const NAMES: Record<Measure, string> = { weight: 'Weight', waist: 'Waist', chest: 'Chest', hips: 'Hips', arm: 'Upper arm', thigh: 'Thigh' };
const unitOf = (m: Measure) => (m === 'weight' ? 'kg' : 'cm');

function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl">{title}</h2>
      {text && <p className="mt-1 text-dim">{text}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Benchmark({ name, mark, onGoal, onOpen }: { name: string; mark: Mark; onGoal: (n: number | null) => void; onOpen: () => void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText2] = useState('');
  const hit = mark.now >= mark.to;
  const gap = Math.round((mark.to - mark.now) * 10) / 10;
  return (
    <li className="card p-4">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onOpen} aria-label={`Open ${name}`}><Still name={name} /></button>
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-tight">{name}</p>
          <p className="text-sm text-dim">{mark.now || mark.own ? `Target ${num(mark.to)} ${mark.unit} · ${mark.why.toLowerCase()}` : 'Log it once to get your first target'}</p>
        </div>
        <p className="shrink-0 text-right"><span className="display text-2xl">{mark.now ? num(mark.now) : '–'}</span> <span className="text-sm">{mark.unit}</span></p>
      </div>
      <div className="mt-3 h-2 rounded-full bg-rail"><div className="h-2 rounded-full bg-amber" style={{ width: `${Math.min(100, (mark.now / mark.to) * 100)}%` }} /></div>
      <div className="mt-1 flex min-h-[44px] items-center justify-between gap-3">
        <p className="text-sm">{!mark.now ? 'Not done yet' : hit ? 'Target reached' : `${num(gap)} ${mark.unit} to go`}</p>
        <button type="button" onClick={() => { setText2(mark.own ? String(mark.to) : ''); setEditing(!editing); }} className="min-h-[44px] text-sm font-semibold text-dim hover:text-white">{mark.own ? 'Change target' : 'Set my own'}</button>
      </div>
      {editing && (
        <div className="mt-1 flex items-center gap-2">
          <input className="field flex-1" aria-label={`Target for ${name} in ${mark.unit}`} inputMode="decimal" placeholder={mark.unit} value={text} onChange={(e) => setText2(cleanLong(e.target.value, mark.unit === 'kg'))} />
          <Button onClick={() => { const n = Number(text); if (n >= 1 && n <= 1000) { onGoal(n); setEditing(false); } }}>Save</Button>
          {mark.own && <Button onClick={() => { onGoal(null); setEditing(false); }}>Clear</Button>}
        </div>
      )}
    </li>
  );
}

function BodyTracking({ track, setTrack, today, weightKg, onWeight }: { track: Track; setTrack: (t: Track) => void; today: string; weightKg: number; onWeight: (kg: number) => void }) {
  const [form, setForm] = useState<Partial<Record<Measure, string>>>({});
  const [open, setOpen] = useState(false);
  const [show, setShow] = useState<Measure>('weight');
  const [bad, setBad] = useState('');
  const points = (m: Measure) => track.body.flatMap((b) => (b[m] !== undefined ? [{ iso: b.iso, y: b[m] as number }] : []));
  const used = MEASURES.filter((m) => points(m).length);
  const shown = used.includes(show) ? show : used[0];
  const save = () => {
    const entry: BodyEntry = { ...(track.body.find((b) => b.iso === today) ?? { iso: today }) };
    let any = false;
    for (const m of MEASURES) {
      const t = form[m];
      if (!t) continue;
      const v = Number(t);
      const [lo, hi] = m === 'weight' ? LIMITS.weightKg : [10, 250];
      if (!(v >= lo && v <= hi)) {
        setBad(`${NAMES[m]} should be ${lo} to ${hi} ${unitOf(m)}.`);
        return;
      }
      entry[m] = v;
      any = true;
    }
    if (!any) {
      setBad('Fill in at least one.');
      return;
    }
    setBad('');
    setTrack({ ...track, body: [...track.body.filter((b) => b.iso !== today), entry].sort((a, b) => a.iso.localeCompare(b.iso)) });
    setForm({});
    setOpen(false);
  };
  const latest = [...points('weight')].pop()?.y;
  const change = shown ? points(shown) : [];
  const diff = change.length > 1 ? Math.round((change[change.length - 1].y - change[0].y) * 10) / 10 : 0;
  return (
    <>
      {shown && (
        <div className="card mb-3 p-4">
          {used.length > 1 && <div className="mb-4"><Choice<Measure> label="Measurement" value={shown} options={used.map((m) => ({ id: m, label: NAMES[m] }))} onChange={setShow} /></div>}
          <LineChart points={points(shown)} unit={unitOf(shown)} label={NAMES[shown]} />
          {change.length > 1 && <p className="mt-2 text-sm text-dim">{diff === 0 ? 'No change' : `${diff > 0 ? 'Up' : 'Down'} ${Math.abs(diff)} ${unitOf(shown)}`} since {formatDate(change[0].iso)}</p>}
        </div>
      )}
      {latest !== undefined && Math.abs(latest - weightKg) >= 1 && (
        <div className="mb-3 rounded border border-amber p-4">
          <p className="mb-3">Your plan still uses {weightKg} kg. Update it to {latest} kg and your calories, meals and logbook change to match.</p>
          <Button onClick={() => onWeight(latest)}>Update my plan</Button>
        </div>
      )}
      {open ? (
        <div className="card p-4">
          <p className="mb-3 font-semibold">Today, {formatDate(today)}</p>
          <div className="grid grid-cols-2 gap-3">
            {MEASURES.map((m) => (
              <label key={m} className="block text-dim">
                <span className="mb-1 block">{NAMES[m]} ({unitOf(m)})</span>
                <input className="field" inputMode="decimal" value={form[m] ?? ''} onChange={(e) => setForm({ ...form, [m]: cleanLong(e.target.value, true) })} />
              </label>
            ))}
          </div>
          {bad && <p role="alert" className="mt-3 text-amber">{bad}</p>}
          <div className="mt-4 flex gap-3"><Button onClick={() => { setOpen(false); setBad(''); }}>Cancel</Button><Button kind="main" onClick={save}>Save</Button></div>
        </div>
      ) : (
        <Button icon="plus" onClick={() => setOpen(true)}>Add weight or measurements</Button>
      )}
    </>
  );
}

export type ProgressPart = 'strength' | 'muscles' | 'body' | 'history' | 'medals';
interface Props {
  part: ProgressPart;
  setPart: (p: ProgressPart) => void;
  medals: Medal[];
  profile: UserProfile;
  workouts: WorkoutLogs;
  schedule: DayPlan[];
  today: string;
  /** The plan's exercises on a day. */
  movesOn: (d: DayPlan) => Movement[];
  track: Track;
  setTrack: (t: Track) => void;
  photos: Photos;
  setPhotos: (p: Photos) => void;
  onWeight: (kg: number) => void;
}

export function ProgressTab({ part, setPart, medals, profile, workouts, schedule, today, movesOn, track, setTrack, photos, setPhotos, onWeight }: Props) {
  const start = schedule[0].iso;
  const week = Math.max(0, Math.min(9, Math.floor(daysBetween(start, today) / 7)));
  const inWeek = (iso: string) => Math.floor(daysBetween(start, iso) / 7) === week;
  const [bar, setBar] = useState<'workouts' | 'sets' | 'kg'>('workouts');
  const [lift, setLift] = useState('');
  const [sheet, setSheet] = useState('');
  const [allBest, setAllBest] = useState(false);
  const [all, setAll] = useState(false);
  const weeks = useMemo(() => byWeek(workouts, start), [workouts, start]);
  const ever = useMemo(() => totals(workouts, () => true), [workouts]);
  const names = useMemo(() => doneNames(workouts), [workouts]);
  const mains = useMemo(() => [...new Set(schedule.filter((d) => d.session).map((d) => movesOn(d)[0]).filter((m) => m && !isTimed(m.setsReps)).map((m) => m.name))], [schedule, movesOn]);
  const done = useMemo(() => muscleSets(workouts, inWeek), [workouts, week, start]); // eslint-disable-line react-hooks/exhaustive-deps
  const plan = useMemo(() => plannedSets(schedule.filter((d) => d.week === week + 1), movesOn), [schedule, week, movesOn]);
  const since = useMemo(() => lastTrained(workouts, today), [workouts, today]);
  const fresh = (g: (typeof GROUPS)[number]) => (since[g] ?? 99) >= 2;
  // Bright on the day it was trained, fading until it is ready again.
  const tired = Object.fromEntries((Object.keys(GROUP_OF) as Muscle[]).map((m) => [m, [1, 0.3][since[GROUP_OF[m]] ?? 9] ?? 0]));
  const figure = useMemo(() => muscleFilm([]), []);
  const lastDay = Object.keys(workouts).filter((d) => d <= today && Object.values(workouts[d]).some(started)).sort().pop();
  const rested = lastDay ? daysBetween(lastDay, today) : null;
  const past = useMemo(() => pastWorkouts(workouts), [workouts]);
  const chosen = names.includes(lift) ? lift : names.find((n) => mains.includes(n)) ?? names[0];
  const list = chosen ? visits(workouts, chosen) : [];
  const singles = list.map((v) => ({ iso: v.iso, y: Math.round(Math.max(...v.sets.map(bestSingle)) * 10) / 10 })).filter((p) => p.y > 0);
  const tops = list.map((v) => ({ iso: v.iso, y: Math.max(...v.sets.map((s) => Number(s.reps) || 0)) }));
  const b = best(list);
  const timed = chosen ? isTimed(exercise(chosen)?.setsReps ?? '') : false;
  const now = weeks[week];
  const planned = schedule.filter((d) => d.week === week + 1).reduce((n, d) => n + (d.session ? 1 : 0) + (d.kb != null ? 1 : 0), 0);
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header>
        <h1 className="display text-4xl sm:text-5xl">Progress</h1>
        <p className="mt-2 text-dim">Week {week + 1} of 10</p>
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[[`${now.workouts} of ${planned}`, 'sessions this week'], [num(now.sets), `set${now.sets === 1 ? '' : 's'} this week`], [num(now.kg), 'kg this week']].map(([v, k]) => (
            <div key={k} className="card flex flex-col-reverse px-1 py-3"><dt className="text-sm leading-tight text-dim">{k}</dt><dd className="display text-2xl">{v}</dd></div>
          ))}
        </dl>
        <div role="tablist" aria-label="Progress" className="mt-6 grid grid-cols-5 border-b border-rail text-center">
          {([['strength', 'Strength'], ['muscles', 'Muscles'], ['body', 'Body'], ['history', 'History'], ['medals', 'Medals']] as const).map(([id, text]) => (
            <button key={id} type="button" role="tab" aria-selected={part === id} onClick={() => setPart(id)} className={`-mb-px min-h-[48px] border-b-2 text-[15px] font-semibold ${part === id ? 'border-amber text-white' : 'border-transparent text-dim hover:text-white'}`}>{text}</button>
          ))}
        </div>
      </header>

      {part === 'medals' && <MedalWall list={medals} />}
      {part === 'strength' && (<>
      <Section title="Progress chart"><ProgressChart schedule={schedule} logs={workouts} today={today} track={track} /></Section>

      <Section title="Benchmarks" text="Your next target on each main lift. Weights are your estimated best single lift.">
        <ul className="space-y-3">
          {mains.map((n) => (
            <Benchmark
              key={n}
              name={n}
              mark={milestone(n, visits(workouts, n), profile.weightKg, track.goals[n])}
              onOpen={() => setSheet(n)}
              onGoal={(g) => {
                const goals = { ...track.goals };
                if (g === null) delete goals[n];
                else goals[n] = g;
                setTrack({ ...track, goals });
              }}
            />
          ))}
        </ul>
      </Section>

      <Section title="Over time">
        {chosen ? (
          <div className="card p-4">
            <select aria-label="Exercise" className="field mb-4" value={chosen} onChange={(e: { target: { value: string } }) => setLift(e.target.value)}>
              {names.map((n) => <option key={n}>{n}</option>)}
            </select>
            <LineChart key={chosen} points={singles.length ? singles : tops} unit={singles.length ? 'kg' : timed ? 'sec' : 'reps'} label={chosen} />
            <p className="mt-2 text-sm text-dim">{singles.length ? 'Estimated best single lift, worked out from your sets of 12 or fewer.' : timed ? 'Longest set each time.' : 'Most reps in one set each time.'}</p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-sm">{b.heavy ? `Heaviest: ${b.heavy.set.kg} kg × ${b.heavy.set.reps}, ${formatDate(b.heavy.iso)}` : ''}</p>
              <Button onClick={() => setSheet(chosen)}>Details</Button>
            </div>
          </div>
        ) : (
          <p className="card p-4 text-dim">Your strength chart starts with your first logged workout.</p>
        )}
      </Section>

      {names.length > 0 && (
        <Section title="Personal records">
          <ul className="card divide-y divide-rail px-3">
            {(allBest ? names : names.slice(0, 6)).map((n) => {
              const r = best(visits(workouts, n));
              const secs = isTimed(exercise(n)?.setsReps ?? '');
              const when = r.heavy?.iso ?? r.reps?.iso;
              return (
                <li key={n}>
                  <button type="button" onClick={() => setSheet(n)} className="flex w-full items-center gap-3 py-2.5 text-left">
                    <Still name={n} />
                    <span className="min-w-0 flex-1"><span className="block font-semibold leading-tight">{n}</span><span className="text-sm text-dim">{when && formatDate(when)}</span></span>
                    <span className="shrink-0 font-semibold">{r.heavy ? setText(r.heavy.set, secs) : `${r.reps?.n} ${secs ? 'sec' : 'reps'}`}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {names.length > 6 && !allBest && <div className="mt-3"><Button onClick={() => setAllBest(true)}>Show all {names.length}</Button></div>}
        </Section>
      )}
      </>)}
      {part === 'muscles' && (<>
      <Section title="Recovery">
        <div className="card overflow-hidden">
          <dl className="grid grid-cols-2 gap-4 px-5 pt-5 text-center">
            <div className="flex flex-col-reverse"><dt className="text-sm leading-tight text-dim">{rested === 1 ? 'day' : 'days'} since your last workout</dt><dd className="display text-4xl">{rested ?? '–'}</dd></div>
            <div className="flex flex-col-reverse"><dt className="text-sm leading-tight text-dim">muscle groups ready to train</dt><dd className="display text-4xl">{GROUPS.filter(fresh).length}<span className="text-xl text-dim"> of {GROUPS.length}</span></dd></div>
          </dl>
          <MuscleFigure film={figure} levels={tired} label={`Recovering: ${GROUPS.filter((g) => !fresh(g)).join(', ') || 'none'}`} />
          <ul className="flex justify-center gap-5 px-4 pb-4 pt-3 text-sm text-dim">
            {[['#FF8A0A', 'Just trained'], ['#E8B26C', 'Recovering'], ['#8D8F94', 'Ready']].map(([c, t]) => <li key={t} className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: c }} />{t}</li>)}
          </ul>
          <details className="more border-t border-rail px-5">
            <summary className="flex min-h-[52px] cursor-pointer items-center gap-2 font-semibold"><Icon name="right" className="chevron h-4 w-4 shrink-0" />Every muscle</summary>
            <ul className="divide-y divide-rail pb-3">
              {GROUPS.map((g) => (
                <li key={g} className="flex justify-between gap-4 py-2">
                  <span>{g}<span className="block text-sm text-dim">{since[g] === null ? 'Not trained yet' : since[g] === 0 ? 'Trained today' : since[g] === 1 ? 'Trained yesterday' : `Trained ${since[g]} days ago`}</span></span>
                  <span className={`font-semibold ${fresh(g) ? 'text-white' : 'text-amber'}`}>{fresh(g) ? 'Ready' : 'Recovering'}</span>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </Section>
      <Section title="Weekly set targets">
        <div className="card p-5"><SetTargets done={done} plan={plan} dates={`${formatDate(addDays(start, week * 7))} to ${formatDate(addDays(start, week * 7 + 6))}`} /></div>
      </Section>
      </>)}
      {part === 'body' && (<>
      <Section title="Weight and measurements">
        <BodyTracking track={track} setTrack={setTrack} today={today} weightKg={profile.weightKg} onWeight={onWeight} />
      </Section>

      <Section title="Your photos">
        <div className="card p-4"><PhotosPanel photos={photos} onChange={setPhotos} /></div>
      </Section>
      </>)}
      {part === 'history' && (<>
      <Section title="Week by week">
        <div className="card p-4">
          <div className="mb-4">
            <Choice<'workouts' | 'sets' | 'kg'> label="Show" value={bar} options={[{ id: 'workouts', label: 'Workouts' }, { id: 'sets', label: 'Sets' }, { id: 'kg', label: 'Kg lifted' }]} onChange={setBar} />
          </div>
          <WeekBars values={weeks.map((w) => w[bar])} now={week} label={bar} unit={(n) => (bar === 'kg' ? 'kg' : n === 1 ? bar.slice(0, -1) : bar)} />
        </div>
        <p className="mt-2 text-sm text-dim">All time: {num(ever.workouts)} workout{ever.workouts === 1 ? '' : 's'}, {num(ever.sets)} sets, {num(ever.kg)} kg.</p>
      </Section>

      <Section title="Past workouts">
        {past.length ? (
          <>
            <ul className="card divide-y divide-rail px-4">
              {past.slice(0, all ? 400 : 6).map((p) => (
                <li key={p.iso + p.key}>
                <details className="more">
                <summary className="flex cursor-pointer items-center justify-between gap-4 py-3">
                  <span><span className="block font-semibold">{p.name ?? SESSION_SHORT[p.key as keyof typeof SESSION_SHORT] ?? 'My routine'}</span><span className="text-sm text-dim">{formatDate(p.iso)}{p.done ? '' : ', not finished'}</span></span>
                  <span className="text-right text-sm tabular-nums">{p.t.sets ? `${p.t.sets} sets` : 'Done'}{p.t.kg ? <span className="block text-dim">{num(p.t.kg)} kg</span> : null}</span>
                </summary>
                <ul className="space-y-1.5 pb-4 text-sm">
                  {Object.entries(workouts[p.iso]?.[p.key as LogKey]?.sets ?? {}).flatMap(([n, sets]) => {
                    const did = sets.filter(isLogged);
                    return did.length ? [<li key={n}><span className="font-semibold">{n}</span><span className="block text-dim">{did.map((x) => setText(x, isTimed(exercise(n)?.setsReps ?? ''))).join(', ')}</span></li>] : [];
                  })}
                  {!p.t.sets && <li className="text-dim">No sets were logged.</li>}
                </ul>
                </details>
                </li>
              ))}
            </ul>
            {past.length > 6 && !all && <div className="mt-3"><Button onClick={() => setAll(true)}>Show all {past.length}</Button></div>}
          </>
        ) : (
          <p className="card p-4 text-dim">No workouts yet.</p>
        )}
      </Section>
      </>)}
      {sheet && <ExerciseSheet name={sheet} logs={workouts} note={track.notes[sheet]} open="stats" onNote={(t) => setTrack({ ...track, notes: { ...track.notes, [sheet]: t } })} onClose={() => setSheet('')} />}
    </div>
  );
}
