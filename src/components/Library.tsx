/** The exercise library, one exercise's page, and the person's own routines. */
import { useMemo, useState } from 'react';
import type { EquipmentItem } from '../data/equipmentMap';
import { formatDate } from '../lib/engine';
import type { Routine, RoutineMove, SetEntry, WorkoutLogs } from '../lib/engine';
import { GROUPS, LIBRARY, NEED_TEXT, canDo, exercise, isTimed, swapsFor } from '../lib/library';
import type { Exercise, Group } from '../lib/library';
import { moveFor } from '../lib/moves';
import type { Muscle } from '../lib/rig';
import { best, bestSingle, visits } from '../lib/tracking';
import { Icon } from './Art';
import { LineChart } from './Charts';
import { MoveDemo, stepsFor } from './MoveDemo';
import { Cup } from './Records';
import { Button, Choice, Sheet, Still, setText } from './ui';

const about = (x: Exercise) => `${x.groups[0]} · ${NEED_TEXT[x.need]}`;

const PART: Record<Muscle, string> = {
  chest: 'Chest', delts: 'Front and side shoulders', reardelts: 'Rear shoulders', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms and grip', lats: 'Lats', traps: 'Traps and upper back',
  lowback: 'Lower back', abs: 'Abs', obliques: 'Obliques', glutes: 'Glutes', quads: 'Quads', hams: 'Hamstrings', calves: 'Calves'
};
type Page = 'how' | 'muscles' | 'kit' | 'stats';
const PAGES: [Page, string][] = [['how', 'How to'], ['muscles', 'Muscles'], ['kit', 'Equipment'], ['stats', 'Progress']];
type Stat = 'heavy' | 'single' | 'reps' | 'volume';

/** Video, steps, muscles, equipment and progress of one exercise. */
export function ExerciseSheet({ name, logs, note, onNote, onSwap, onClose, open = 'how' }: { name: string; logs: WorkoutLogs; note?: string; onNote: (text: string) => void; onSwap?: () => void; onClose: () => void; open?: Page }) {
  const x = exercise(name);
  const move = moveFor(name);
  const [page, setPage] = useState<Page>(open);
  const [view, setView] = useState(open === 'muscles' ? 2 : 0);
  const list = useMemo(() => visits(logs, name), [logs, name]);
  const b = best(list);
  const timed = isTimed(x?.setsReps ?? '');
  const steps = stepsFor(name);
  // The first pose is where the movement starts and ends, so its cue comes last.
  const poses = move?.poses ?? [];
  const cues = [...new Set([...poses.slice(1), ...poses.slice(0, 1)].map((p) => p.c).filter((c): c is string => Boolean(c)))];
  const line = (f: (s: SetEntry[]) => number) => list.map((v) => ({ iso: v.iso, y: Math.round(f(v.sets) * 10) / 10 })).filter((p) => p.y > 0);
  const kg = (s: SetEntry) => Number(s.kg) || 0;
  const reps = (s: SetEntry) => Number(s.reps) || 0;
  const stats: { id: Stat; label: string; unit: string; points: { iso: string; y: number }[] }[] = [
    { id: 'heavy' as Stat, label: 'Heaviest weight', unit: 'kg', points: line((s) => Math.max(...s.map(kg))) },
    { id: 'single' as Stat, label: 'Best single', unit: 'kg', points: line((s) => Math.max(...s.map(bestSingle))) },
    { id: 'reps' as Stat, label: timed ? 'Longest set' : 'Most reps', unit: timed ? 'sec' : 'reps', points: line((s) => Math.max(...s.map(reps))) },
    { id: 'volume' as Stat, label: 'Total lifted', unit: 'kg', points: line((s) => s.reduce((n, q) => n + kg(q) * reps(q), 0)) }
  ].filter((q) => q.points.length);
  const [stat, setStat] = useState<Stat>('heavy');
  const shown = stats.find((q) => q.id === stat) ?? stats[0];
  const cells: [string, string, string][] = [
    ...(b.heavy ? ([['Heaviest set', setText(b.heavy.set, timed), formatDate(b.heavy.iso)]] as [string, string, string][]) : []),
    ...(b.single ? ([['Estimated best single lift', `${Math.round(b.single.kg)} kg`, formatDate(b.single.iso)]] as [string, string, string][]) : []),
    ...(b.reps ? ([[timed ? 'Longest set' : 'Most reps', `${b.reps.n}${timed ? ' sec' : ''}`, formatDate(b.reps.iso)]] as [string, string, string][]) : [])
  ];
  const [first, ...others] = move?.m ?? [];
  const padded = move?.set?.boxes?.some((q) => q.tone === 3);
  const bare = useMemo(() => (x && x.need !== 'none' ? swapsFor(name, [], []).slice(0, 3) : []), [name, x]);
  return (
    <Sheet title="Exercise" flush onClose={onClose} foot={onSwap && <button type="button" onClick={onSwap} className="min-h-[52px] w-full rounded bg-raised font-semibold hover:bg-rail">Swap this exercise</button>}>
      <MoveDemo name={name} hint view={view} onView={(v) => { setView(v); setPage(v === 2 ? 'muscles' : page === 'muscles' ? 'how' : page); }} />
      <div className="px-5">
        <h2 className="display mt-4 text-[1.7rem] leading-[1.08]">{name}</h2>
        {x && <p className="mt-2 text-dim">Main muscle: {first ? PART[first].toLowerCase() : x.groups[0]}</p>}
        <div role="tablist" aria-label="Exercise" className="mt-4 grid grid-cols-4 gap-1 rounded-lg bg-plate p-1">
          {PAGES.map(([id, text]) => (
            <button key={id} type="button" role="tab" aria-selected={page === id} onClick={() => { setPage(id); if (id === 'muscles') setView(2); else if (view === 2) setView(0); }} className={`min-h-[44px] rounded-md text-[15px] font-semibold ${page === id ? 'bg-rail text-white' : 'text-dim hover:text-white'}`}>{text}</button>
          ))}
        </div>

        {page === 'how' && (
          <div className="mt-5">
            <ol className="space-y-4">
              {(steps.length ? steps : cues).map((t, i) => (
                <li key={t} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-raised text-sm font-bold">{i + 1}</span><span className="pt-0.5">{t}</span></li>
              ))}
            </ol>
            {x?.cue && <p className="card mt-5 p-4"><span className="block text-sm text-dim">Tip</span>{x.cue}</p>}
            <label className="mt-6 block">
              <span className="mb-1 block font-semibold">Your note</span>
              <textarea rows={2} maxLength={300} defaultValue={note ?? ''} placeholder="Seat height, grip, anything to remember" onBlur={(e: { target: { value: string } }) => onNote(e.target.value.trim())} className="field" />
            </label>
          </div>
        )}

        {page === 'muscles' && (
          <ul className="mt-5 divide-y divide-rail">
            {first && <li className="flex items-center gap-3 py-3"><span className="h-4 w-4 rounded-full" style={{ background: '#FF8A0A' }} /><span className="flex-1 font-semibold">{PART[first]}</span><span className="text-sm text-dim">Works hardest</span></li>}
            {others.map((m) => <li key={m} className="flex items-center gap-3 py-3"><span className="h-4 w-4 rounded-full" style={{ background: '#E8B26C' }} /><span className="flex-1 font-semibold">{PART[m]}</span><span className="text-sm text-dim">Helps</span></li>)}
          </ul>
        )}

        {page === 'kit' && x && (
          <div className="mt-5">
            <dl className="card divide-y divide-rail px-4">
              {[['You need', `${NEED_TEXT[x.need]}${padded && x.need !== 'leg_machines' && x.need !== 'upper_machines' ? ' and bench' : ''}`], ['Usual sets', `${x.setsReps.replace('–', ' to ')} ${timed ? '' : 'reps'}`], ['Rest', x.rest]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3"><dt className="text-dim">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
              ))}
            </dl>
            {bare.length > 0 && (
              <>
                <h3 className="mb-2 mt-7 text-xl">No equipment?</h3>
                <ul className="space-y-2">{bare.map((q) => <li key={q.name} className="card flex items-center gap-3 p-2"><Still name={q.name} /><span className="font-semibold leading-tight">{q.name}</span></li>)}</ul>
              </>
            )}
          </div>
        )}

        {page === 'stats' && (
          <div className="mt-5">
            {shown ? (
              <>
                <LineChart key={shown.id} points={shown.points} unit={shown.unit} label={`${name}, ${shown.label.toLowerCase()}`} />
                <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1">
                  {stats.map((q) => <button key={q.id} type="button" aria-pressed={q.id === shown.id} onClick={() => setStat(q.id)} className={`min-h-[44px] shrink-0 rounded-full px-4 font-semibold ${q.id === shown.id ? 'bg-amber text-carbon' : 'bg-raised hover:bg-rail'}`}>{q.label}</button>)}
                </div>
                {shown.id === 'single' && <p className="mt-2 text-sm text-dim">Estimated from your sets of 12 reps or fewer.</p>}
                <h3 className="mb-2 mt-7 text-xl">Personal records</h3>
                <dl className="space-y-2">
                  {cells.map(([k, v, d]) => (
                    <div key={k} className="card flex items-center gap-3 px-4 py-3">
                      <Cup />
                      <dt className="flex-1">{k}<span className="block text-sm text-dim">{d}</span></dt>
                      <dd className="text-lg font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>
                <h3 className="mb-2 mt-7 text-xl">History</h3>
                <ul className="divide-y divide-rail">
                  {[...list].reverse().slice(0, 20).map((v) => (
                    <li key={v.iso} className="flex justify-between gap-4 py-2">
                      <span className="shrink-0 text-dim">{formatDate(v.iso)}</span>
                      <span className="text-right">{v.sets.map((s: SetEntry) => setText(s, timed)).join(', ')}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="card p-4 text-dim">Log this exercise once and your chart, records and history start here.</p>
            )}
          </div>
        )}
      </div>
    </Sheet>
  );
}

/** Search every exercise. With `onPick` it chooses one; without, it opens its page. */
export function LibrarySheet({ title = 'Exercises', kit, onOpen, onPick, onClose, taken = [] }: { title?: string; kit: EquipmentItem[]; onOpen?: (n: string) => void; onPick?: (n: string) => void; onClose: () => void; taken?: string[] }) {
  const [text, setText2] = useState('');
  const [group, setGroup] = useState<Group | ''>('');
  const [mine, setMine] = useState(true);
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const list = LIBRARY.filter((x) => (!mine || canDo(x, kit)) && (!group || x.groups.includes(group)) && words.every((w) => `${x.name} ${x.groups.join(' ')} ${NEED_TEXT[x.need]}`.toLowerCase().includes(w))).sort((a, b) =>
    group ? a.groups.indexOf(group) - b.groups.indexOf(group) || a.name.localeCompare(b.name) : 0
  );
  return (
    <Sheet title={title} onClose={onClose}>
      <input className="field" type="search" aria-label="Search exercises" placeholder="Search" value={text} onChange={(e) => setText2(e.target.value)} />
      <div className="mt-3 grid grid-cols-2 gap-3">
        <select aria-label="Muscle" className="field" value={group} onChange={(e: { target: { value: string } }) => setGroup(e.target.value as Group | '')}>
          <option value="">All muscles</option>
          {GROUPS.map((g) => <option key={g}>{g}</option>)}
        </select>
        <select aria-label="Equipment" className="field" value={mine ? 'mine' : 'all'} onChange={(e: { target: { value: string } }) => setMine(e.target.value === 'mine')}>
          <option value="mine">My equipment</option>
          <option value="all">All equipment</option>
        </select>
      </div>
      <p className="mb-2 mt-4 text-sm text-dim">{list.length} exercise{list.length === 1 ? '' : 's'}</p>
      <ul className="space-y-2">
        {list.map((x) => {
          const has = taken.includes(x.name);
          return (
            <li key={x.name} className="card flex items-center gap-3 p-2">
              <button type="button" onClick={() => (onOpen ? onOpen(x.name) : onPick?.(x.name))} disabled={!onOpen && has} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <Still name={x.name} />
                <span className="min-w-0">
                  <span className="block font-semibold leading-tight">{x.name}</span>
                  <span className="text-sm text-dim">{about(x)}</span>
                </span>
              </button>
              {onPick && (
                <button type="button" disabled={has} aria-label={`Add ${x.name}`} onClick={() => onPick(x.name)} className="grid h-11 w-11 shrink-0 place-items-center rounded bg-raised hover:bg-rail disabled:text-amber">
                  <Icon name={has ? 'check' : 'plus'} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {!list.length && <p className="text-dim">Nothing matches. Try a different word{mine ? ', or choose All equipment' : ''}.</p>}
    </Sheet>
  );
}

/** Pick a replacement that works the same muscles, for today or for good. */
export function SwapSheet({ name, kit, taken, swapped, onSwap, onUndo, onClose, once = true }: { name: string; kit: EquipmentItem[]; taken: string[]; swapped: boolean; onSwap: (to: string, always: boolean) => void; onUndo: () => void; onClose: () => void; once?: boolean }) {
  const [to, setTo] = useState('');
  const list = useMemo(() => swapsFor(name, kit, taken), [name, kit, taken]);
  return (
    <Sheet
      title="Swap exercise"
      onClose={onClose}
      foot={
        to && (
          <>
            <p className="mb-2 text-center text-sm">{name} → <span className="font-semibold">{to}</span></p>
            <div className="flex gap-3">
              {once && <button type="button" onClick={() => onSwap(to, false)} className="min-h-[52px] flex-1 rounded bg-raised font-semibold hover:bg-rail">Just today</button>}
              <button type="button" onClick={() => onSwap(to, true)} className="min-h-[52px] flex-1 rounded bg-amber font-bold text-carbon hover:bg-white">{once ? 'Every time' : 'Swap'}</button>
            </div>
          </>
        )
      }
    >
      <p className="text-dim">Instead of {name}</p>
      {once && <p className="mt-1 text-sm text-dim">Every time also changes your printed logbook.</p>}
      {swapped && <div className="mt-3"><Button icon="reset" onClick={onUndo}>Go back to the plan’s exercise</Button></div>}
      <ul className="mt-4 space-y-2">
        {list.map((x) => (
          <li key={x.name}>
            <button type="button" aria-pressed={x.name === to} onClick={() => setTo(x.name)} className={`flex w-full items-center gap-3 rounded border-2 p-2 text-left ${x.name === to ? 'border-amber bg-plate' : 'border-transparent bg-plate hover:bg-raised'}`}>
              <Still name={x.name} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-tight">{x.name}</span>
                <span className="text-sm text-dim">{x.groups.join(', ')} · {NEED_TEXT[x.need]}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!list.length && <p className="mt-4 text-dim">Nothing else in your equipment works the same muscles.</p>}
    </Sheet>
  );
}

const newId = () => `r${Date.now().toString(36)}`;
const fresh = (name: string): RoutineMove => {
  const x = exercise(name);
  const m = x?.setsReps.match(/^(\d+) × (\d+)/);
  const rest = parseFloat(x?.rest ?? '90');
  return { name, sets: m ? Number(m[1]) : 3, reps: m ? Number(m[2]) : 10, rest: Math.round(/min/.test(x?.rest ?? '') ? rest * 60 : rest || 90) };
};

function Dial({ label, value, step, min, max, onChange }: { label: string; value: number; step: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="flex-1 text-center">
      <p className="text-xs text-dim">{label}</p>
      <div className="mt-1 flex items-center justify-between rounded bg-raised">
        <button type="button" aria-label={`Fewer: ${label}`} onClick={() => onChange(Math.max(min, value - step))} className="grid h-11 w-9 place-items-center"><Icon name="minus" className="h-4 w-4" /></button>
        <span className="font-semibold tabular-nums">{value}</span>
        <button type="button" aria-label={`More: ${label}`} onClick={() => onChange(Math.min(max, value + step))} className="grid h-11 w-9 place-items-center"><Icon name="plus" className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

/** Build or change a routine. */
export function RoutineEditor({ routine, kit, onSave, onDelete, onClose }: { routine: Routine | null; kit: EquipmentItem[]; onSave: (r: Routine) => void; onDelete?: () => void; onClose: () => void }) {
  const [name, setName] = useState(routine?.name ?? '');
  const [moves, setMoves] = useState<RoutineMove[]>(routine?.moves ?? []);
  const [adding, setAdding] = useState(false);
  const [sure, setSure] = useState(false);
  const edit = (i: number, p: Partial<RoutineMove>) => setMoves((l) => l.map((m, j) => (j === i ? { ...m, ...p } : m)));
  const move = (i: number, by: number) =>
    setMoves((l) => {
      const n = [...l];
      [n[i], n[i + by]] = [n[i + by], n[i]];
      return n;
    });
  if (adding) return <LibrarySheet title="Add exercises" kit={kit} taken={moves.map((m) => m.name)} onPick={(n) => setMoves((l) => (l.length < 20 && !l.some((m) => m.name === n) ? [...l, fresh(n)] : l))} onClose={() => setAdding(false)} />;
  return (
    <Sheet
      title={routine ? 'Edit routine' : 'New routine'}
      onClose={onClose}
      foot={
        <button type="button" disabled={!moves.length} onClick={() => onSave({ id: routine?.id ?? newId(), name: name.trim() || 'My routine', moves })} className="min-h-[56px] w-full rounded bg-amber text-lg font-bold text-carbon hover:bg-white disabled:opacity-40">
          Save routine
        </button>
      }
    >
      <label className="block">
        <span className="mb-1 block font-semibold">Name</span>
        <input className="field" maxLength={40} placeholder="Upper body" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <ul className="mt-5 space-y-3">
        {moves.map((m, i) => (
          <li key={m.name} className="card p-3">
            <div className="flex items-center gap-3">
              <Still name={m.name} />
              <p className="min-w-0 flex-1 font-semibold leading-tight">{m.name}</p>
              <button type="button" disabled={!i} aria-label={`Move ${m.name} up`} onClick={() => move(i, -1)} className="grid h-11 w-9 place-items-center disabled:opacity-25"><Icon name="left" className="h-5 w-5 rotate-90" /></button>
              <button type="button" disabled={i === moves.length - 1} aria-label={`Move ${m.name} down`} onClick={() => move(i, 1)} className="grid h-11 w-9 place-items-center disabled:opacity-25"><Icon name="right" className="h-5 w-5 rotate-90" /></button>
              <button type="button" aria-label={`Remove ${m.name}`} onClick={() => setMoves((l) => l.filter((_, j) => j !== i))} className="grid h-11 w-9 place-items-center"><Icon name="trash" className="h-5 w-5" /></button>
            </div>
            <div className="mt-3 flex gap-2">
              <Dial label="Sets" value={m.sets} step={1} min={1} max={10} onChange={(sets) => edit(i, { sets })} />
              {isTimed(exercise(m.name)?.setsReps ?? '') ? <Dial label="Seconds" value={m.reps} step={5} min={5} max={300} onChange={(reps) => edit(i, { reps })} /> : <Dial label="Reps" value={m.reps} step={1} min={1} max={100} onChange={(reps) => edit(i, { reps })} />}
              <Dial label="Rest (sec)" value={m.rest} step={15} min={0} max={600} onChange={(rest) => edit(i, { rest })} />
            </div>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setAdding(true)} className="mt-4 flex min-h-[56px] w-full items-center justify-center gap-2 rounded bg-raised font-semibold hover:bg-rail">
        <Icon name="plus" /> Add exercises
      </button>
      {onDelete && (
        <div className="mt-8">
          {sure ? (
            <Choice<string> label="Delete this routine?" value="" options={[{ id: 'yes', label: 'Yes, delete it' }, { id: 'no', label: 'Keep it' }]} onChange={(v) => (v === 'yes' ? onDelete() : setSure(false))} />
          ) : (
            <Button icon="trash" onClick={() => setSure(true)}>Delete routine</Button>
          )}
        </div>
      )}
    </Sheet>
  );
}
