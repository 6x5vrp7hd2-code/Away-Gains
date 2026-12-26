/** Every exercise in the app with its equipment, muscles and usual sets, for searching, swapping and counting. */
import { WORKOUT_TEMPLATES } from '../data/equipmentMap';
import type { EquipmentItem } from '../data/equipmentMap';
import { MOVES, moveFor } from './moves';
import type { Muscle } from './rig';

export const GROUPS = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Forearms', 'Core', 'Lower back', 'Glutes', 'Quads', 'Hamstrings', 'Calves'] as const;
export type Group = (typeof GROUPS)[number];
export const GROUP_OF: Record<Muscle, Group> = {
  chest: 'Chest', lats: 'Back', traps: 'Back', delts: 'Shoulders', reardelts: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms',
  abs: 'Core', obliques: 'Core', lowback: 'Lower back', glutes: 'Glutes', quads: 'Quads', hams: 'Hamstrings', calves: 'Calves'
};

export type Need = Exclude<EquipmentItem, 'bands_bodyweight'> | 'band' | 'none';
export const NEED_TEXT: Record<Need, string> = {
  barbell_rack: 'Barbell', dumbbells: 'Dumbbells', kettlebells: 'Kettlebell', cables: 'Cables', leg_machines: 'Machine', upper_machines: 'Machine', pullup_dip: 'Pull-up or dip bar', band: 'Band', none: 'Bodyweight'
};

export interface Exercise {
  name: string;
  need: Need;
  /** Muscle groups it works, hardest-working first. */
  groups: Group[];
  setsReps: string;
  rest: string;
  cue: string;
}

const plain = (s: string) => s.replace(/\s*\([^)]+\)/, '').trim();
const WARM_UPS = ['Hip Hinge', 'Hip Circles', 'Arm Swings', 'Upper-Back Rotation', 'Inchworm'];
const BELLS = ['Turkish Get-Up', 'Staggered-Stance Row', 'Dead Bug Pullover', 'Around-the-Body Pass'];
const CARRIES = /Carry/;

const known = (() => {
  const kit: EquipmentItem[] = ['barbell_rack', 'dumbbells', 'kettlebells', 'cables', 'leg_machines', 'upper_machines', 'pullup_dip'];
  const out: Record<string, { need?: Need; setsReps: string; rest: string; cue: string }> = {};
  WORKOUT_TEMPLATES.flatMap((t) => [...t.exercises, ...[1, 2, 3, 4, 5].map((r) => t.main(r))]).forEach((e) => {
    const base = plain(e.pickExercise([], true));
    const info = { setsReps: e.setsReps, rest: e.rest, cue: e.leaveTopUpNote };
    if (base) out[base] ??= info;
    kit.forEach((k) => {
      const n = plain(e.pickExercise([k], true));
      if (n && n !== base) out[n] ??= { ...info, need: k as Need };
    });
  });
  return out;
})();

export const LIBRARY: Exercise[] = Object.keys(MOVES)
  .filter((n) => !WARM_UPS.includes(n))
  .map((name): Exercise => {
    const k = known[name];
    const need: Need = k?.need ?? (/^Band|Band /.test(name) ? 'band' : /Kettlebell/.test(name) || BELLS.includes(name) ? 'kettlebells' : 'none');
    return {
      name,
      need,
      groups: [...new Set(MOVES[name].m.map((m) => GROUP_OF[m]))],
      setsReps: k && !/max/.test(k.setsReps) && k.setsReps !== '10 × 10' ? k.setsReps : CARRIES.test(name) ? '3 × 40 sec' : '3 × 8–12',
      rest: k?.rest ?? '90 sec',
      cue: k?.cue ?? ''
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

const byName = new Map(LIBRARY.map((x) => [x.name, x]));
export const exercise = (name: string): Exercise | null =>
  byName.get(name) ?? (moveFor(name) ? byName.get(LIBRARY.find((x) => MOVES[x.name] === moveFor(name))?.name ?? '') ?? null : null);

export const canDo = (x: Exercise, kit: EquipmentItem[]): boolean => (x.need === 'none' ? true : x.need === 'band' ? kit.includes('bands_bodyweight') : kit.includes(x.need));
export const isTimed = (setsReps: string): boolean => /sec/.test(setsReps);

/** Best swaps first: same main muscle, then the closest overlap, with the same kit last to break ties. */
export function swapsFor(name: string, kit: EquipmentItem[], taken: string[]): Exercise[] {
  const me = exercise(name);
  if (!me) return [];
  const kind = me.name.match(/Squat|Lunge|Deadlift|Press|Fly|Push-Up|Dips|Curl|Raise|Row|Pulldown|Pull-Up|Chin-Up|Extension|Plank|Crunch|Twist|Carry|Bridge|Thrust|Swing/g) ?? [];
  const kin = (n: string) => kind.filter((k) => n.includes(k)).length;
  const score = (x: Exercise) => (x.groups[0] === me.groups[0] ? 10 : 0) + x.groups.filter((g) => me.groups.includes(g)).length * 2 - Math.abs(x.groups.length - me.groups.length) + (x.need === me.need ? 1.5 : 0) + (me.need !== 'none' && x.need !== 'none' && x.need !== 'band' ? 1 : 0) + kin(x.name) * 1.2;
  return LIBRARY.filter((x) => x.name !== me.name && !taken.includes(x.name) && canDo(x, kit) && x.groups.includes(me.groups[0])).sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
}
