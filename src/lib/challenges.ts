/** Monthly challenges and lasting medals, all worked out from what has been logged. */
import { KB_LOG, addDays, daysBetween } from './engine';
import type { AppData, Outing, WorkoutLogs } from './engine';
import { bestSingle, isLogged, totals } from './tracking';

export type Metal = 'bronze' | 'silver' | 'gold' | 'amber';
export type Badge = 'dumbbell' | 'kettlebell' | 'shoe' | 'walk' | 'run' | 'ride' | 'flame' | 'week' | 'peak' | 'star';
export interface Medal {
  id: string;
  group: 'Monthly challenges' | 'Workouts' | 'Strength' | 'Steps and calories' | 'Walking and running';
  name: string;
  /** How it is earned. */
  how: string;
  metal: Metal;
  badge: Badge;
  /** Large figure on the face, such as 10K. */
  face: string;
  now: number;
  goal: number;
  unit: string;
  earned: boolean;
  /** First day it was reached. */
  on: string | null;
  /** Times earned, or the record itself. */
  extra?: string;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const finished = (logs: WorkoutLogs, iso: string): number => Object.values(logs[iso] ?? {}).filter((l) => l?.done).length;

/**
 * Calories burned by logged exercise, above resting. Running costs about 1 kcal per kg per km, walking about 0.5 and
 * cycling about 0.3; an hour of lifting about 2.5 per kg and a kettlebell session or circuit about 3 per kg.
 */
export const burned = (kg: number, logs: WorkoutLogs, outings: Outing[], iso: string): number =>
  Math.round(
    outings.filter((o) => o.iso === iso).reduce((n, o) => n + o.km * kg * { run: 1, walk: 0.5, ride: 0.3 }[o.kind], 0) +
      Object.entries(logs[iso] ?? {}).reduce((n, [k, l]) => n + (!l?.done ? 0.15 * kg * Object.values(l?.sets ?? {}).flat().filter((s) => s.reps !== '').length : k === KB_LOG ? 3 * kg : 2.5 * kg * Math.min(1.5, Math.max(0.3, (l.mins && l.mins > 10 ? l.mins : 55) / 60))), 0)
  );

const monthDays = (iso: string): string[] => {
  const [y, m] = iso.split('-').map(Number);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${iso.slice(0, 7)}-${String(i + 1).padStart(2, '0')}`);
};
const pace = (mins: number): string => `${Math.floor(mins)}:${String(Math.round((mins % 1) * 60)).padStart(2, '0')}`;

/** This month's four challenges. */
export function monthly(d: AppData, today: string): Medal[] {
  const { profile: p, workouts, track } = d;
  const days = monthDays(today);
  const month = Number(today.slice(5, 7));
  const name = MONTHS[month - 1];
  const past = days.filter((x) => x <= today);
  const list = (f: (iso: string) => number) => past.map(f);
  const reach = (vals: number[], goal: number): string | null => {
    let sum = 0;
    for (let i = 0; i < vals.length; i++) {
      sum += vals[i];
      if (sum >= goal) return past[i];
    }
    return null;
  };
  const daily = p.planType === 'home' ? p.homeSteps : Math.round((p.workSteps + p.homeSteps) / 2);
  const stepGoal = Math.max(100000, Math.round((Math.max(daily, 5000) * days.length) / 10000) * 10000);
  const perWeek = p.planType === 'home' ? p.trainDays.length : 4;
  const workGoal = Math.max(8, Math.round((perWeek * days.length) / 7) - 1);
  const make = (key: string, title: string, how: string, badge: Badge, vals: number[], goal: number, unit: string, metal: Metal): Medal => {
    const now = vals.reduce((a, b) => a + b, 0);
    const on = reach(vals, goal);
    return { id: `m-${today.slice(0, 7)}-${key}`, group: 'Monthly challenges', name: `${name} ${title}`, how, metal, badge, face: String(month), now: Math.round(now * 10) / 10, goal, unit, earned: on !== null, on };
  };
  const kmGoal = 40;
  const kcalGoal = Math.round((workGoal * 2.5 * p.weightKg + 20 * p.weightKg) / 500) * 500;
  const say = (n: number) => n.toLocaleString('en-GB');
  return [
    make('steps', 'steps', `Walk ${say(stepGoal)} steps in ${name}.`, 'shoe', list((x) => track.steps[x] ?? 0), stepGoal, 'steps', 'silver'),
    make('kcal', 'calories', `Burn ${say(kcalGoal)} kcal through logged exercise in ${name}.`, 'flame', list((x) => burned(p.weightKg, workouts, track.outings, x)), kcalGoal, 'kcal', 'amber'),
    make('km', 'distance', `Walk or run ${kmGoal} km in ${name}.`, 'run', list((x) => track.outings.filter((o) => o.iso === x && o.kind !== 'ride').reduce((n, o) => n + o.km, 0)), kmGoal, 'km', 'bronze'),
    make('work', 'workouts', `Finish ${workGoal} workouts in ${name}.`, 'dumbbell', list((x) => finished(workouts, x)), workGoal, 'workouts', 'gold')
  ];
}

/** Every medal, earned or not. Past monthly medals come from the record of what was earned. */
export function medals(d: AppData, today: string, planned: (from: string, to: string) => number): Medal[] {
  const { profile: p, workouts, track } = d;
  const isos = [...new Set([...Object.keys(workouts), ...Object.keys(track.steps), ...track.outings.map((o) => o.iso)])].filter((x) => x <= today).sort();
  const out: Medal[] = monthly(d, today);

  // Medals from earlier months
  Object.entries(track.medals).forEach(([id, on]) => {
    const m = id.match(/^m-(\d{4})-(\d{2})-(steps|kcal|km|work)$/);
    if (!m || `${m[1]}-${m[2]}` === today.slice(0, 7)) return;
    const kind = { steps: ['steps', 'shoe', 'silver'], kcal: ['calories', 'flame', 'amber'], km: ['distance', 'run', 'bronze'], work: ['workouts', 'dumbbell', 'gold'] }[m[3] as 'steps'] as [string, Badge, Metal];
    out.push({ id, group: 'Monthly challenges', name: `${MONTHS[Number(m[2]) - 1]} ${kind[0]}`, how: `Completed in ${MONTHS[Number(m[2]) - 1]} ${m[1]}.`, badge: kind[1], metal: kind[2], face: String(Number(m[2])), now: 1, goal: 1, unit: '', earned: true, on, extra: m[1] });
  });

  const add = (m: Omit<Medal, 'earned' | 'on'> & { on?: string | null }) => out.push({ ...m, on: m.on ?? null, earned: m.now >= m.goal });
  /** First day a running total reached the goal. */
  const when = (goal: number, f: (iso: string) => number): string | null => {
    let sum = 0;
    for (const x of isos) {
      sum += f(x);
      if (sum >= goal) return x;
    }
    return null;
  };
  const firstDay = (f: (iso: string) => boolean): string | null => isos.find(f) ?? null;

  // Workouts
  const count = isos.reduce((n, x) => n + finished(workouts, x), 0);
  ([[1, 'First workout', 'bronze'], [10, '10 workouts', 'bronze'], [25, '25 workouts', 'silver'], [50, '50 workouts', 'gold'], [100, '100 workouts', 'amber']] as [number, string, Metal][]).forEach(([goal, name, metal]) =>
    add({ id: `w-${goal}`, group: 'Workouts', name, how: goal === 1 ? 'Finish your first workout.' : `Finish ${goal} workouts.`, metal, badge: 'dumbbell', face: String(goal), now: count, goal, unit: goal === 1 ? 'workout' : 'workouts', on: when(goal, (x) => finished(workouts, x)) })
  );
  const kbs = isos.filter((x) => workouts[x]?.[KB_LOG]?.done);
  add({ id: 'kb-10', group: 'Workouts', name: '10 kettlebell sessions', how: 'Finish 10 kettlebell sessions or circuits.', metal: 'silver', badge: 'kettlebell', face: '10', now: kbs.length, goal: 10, unit: 'sessions', on: kbs[9] ?? null });
  const weeks = Array.from({ length: 10 }, (_, w) => {
    const from = addDays(p.startDate, w * 7);
    const to = addDays(from, 6);
    const need = planned(from, to);
    return { to, full: need > 0 && totals(workouts, (x) => x >= from && x <= to).workouts >= need, last: isos.filter((x) => x >= from && x <= to && finished(workouts, x)).pop() ?? to };
  }).filter((w) => w.full);
  add({ id: 'week', group: 'Workouts', name: 'Full week', how: 'Finish every planned session in a plan week.', metal: 'gold', badge: 'week', face: '7', now: weeks.length, goal: 1, unit: 'weeks', on: weeks[0]?.last ?? null, extra: weeks.length > 1 ? `${weeks.length} times` : undefined });
  const day = Math.min(70, Math.max(0, daysBetween(p.startDate, today) + 1));
  add({ id: 'half', group: 'Workouts', name: 'Halfway', how: 'Reach day 35 with at least 10 workouts done.', metal: 'silver', badge: 'peak', face: '35', now: count >= 10 ? Math.min(35, day) : Math.min(34, day), goal: 35, unit: 'days', on: null });
  add({ id: 'seventy', group: 'Workouts', name: '70 days', how: 'Reach day 70 with at least 20 workouts done.', metal: 'amber', badge: 'peak', face: '70', now: count >= 20 ? day : Math.min(69, day), goal: 70, unit: 'days', on: null });

  // Strength
  const lifted = isos.map((x) => totals(workouts, (y) => y === x).kg);
  const all = lifted.reduce((a, b) => a + b, 0);
  ([[10000, '10 tonnes lifted', '10t', 'bronze'], [50000, '50 tonnes lifted', '50t', 'silver'], [100000, '100 tonnes lifted', '100t', 'gold']] as [number, string, string, Metal][]).forEach(([goal, name, face, metal]) =>
    add({ id: `kg-${goal}`, group: 'Strength', name, how: `Lift ${goal.toLocaleString('en-GB')} kg in total across all your sets.`, metal, badge: 'dumbbell', face, now: all, goal, unit: 'kg', on: when(goal, (x) => totals(workouts, (y) => y === x).kg) })
  );
  const best: Record<string, number> = {};
  const bests: string[] = [];
  let top = 0;
  isos.forEach((x) =>
    Object.values(workouts[x] ?? {}).forEach((l) =>
      Object.entries(l?.sets ?? {}).forEach(([n, sets]) => {
        const v = Math.max(0, ...sets.filter(isLogged).map(bestSingle));
        if (best[n] && v > best[n] + 0.01) bests.push(x);
        if (v > (best[n] ?? 0)) best[n] = v;
        sets.filter(isLogged).forEach((s) => (top = Math.max(top, Number(s.kg) || 0)));
      })
    )
  );
  ([[1, 'New best', 'bronze'], [10, '10 new bests', 'silver'], [25, '25 new bests', 'gold']] as [number, string, Metal][]).forEach(([goal, name, metal]) =>
    add({ id: `pb-${goal}`, group: 'Strength', name, how: goal === 1 ? 'Beat your estimated best on any lift.' : `Beat your estimated best ${goal} times.`, metal, badge: 'star', face: goal === 1 ? 'PB' : String(goal), now: bests.length, goal, unit: 'bests', on: bests[goal - 1] ?? null })
  );
  add({ id: 'ton', group: 'Strength', name: '100 kg lift', how: 'Log a set with 100 kg or more.', metal: 'amber', badge: 'dumbbell', face: '100', now: Math.min(top, 100), goal: 100, unit: 'kg', on: firstDay((x) => Object.values(workouts[x] ?? {}).some((l) => Object.values(l?.sets ?? {}).some((s) => s.some((q) => isLogged(q) && Number(q.kg) >= 100)))) });

  // Steps and calories
  const most = Math.max(0, ...Object.values(track.steps));
  ([[10000, '10,000 steps', '10K', 'bronze'], [15000, '15,000 steps', '15K', 'silver'], [20000, '20,000 steps', '20K', 'gold']] as [number, string, string, Metal][]).forEach(([goal, name, face, metal]) => {
    const times = Object.values(track.steps).filter((x) => x >= goal).length;
    add({ id: `s-${goal}`, group: 'Steps and calories', name, how: `Walk ${goal.toLocaleString('en-GB')} steps in a day.`, metal, badge: 'shoe', face, now: most, goal, unit: 'steps', on: firstDay((x) => (track.steps[x] ?? 0) >= goal), extra: times > 1 ? `${times} times` : undefined });
  });
  const goalSteps = p.homeSteps;
  let run = 0;
  let longest = 0;
  let seventh: string | null = null;
  let before = '';
  Object.keys(track.steps).sort().forEach((x) => {
    run = track.steps[x] >= goalSteps ? (before && daysBetween(before, x) === 1 ? run + 1 : 1) : 0;
    before = x;
    longest = Math.max(longest, run);
    if (run === 7) seventh ??= x;
  });
  add({ id: 'streak-7', group: 'Steps and calories', name: '7-day step streak', how: `Reach ${goalSteps.toLocaleString('en-GB')} steps, 7 days running.`, metal: 'silver', badge: 'flame', face: '7', now: longest, goal: 7, unit: 'days', on: seventh, extra: longest >= 7 ? `Longest ${longest} days` : undefined });
  const kcals = isos.map((x) => burned(p.weightKg, workouts, track.outings, x));
  const hot = Math.max(0, ...kcals);
  ([[500, 'silver'], [1000, 'gold']] as [number, Metal][]).forEach(([goal, metal]) =>
    add({ id: `k-${goal}`, group: 'Steps and calories', name: `${goal.toLocaleString('en-GB')} kcal day`, how: `Burn ${goal.toLocaleString('en-GB')} kcal in a day through logged exercise.`, metal, badge: 'flame', face: goal === 1000 ? '1K' : '500', now: hot, goal, unit: 'kcal', on: isos[kcals.findIndex((x) => x >= goal)] ?? null, extra: hot >= goal ? `Most ${hot.toLocaleString('en-GB')} kcal` : undefined })
  );

  // Walking and running
  const order = [...track.outings].sort((a, b) => a.iso.localeCompare(b.iso));
  const runs = order.filter((o) => o.kind === 'run');
  const walks = order.filter((o) => o.kind === 'walk');
  const far = (l: Outing[]) => Math.max(0, ...l.map((o) => o.km));
  const fast = (km: number): string | undefined => {
    const t = runs.filter((o) => o.km >= km).map((o) => (o.mins / o.km) * km);
    return t.length ? `Fastest ${pace(Math.min(...t))}` : undefined;
  };
  add({ id: 'run-1', group: 'Walking and running', name: 'First run', how: 'Log a run of any length.', metal: 'bronze', badge: 'run', face: '1', now: runs.length, goal: 1, unit: 'run', on: runs[0]?.iso ?? null });
  ([[5, '5K run', '5K', 'bronze'], [10, '10K run', '10K', 'silver'], [21.1, 'Half marathon', '21K', 'gold']] as [number, string, string, Metal][]).forEach(([goal, name, face, metal]) =>
    add({ id: `run-${face}`, group: 'Walking and running', name, how: `Run ${goal} km in one go.`, metal, badge: 'run', face, now: far(runs), goal, unit: 'km', on: runs.find((o) => o.km >= goal)?.iso ?? null, extra: fast(goal) })
  );
  ([[5, '5K walk', '5K', 'bronze'], [10, '10K walk', '10K', 'silver'], [20, '20K walk', '20K', 'gold']] as [number, string, string, Metal][]).forEach(([goal, name, face, metal]) =>
    add({ id: `walk-${face}`, group: 'Walking and running', name, how: `Walk ${goal} km in one go.`, metal, badge: 'walk', face, now: far(walks), goal, unit: 'km', on: walks.find((o) => o.km >= goal)?.iso ?? null })
  );
  add({ id: 'km-100', group: 'Walking and running', name: '100 km', how: 'Walk or run 100 km in total.', metal: 'amber', badge: 'walk', face: '100', now: Math.round(order.filter((o) => o.kind !== 'ride').reduce((n, o) => n + o.km, 0) * 10) / 10, goal: 100, unit: 'km', on: when(100, (x) => order.filter((o) => o.iso === x && o.kind !== 'ride').reduce((n, o) => n + o.km, 0)) });
  return out;
}
export const MEDAL_GROUPS: Medal['group'][] = ['Monthly challenges', 'Workouts', 'Strength', 'Steps and calories', 'Walking and running'];
