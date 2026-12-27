/** The workout screen: every exercise and every set on one page, with a rest timer along the bottom. */
import { useEffect, useRef, useState } from 'react';
import type { EquipmentItem } from '../data/equipmentMap';
import { cleanNumber, emptySets, formatDate, lastSets } from '../lib/engine';
import type { Movement, SessionLog, SetEntry, WorkoutLogs } from '../lib/engine';
import { isTimed } from '../lib/library';
import { best, bestSingle, isLogged, visits } from '../lib/tracking';
import { Icon } from './Art';
import { NewRecords } from './Records';
import { ExerciseSheet, SwapSheet } from './Library';
import { MoveDemo } from './MoveDemo';
import { Still, clock, goalText, num, restSeconds, setText, target } from './ui';

const volume = (sets: SetEntry[]) => sets.filter(isLogged).reduce((n, s) => n + (Number(s.kg) || 0) * (Number(s.reps) || 0), 0);
const repTotal = (sets: SetEntry[]) => sets.filter(isLogged).reduce((n, s) => n + (Number(s.reps) || 0), 0);
const trim = (n: number) => String(Math.round(n * 100) / 100);

interface Props {
  title: string;
  iso: string;
  /** Already swapped, with `from` naming the plan's own exercise. */
  moves: (Movement & { from: string })[];
  log: SessionLog;
  logs: WorkoutLogs;
  kit: EquipmentItem[];
  notes: Record<string, string>;
  canKeep: boolean;
  onNote: (name: string, text: string) => void;
  onSwap: (from: string, to: string | null, always: boolean) => void;
  onLog: (log: SessionLog) => void;
  onClose: () => void;
}

export function Workout({ title, iso, moves, log, logs, kit, notes, canKeep, onNote, onSwap, onLog, onClose }: Props) {
  const [opened] = useState(Date.now());
  const [before] = useState(log.mins ?? 0);
  const [now, setNow] = useState(Date.now());
  const [rest, setRest] = useState<{ until: number; total: number; next: string } | null>(null);
  const [finished, setFinished] = useState(log.done);
  /** The records page is up; it comes once, when the workout ends. */
  const [proud, setProud] = useState(false);
  const [short, setShort] = useState(false);
  // The first exercise's video is already open.
  const [video, setVideo] = useState(() => (log.done ? '' : (moves.find((m) => (log.sets[m.name] ?? []).filter(isLogged).length < m.sets) ?? moves[0])?.name ?? ''));
  const [page, setPage] = useState<{ kind: 'info' | 'swap'; i: number } | null>(null);
  /** What has been typed but not ticked, by exercise and set. */
  const [draft, setDraft] = useState<Record<string, Partial<SetEntry>>>({});
  /** Sets saved by typing in them. The tick on one of these starts the rest timer; it does not remove the set. */
  const [typed, setTyped] = useState<Record<string, boolean>>({});
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => {
      document.body.style.overflow = '';
      window.clearInterval(t);
    };
  }, []);
  const left = rest ? Math.max(0, Math.ceil((rest.until - now) / 1000)) : 0;
  useEffect(() => {
    if (!rest || left > 0) return;
    setRest(null);
    if ('vibrate' in navigator) navigator.vibrate?.([200, 100, 200]);
  }, [left, rest]);

  const setsOf = (m: Movement): SetEntry[] => log.sets[m.name] ?? emptySets();
  const extra = (m: Movement) => log.extra?.[m.name] ?? 0;
  const rows = (m: Movement) => Math.min(10, Math.max(m.sets + extra(m), setsOf(m).reduce((n, s, i) => (isLogged(s) ? i + 1 : n), 0)));
  const doneOf = (m: Movement) => setsOf(m).filter(isLogged).length;
  const planned = moves.reduce((n, m) => n + rows(m), 0);
  const did = moves.reduce((n, m) => n + doneOf(m), 0);
  const mins = before + Math.floor((now - opened) / 60000);
  const total = moves.reduce((n, m) => n + volume(setsOf(m)), 0);

  /** Last time plus one rep, or 2.5 kg more once the top of the rep range was reached. With no history, the weight just used. */
  const suggest = (m: Movement, i: number): SetEntry => {
    const goal = target(m.setsReps);
    const done = lastSets(logs, iso, m.name)?.sets;
    const last = done && (done[i] ?? done[done.length - 1]);
    if (last) {
      const r = Number(last.reps) || goal.lo;
      if (/max/.test(m.setsReps)) return { kg: last.kg, reps: String(r + 1) };
      if (last.kg && r >= goal.hi) return { kg: trim(Number(last.kg) + 2.5), reps: String(goal.lo) };
      return { kg: last.kg, reps: String(Math.max(goal.lo === goal.hi ? goal.lo : 1, Math.min(goal.hi, r + 1))) };
    }
    const prev = [...setsOf(m).slice(0, i)].reverse().find(isLogged);
    return { kg: prev?.kg ?? '', reps: String(goal.lo) };
  };
  const valueOf = (m: Movement, i: number): SetEntry => {
    const s = setsOf(m)[i];
    if (isLogged(s)) return s;
    return { ...suggest(m, i), ...draft[`${m.name}|${i}`] };
  };
  const save = (m: Movement, i: number, v: SetEntry) => onLog({ ...log, sets: { ...log.sets, [m.name]: setsOf(m).map((s, j) => (j === i ? v : s)) } });
  const type = (m: Movement, i: number, p: Partial<SetEntry>) => {
    const s = setsOf(m)[i];
    const key = `${m.name}|${i}`;
    const v = { ...valueOf(m, i), ...p };
    // Typing a weight or reps saves the set straight away. Clearing the reps takes it out again.
    if (Number(v.reps) && (isLogged(s) || p.kg !== '')) {
      save(m, i, v);
      if (!isLogged(s)) setTyped((t) => ({ ...t, [key]: true }));
    } else {
      if (isLogged(s)) save(m, i, { kg: '', reps: '' });
      setDraft((d) => ({ ...d, [key]: { ...(isLogged(s) ? { kg: s.kg } : d[key]), ...p } }));
    }
  };
  const tick = (m: Movement, i: number) => {
    const s = setsOf(m)[i];
    const key = `${m.name}|${i}`;
    if (isLogged(s) && !typed[key]) {
      setDraft((d) => ({ ...d, [key]: s }));
      save(m, i, { kg: '', reps: '' });
      return;
    }
    const v = valueOf(m, i);
    if (!Number(v.reps)) return;
    if (isLogged(s)) setTyped((t) => ({ ...t, [key]: false }));
    else save(m, i, v);
    const more = i + 1 < rows(m);
    const later = moves.find((x) => x !== m && doneOf(x) < rows(x));
    const secs = restSeconds(m.rest);
    setNow(Date.now());
    if ((more || later) && secs > 0) setRest({ until: Date.now() + secs * 1000, total: secs, next: more ? `${m.name}, set ${i + 2}` : later?.name ?? '' });
    else setRest(null);
  };
  /** `all` also saves the sets not touched, with the numbers shown. */
  const end = (all = false) => {
    const sets = { ...log.sets };
    if (all)
      moves.forEach((m) => {
        sets[m.name] = setsOf(m).map((s, i) => (i < rows(m) && !isLogged(s) && Number(valueOf(m, i).reps) ? valueOf(m, i) : s));
      });
    onLog({ ...log, sets, done: true, mins: Math.max(1, mins) });
    setRest(null);
    setShort(false);
    setFinished(true);
    setProud(true);
    box.current?.scrollTo(0, 0);
  };
  /** Leaving with every set logged finishes the workout. */
  const leave = () => {
    if (planned && did >= planned && !log.done) onLog({ ...log, done: true, mins: Math.max(1, mins) });
    onClose();
  };
  const records = moves.filter((m) => {
    const was = best(visits(Object.fromEntries(Object.entries(logs).filter(([d]) => d < iso)), m.name)).single;
    return was && Math.max(0, ...setsOf(m).map(bestSingle)) > was.kg + 0.01;
  });

  if (finished && proud && records.length > 0) return <NewRecords names={records.map((m) => m.name)} logs={logs} iso={iso} onClose={() => setProud(false)} />;
  if (finished)
    return (
      <div ref={box} role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-40 overflow-y-auto bg-carbon text-white">
        <div className="mx-auto w-full max-w-md px-5 pb-10 pt-[max(20px,env(safe-area-inset-top))]">
          <h2 className="display text-4xl">Workout done</h2>
          <p className="mt-1 text-dim">{title}, {formatDate(iso)}</p>
          <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
            {[[String(log.mins ?? Math.max(1, mins)), 'minutes'], [String(did), did === 1 ? 'set' : 'sets'], [num(Math.round(total)), 'kg lifted']].map(([v, k]) => (
              <div key={k} className="card flex flex-col-reverse py-3"><dt className="text-sm text-dim">{k}</dt><dd className="display text-2xl">{v}</dd></div>
            ))}
          </dl>
          {records.length > 0 && (
            <button type="button" onClick={() => setProud(true)} className="mt-4 block w-full rounded border border-amber p-4 text-left">
              <span className="block font-semibold text-amber">New best on {records.length} exercise{records.length > 1 ? 's' : ''}</span>
              <span className="block">{records.map((m) => m.name).join(', ')}</span>
            </button>
          )}
          <ul className="mt-6 space-y-3">
            {moves.map((m) => {
              const sets = setsOf(m).filter(isLogged);
              const last = lastSets(logs, iso, m.name);
              const a = volume(sets) || repTotal(sets);
              const b = last ? volume(last.sets) || repTotal(last.sets) : 0;
              return (
                <li key={m.name} className="card flex gap-3 p-3">
                  <Still name={m.name} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-tight">{m.name}</p>
                    <p className="text-sm">{sets.length ? sets.map((x) => setText(x, isTimed(m.setsReps))).join(', ') : 'Not done'}</p>
                    {sets.length > 0 && <p className={`text-sm ${records.includes(m) || (last && a > b) ? 'font-semibold text-amber' : 'text-dim'}`}>{records.includes(m) ? 'New best' : !last ? 'First time' : a > b ? 'More than last time' : a === b ? 'Same as last time' : 'Less than last time'}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-6 flex gap-3">
            <button type="button" onClick={() => setFinished(false)} className="min-h-[56px] flex-1 rounded bg-raised font-semibold hover:bg-rail">Change sets</button>
            <button type="button" onClick={onClose} className="min-h-[56px] flex-1 rounded bg-amber font-bold text-carbon hover:bg-white">Close</button>
          </div>
        </div>
      </div>
    );

  const input = 'h-11 w-full min-w-0 rounded bg-raised px-1 text-center text-lg font-semibold tabular-nums text-white focus:outline focus:outline-2 focus:outline-amber';
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-40 flex flex-col bg-carbon text-white">
      <div className="border-b border-white/10 px-4 pb-3 pt-[max(8px,env(safe-area-inset-top))]">
        <div className="mx-auto max-w-xl">
          <div className="flex items-center justify-between gap-3">
            <button type="button" onClick={leave} className="min-h-[44px] pr-3 font-semibold text-dim hover:text-white">Close</button>
            <p className="min-w-0 truncate font-semibold">{title}</p>
            <button type="button" onClick={() => (did < planned ? setShort(true) : end())} className={`min-h-[44px] rounded px-4 font-bold ${did >= planned ? 'bg-amber text-carbon hover:bg-white' : 'bg-raised hover:bg-rail'}`}>Finish</button>
          </div>
          <p className="mt-1 text-center text-sm tabular-nums text-dim">
            {mins} min · {did} of {planned} sets · {num(Math.round(total))} kg
          </p>
          <div className="mt-2 h-1.5 rounded-full bg-rail"><div className="h-1.5 rounded-full bg-amber" style={{ width: `${planned ? Math.min(100, (did / planned) * 100) : 0}%` }} /></div>
        </div>
      </div>
      <div ref={box} className="flex-1 overflow-y-auto overscroll-contain">
        <ol className="mx-auto max-w-xl space-y-4 px-3 pb-8 pt-4">
          {moves.map((m, i) => {
            const goal = target(m.setsReps);
            const last = lastSets(logs, iso, m.name);
            const timed = goal.unit === 'seconds';
            const next = setsOf(m).findIndex((s, j) => j < rows(m) && !isLogged(s));
            return (
              <li key={m.name} className="card p-3">
                <div className="flex items-start gap-3">
                  <button type="button" aria-label={`Video: ${m.name}`} aria-expanded={video === m.name} onClick={() => setVideo(video === m.name ? '' : m.name)} className="relative shrink-0">
                    <Still name={m.name} className="h-16 w-20" />
                    <span className="absolute bottom-1 left-1 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-amber">
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true"><path d={video === m.name ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5v14l11-7z'} fill="currentColor" /></svg>
                    </span>
                  </button>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-semibold leading-tight">{i + 1}. {m.name}</h2>
                    <p className="text-sm text-dim">
                      {goalText(m.setsReps)} · rest {m.rest}
                    </p>
                    {m.detail && <p className="text-sm text-dim">{m.detail}</p>}
                  </div>
                </div>
                {video === m.name && (
                  <div className="mt-3">
                    <MoveDemo name={m.name} className="-mx-3" hint />
                    <p className="text-center text-sm text-dim mt-2">{m.cue || 'Lower the weight slowly, for 2 to 3 seconds.'}</p>
                  </div>
                )}
                {notes[m.name] && <p className="mt-2 rounded bg-raised px-3 py-2 text-sm">{notes[m.name]}</p>}
                <table className="mt-3 w-full table-fixed text-center tabular-nums">
                  <thead>
                    <tr className="text-sm text-dim">
                      <th className="w-8 pb-1 font-normal">Set</th>
                      <th className="pb-1 font-normal">Last time</th>
                      <th className="w-[72px] pb-1 font-normal">kg</th>
                      <th className="w-[64px] pb-1 font-normal">{timed ? 'Sec' : 'Reps'}</th>
                      <th className="w-[52px] pb-1"><span className="sr-only">Done</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: rows(m) }, (_, j) => {
                      const on = isLogged(setsOf(m)[j]);
                      const v = valueOf(m, j);
                      const was = last?.sets[j];
                      return (
                        <tr key={j} className={on ? 'bg-amber/15' : ''}>
                          <td className="py-1 font-semibold">{j + 1}</td>
                          <td className="py-1 text-sm text-dim">{was ? (was.kg ? `${was.kg} × ${was.reps}` : `${was.reps}${timed ? ' sec' : ''}`) : '–'}</td>
                          <td className="px-1 py-1"><input aria-label={`${m.name} set ${j + 1} weight in kg`} inputMode="decimal" value={v.kg} placeholder="–" onFocus={(e: { target: HTMLInputElement }) => e.target.select()} onChange={(e) => type(m, j, { kg: cleanNumber(e.target.value, true) })} className={`${input} ${on ? '' : 'text-white/60'}`} /></td>
                          <td className="px-1 py-1"><input aria-label={`${m.name} set ${j + 1} ${timed ? 'seconds' : 'reps'}`} inputMode="numeric" value={v.reps} onFocus={(e: { target: HTMLInputElement }) => e.target.select()} onChange={(e) => type(m, j, { reps: cleanNumber(e.target.value, false) })} className={`${input} ${on ? '' : 'text-white/60'}`} /></td>
                          <td className="py-1">
                            <button type="button" aria-pressed={on} aria-label={`${m.name} set ${j + 1} done`} onClick={() => tick(m, j)} className={`mx-auto grid h-11 w-11 place-items-center rounded ${on ? 'bg-amber text-carbon' : j === next ? 'border-2 border-amber text-amber' : 'bg-raised text-dim hover:bg-rail'}`}>
                              <Icon name="check" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="mt-2 flex flex-wrap gap-x-1 text-sm font-semibold text-dim">
                  <button type="button" onClick={() => setVideo(video === m.name ? '' : m.name)} className="min-h-[44px] px-2 text-amber hover:text-white">{video === m.name ? 'Hide video' : 'Watch video'}</button>
                  {rows(m) < 10 && <button type="button" onClick={() => onLog({ ...log, extra: { ...log.extra, [m.name]: extra(m) + 1 } })} className="min-h-[44px] px-2 hover:text-white">+ Add set</button>}
                  {extra(m) > 0 && !isLogged(setsOf(m)[rows(m) - 1]) && <button type="button" onClick={() => onLog({ ...log, extra: { ...log.extra, [m.name]: extra(m) - 1 } })} className="min-h-[44px] px-2 hover:text-white">Remove set</button>}
                  <button type="button" onClick={() => setPage({ kind: 'swap', i })} className="min-h-[44px] px-2 hover:text-white">Swap</button>
                  <button type="button" onClick={() => { setVideo(''); setPage({ kind: 'info', i }); }} className="min-h-[44px] px-2 hover:text-white">Records</button>
                </div>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => (did < planned ? setShort(true) : end())} className="min-h-[60px] w-full rounded bg-amber text-lg font-bold text-carbon hover:bg-white">Finish workout</button>
            <p className="mt-3 text-center text-sm text-dim">Type your weight or reps and the set is saved. Tick a set to save the numbers shown and start your rest timer. Leave kg blank for bodyweight.</p>
          </li>
        </ol>
      </div>
      {rest && !short && (
        <div role="timer" className="border-t border-amber bg-plate px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <p className="display w-[84px] text-4xl tabular-nums">{clock(left)}</p>
            <p className="min-w-0 flex-1 text-sm leading-tight text-dim">Rest. Next: {rest.next}</p>
            <button type="button" onClick={() => setRest({ ...rest, until: rest.until + 30000 })} className="min-h-[48px] rounded bg-raised px-3 font-semibold hover:bg-rail">+30</button>
            <button type="button" onClick={() => setRest(null)} className="min-h-[48px] rounded bg-raised px-3 font-semibold hover:bg-rail">Skip</button>
          </div>
        </div>
      )}
      {short && (
        <div className="border-t border-amber bg-plate px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
          <div className="mx-auto max-w-xl">
            <p className="mb-3 font-semibold">{did ? `${planned - did} set${planned - did === 1 ? '' : 's'} not logged yet.` : 'No sets logged yet.'}</p>
            <button type="button" onClick={() => end(true)} className="mb-3 min-h-[52px] w-full rounded bg-amber font-bold text-carbon hover:bg-white">I did them all: save the numbers shown</button>
            <div className="flex gap-3">
              <button type="button" onClick={() => setShort(false)} className="min-h-[52px] flex-1 rounded bg-raised font-semibold hover:bg-rail">Keep going</button>
              <button type="button" onClick={() => end()} className="min-h-[52px] flex-1 rounded bg-raised font-semibold hover:bg-rail">Finish without them</button>
            </div>
          </div>
        </div>
      )}
      {page?.kind === 'info' && <ExerciseSheet name={moves[page.i].name} logs={logs} note={notes[moves[page.i].name]} onNote={(t) => onNote(moves[page.i].name, t)} onSwap={() => setPage({ kind: 'swap', i: page.i })} onClose={() => setPage(null)} />}
      {page?.kind === 'swap' && (
        <SwapSheet
          name={moves[page.i].name}
          kit={kit}
          taken={moves.map((m) => m.name)}
          swapped={moves[page.i].from !== moves[page.i].name}
          once={canKeep}
          onSwap={(to, always) => { onSwap(moves[page.i].from, to, always); setPage(null); }}
          onUndo={() => { onSwap(moves[page.i].from, null, true); setPage(null); }}
          onClose={() => setPage(null)}
        />
      )}
    </div>
  );
}
