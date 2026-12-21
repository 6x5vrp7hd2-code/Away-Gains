import { GALLEY_FOOD_DATABASE, WORKOUT_TEMPLATES } from '../data/equipmentMap';
import type { EquipmentItem, SessionId, WorkoutTemplate } from '../data/equipmentMap';
import { FOODS, MENUS } from '../data/menus';
import type { Aisle, FoodId, MealSlot, MenuId, Scale } from '../data/menus';

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

export type RotationType = '11/3' | '10/4' | '17/4' | '3/1' | '14/14' | '21/7';
export type GoalType = 'recomp' | 'fat_loss' | 'lean_bulk';
export type CateringMode = 'self_catered' | 'employer_catered';
export type MenuChoice = 'rotate' | 'A' | 'B' | 'C';

export interface UserProfile {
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
  /** Always a Monday, as YYYY-MM-DD. */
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
}

export const EQUIPMENT_OPTIONS: { id: EquipmentItem; label: string }[] = [
  { id: 'barbell_rack', label: 'Barbells and squat rack' },
  { id: 'dumbbells', label: 'Dumbbells and bench' },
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

export const makeDefaultProfile = (): UserProfile => ({
  cateringMode: 'self_catered',
  weightKg: 90,
  heightCm: 183,
  age: 33,
  sex: 'male',
  goal: 'recomp',
  rotation: '11/3',
  workSteps: 10000,
  homeSteps: 5500,
  workEquipment: ['barbell_rack', 'dumbbells', 'cables', 'leg_machines', 'upper_machines'],
  homeEquipment: ['dumbbells', 'pullup_dip', 'bands_bodyweight'],
  jointFriendly: true,
  startDate: thisMonday(),
  firstShift: thisMonday(),
  leaveTraining: true,
  shiftStart: '07:00',
  shiftHours: 10,
  menu: 'rotate',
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

/** Share of days in the shift or leave block that have a lifting session. */
export function trainingShare(p: Pick<UserProfile, 'rotation' | 'leaveTraining'>, block: 'shift' | 'leave'): number {
  const { on, off } = ROTATIONS[p.rotation];
  const [from, length] = block === 'shift' ? [0, on] : [on, off];
  let sessions = 0;
  for (let i = 0; i < length; i++) if (trainsOn(from + i, on, off, p.leaveTraining)) sessions++;
  return sessions / length;
}

/**
 * Daily energy = resting (Mifflin-St Jeor) x 1.25 + steps + lifting, then a deficit or surplus.
 * Steps cost 0.00048 kcal per kg each. A one-hour lifting session costs 2.5 kcal per kg above rest,
 * averaged over the block so the target is the same every shift day.
 * The deficit never exceeds 20% of daily energy (25% for faster fat loss).
 */
export function calcTargets(p: UserProfile): Targets {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const energy = (steps: number, block: 'shift' | 'leave') =>
    bmr * 1.25 + steps * 0.00048 * p.weightKg + 2.5 * p.weightKg * trainingShare(p, block);
  const applyGoal = (tdee: number, surplus: number): number => {
    if (p.goal === 'lean_bulk') return tdee + surplus;
    return p.goal === 'fat_loss' ? tdee - Math.min(580, tdee * 0.25) : tdee - Math.min(400, tdee * 0.2);
  };

  const minKcal = p.sex === 'male' ? 1500 : 1200;
  const rawWork = Math.round(applyGoal(energy(p.workSteps, 'shift'), 250));
  const rawHome = Math.round(applyGoal(energy(p.homeSteps, 'leave'), 200));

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
    extraSteps: p.workSteps < 7500 ? Math.max(2500, 8500 - p.workSteps) : 0
  };
}

/* ------------------------------------------------------------------ */
/* 70-day schedule                                                     */
/* ------------------------------------------------------------------ */

export const SESSION_CODE: Record<SessionId, string> = {
  lower_a: 'LA',
  upper_a: 'UA',
  lower_b: 'LB',
  upper_b: 'UB'
};
export const SESSION_SHORT: Record<SessionId, string> = {
  lower_a: 'Lower body A',
  upper_a: 'Upper body A',
  lower_b: 'Lower body B',
  upper_b: 'Upper body B'
};
const SESSION_ORDER: SessionId[] = ['lower_a', 'upper_a', 'lower_b', 'upper_b'];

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
}

/**
 * On shift: 2 days on, 1 day off. A lifting day that lands on the last shift becomes a 45-minute express session.
 * On leave: blocks under 7 days are full recovery. Longer blocks keep the first two days and
 * the last day clear, with 2-on-1-off home sessions between them.
 * Sessions carry on in order (LA, UA, LB, UB) across the whole 70 days.
 */
const trainsOn = (pos: number, on: number, off: number, leaveTraining: boolean): boolean => {
  if (pos < on) return pos % 3 !== 2;
  const leavePos = pos - on;
  return leaveTraining && off >= 7 && leavePos >= 2 && leavePos < off - 1 && (leavePos - 2) % 3 !== 2;
};

export function buildSchedule(
  p: Pick<UserProfile, 'rotation' | 'startDate' | 'firstShift' | 'leaveTraining'>
): DayPlan[] {
  const { on, off } = ROTATIONS[p.rotation];
  const cycle = on + off;
  const days: DayPlan[] = [];
  let count = 0;

  for (let i = 0; i < 70; i++) {
    const iso = addDays(p.startDate, i);
    const pos = (((daysBetween(p.firstShift, iso) % cycle) + cycle) % cycle);
    const onShift = pos < on;
    const leavePos = pos - on;
    const trains = trainsOn(pos, on, off, p.leaveTraining);
    days.push({
      day: i + 1,
      week: Math.floor(i / 7) + 1,
      iso,
      weekday: WEEKDAYS[weekdayIndex(iso)],
      type: onShift ? 'shift' : 'leave',
      blockDay: onShift ? pos + 1 : leavePos + 1,
      session: trains ? SESSION_ORDER[count % 4] : null,
      express: trains && onShift && pos === on - 1,
      gym: onShift ? 'work' : 'home'
    });
    if (trains) count++;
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
}

export const templateFor = (id: SessionId): WorkoutTemplate => {
  const found = WORKOUT_TEMPLATES.find((t) => t.id === id);
  if (!found) throw new Error(`Unknown session ${id}`);
  return found;
};

/** One entry per movement. Paired slots such as "Press + Curls" become two, so each gets its own log. */
export function movementsFor(id: SessionId, equipment: EquipmentItem[], jointFriendly: boolean): Movement[] {
  return templateFor(id).exercises.flatMap((ex) =>
    ex
      .pickExercise(equipment, jointFriendly)
      .split(' + ')
      .map((part, i) => {
        // Dead bugs share a slot with calf raises but are counted per side.
        const setsReps = /Dead Bug/.test(part) ? '3 × 10/side' : ex.setsReps;
        const bracket = part.match(/\(([^)]+)\)/);
        return {
          name: part.replace(/\s*\([^)]+\)/, '').trim(),
          detail: bracket ? bracket[1] : '',
          muscleGroup: ex.muscleGroup,
          setsReps,
          sets: parseInt(setsReps, 10) || 3,
          rest: ex.rest,
          cue: i === 0 ? ex.leaveTopUpNote : ''
        };
      })
  );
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
  items: { food: FoodId; amount: number }[];
  macros: Macros;
}
export interface ScaledMenu {
  id: MenuId;
  name: string;
  meals: ScaledMeal[];
  total: Macros;
}

/**
 * Resizes a menu to the person's targets. Protein foods share one multiplier and starchy foods another;
 * the two are solved together so the day's food adds up to the protein and calorie targets.
 * Countable foods (eggs, slices) are rounded first, then weighed foods are solved around them.
 */
export function scaleMenu(id: MenuId, target: Macros): ScaledMenu {
  const solve = (amountOf: (food: FoodId, amount: number, scale: Scale) => [number, Scale]) => {
    const base = { p: ZERO, c: ZERO, x: ZERO };
    MENUS[id].meals.forEach((meal) =>
      meal.items.forEach(([food, amount, scale]) => {
        const [qty, group] = amountOf(food, amount, scale);
        base[group] = addMacros(base[group], foodMacros(food, qty));
      })
    );
    const needP = target.protein - base.x.protein;
    const needK = target.kcal - base.x.kcal;
    const det = base.p.protein * base.c.kcal - base.c.protein * base.p.kcal;
    const kp = clamp((needP * base.c.kcal - base.c.protein * needK) / det, 0.3, 3);
    const kc = clamp((needK - kp * base.p.kcal) / base.c.kcal, 0.15, 3.5);
    return { p: kp, c: kc, x: 1 };
  };

  const first = solve((_food, amount, scale) => [amount, scale]);
  const whole = (amount: number, scale: Scale) => Math.max(1, Math.round(amount * first[scale]));
  const second = solve((food, amount, scale) =>
    FOODS[food].unit === 'each' ? [whole(amount, scale), 'x'] : [amount, scale]
  );

  const meals = MENUS[id].meals.map((meal): ScaledMeal => {
    const items = meal.items.map(([food, amount, scale]) => {
      const unit = FOODS[food].unit;
      if (unit === 'each') return { food, amount: whole(amount, scale) };
      const step = unit === 'ml' ? 10 : 5;
      return { food, amount: Math.max(step, Math.round((amount * second[scale]) / step) * step) };
    });
    return { slot: meal.slot, items, macros: items.reduce((sum, i) => addMacros(sum, foodMacros(i.food, i.amount)), ZERO) };
  });

  return {
    id,
    name: MENUS[id].name,
    meals,
    total: roundMacros(meals.reduce((sum, m) => addMacros(sum, m.macros), ZERO))
  };
}

const MENU_CYCLE: ('A' | 'B' | 'C')[] = ['A', 'B', 'C'];
/** One menu per week so it can be batch-cooked. */
export const menuForWeek = (choice: MenuChoice, week: number): 'A' | 'B' | 'C' =>
  choice === 'rotate' ? MENU_CYCLE[(week - 1) % 3] : choice;

export function menuForDay(p: UserProfile, t: Targets, day: DayPlan): ScaledMenu {
  return day.type === 'leave' ? scaleMenu('leave', t.home) : scaleMenu(menuForWeek(p.menu, day.week), t.work);
}

export interface DayTimes {
  Breakfast: string;
  Lunch: string;
  Snack: string;
  Dinner: string;
  Evening: string;
  gym: string;
}

export function dayTimes(p: UserProfile, day: Pick<DayPlan, 'type' | 'express'>): DayTimes {
  if (day.type === 'leave') {
    return { Breakfast: '08:30', Lunch: '13:00', Snack: '16:00', Dinner: '18:30', Evening: '21:00', gym: '10:30' };
  }
  const start = toMinutes(p.shiftStart);
  const end = start + p.shiftHours * 60;
  return {
    Breakfast: toClock(start - (day.express ? 30 : 60)),
    Lunch: toClock(start + p.shiftHours * 30),
    Snack: toClock(end - 30),
    gym: toClock(day.express ? start - 90 : end + 30),
    Dinner: toClock(end + (day.express ? 60 : 120)),
    Evening: toClock(end + 210)
  };
}

export interface ShoppingLine {
  food: FoodId;
  name: string;
  amount: string;
  aisle: Aisle;
}

/** Adds up every self-catered day in the week and converts cooked weights to raw. */
export function shoppingList(p: UserProfile, t: Targets, week: DayPlan[]): ShoppingLine[] {
  const totals = new Map<FoodId, number>();
  week
    .filter((d) => d.type === 'leave' || p.cateringMode === 'self_catered')
    .forEach((d) =>
      menuForDay(p, t, d).meals.forEach((m) =>
        m.items.forEach((i) =>
          totals.set(i.food, (totals.get(i.food) ?? 0) + i.amount * (FOODS[i.food].buyFactor ?? 1))
        )
      )
    );

  return [...totals.entries()].map(([food, qty]) => {
    const f = FOODS[food];
    let amount: string;
    if (f.unit === 'each') amount = String(Math.ceil(qty));
    else if (qty >= 1000) amount = `${(Math.ceil(qty / 50) / 20).toFixed(2).replace(/\.?0+$/, '')} ${f.unit === 'g' ? 'kg' : 'l'}`;
    else amount = `${Math.ceil(qty / 10) * 10} ${f.unit}`;
    return { food, name: f.buy, amount, aisle: f.aisle };
  });
}

/** Share of the day's protein to aim for at each employer-catered meal. */
export const GALLEY_PLATE: { slot: MealSlot; share: number; text: string }[] = [
  { slot: 'Breakfast', share: 0.22, text: 'Eggs or yogurt, plus porridge or toast, plus fruit' },
  { slot: 'Lunch', share: 0.26, text: 'Palm-and-a-half of lean meat or fish, one scoop rice or potato, half a plate of veg' },
  { slot: 'Snack', share: 0.12, text: 'Whey shake or yogurt, plus a banana' },
  { slot: 'Dinner', share: 0.26, text: 'Grilled or roast protein, one scoop of carbs, half a plate of veg, sauce on the side' },
  { slot: 'Evening', share: 0.14, text: 'Greek yogurt, or whey in water' }
];

/* ------------------------------------------------------------------ */
/* Logs, storage and backup                                            */
/* ------------------------------------------------------------------ */

export interface SetEntry {
  kg: string;
  reps: string;
}
export interface SessionLog {
  done: boolean;
  /** Keyed by movement name. Always four sets. */
  sets: Record<string, SetEntry[]>;
}
/** Date, then session. */
export type WorkoutLogs = Record<string, Partial<Record<SessionId, SessionLog>>>;
/** Date, then galley food id, then portions. */
export type GalleyLogs = Record<string, Record<string, number>>;

export interface AppData {
  profile: UserProfile;
  workouts: WorkoutLogs;
  galley: GalleyLogs;
}

export const emptySets = (): SetEntry[] => Array.from({ length: 4 }, () => ({ kg: '', reps: '' }));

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

  return {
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
    startDate: isIsoDate(raw.startDate) ? mondayOf(raw.startDate) : d.startDate,
    firstShift: isIsoDate(raw.firstShift) ? raw.firstShift : d.firstShift,
    leaveTraining: flag(raw.leaveTraining, d.leaveTraining),
    shiftStart:
      typeof raw.shiftStart === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(raw.shiftStart) ? raw.shiftStart : d.shiftStart,
    shiftHours: num(raw.shiftHours, LIMITS.shiftHours, d.shiftHours),
    menu: oneOf(raw.menu, ['rotate', 'A', 'B', 'C'] as const, d.menu),
    ready: flag(raw.ready, false)
  };
}

export function sanitiseWorkouts(raw: unknown): WorkoutLogs {
  const out: WorkoutLogs = {};
  if (!isDict(raw)) return out;
  Object.entries(raw).forEach(([iso, sessions]) => {
    if (!isIsoDate(iso) || !isDict(sessions)) return;
    SESSION_ORDER.forEach((id) => {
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
      out[iso] = { ...out[iso], [id]: { done: log.done === true, sets } };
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

const KEYS = {
  profile: 'awaygains_profile_v1',
  workouts: 'awaygains_workouts_v1',
  galley: 'awaygains_galley_v1'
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
  galley: sanitiseGalley(read(KEYS.galley))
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
    galley: sanitiseGalley(raw.galley)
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
