/** Sums over the logged workouts: records, weekly totals, sets per muscle and milestones. */
import { KB_LOG, daysBetween } from './engine';
import type { AppData, DayPlan, Movement, SetEntry, WorkoutLogs } from './engine';
import { CIRCUITS, KB_SESSIONS } from '../data/kettlebells';
import { GROUPS, exercise } from './library';
import type { Group } from './library';

export const isLogged = (s: SetEntry): boolean => s.reps !== '';

/** Estimated best single lift (Epley formula). Only used for 1 to 12 reps, where it is a fair guide. */
export const bestSingle = (s: SetEntry): number => {
  const kg = Number(s.kg) || 0;
  const r = Number(s.reps) || 0;
  if (!kg || r < 1 || r > 12) return 0;
  return r === 1 ? kg : kg * (1 + r / 30);
};

export interface Visit {
  iso: string;
  sets: SetEntry[];
}
/** Every time an exercise was done, oldest first. */
export function visits(logs: WorkoutLogs, name: string): Visit[] {
  return Object.keys(logs)
    .sort()
    .flatMap((iso) => {
      const sets = Object.values(logs[iso]).flatMap((l) => (l?.sets[name] ?? []).filter(isLogged));
      return sets.length ? [{ iso, sets }] : [];
    });
}

export interface Best {
  /** Heaviest weight lifted, with its reps. */
  heavy: { set: SetEntry; iso: string } | null;
  /** Estimated best single. */
  single: { kg: number; iso: string } | null;
  reps: { n: number; iso: string } | null;
}
export function best(list: Visit[]): Best {
  const out: Best = { heavy: null, single: null, reps: null };
  list.forEach(({ iso, sets }) =>
    sets.forEach((set) => {
      const kg = Number(set.kg) || 0;
      const reps = Number(set.reps) || 0;
      const one = bestSingle(set);
      const h = out.heavy;
      if (kg && (!h || kg > Number(h.set.kg) || (kg === Number(h.set.kg) && reps > Number(h.set.reps)))) out.heavy = { set, iso };
      if (one > (out.single?.kg ?? 0) + 0.01) out.single = { kg: one, iso };
      if (reps > (out.reps?.n ?? 0)) out.reps = { n: reps, iso };
    })
  );
  return out;
}

/** Exercises with at least one logged set, most recent first. */
export function doneNames(logs: WorkoutLogs): string[] {
  const last: Record<string, string> = {};
  Object.entries(logs).forEach(([iso, day]) =>
    Object.values(day).forEach((l) => Object.entries(l?.sets ?? {}).forEach(([n, sets]) => sets.some(isLogged) && (last[n] ?? '') < iso && (last[n] = iso)))
  );
  return Object.keys(last).sort((a, b) => last[b].localeCompare(last[a]) || a.localeCompare(b));
}

export interface Totals {
  workouts: number;
  sets: number;
  kg: number;
}
/** A workout counts once it is finished or has a set logged. */
export const started = (l?: { done: boolean; sets: Record<string, SetEntry[]> }) => Boolean(l && (l.done || Object.values(l.sets).some((s) => s.some(isLogged))));
export function totals(logs: WorkoutLogs, dates: (iso: string) => boolean): Totals {
  const t: Totals = { workouts: 0, sets: 0, kg: 0 };
  Object.entries(logs).forEach(([iso, day]) => {
    if (!dates(iso)) return;
    Object.values(day).forEach((l) => {
      if (!started(l) || !l) return;
      t.workouts++;
      Object.values(l.sets).forEach((sets) =>
        sets.filter(isLogged).forEach((s) => {
          t.sets++;
          t.kg += (Number(s.kg) || 0) * (Number(s.reps) || 0);
        })
      );
    });
  });
  t.kg = Math.round(t.kg);
  return t;
}

/** Totals for each of the plan's ten weeks. */
export const byWeek = (logs: WorkoutLogs, start: string): Totals[] =>
  Array.from({ length: 10 }, (_, w) => totals(logs, (iso) => Math.floor(daysBetween(start, iso) / 7) === w));

const none = (): Record<Group, number> => Object.fromEntries(GROUPS.map((g) => [g, 0])) as Record<Group, number>;
/** One set counts in full for the main muscle and as half for the ones that help. */
const addSets = (to: Record<Group, number>, name: string, n: number) => exercise(name)?.groups.forEach((g, i) => (to[g] += i ? n / 2 : n));

export function muscleSets(logs: WorkoutLogs, dates: (iso: string) => boolean): Record<Group, number> {
  const out = none();
  Object.entries(logs).forEach(([iso, day]) => dates(iso) && Object.values(day).forEach((l) => Object.entries(l?.sets ?? {}).forEach(([n, s]) => addSets(out, n, s.filter(isLogged).length))));
  return out;
}
export function plannedSets(days: DayPlan[], movesOn: (d: DayPlan) => Movement[]): Record<Group, number> {
  const out = none();
  days.forEach((d) => movesOn(d).forEach((m) => addSets(out, m.name, m.sets)));
  return out;
}

/* ------------------------------------------------------------------ */
/* Milestones                                                          */
/* ------------------------------------------------------------------ */

export interface Mark {
  unit: 'kg' | 'reps';
  now: number;
  from: number;
  to: number;
  /** How the target was set. */
  why: string;
  own: boolean;
}

/** The next target for a main lift: the person's own, or the next step as a share of body weight, or in reps. */
export function milestone(name: string, list: Visit[], weightKg: number, own?: number): Mark {
  const need = exercise(name)?.need ?? 'none';
  const inHand = need === 'dumbbells' || need === 'kettlebells';
  const reps = need === 'none' || need === 'band' || need === 'pullup_dip';
  const b = best(list);
  const now = reps ? b.reps?.n ?? 0 : Math.round((b.single?.kg ?? 0) * 2) / 2;
  if (own) return { unit: reps ? 'reps' : 'kg', now, from: 0, to: own, why: 'Your own target', own: true };
  if (reps) {
    const steps = [5, 10, 15, 20, 30, 40, 50, 75, 100, 150, 200];
    const i = Math.max(0, steps.findIndex((s) => s > now));
    return { unit: 'reps', now, from: i ? steps[i - 1] : 0, to: steps[i], why: 'In one set', own: false };
  }
  const shares = inHand ? [0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75] : [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5];
  const step = inHand ? 1 : 2.5;
  const kgs = shares.map((s) => Math.round((weightKg * s) / step) * step);
  const i = Math.max(0, kgs.findIndex((s) => s > now));
  const share = shares[i];
  return { unit: 'kg', now, from: i ? kgs[i - 1] : 0, to: kgs[i], why: share === 1 ? 'Your body weight' : `${inHand ? `${Math.round(share * 100)}%` : `${share} ×`} ${inHand ? 'of ' : ''}your body weight`, own: false };
}

/** Past workouts, newest first. */
export function pastWorkouts(logs: AppData['workouts']): { iso: string; key: string; name?: string; mins?: number; t: Totals; done: boolean }[] {
  return Object.keys(logs)
    .sort()
    .reverse()
    .flatMap((iso) =>
      Object.entries(logs[iso]).flatMap(([key, l]) =>
        started(l) && l ? [{ iso, key, name: key === KB_LOG ? l.name ?? 'Kettlebells' : l.name, mins: l.mins, done: l.done, t: totals({ [iso]: { [key]: l } }, () => true) }] : []
      )
    );
}

/** Days since each muscle was last trained, or null if it never has been. Named kettlebell sessions and circuits count too. */
export function lastTrained(logs: WorkoutLogs, today: string): Record<Group, number | null> {
  const out = Object.fromEntries(GROUPS.map((g) => [g, null])) as Record<Group, number | null>;
  const mark = (name: string, days: number) => exercise(name)?.groups.forEach((g) => (out[g] = Math.min(out[g] ?? days, days)));
  Object.entries(logs).forEach(([iso, day]) => {
    const days = daysBetween(iso, today);
    if (days < 0) return;
    Object.entries(day).forEach(([key, l]) => {
      Object.entries(l?.sets ?? {}).forEach(([n, sets]) => sets.some(isLogged) && mark(n, days));
      if (key === KB_LOG && l?.done) [...KB_SESSIONS, ...CIRCUITS].find((x) => x.name === l.name)?.items.forEach((x) => mark(x.move, days));
    });
  });
  return out;
}
