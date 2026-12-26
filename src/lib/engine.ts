import { GALLEY_FOOD_DATABASE, WORKOUT_TEMPLATES } from '../data/equipmentMap';
import { canDo, exercise, isTimed } from './library';
import type { BodyPartExercise, EquipmentItem, SessionId, WorkoutTemplate } from '../data/equipmentMap';
import { CIRCUIT_FROM, kbSession, sessionWord } from '../data/kettlebells';
import { FOODS, dishesFor } from '../data/menus';
import { roadPicks } from '../data/travel';
import type { RoadPicks } from '../data/travel';
import type { Aisle, Dish, FoodId, MealSlot, MenuChoice, Scale } from '../data/menus';

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

export type RotationType = '11/3' | '10/4' | '17/4' | '3/1' | '14/14' | '21/7';
export type GoalType = 'recomp' | 'fat_loss' | 'lean_bulk';
export type TravelSession = 'none' | 'kb' | 'circuit' | 'gym';
/** One travel day: what to train, when, and the hours without a kitchen. */
export interface Trip {
  session: TravelSession;
  at: string;
  from: string;
  to: string;
}
export type CateringMode = 'self_catered' | 'employer_catered';
/** away = works a rotation. home = lives at home and trains on the same days every week. */
export type PlanType = 'away' | 'home';

export interface UserProfile {
  /** Printed on the logbook cover. Can be empty. */
  name: string;
  planType: PlanType;
  /** Home plan: the weekdays to train on, 0 = Monday. */
  trainDays: number[];
  /** Home plan: HH:MM. */
  wakeTime: string;
  trainTime: string;
  /** Two kettlebell sessions of 20 to 30 minutes a week, where there are kettlebells. */
  /** Kettlebell sessions a week, 0 to 6. */
  kbPerWeek: number;
  cateringMode: CateringMode;
  weightKg: number;
  heightCm: number;
  age: number;
  sex: 'male' | 'female';
  goal: GoalType;
  rotation: RotationType;
  workSteps: number;
  homeSteps: number;
  workEquipment: EquipmentItem[];
  homeEquipment: EquipmentItem[];
  jointFriendly: boolean;
  /** Day 1 of the plan, any date, as YYYY-MM-DD. */
  startDate: string;
  /** Any date that is the first day of a shift block. The whole rota is counted from it. */
  firstShift: string;
  /** Train with home equipment on leave blocks of 7 days or more. */
  leaveTraining: boolean;
  /** HH:MM, 24 hour. */
  shiftStart: string;
  shiftHours: number;
  menu: MenuChoice;
  /** False until the first-run questions are answered. */
  ready: boolean;
  /** Exercises changed for good, in the app and the logbook. */
  swaps: Record<string, string>;
  /** Rota plans: which day is lost to travelling each way. */
  travelOut: 'none' | 'before' | 'first';
  travelBack: 'none' | 'last' | 'after';
  /** What to do on the morning of a travel day. */
  travelSession: TravelSession;
  /** When that session starts. */
  travelAt: string;
  /** From when until when there is no kitchen on a travel day. */
  noCookFrom: string;
  noCookTo: string;
  /** Single days switched to or from travel, whatever the rota says. */
  travelDates: Record<string, boolean>;
  /** Changes to a single travel day. */
  trips: Record<string, Partial<Trip>>;
}

export const EQUIPMENT_OPTIONS: { id: EquipmentItem; label: string }[] = [
  { id: 'barbell_rack', label: 'Barbells and squat rack' },
  { id: 'dumbbells', label: 'Dumbbells and bench' },
  { id: 'kettlebells', label: 'Kettlebells' },
  { id: 'cables', label: 'Cable tower and lat pulldown' },
  { id: 'leg_machines', label: 'Leg press, hack squat, leg curl' },
  { id: 'upper_machines', label: 'Chest and row machines' },
  { id: 'pullup_dip', label: 'Pull-up bar and dip station' },
  { id: 'bands_bodyweight', label: 'Resistance bands and bodyweight' }
];

export const ROTATIONS: Record<RotationType, { on: number; off: number }> = {
  '11/3': { on: 11, off: 3 },
  '10/4': { on: 10, off: 4 },
  '17/4': { on: 17, off: 4 },
  '3/1': { on: 3, off: 1 },
  '14/14': { on: 14, off: 14 },
  '21/7': { on: 21, off: 7 }
};
export const ROTATION_KEYS = Object.keys(ROTATIONS) as RotationType[];

/* ------------------------------------------------------------------ */
/* Dates (calendar dates only, no time zones)                          */
/* ------------------------------------------------------------------ */

const DAY_MS = 86400000;
const toUtc = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);
const fromUtc = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

export const isIsoDate = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(toUtc(v)) && fromUtc(toUtc(v)) === v;

export const addDays = (iso: string, days: number): string => fromUtc(toUtc(iso) + days * DAY_MS);
export const daysBetween = (from: string, to: string): number => Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
/** 0 = Monday. */
export const weekdayIndex = (iso: string): number => (new Date(toUtc(iso)).getUTCDay() + 6) % 7;
export const mondayOf = (iso: string): string => addDays(iso, -weekdayIndex(iso));

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const formatDate = (iso: string, withYear = false): string => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}${withYear ? ` ${y}` : ''}`;
};

const localIso = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const toClock = (mins: number): string => {
  const t = ((Math.round(mins / 5) * 5) % 1440 + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

/**
 * The day you are logging against. Midnight falls mid-shift for night crews,
 * so the day rolls over 5 hours after an overnight shift ends, or at 03:00 otherwise.
 */
export const currentDay = (shiftStart: string, shiftHours: number, now: Date = new Date()): string => {
  const end = toMinutes(shiftStart) + shiftHours * 60;
  const rollover = end > 1440 ? Math.min(end - 1440 + 300, toMinutes(shiftStart) - 120) : 180;
  const d = new Date(now.getTime());
  d.setMinutes(d.getMinutes() - Math.max(0, rollover));
  return localIso(d);
};

export const thisMonday = (): string => mondayOf(localIso(new Date()));
export const todayIso = (): string => localIso(new Date());

export const makeDefaultProfile = (): UserProfile => ({
  name: '',
  planType: 'away',
  trainDays: [0, 1, 3, 4],
  wakeTime: '07:00',
  trainTime: '17:30',
  kbPerWeek: 2,
  cateringMode: 'self_catered',
  weightKg: 90,
  heightCm: 183,
  age: 33,
  sex: 'male',
  goal: 'recomp',
  rotation: '11/3',
  workSteps: 10000,
  homeSteps: 5500,
  workEquipment: ['barbell_rack', 'dumbbells', 'kettlebells', 'cables', 'leg_machines', 'upper_machines', 'pullup_dip', 'bands_bodyweight'],
  homeEquipment: ['dumbbells', 'kettlebells', 'bands_bodyweight'],
  jointFriendly: true,
  startDate: todayIso(),
  firstShift: todayIso(),
  leaveTraining: true,
  shiftStart: '07:00',
  shiftHours: 10,
  menu: 'mixed',
  swaps: {},
  travelOut: 'none',
  travelBack: 'none',
  travelSession: 'none',
  travelAt: '06:00',
  noCookFrom: '08:00',
  noCookTo: '18:00',
  travelDates: {},
  trips: {},
  ready: false
});

/* ------------------------------------------------------------------ */
/* Calorie and macro targets                                           */
/* ------------------------------------------------------------------ */

export interface Macros {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface Targets {
  work: Macros;
  home: Macros;
  /** True when the calculated target was too low and the safety minimum was used. */
  floored: boolean;
  minKcal: number;
  extraSteps: number;
}

export const isHome = (p: Pick<UserProfile, 'planType'>): boolean => p.planType === 'home';
/** What the plan is built around, for headings: "11/3 rota" or "4 days a week at home". */
export const planLabel = (p: Pick<UserProfile, 'planType' | 'trainDays' | 'rotation'>): string =>
  isHome(p) ? `${p.trainDays.length} days a week` : `${p.rotation} rota`;

/**
 * Home plan: kettlebell sessions go on days without a workout first, always leaving one full rest day a week.
 * Any left over go on the mornings of workout days.
 */
export const homeCircuitDays = (trainDays: number[], n: number): number[] => {
  const rest = [0, 1, 2, 3, 4, 5, 6].filter((d) => !trainDays.includes(d));
  const free = rest.slice(0, Math.min(n, rest.length - 1));
  return [...free, ...trainDays.slice(0, Math.max(0, n - free.length))];
};
/** Rota plan: which days of each plan week have a kettlebell session, spread out. */
const AWAY_KB: number[][] = [[], [3], [1, 4], [0, 2, 5], [0, 2, 4, 6], [0, 1, 3, 4, 6], [0, 1, 2, 4, 5, 6]];

const circuitsAt = (p: Pick<UserProfile, 'kbPerWeek' | 'workEquipment' | 'homeEquipment'>, block: 'shift' | 'leave'): boolean =>
  p.kbPerWeek > 0 && (block === 'shift' ? p.workEquipment : p.homeEquipment).includes('kettlebells');

/** Share of days in the shift or leave block that have a lifting session. */
export function trainingShare(p: Pick<UserProfile, 'rotation' | 'leaveTraining' | 'travelOut' | 'travelBack'>, block: 'shift' | 'leave'): number {
  const { on, off } = ROTATIONS[p.rotation];
  const [from, length] = block === 'shift' ? [0, on] : [on, off];
  let sessions = 0;
  for (let i = 0; i < length; i++) if (trainsOn(from + i, on, off, p.leaveTraining) && !travelsOn(p, from + i)) sessions++;
  return sessions / length;
}

/**
 * Daily energy = resting (Mifflin-St Jeor) x 1.25 + steps + lifting, then a deficit or surplus.
 * Steps cost 0.00048 kcal per kg each. A one-hour lifting session costs 2.5 kcal per kg above rest,
 * and the two 20 to 30-minute kettlebell sessions a week add about 1 kcal per kg a day on average,
 * averaged over the block so the target is the same every shift day.
 * The deficit never exceeds 20% of daily energy (25% for faster fat loss).
 */
export function calcTargets(p: UserProfile): Targets {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const home = isHome(p);
  const energy = (steps: number, block: 'shift' | 'leave') => {
    const lifting = home ? p.trainDays.length / 7 : trainingShare(p, block);
    // Two circuits a week cost about 1 kcal per kg a day.
    const circuits = !circuitsAt(p, block) ? 0 : p.kbPerWeek / 2;
    return bmr * 1.25 + steps * 0.00048 * p.weightKg + (2.5 * lifting + circuits) * p.weightKg;
  };
  const applyGoal = (tdee: number, surplus: number): number => {
    if (p.goal === 'lean_bulk') return tdee + surplus;
    return p.goal === 'fat_loss' ? tdee - Math.min(580, tdee * 0.25) : tdee - Math.min(400, tdee * 0.2);
  };

  const minKcal = p.sex === 'male' ? 1500 : 1200;
  const rawWork = Math.round(applyGoal(home ? energy(p.homeSteps, 'leave') : energy(p.workSteps, 'shift'), 250));
  const rawHome = Math.round(applyGoal(energy(p.homeSteps, 'leave'), home ? 250 : 200));

  // Protein and fat stop rising above a BMI of 30, because extra body fat does not need extra protein.
  const refKg = Math.min(p.weightKg, 30 * (p.heightCm / 100) ** 2);
  const protein = Math.round(refKg * (p.goal === 'lean_bulk' ? 2.05 : p.goal === 'fat_loss' ? 2.2 : 2.15));
  const fat = Math.round(refKg * 0.75);
  const build = (raw: number): Macros => {
    const kcal = Math.max(minKcal, raw);
    // On very low targets, trim fat first so the three macros still add up to the calories.
    const fatFit = Math.min(fat, Math.max(Math.round(refKg * 0.5), Math.round((kcal - protein * 4 - 80 * 4) / 9)));
    return { kcal, protein, fat: fatFit, carbs: Math.max(0, Math.round((kcal - protein * 4 - fatFit * 9) / 4)) };
  };

  return {
    work: build(rawWork),
    home: build(rawHome),
    floored: rawWork < minKcal || rawHome < minKcal,
    minKcal,
    extraSteps: !home && p.workSteps < 7500 ? Math.max(2500, 8500 - p.workSteps) : 0
  };
}

/* ------------------------------------------------------------------ */
/* 70-day schedule                                                     */
/* ------------------------------------------------------------------ */

export const SESSION_CODE: Record<SessionId, string> = { chest_biceps: 'Chest', shoulders_triceps: 'Delts', back: 'Back', legs: 'Legs', core: 'Core', full_body: 'Full' };
export const SESSION_SHORT: Record<SessionId, string> = {
  chest_biceps: 'Chest and biceps',
  shoulders_triceps: 'Shoulders and triceps',
  back: 'Back',
  legs: 'Legs',
  core: 'Core',
  full_body: 'Full body'
};
const SESSION_ORDER: SessionId[] = ['chest_biceps', 'legs', 'shoulders_triceps', 'back', 'core'];
/** Log key for the kettlebell circuit. */
export const KB_LOG = 'kb_am' as const;
/** The person's own routines are logged under `own_` and the routine's id. */
export type OwnKey = `own_${string}`;
export type LogKey = SessionId | typeof KB_LOG | OwnKey;

export interface DayPlan {
  /** 1 to 70. */
  day: number;
  /** 1 to 10. */
  week: number;
  iso: string;
  weekday: string;
  type: 'shift' | 'leave';
  /** Day number inside the current shift or leave block, from 1. */
  blockDay: number;
  session: SessionId | null;
  /** Short early session on the last shift before leave. */
  express: boolean;
  gym: 'work' | 'home';
  /** How many times this workout has come round before (0 = first). Picks the exercise variations. */
  round: number;
  /** Travelling: the training and the hours without a kitchen are set by `trip`. */
  travel: boolean;
  trip: Trip | null;
  /** Home plan: a kettlebell session on the morning of a workout day. */
  double: boolean;
  /** Number of the kettlebell circuit on this day, or null. Up to two a week, only where there are kettlebells. */
  kb: number | null;
}

/** Same weekdays every week. Three days or fewer are full-body workouts; four or more use the five-way split. */
function homeSchedule(p: UserProfile): DayPlan[] {
  const full = p.trainDays.length <= 3;
  const circuits = circuitsAt(p, 'leave') ? homeCircuitDays(p.trainDays, p.kbPerWeek) : [];
  let count = 0;
  let trips = 0;
  return Array.from({ length: 70 }, (_, i): DayPlan => {
    const iso = addDays(p.startDate, i);
    const wd = weekdayIndex(iso);
    const week = Math.floor(i / 7);
    const trip = p.travelDates[iso] ? tripOn(p, iso) : null;
    const trains = trip ? trip.session === 'gym' : p.trainDays.includes(wd);
    const nth = circuits.indexOf(wd);
    const kb = trip ? travelMorning(trip, p.homeEquipment, i, trips) : nth >= 0 ? week * 10 + nth : null;
    const day: DayPlan = {
      day: i + 1,
      week: week + 1,
      iso,
      weekday: WEEKDAYS[wd],
      type: 'leave',
      blockDay: i + 1,
      session: trains ? (full ? 'full_body' : SESSION_ORDER[count % 5]) : null,
      round: full ? count : Math.floor(count / 5),
      kb,
      express: false,
      travel: trip !== null,
      trip,
      double: trains && kb !== null,
      gym: 'home'
    };
    if (trains) count++;
    if (trip) trips++;
    return day;
  });
}

/**
 * On shift: 2 days on, 1 day off. A lifting day that lands on the last shift becomes a 45-minute express session.
 * On leave: blocks under 7 days are full recovery. Longer blocks keep the first two days and
 * the last day clear, with 2-on-1-off home sessions between them.
 * Sessions carry on in order (chest, legs, shoulders, back, core) across the whole 70 days.
 */
const trainsOn = (pos: number, on: number, off: number, leaveTraining: boolean): boolean => {
  if (pos < on) return pos % 3 !== 2;
  const leavePos = pos - on;
  return leaveTraining && off >= 7 && leavePos >= 2 && leavePos < off - 1 && (leavePos - 2) % 3 !== 2;
};

/** Whether the rota makes this position in the cycle (0 = first day at work) a travel day. */
function travelsOn(p: Pick<UserProfile, 'rotation' | 'travelOut' | 'travelBack'>, pos: number): boolean {
  const { on, off } = ROTATIONS[p.rotation];
  return (
    (p.travelOut === 'first' && pos === 0) || (p.travelOut === 'before' && pos === on + off - 1) || (p.travelBack === 'last' && pos === on - 1) || (p.travelBack === 'after' && pos === on)
  );
}

/** The settings for a travel day, with that day's own changes on top. */
export const tripOn = (p: UserProfile, iso: string): Trip => ({ session: p.travelSession, at: p.travelAt, from: p.noCookFrom, to: p.noCookTo, ...p.trips[iso] });

/** The short session on a travel day. A kettlebell session needs a bell where the person wakes up; without one it is a circuit. */
function travelMorning(trip: Trip, kit: EquipmentItem[], day: number, nth: number): number | null {
  if (trip.session === 'none' || trip.session === 'gym') return null;
  return trip.session === 'kb' && kit.includes('kettlebells') ? Math.floor(day / 7) * 10 : CIRCUIT_FROM + nth;
}

const made = new WeakMap<UserProfile, DayPlan[]>();
/** The schedule, worked out once for each version of the profile. */
const scheduleOf = (p: UserProfile): DayPlan[] => {
  const old = made.get(p);
  if (old) return old;
  const s = buildSchedule(p);
  made.set(p, s);
  return s;
};

export function buildSchedule(p: UserProfile): DayPlan[] {
  if (isHome(p)) return homeSchedule(p);
  const { on, off } = ROTATIONS[p.rotation];
  const cycle = on + off;
  const days: DayPlan[] = [];
  let count = 0;
  let trips = 0;

  for (let i = 0; i < 70; i++) {
    const iso = addDays(p.startDate, i);
    const pos = (((daysBetween(p.firstShift, iso) % cycle) + cycle) % cycle);
    const onShift = pos < on;
    const leavePos = pos - on;
    const travel = p.travelDates[iso] ?? travelsOn(p, pos);
    // Workouts carry on in order, so one lost to travelling moves to the next training day.
    const trip = travel ? tripOn(p, iso) : null;
    const trains = trip ? trip.session === 'gym' : trainsOn(pos, on, off, p.leaveTraining);
    const nth = AWAY_KB[p.kbPerWeek].indexOf(i % 7);
    // On the way out you wake at home; on the way back, at work.
    const wakesAtWork = pos > 0 && pos <= on;
    days.push({
      day: i + 1,
      week: Math.floor(i / 7) + 1,
      iso,
      weekday: WEEKDAYS[weekdayIndex(iso)],
      type: onShift ? 'shift' : 'leave',
      blockDay: onShift ? pos + 1 : leavePos + 1,
      session: trains ? SESSION_ORDER[count % 5] : null,
      round: Math.floor(count / 5),
      travel,
trip,
      double: false,
      kb: trip ? travelMorning(trip, wakesAtWork ? p.workEquipment : p.homeEquipment, i, trips) : nth >= 0 && circuitsAt(p, onShift ? 'shift' : 'leave') ? Math.floor(i / 7) * 10 + nth : null,
      express: trains && !trip && onShift && pos === on - 1,
      gym: (trip ? wakesAtWork : onShift) ? 'work' : 'home'
    });
    if (trains) count++;
    if (travel) trips++;
  }
  return days;
}

/* ------------------------------------------------------------------ */
/* Workouts                                                            */
/* ------------------------------------------------------------------ */

export interface Movement {
  name: string;
  /** Detail in brackets in the source data, e.g. "High Foot Placement". */
  detail: string;
  muscleGroup: string;
  setsReps: string;
  sets: number;
  rest: string;
  cue: string;
  /** The plan's own exercise, when this one was swapped in. */
  from?: string;
}

export const templateFor = (id: SessionId): WorkoutTemplate => {
  const found = WORKOUT_TEMPLATES.find((t) => t.id === id);
  if (!found) throw new Error(`Unknown session ${id}`);
  return found;
};

/** One entry per movement. Paired slots such as "Press + Curls" become two, so each gets its own log. */
export function movementsFor(id: SessionId, equipment: EquipmentItem[], jointFriendly: boolean, round = 0, swaps: Record<string, string> = {}): Movement[] {
  const t = templateFor(id);
  const chosen: BodyPartExercise[] = [t.main(round)];
  const names = new Set([t.main(round).pickExercise(equipment, jointFriendly)]);
  t.groups.forEach(({ pool, count }) => {
    let added = 0;
    for (let k = 0; k < pool.length && added < count; k++) {
      const item = pool[(round * (count + 1) + k) % pool.length];
      const name = item.pickExercise(equipment, jointFriendly);
      if (!name || names.has(name)) continue;
      names.add(name);
      chosen.push(item);
      added++;
    }
  });
  return chosen.flatMap((ex) => {
    const own = ex.pickExercise(equipment, jointFriendly);
    if (!own) return [];
    // A swap only counts while the kit for it is there and the workout does not already have it.
    const to = exercise(swaps[own.replace(/\s*\([^)]+\)/, '').trim()] ?? '');
    if (to && canDo(to, equipment) && !names.has(to.name)) {
      names.add(to.name);
      const setsReps = isTimed(to.setsReps) === isTimed(ex.setsReps) ? ex.setsReps : to.setsReps;
      return [{ name: to.name, from: own.replace(/\s*\([^)]+\)/, '').trim(), detail: '', muscleGroup: to.groups[0], setsReps, sets: parseInt(setsReps, 10) || 3, rest: ex.rest, cue: to.cue }];
    }
    const picked = own;
    const bracket = picked.match(/\(([^)]+)\)/);
    return [
      {
        name: picked.replace(/\s*\([^)]+\)/, '').trim(),
        detail: bracket ? bracket[1] : '',
        muscleGroup: ex.muscleGroup,
        setsReps: ex.setsReps,
        sets: parseInt(ex.setsReps, 10) || 3,
        rest: ex.rest,
        cue: ex.leaveTopUpNote
      }
    ];
  });
}

/* ------------------------------------------------------------------ */
/* Meals                                                               */
/* ------------------------------------------------------------------ */

const ZERO: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0 };

export function foodMacros(id: FoodId, amount: number): Macros {
  const f = FOODS[id];
  const m = f.unit === 'each' ? amount : amount / 100;
  return { kcal: f.kcal * m, protein: f.p * m, carbs: f.c * m, fat: f.f * m };
}

export const addMacros = (a: Macros, b: Macros): Macros => ({
  kcal: a.kcal + b.kcal,
  protein: a.protein + b.protein,
  carbs: a.carbs + b.carbs,
  fat: a.fat + b.fat
});

export const roundMacros = (m: Macros): Macros => ({
  kcal: Math.round(m.kcal),
  protein: Math.round(m.protein),
  carbs: Math.round(m.carbs),
  fat: Math.round(m.fat)
});

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export const portionText = (id: FoodId, amount: number): string => {
  const f = FOODS[id];
  if (f.unit === 'each') return `${amount} ${amount === 1 && f.one ? f.one : f.label}`;
  return `${amount} ${f.unit} ${f.label}`;
};

export interface ScaledMeal {
  slot: MealSlot;
  dish: Dish;
  items: { food: FoodId; amount: number }[];
  macros: Macros;
  /** Lunch cooked for two days: first = make two today, second = already made. */
  batch: 'first' | 'second' | null;
  /** Falls in the hours without a kitchen on a travel day. */
  road?: boolean;
}
export interface ScaledMenu {
  meals: ScaledMeal[];
  total: Macros;
}

/** Main foods in a meal, without the flavourings. */
export const mealText = (m: ScaledMeal): string => m.items.filter((i) => !FOODS[i.food].season).map((i) => portionText(i.food, i.amount)).join(', ');

type Groups = Record<Scale, Macros>;
/**
 * Finds how much to multiply the protein, starch and fat foods by so that protein, calories and fat all land on target.
 * Without fat foods to adjust, or if the answer would be silly, it solves protein and calories only.
 */
function multipliers(base: Groups, target: Macros): Record<Scale, number> {
  const { p, c, f, x } = base;
  const need = [target.protein - x.protein, target.kcal - x.kcal, target.fat - x.fat];
  const two = (kf: number): Record<Scale, number> => {
    const np = need[0] - kf * f.protein;
    const nk = need[1] - kf * f.kcal;
    const det = p.protein * c.kcal - c.protein * p.kcal;
    const kp = Math.abs(det) < 1 ? 1 : clamp((np * c.kcal - c.protein * nk) / det, 0.3, 3);
    const raw = c.kcal > 0 ? (nk - kp * p.kcal) / c.kcal : 1;
    const kc = clamp(raw, 0.15, 3.5);
    if (raw >= 0.15 || p.protein <= 0) return { p: kp, c: kc, f: kf, x: 1 };
    // Starch is already at its smallest: hit the calories with a little less protein, but no more than 12% less.
    const forProtein = (np - kc * c.protein) / p.protein;
    return { p: clamp((nk - kc * c.kcal) / p.kcal, Math.max(0.3, forProtein - (0.12 * target.protein) / p.protein), Math.max(0.3, forProtein)), c: kc, f: kf, x: 1 };
  };
  if (f.fat <= 0) return two(1);
  // Fat falls as the fat foods shrink, so step towards the target and re-solve the other two each time.
  let lo = 0.25;
  let hi = 2.6;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    const k = two(mid);
    if (k.p * p.fat + k.c * c.fat + mid * f.fat < need[2]) lo = mid;
    else hi = mid;
  }
  return two((lo + hi) / 2);
}

/** Resizes a group of dishes together. Countable foods are rounded first, then weighed foods are solved around them. */
function scaleDishes(dishes: [MealSlot, Dish][], target: Macros): ScaledMeal[] {
  const raw: Groups = { p: ZERO, c: ZERO, f: ZERO, x: ZERO };
  dishes.forEach(([, dish]) =>
    dish.items.forEach(([food, amount, scale]) => {
      raw[scale] = addMacros(raw[scale], foodMacros(food, amount));
    })
  );
  const first = multipliers(raw, target);
  const counts = new Map<string, number>();
  const key = (dish: Dish, food: FoodId) => `${dish.id} ${food}`;
  dishes.forEach(([, dish]) =>
    dish.items.forEach(([food, amount, scale]) => {
      if (FOODS[food].unit === 'each') counts.set(key(dish, food), Math.min(food === 'oil' ? 3 : 99, Math.max(1, Math.round(amount * first[scale]))));
    })
  );
  const build = (): ScaledMeal[] => {
    const base: Groups = { p: ZERO, c: ZERO, f: ZERO, x: ZERO };
    dishes.forEach(([, dish]) =>
      dish.items.forEach(([food, amount, scale]) => {
        const n = counts.get(key(dish, food));
        const group = n === undefined ? scale : 'x';
        base[group] = addMacros(base[group], foodMacros(food, n ?? amount));
      })
    );
    const k = multipliers(base, target);
    return dishes.map(([slot, dish]) => {
      const items = dish.items.map(([food, amount, scale]) => {
        const n = counts.get(key(dish, food));
        if (n !== undefined) return { food, amount: n };
        const step = FOODS[food].unit === 'ml' ? 10 : 5;
        return { food, amount: Math.max(step, Math.round((amount * k[scale]) / step) * step) };
      });
      return { slot, dish, items, macros: items.reduce((sum, i) => addMacros(sum, foodMacros(i.food, i.amount)), ZERO), batch: null };
    });
  };
  let meals = build();
  // On small targets, rounding up slices, eggs and wraps can overshoot. Take one off at a time until it fits.
  for (let i = 0; i < 6 && meals.reduce((n, m) => n + m.macros.kcal, 0) > target.kcal + 60; i++) {
    const spare = dishes
      .flatMap(([, dish]) => dish.items.filter(([food, , scale]) => scale !== 'x' && (counts.get(key(dish, food)) ?? 0) > 1).map(([food]) => ({ id: key(dish, food), kcal: FOODS[food].kcal })))
      .sort((x, y) => y.kcal - x.kcal)[0];
    if (!spare) break;
    counts.set(spare.id, (counts.get(spare.id) ?? 2) - 1);
    meals = build();
  }
  return meals;
}

/** Lunch gets a fixed share of the day, so a lunch cooked for two days is the same size on both. */
const LUNCH_SHARE = { shift: { kcal: 0.23, protein: 0.24, fat: 0.17 }, leave: { kcal: 0.3, protein: 0.29, fat: 0.24 } };

/**
 * The main meals for one week: a new dinner every day, and four lunches, each cooked for two days.
 * Lunch and dinner on the same day use different meat or fish where the choice allows.
 */
export function mainsForWeek(choice: MenuChoice, week: number): { lunch: Dish; dinner: Dish }[] {
  const lunches = dishesFor('Lunch', choice);
  const dinners = dishesFor('Dinner', choice);
  const queue = dinners.map((_, i) => dinners[((week - 1) * 7 + i) % dinners.length]);
  return Array.from({ length: 7 }, (_, d) => {
    const lunch = lunches[((week - 1) * 4 + Math.floor(d / 2)) % lunches.length];
    const at = Math.max(0, queue.findIndex((x) => x.main !== lunch.main));
    return { lunch, dinner: queue.splice(at, 1)[0] };
  });
}

const turn = (slot: MealSlot, choice: MenuChoice, n: number): Dish => {
  const list = dishesFor(slot, choice);
  return list[n % list.length];
};

/** Everything to eat on one day, resized to the day's targets. */
export function menuForDay(p: UserProfile, t: Targets, day: DayPlan): ScaledMenu {
  const target = !isHome(p) && day.type === 'shift' ? t.work : t.home;
  const full = isHome(p) || day.type === 'shift';
  const weekday = (day.day - 1) % 7;
  const { lunch, dinner } = mainsForWeek(p.menu, day.week)[weekday];
  const n = day.day - 1;
  const share = LUNCH_SHARE[full ? 'shift' : 'leave'];
  const [lunchMeal] = scaleDishes([['Lunch', lunch]], { kcal: target.kcal * share.kcal, protein: target.protein * share.protein, fat: target.fat * share.fat, carbs: 0 });

  const rest: [MealSlot, Dish][] = [
    ['Breakfast', turn('Breakfast', p.menu, n)],
    // Small targets do not have room for every snack.
    ...(full && target.kcal >= 1700 ? ([['Break', turn('Break', p.menu, n + 2)]] as [MealSlot, Dish][]) : []),
    ...(full && target.kcal >= 1400 ? ([['Snack', turn('Snack', p.menu, n)]] as [MealSlot, Dish][]) : []),
    ['Dinner', dinner],
    ['Evening', turn('Evening', p.menu, n)]
  ];
  const others = scaleDishes(rest, {
    kcal: target.kcal - lunchMeal.macros.kcal,
    protein: target.protein - lunchMeal.macros.protein,
    fat: target.fat - lunchMeal.macros.fat,
    carbs: 0
  });
  // Two days of the same lunch only where both days have the same targets.
  const pair = weekday % 2 === 0 ? 1 : -1;
  const mate = weekday === 6 ? null : dayType(p, day.day + pair);
  const road = roadSlots(p, day);
  const other = scheduleOf(p)[day.day - 1 + pair];
  const split = road.includes('Lunch') || (other && roadSlots(p, other).includes('Lunch'));
  const batch = mate === day.type && !split ? (pair === 1 ? 'first' : 'second') : null;
  const order: MealSlot[] = ['Breakfast', 'Break', 'Lunch', 'Snack', 'Dinner', 'Evening'];
  const meals = [...others, { ...lunchMeal, batch } as ScaledMeal].sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot)).map((x) => (road.includes(x.slot) ? { ...x, road: true } : x));
  return { meals, total: roundMacros(meals.reduce((sum, m) => addMacros(sum, m.macros), ZERO)) };
}

/** Meals that fall in the hours without a kitchen. */
export function roadSlots(p: UserProfile, day: DayPlan): MealSlot[] {
  if (!day.trip) return [];
  const m = dayMinutes(p, day);
  const from = toMinutes(day.trip.from);
  const span = (toMinutes(day.trip.to) - from + 1440) % 1440;
  return (['Breakfast', 'Break', 'Lunch', 'Snack', 'Dinner', 'Evening'] as MealSlot[]).filter((x) => (((m[x as keyof typeof m] as number) - from) % 1440 + 1440) % 1440 < span);
}

/** Ways to cover a meal with no kitchen. Dinner moves on a choice when lunch is on the road too. */
export const roadFood = (p: UserProfile, meal: ScaledMeal, all: ScaledMeal[]): RoadPicks =>
  roadPicks(meal.slot, meal.macros, p.menu, (meal.slot === 'Dinner' && all.some((x) => x.road && x.slot === 'Lunch')) || meal.slot === 'Evening' ? 1 : 0);

/** Whether a day of the plan is on shift, without building the whole schedule. */
function dayType(p: UserProfile, day: number): DayPlan['type'] | null {
  if (day < 1 || day > 70) return null;
  if (isHome(p)) return 'leave';
  const { on, off } = ROTATIONS[p.rotation];
  const cycle = on + off;
  const pos = ((daysBetween(p.firstShift, addDays(p.startDate, day - 1)) % cycle) + cycle) % cycle;
  return pos < on ? 'shift' : 'leave';
}

export interface DayTimes {
  wake: string;
  Breakfast: string;
  Break: string;
  Lunch: string;
  Snack: string;
  Dinner: string;
  Evening: string;
  gym: string;
  bed: string;
  /** Hours of sleep the times allow. */
  sleep: number;
  /** Start of the kettlebell circuit, on circuit days. */
  kb: string | null;
}

type DayKind = Pick<DayPlan, 'type' | 'express'> & { kb?: number | null; trip?: Trip | null; double?: boolean };

/**
 * Times are worked out in minutes from waking, so they stay in order across midnight.
 * Aims for 8.5 hours in bed; long shifts with an evening workout can squeeze that.
 */
function dayMinutes(p: UserProfile, day: DayKind) {
  const m = isHome(p) ? homeMinutes(p, day) : awayMinutes(p, day);
  if (!day.trip || day.trip.session === 'none') return m;
  // Travel day: the session is at the time the person chose. Breakfast moves out of its way, and they get up in time.
  let at = toMinutes(day.trip.at);
  while (at < m.wake - 300) at += 1440;
  const gym = day.trip.session === 'gym';
  const wake = Math.min(m.wake, at - 15);
  const end = at + (gym ? 75 : 40);
  const eat = { Breakfast: m.Breakfast, Break: m.Break, Lunch: m.Lunch, Snack: m.Snack, Dinner: m.Dinner, Evening: m.Evening };
  let last = wake - 45;
  (Object.keys(eat) as (keyof typeof eat)[]).forEach((k) => {
    // Nothing is eaten during the session or just before it, and meals stay at least an hour apart.
    if (eat[k] > at - 30 && eat[k] < end) eat[k] = end;
    eat[k] = Math.max(eat[k], last + 60);
    if (eat[k] > at - 30 && eat[k] < end) eat[k] = end;
    last = eat[k];
  });
  return { ...m, ...eat, wake, gym: gym ? at : m.gym, kb: day.kb == null ? null : at, bed: Math.max(wake + 930, eat.Evening + 30, end + 60) };
}

function awayMinutes(p: UserProfile, day: DayKind) {
  const m = baseMinutes(p, day);
  if (day.kb == null || day.trip) return { ...m, kb: null as number | null };
  // Day workers: 05:00, or 40 minutes before breakfast if that is earlier. Night workers: first thing after waking.
  const kb = m.wake >= 240 && m.wake <= 480 ? Math.min(300, m.Breakfast - 40) : m.wake;
  const wake = Math.min(m.wake, kb - 15);
  const bed = Math.max(wake + 930, m.Evening + 30);
  return { ...m, wake, bed, kb };
}

/**
 * Home plan. Meals are spread from waking. Whichever main meal the workout runs into moves to just after it,
 * so you never eat a full meal and train straight away.
 */
function homeMinutes(p: UserProfile, day: DayKind) {
  const wake = toMinutes(p.wakeTime);
  let gym = toMinutes(p.trainTime);
  if (gym < wake) gym += 1440;
  gym = Math.min(Math.max(gym, wake + 20), wake + 810);
  const m = { wake, Breakfast: wake + 45, Break: wake + 195, Lunch: wake + 330, Snack: wake + 510, Dinner: wake + 690, Evening: wake + 840 };
  const end = gym + 75;
  (['Breakfast', 'Lunch', 'Dinner'] as const).forEach((slot) => {
    if (m[slot] > gym - 75 && m[slot] < end) m[slot] = end;
  });
  (['Break', 'Snack', 'Evening'] as const).forEach((slot) => {
    if (m[slot] > gym - 30 && m[slot] < end) m[slot] = slot === 'Evening' ? end + 45 : gym - 45;
  });
  m.Break = Math.max(m.Break, m.Breakfast + 60);
  m.Lunch = Math.max(m.Lunch, m.Break + 60);
  m.Snack = Math.max(m.Snack, m.Lunch + 60);
  m.Dinner = Math.max(m.Dinner, m.Snack + 60);
  m.Evening = Math.max(m.Evening, m.Dinner + 60);
  // On a workout day the kettlebells come first thing, before breakfast.
  const first = day.double && gym - wake > 180;
  if (first) m.Breakfast = Math.max(m.Breakfast, wake + 60);
  return { ...m, gym, bed: Math.max(wake + 930, m.Evening + 30), kb: (day.kb == null ? null : day.double ? (first ? wake + 15 : gym + 90) : gym) as number | null };
}

function baseMinutes(p: UserProfile, day: DayKind) {
  if (day.type === 'leave') {
    const wake = 7 * 60 + 30;
    return { wake, Breakfast: wake + 30, Break: wake + 180, gym: wake + 150, Lunch: wake + 270, Snack: wake + 480, Dinner: wake + 660, Evening: wake + 810, bed: wake + 900 };
  }
  const start = toMinutes(p.shiftStart);
  const wake = start - (day.express ? 150 : 90);
  const end = start + p.shiftHours * 60;
  const gym = day.express ? start - 90 : end + 30;
  const Dinner = end + (day.express ? 60 : 120);
  const awake = wake + 930;
  const Evening = Math.max(Dinner + 60, Math.min(end + 210, awake - 30));
  return {
    wake,
    Breakfast: start - (day.express ? 30 : 60),
    Break: start + Math.min(150, p.shiftHours * 15),
    Lunch: start + p.shiftHours * 30,
    Snack: end - 30,
    gym,
    Dinner,
    Evening,
    bed: Math.max(awake, Evening + 30)
  };
}

export function dayTimes(p: UserProfile, day: DayKind): DayTimes {
  const m = dayMinutes(p, day);
  return {
    wake: toClock(m.wake),
    Breakfast: toClock(m.Breakfast),
    Break: toClock(m.Break),
    Lunch: toClock(m.Lunch),
    Snack: toClock(m.Snack),
    Dinner: toClock(m.Dinner),
    Evening: toClock(m.Evening),
    gym: toClock(m.gym),
    bed: toClock(m.bed),
    sleep: Math.round(((m.wake + 1440 - m.bed) / 60) * 2) / 2,
    kb: m.kb == null ? null : toClock(m.kb)
  };
}

/** The clock time some minutes after another. */
export const toClockAfter = (time: string, mins: number): string => toClock(toMinutes(time) + mins);

export interface PlanStep {
  time: string;
  /** Minutes from waking, for sorting. */
  at: number;
  title: string;
  kind: 'wake' | 'meal' | 'workout' | 'kb' | 'walk' | 'work' | 'travel' | 'stretch' | 'bed';
  slot?: MealSlot;
  /** Movements of a kettlebell session. */
  moves?: string[];
  lines: string[];
  meal?: ScaledMeal;
  /** What to choose in a canteen, and the macros to aim for. */
  aim?: Macros;
  supplements?: string[];
}

const MEAL_TITLE: Record<MealSlot, string> = {
  Breakfast: 'Breakfast',
  Break: 'Break',
  Lunch: 'Lunch',
  Snack: 'Afternoon snack',
  Dinner: 'Dinner',
  Evening: 'Evening snack'
};

/** The whole day in order, from waking to bed. */
export function dailyPlan(
  p: UserProfile,
  t: Targets,
  day: DayKind,
  menu: ScaledMenu,
  training: boolean,
  canteen: boolean
): PlanStep[] {
  const home = isHome(p);
  const m = dayMinutes(p, day);
  const clock = (mins: number) => toClock(mins);
  const rel = (mins: number) => mins - m.wake;
  const steps = day.type === 'shift' ? p.workSteps + t.extraSteps : p.homeSteps;
  const caffeine = Math.min(200, Math.round((3 * p.weightKg) / 10) * 10);
  const caffeineOk = m.bed - (m.gym - 45) >= 8 * 60;
  const out: PlanStep[] = [];

  out.push({
    time: clock(m.wake),
    at: 0,
    title: 'Wake up',
    kind: 'wake',
    lines: [
      'Drink 500 ml of water.',
      `Steps today: aim for ${steps.toLocaleString('en-GB')}. Your calories are worked out for this.`,
      ...(day.type === 'shift' && t.extraSteps > 0 ? [`That includes about ${t.extraSteps.toLocaleString('en-GB')} extra, roughly ${Math.round(t.extraSteps / 110)} minutes of walking.`] : [])
    ]
  });

  const galley = (slot: MealSlot): string =>
    ({
      Breakfast: 'Eggs or yogurt, plus porridge or toast, plus fruit.',
      Break: 'Optional, if you are hungry: a piece of fruit.',
      Lunch: 'Palm-and-a-half of lean meat or fish, one scoop of rice or potato, half a plate of veg.',
      Snack: 'Whey shake or yogurt, plus a banana.',
      Dinner: 'Grilled or roast protein, one scoop of carbs, half a plate of veg, sauce on the side.',
      Evening: 'Greek yogurt, or whey in water.'
    })[slot];

  // Home plan: the last meal before the workout and the first one after it.
  const byTime = menu.meals.map((x) => x.slot).sort((a, b) => m[a] - m[b]);
  const preSlot = [...byTime].reverse().find((x) => m[x] < m.gym && m[x] >= m.gym - 180);
  const postSlot = byTime.find((x) => m[x] >= m.gym);

  menu.meals.forEach((meal) => {
    if (meal.slot === 'Break' && day.type !== 'shift' && !home) return;
    const at = m[meal.slot];
    const pre = training && !day.trip && (home ? meal.slot === preSlot : !day.express && meal.slot === 'Snack');
    const post = training && !day.trip && (home ? meal.slot === postSlot : (day.type === 'shift' && meal.slot === 'Dinner') || (day.type === 'leave' && meal.slot === 'Lunch') || (day.express && meal.slot === 'Breakfast'));
    const title = home && (pre || post) ? `${MEAL_TITLE[meal.slot]} (${pre ? 'before' : 'after'} your workout)` : pre ? 'Pre-workout snack' : post ? `Post-workout ${meal.slot === 'Breakfast' ? 'breakfast' : 'meal'}` : MEAL_TITLE[meal.slot];
    const supplements: string[] = [];
    if (meal.slot === 'Breakfast') {
      supplements.push('Creatine monohydrate, 5 g, stirred into water or your drink', 'Vitamin D3, 10 micrograms (400 IU)', 'Omega-3 fish oil, about 1 g (optional, if you eat oily fish less than once a week)');
    }
    if (pre || (day.express && meal.slot === 'Breakfast')) {
      // caffeine is shown on the workout step instead
    }
    out.push({
      time: clock(at),
      at: rel(at),
      title,
      kind: 'meal',
      slot: meal.slot,
      lines: canteen && day.type === 'shift' && !meal.road
        ? [galley(meal.slot)]
        : meal.slot === 'Break'
          ? ['Drink 500 ml of water with it.']
          : [],
      meal: canteen && day.type === 'shift' && !meal.road ? undefined : meal,
      aim: canteen && day.type === 'shift' && !meal.road ? galleyAim(meal.slot, t.work) : undefined,
      supplements: supplements.length ? supplements : undefined
    });
  });

  if (day.kb != null && m.kb != null) {
    const session = kbSession(day.kb);
    out.push({
      time: clock(m.kb),
      at: rel(m.kb),
      title: day.trip ? `${sessionWord(session)} before you travel` : sessionWord(session),
      kind: 'kb',
      moves: session.items.map((x) => x.move),
      lines: [
        `${session.name}. ${session.minutes} minutes, ${session.group === 'Timed' ? 'after' : 'including'} a 5-minute warm-up.`,
        home ? 'Drink water before and after.' : 'Drink water first; eat breakfast after.'
      ]
    });
  }

  // The working day, and on a travel day the hours on the move.
  if (day.type === 'shift' && !day.trip) {
    const from = toMinutes(p.shiftStart);
    const to = from + p.shiftHours * 60;
    out.push({ time: clock(from), at: rel(from), title: 'Start work', kind: 'work', lines: [] }, { time: clock(to), at: rel(to), title: 'Finish work', kind: 'work', lines: [] });
  }
  if (day.trip && toMinutes(day.trip.from) !== toMinutes(day.trip.to)) {
    const from = ((toMinutes(day.trip.from) - m.wake) % 1440 + 1440) % 1440;
    if (from < m.bed - m.wake) out.push({ time: day.trip.from, at: from, title: 'Travel', kind: 'travel', lines: [`No kitchen until ${day.trip.to}. Eat what you packed, or buy on the way.`] });
  }
  if (!training && day.kb == null && !day.trip) out.push({ time: clock(m.gym), at: rel(m.gym), title: '10-minute mobility', kind: 'stretch', lines: ['Hips, hamstrings, chest and back. No lifting today.'] });

  if (training) {
    out.push({
      time: clock(m.gym),
      at: rel(m.gym),
      title: 'Workout',
      kind: 'workout',
      lines: [
        '5 minutes easy warm-up: bike, rower or brisk walk, then 2 light sets of the first exercise.',
        caffeineOk
          ? `Optional: ${caffeine} mg caffeine 30 to 60 minutes before (about ${Math.max(1, Math.round(caffeine / 90))} cups of coffee).`
          : 'Skip caffeine today: bed is less than 8 hours after this workout.'
      ]
    });
  }

  let walk = home ? m.Lunch + 30 : day.type === 'shift' ? m.Evening - 60 : m.Snack + 60;
  // Never in the middle of a session.
  if (training && walk >= m.gym && walk < m.gym + 75) walk = m.gym + 75;
  if (day.kb != null && m.kb != null && walk >= m.kb && walk < m.kb + 40) walk = m.kb + 40;
  out.push({
    time: clock(walk),
    at: rel(walk),
    title: 'Walk',
    kind: 'walk',
    lines: ['10 to 20 minutes of easy walking if you are short of your steps.']
  });

  const hours = (m.wake + 1440 - m.bed) / 60;
  out.push({
    time: clock(m.bed),
    at: rel(m.bed),
    title: 'Bed',
    kind: 'bed',
    lines: [
      `Lights out by ${clock(m.bed)} for about ${Math.round(hours * 2) / 2} hours' sleep.`,
      'Screens off 30 minutes before. A dark, cool room helps.',
      ...(hours < 7 ? ['Long day: if you are tired, cut the workout to the first 3 exercises.'] : [])
    ]
  });

  // Going to bed is always the last line.
  return out.sort((a, b) => Number(a.kind === 'bed') - Number(b.kind === 'bed') || a.at - b.at);
}

export interface ShoppingLine {
  id: string;
  name: string;
  amount: string;
  aisle: Aisle;
}

/** Everything needed for every meal and snack you make yourself that week, flavourings included. */
export function shoppingList(p: UserProfile, t: Targets, week: DayPlan[]): ShoppingLine[] {
  const totals = new Map<FoodId, number>();
  week
    .forEach((d) => {
      const cooks = d.type === 'leave' || p.cateringMode === 'self_catered';
      const { meals } = menuForDay(p, t, d);
      const need = (food: FoodId, amount: number) => totals.set(food, (totals.get(food) ?? 0) + amount);
      // Meals on the road count as packed from home.
      meals.forEach((m) => (m.road ? roadFood(p, m, meals).pack.items.forEach(([f, a]) => need(f, a)) : cooks && m.items.forEach((i) => need(i.food, i.amount))));
    });
  if (!totals.size) return [];

  const order = Object.keys(FOODS);
  const lines = [...totals.entries()]
    .sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
    .map(([food, qty]): ShoppingLine => {
      const f = FOODS[food];
      let amount: string;
      if (f.tin) {
        const tins = Math.ceil(qty / f.tin);
        amount = `${tins} ${tins === 1 ? 'tin' : 'tins'}`;
      } else if (f.unit === 'each') amount = `${Math.ceil(qty)}${f.count ? ` ${qty === 1 ? f.count.replace(/([^s])s$/, '$1') : f.count}` : ''}`;
      else if (qty >= 1000) amount = `${(Math.ceil(qty / 50) / 20).toFixed(2).replace(/\.?0+$/, '')} ${f.unit === 'g' ? 'kg' : 'l'}`;
      else amount = `${Math.ceil(qty / 10) * 10} ${f.unit}`;
      return { id: food, name: f.buy, amount, aisle: f.aisle };
    });
  return [...lines, { id: 'salt', name: 'Salt and black pepper', amount: 'if low', aisle: 'Store cupboard' }];
}

/** Share of the day's targets to aim for at each employer-catered meal. */
export const GALLEY_PLATE: { slot: MealSlot; share: number; text: string }[] = [
  { slot: 'Breakfast', share: 0.22, text: 'Eggs or yogurt, plus porridge or toast, plus fruit' },
  { slot: 'Lunch', share: 0.26, text: 'Palm-and-a-half of lean meat or fish, one scoop rice or potato, half a plate of veg' },
  { slot: 'Snack', share: 0.12, text: 'Whey shake or yogurt, plus a banana' },
  { slot: 'Dinner', share: 0.26, text: 'Grilled or roast protein, one scoop of carbs, half a plate of veg, sauce on the side' },
  { slot: 'Evening', share: 0.14, text: 'Greek yogurt, or whey in water' }
];

const galleyAim = (slot: MealSlot, target: Macros): Macros | undefined => {
  const g = GALLEY_PLATE.find((x) => x.slot === slot);
  return g && roundMacros({ kcal: target.kcal * g.share, protein: target.protein * g.share, carbs: target.carbs * g.share, fat: target.fat * g.share });
};

/* ------------------------------------------------------------------ */
/* Logs, storage and backup                                            */
/* ------------------------------------------------------------------ */

export interface SetEntry {
  kg: string;
  reps: string;
}
export interface SessionLog {
  done: boolean;
  /** Name of the person's own routine. */
  name?: string;
  mins?: number;
  /** Exercises changed for this day only, and sets added to an exercise. */
  swaps?: Record<string, string>;
  extra?: Record<string, number>;
  /** Keyed by movement name. Always four sets. */
  sets: Record<string, SetEntry[]>;
}
/** Date, then session. */
export type WorkoutLogs = Record<string, Partial<Record<LogKey, SessionLog>>>;
/** Date, then galley food id, then portions. */
export type GalleyLogs = Record<string, Record<string, number>>;

export interface AppData {
  profile: UserProfile;
  workouts: WorkoutLogs;
  galley: GalleyLogs;
  photos: Photos;
  track: Track;
}

export interface BodyEntry {
  iso: string;
  weight?: number;
  waist?: number;
  chest?: number;
  hips?: number;
  arm?: number;
  thigh?: number;
}
export const MEASURES = ['weight', 'waist', 'chest', 'hips', 'arm', 'thigh'] as const;
export type Measure = (typeof MEASURES)[number];
export interface RoutineMove {
  name: string;
  sets: number;
  reps: number;
  /** Seconds. */
  rest: number;
}
export interface Routine {
  id: string;
  name: string;
  moves: RoutineMove[];
}
export interface FoodEntry extends Macros {
  name: string;
}
/** Everything the person records apart from workouts and photos. */
export interface Track {
  body: BodyEntry[];
  /** Own targets, by exercise. */
  goals: Record<string, number>;
  routines: Routine[];
  /** One note per exercise. */
  notes: Record<string, string>;
  /** Food added on top of the plan, by date. */
  food: Record<string, FoodEntry[]>;
  /** Plan meals eaten, by date. */
  eaten: Record<string, string[]>;
  /** Steps walked, by date. */
  steps: Record<string, number>;
  /** Walks, runs and rides. */
  outings: Outing[];
  /** Day each medal was first earned. */
  medals: Record<string, string>;
}
export interface Outing {
  iso: string;
  kind: 'walk' | 'run' | 'ride';
  km: number;
  mins: number;
}
export const noTrack = (): Track => ({ body: [], goals: {}, routines: [], notes: {}, food: {}, eaten: {}, steps: {}, outings: [], medals: {} });

/** An own routine as the workout screen needs it. */
export const routineMoves = (r: Routine): Movement[] =>
  r.moves.map((m) => {
    const x = exercise(m.name);
    const timed = x ? isTimed(x.setsReps) : false;
    return { name: m.name, detail: '', muscleGroup: x?.groups[0] ?? '', setsReps: `${m.sets} × ${m.reps}${timed ? ' sec' : ''}`, sets: m.sets, rest: `${m.rest} sec`, cue: x?.cue ?? '' };
  });

/** A progress photo, already shrunk to a JPEG data URL. */
export interface ProgressPhoto {
  src: string;
  /** Day it was added. */
  iso: string;
}
export interface Photos {
  start: ProgressPhoto | null;
  finish: ProgressPhoto | null;
  /** Start photos from earlier 70-day blocks. */
  past: ProgressPhoto[];
  /** "Not now" was tapped on the start or finish reminder. */
  skipStart: boolean;
  skipFinish: boolean;
}
export const noPhotos = (): Photos => ({ start: null, finish: null, past: [], skipStart: false, skipFinish: false });

/** Starting again: the finish photo becomes the new start photo, and the old start photo is kept. */
export const nextBlockPhotos = (p: Photos): Photos =>
  p.finish ? { ...noPhotos(), start: p.finish, past: p.start ? [...p.past, p.start] : p.past } : { ...p, skipFinish: false };

export const emptySets = (): SetEntry[] => Array.from({ length: 10 }, () => ({ kg: '', reps: '' }));

type Dict = Record<string, unknown>;
const isDict = (v: unknown): v is Dict => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Keeps digits and one decimal point. Accepts a comma as the decimal mark. */
export const cleanNumber = (raw: string, decimals: boolean): string => {
  const s = raw.replace(',', '.').replace(decimals ? /[^\d.]/g : /\D/g, '');
  const [whole, ...rest] = s.split('.');
  return decimals && rest.length ? `${whole.slice(0, 4)}.${rest.join('').slice(0, 2)}` : whole.slice(0, 4);
};

export const LIMITS = {
  weightKg: [40, 250],
  heightCm: [130, 220],
  age: [18, 90],
  workSteps: [0, 50000],
  homeSteps: [0, 50000],
  shiftHours: [4, 16]
} as const;

/** Builds a valid profile from stored or imported data. Anything missing or invalid falls back to the default. */
export function sanitiseProfile(raw: unknown): UserProfile {
  const d = makeDefaultProfile();
  if (!isDict(raw)) return d;

  const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T =>
    options.includes(v as T) ? (v as T) : fallback;
  const num = (v: unknown, [lo, hi]: readonly [number, number], fallback: number): number =>
    typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : fallback;
  const flag = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);
  const kit = (v: unknown, fallback: EquipmentItem[]): EquipmentItem[] => {
    if (!Array.isArray(v)) return fallback;
    const valid = EQUIPMENT_OPTIONS.map((e) => e.id).filter((id) => v.includes(id));
    return valid.length ? valid : ['bands_bodyweight'];
  };

  const time = (v: unknown, fallback: string): string => (typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : fallback);
  const week = Array.isArray(raw.trainDays) ? [0, 1, 2, 3, 4, 5, 6].filter((n) => (raw.trainDays as unknown[]).includes(n)) : d.trainDays;
  return {
    name: typeof raw.name === 'string' ? raw.name.slice(0, 40) : '',
    planType: oneOf(raw.planType, ['away', 'home'] as const, d.planType),
    trainDays: week.length >= 2 && week.length <= 6 ? week : d.trainDays,
    wakeTime: time(raw.wakeTime, d.wakeTime),
    trainTime: time(raw.trainTime, d.trainTime),
    // Older plans only had this on (two a week) or off.
    kbPerWeek: Math.round(num(raw.kbPerWeek, [0, 6], raw.kbCircuits === false ? 0 : d.kbPerWeek)),
    cateringMode: oneOf(raw.cateringMode, ['self_catered', 'employer_catered'] as const, d.cateringMode),
    weightKg: num(raw.weightKg, LIMITS.weightKg, d.weightKg),
    heightCm: num(raw.heightCm, LIMITS.heightCm, d.heightCm),
    age: num(raw.age, LIMITS.age, d.age),
    sex: oneOf(raw.sex, ['male', 'female'] as const, d.sex),
    goal: oneOf(raw.goal, ['recomp', 'fat_loss', 'lean_bulk'] as const, d.goal),
    rotation: oneOf(raw.rotation, ROTATION_KEYS, d.rotation),
    workSteps: num(raw.workSteps, LIMITS.workSteps, d.workSteps),
    homeSteps: num(raw.homeSteps, LIMITS.homeSteps, d.homeSteps),
    workEquipment: kit(raw.workEquipment, d.workEquipment),
    homeEquipment: kit(raw.homeEquipment, d.homeEquipment),
    jointFriendly: flag(raw.jointFriendly, d.jointFriendly),
    startDate: isIsoDate(raw.startDate) ? raw.startDate : d.startDate,
    firstShift: isIsoDate(raw.firstShift) ? raw.firstShift : d.firstShift,
    leaveTraining: flag(raw.leaveTraining, d.leaveTraining),
    shiftStart: time(raw.shiftStart, d.shiftStart),
    shiftHours: num(raw.shiftHours, LIMITS.shiftHours, d.shiftHours),
    swaps: words(raw.swaps, 60),
    travelOut: oneOf(raw.travelOut, ['none', 'before', 'first'] as const, d.travelOut),
    travelBack: oneOf(raw.travelBack, ['none', 'last', 'after'] as const, d.travelBack),
    travelSession: oneOf(raw.travelSession, ['none', 'kb', 'circuit', 'gym'] as const, d.travelSession),
    travelAt: time(raw.travelAt, d.travelAt),
    noCookFrom: time(raw.noCookFrom, d.noCookFrom),
    noCookTo: time(raw.noCookTo, d.noCookTo),
    trips: isDict(raw.trips)
      ? Object.fromEntries(
          Object.entries(raw.trips).flatMap(([iso, t]) => {
            if (!isIsoDate(iso) || !isDict(t)) return [];
            const o: Partial<Trip> = {};
            if (['none', 'kb', 'circuit', 'gym'].includes(t.session as string)) o.session = t.session as TravelSession;
            (['at', 'from', 'to'] as const).forEach((k) => { const v = time(t[k], ''); if (v) o[k] = v; });
            return Object.keys(o).length ? [[iso, o]] : [];
          })
        )
      : {},
    travelDates: isDict(raw.travelDates) ? Object.fromEntries(Object.entries(raw.travelDates).filter((x): x is [string, boolean] => isIsoDate(x[0]) && typeof x[1] === 'boolean')) : {},
    menu: oneOf(raw.menu, ['mixed', 'no_fish', 'no_red'] as const, d.menu),
    ready: flag(raw.ready, false)
  };
}

/** Text by text, for swaps and notes. */
function words(raw: unknown, most: number): Record<string, string> {
  if (!isDict(raw)) return {};
  return Object.fromEntries(Object.entries(raw).flatMap(([k, v]) => (typeof v === 'string' && v.trim() ? [[k.slice(0, 120), v.slice(0, most)]] : [])));
}

export function sanitiseTrack(raw: unknown): Track {
  const t = noTrack();
  if (!isDict(raw)) return t;
  const n = (v: unknown, lo: number, hi: number): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
  if (Array.isArray(raw.body)) {
    raw.body.forEach((b: unknown) => {
      if (!isDict(b) || !isIsoDate(b.iso)) return;
      const e: BodyEntry = { iso: b.iso };
      MEASURES.forEach((k) => {
        const v = k === 'weight' ? n(b[k], ...LIMITS.weightKg) : n(b[k], 10, 250);
        if (v !== null) e[k] = v;
      });
      if (Object.keys(e).length > 1) t.body.push(e);
    });
    t.body.sort((a, b) => a.iso.localeCompare(b.iso));
  }
  if (isDict(raw.goals)) Object.entries(raw.goals).forEach(([k, v]) => { const g = n(v, 1, 1000); if (g !== null) t.goals[k.slice(0, 120)] = g; });
  t.notes = words(raw.notes, 300);
  if (Array.isArray(raw.routines))
    raw.routines.slice(0, 50).forEach((r: unknown) => {
      if (!isDict(r) || typeof r.id !== 'string' || !/^[a-z0-9]{1,24}$/.test(r.id) || typeof r.name !== 'string' || !Array.isArray(r.moves)) return;
      const moves = r.moves.flatMap((m: unknown): RoutineMove[] =>
        isDict(m) && typeof m.name === 'string' && exercise(m.name) ? [{ name: m.name, sets: Math.round(n(m.sets, 1, 10) ?? 3), reps: Math.round(n(m.reps, 1, 300) ?? 10), rest: Math.round(n(m.rest, 0, 600) ?? 90) }] : []
      );
      t.routines.push({ id: r.id, name: r.name.slice(0, 40), moves: moves.slice(0, 20) });
    });
  if (isDict(raw.food))
    Object.entries(raw.food).forEach(([iso, list]) => {
      if (!isIsoDate(iso) || !Array.isArray(list)) return;
      const day = list.slice(0, 60).flatMap((f: unknown): FoodEntry[] =>
        isDict(f) && typeof f.name === 'string' ? [{ name: f.name.slice(0, 60), kcal: n(f.kcal, 0, 5000) ?? 0, protein: n(f.protein, 0, 500) ?? 0, carbs: n(f.carbs, 0, 1000) ?? 0, fat: n(f.fat, 0, 500) ?? 0 }] : []
      );
      if (day.length) t.food[iso] = day;
    });
  if (isDict(raw.eaten)) Object.entries(raw.eaten).forEach(([iso, list]) => { if (isIsoDate(iso) && Array.isArray(list)) t.eaten[iso] = list.filter((x): x is string => typeof x === 'string').slice(0, 10); });
  if (isDict(raw.steps)) Object.entries(raw.steps).forEach(([iso, v]) => { const x = n(v, 1, 150000); if (isIsoDate(iso) && x !== null) t.steps[iso] = Math.round(x); });
  if (Array.isArray(raw.outings))
    raw.outings.forEach((o: unknown) => {
      if (!isDict(o) || !isIsoDate(o.iso)) return;
      const km = n(o.km, 0.1, 500);
      const mins = n(o.mins, 1, 2880);
      if (km !== null && mins !== null) t.outings.push({ iso: o.iso, kind: o.kind === 'run' || o.kind === 'ride' ? o.kind : 'walk', km, mins });
    });
  if (isDict(raw.medals)) Object.entries(raw.medals).forEach(([k, v]) => { if (isIsoDate(v)) t.medals[k.slice(0, 40)] = v; });
  return t;
}

export function sanitiseWorkouts(raw: unknown): WorkoutLogs {
  const out: WorkoutLogs = {};
  if (!isDict(raw)) return out;
  Object.entries(raw).forEach(([iso, sessions]) => {
    if (!isIsoDate(iso) || !isDict(sessions)) return;
    const own = Object.keys(sessions).filter((k): k is OwnKey => /^own_[a-z0-9]{1,24}$/.test(k));
    [...SESSION_ORDER, 'full_body' as const, KB_LOG, ...own].forEach((id) => {
      const log = sessions[id];
      if (!isDict(log)) return;
      const sets: Record<string, SetEntry[]> = {};
      if (isDict(log.sets)) {
        Object.entries(log.sets).forEach(([name, list]) => {
          if (!Array.isArray(list)) return;
          sets[name.slice(0, 120)] = emptySets().map((_, i) => {
            const s: unknown = list[i];
            return isDict(s)
              ? { kg: cleanNumber(String(s.kg ?? ''), true), reps: cleanNumber(String(s.reps ?? ''), false) }
              : { kg: '', reps: '' };
          });
        });
      }
      const kept: SessionLog = { done: log.done === true, sets };
      if (typeof log.name === 'string') kept.name = log.name.slice(0, 40);
      if (typeof log.mins === 'number' && log.mins > 0 && log.mins < 600) kept.mins = Math.round(log.mins);
      if (isDict(log.swaps)) kept.swaps = words(log.swaps, 60);
      if (isDict(log.extra)) kept.extra = Object.fromEntries(Object.entries(log.extra).filter((x): x is [string, number] => typeof x[1] === 'number' && x[1] > 0 && x[1] <= 10));
      out[iso] = { ...out[iso], [id]: kept };
    });
  });
  return out;
}

export function sanitiseGalley(raw: unknown): GalleyLogs {
  const out: GalleyLogs = {};
  if (!isDict(raw)) return out;
  Object.entries(raw).forEach(([iso, foods]) => {
    if (!isIsoDate(iso) || !isDict(foods)) return;
    const day: Record<string, number> = {};
    GALLEY_FOOD_DATABASE.forEach(({ id }) => {
      const n = foods[id];
      if (typeof n === 'number' && n > 0 && n < 100) day[id] = Math.round(n);
    });
    out[iso] = day;
  });
  return out;
}

export function sanitisePhotos(raw: unknown): Photos {
  if (!isDict(raw)) return noPhotos();
  const one = (v: unknown): ProgressPhoto | null =>
    isDict(v) && typeof v.src === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v.src) && isIsoDate(v.iso) ? { src: v.src, iso: v.iso } : null;
  return {
    start: one(raw.start),
    finish: one(raw.finish),
    past: Array.isArray(raw.past) ? raw.past.map(one).filter((x): x is ProgressPhoto => x !== null) : [],
    skipStart: raw.skipStart === true,
    skipFinish: raw.skipFinish === true
  };
}

const KEYS = {
  profile: 'awaygains_profile_v1',
  workouts: 'awaygains_workouts_v1',
  galley: 'awaygains_galley_v1',
  photos: 'awaygains_photos_v1',
  track: 'awaygains_track_v1'
} as const;

const read = (key: string): unknown => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const loadData = (): AppData => ({
  profile: sanitiseProfile(read(KEYS.profile)),
  workouts: sanitiseWorkouts(read(KEYS.workouts)),
  galley: sanitiseGalley(read(KEYS.galley)),
  photos: sanitisePhotos(read(KEYS.photos)),
  track: sanitiseTrack(read(KEYS.track))
});

/** Returns false if the browser refused to save (private mode or storage full). */
export const saveData = (part: keyof AppData, value: AppData[keyof AppData]): boolean => {
  try {
    localStorage.setItem(KEYS[part], JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const makeBackup = (data: AppData): string =>
  JSON.stringify({ app: 'away-gains', version: 1, exportedAt: new Date().toISOString(), ...data }, null, 2);

/** Throws an Error with a message for the user if the file is not an Away Gains backup. */
export function parseBackup(text: string): AppData {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON. Choose a file exported from Away Gains.');
  }
  if (!isDict(raw) || raw.app !== 'away-gains' || !isDict(raw.profile)) {
    throw new Error('That file is not an Away Gains backup. Choose a file exported from Away Gains.');
  }
  return {
    profile: sanitiseProfile(raw.profile),
    workouts: sanitiseWorkouts(raw.workouts),
    galley: sanitiseGalley(raw.galley),
    photos: sanitisePhotos(raw.photos),
    track: sanitiseTrack(raw.track)
  };
}

/** Most recent earlier sets for a movement, for "last time" prompts. */
export function lastSets(logs: WorkoutLogs, beforeIso: string, movement: string): { iso: string; sets: SetEntry[] } | null {
  const dates = Object.keys(logs).filter((d) => d < beforeIso).sort().reverse();
  for (const iso of dates) {
    for (const log of Object.values(logs[iso])) {
      const sets = log?.sets[movement]?.filter((s) => s.reps);
      if (sets && sets.length) return { iso, sets };
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Booklet imposition                                                  */
/* ------------------------------------------------------------------ */

export interface SheetSide {
  sheet: number;
  side: 'front' | 'back';
  left: number;
  right: number;
}

/**
 * Saddle-stitch order for a page count divisible by 4. Page numbers start at 1.
 * Sheet 1 front is [last | first]; printed double-sided, flipped on the short edge.
 */
export function impose(pageCount: number): SheetSide[] {
  if (pageCount % 4 !== 0) throw new Error('Booklet page count must be a multiple of 4');
  const sides: SheetSide[] = [];
  for (let s = 0; s < pageCount / 4; s++) {
    sides.push({ sheet: s + 1, side: 'front', left: pageCount - 2 * s, right: 2 * s + 1 });
    sides.push({ sheet: s + 1, side: 'back', left: 2 * s + 2, right: pageCount - 2 * s - 1 });
  }
  return sides;
}
