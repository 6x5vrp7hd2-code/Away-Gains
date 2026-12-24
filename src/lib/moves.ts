/**
 * Animated movement demos, drawn as a simple mannequin in SVG.
 * Each move is a loop of key poses. Angles are in degrees, measured from straight down,
 * positive = towards the front (side view) or towards the right of the screen (front view).
 * The torso angle `t` is the lean from upright. Hands can instead be placed with a target
 * point (x, y) measured from the middle of the shoulders, and the elbow is worked out.
 */
export type Bell = 'n' | 'f' | 'both' | 'two' | 'none';
export interface Pose {
  t?: number;
  hn?: number; kn?: number; hf?: number; kf?: number;
  an?: number; en?: number; af?: number; ef?: number;
  tn?: [number, number]; tf?: [number, number];
}
export interface Move {
  view: 'side' | 'front';
  bell: Bell;
  anchor: 'fn' | 'ff' | 'feet' | 'pelvis';
  /** Milliseconds from each pose to the next. */
  ms: number;
  /** Where the anchor sits across the frame (default: centre). */
  x?: number;
  poses: Pose[];
}

const L = { torso: 50, thigh: 44, shin: 42, ua: 29, fa: 27, foot: 13, head: 9 };
const BASE: Required<Omit<Pose, 'tn' | 'tf'>> = { t: 0, hn: 0, kn: 0, hf: 0, kf: 0, an: 0, en: 0, af: 0, ef: 0 };

// ---------------------------------------------------------------- poses
const hingeLow: Pose = { t: 62, hn: 24, kn: -12, hf: 24, kf: -12, an: -25, en: -30, af: -25, ef: -30 };
const swingTop: Pose = { t: -4, an: 92, en: 92, af: 92, ef: 92 };
const rackN: Pose = { an: 18, en: 160, af: 4, ef: 4 };
const overN: Pose = { an: 178, en: 180, af: 4, ef: 4 };
const goblet = { an: 22, en: 152, af: 22, ef: 152 };
const squatLow: Pose = { t: 22, hn: 96, kn: -26, hf: 96, kf: -26, ...goblet };
const plank: Pose = { t: 80, hn: -80, kn: -80, hf: -80, kf: -80, an: 4, en: 4, af: 4, ef: 4 };
const lying: Pose = { t: -90, hn: 140, kn: 18, hf: 140, kf: 18 };

export const MOVES: Record<string, Move> = {
  'Two-Hand Kettlebell Swing': { view: 'side', bell: 'both', anchor: 'fn', ms: 750, poses: [hingeLow, swingTop] },
  'Single-Arm Kettlebell Swing': { view: 'side', bell: 'n', anchor: 'fn', ms: 750, poses: [{ ...hingeLow, af: 10, ef: 10 }, { ...swingTop, af: 10, ef: 10 }] },
  'Kettlebell Clean': {
    view: 'side', bell: 'n', anchor: 'fn', ms: 700,
    poses: [{ ...hingeLow, af: 10, ef: 10 }, { t: 4, an: 40, en: 75, af: 6, ef: 6 }, rackN, rackN]
  },
  'Kettlebell Sumo Deadlift High Pull': {
    view: 'side', bell: 'both', anchor: 'fn', ms: 800,
    poses: [{ t: 40, hn: 70, kn: -14, hf: 70, kf: -14, an: 2, en: 2, af: 2, ef: 2 }, { t: -2, an: 108, en: 250, af: 108, ef: 250 }]
  },
  'Kettlebell Single-Leg Romanian Deadlift': {
    view: 'side', bell: 'n', anchor: 'ff', ms: 1100,
    poses: [{ hn: -6, kn: -6, af: 4, ef: 4 }, { t: 84, hf: 8, kf: -4, hn: -80, kn: -80, an: 0, en: 0, af: 0, ef: 0 }]
  },
  'Kettlebell Goblet Squat': { view: 'side', bell: 'both', anchor: 'fn', ms: 1000, poses: [{ ...goblet }, squatLow] },
  'Kettlebell Reverse Lunge': {
    view: 'side', bell: 'both', anchor: 'ff', ms: 900,
    poses: [{ ...goblet }, { t: 4, hn: -16, kn: -78, hf: 82, kf: -6, ...goblet }]
  },
  'Kettlebell Lateral Lunge': {
    view: 'front', bell: 'both', anchor: 'feet', ms: 900,
    poses: [
      { hn: -22, kn: -22, hf: 22, kf: 22, tn: [0, 26], tf: [0, 26] },
      { t: 10, hn: -58, kn: -6, hf: 52, kf: 52, tn: [0, 26], tf: [0, 26] },
      { hn: -22, kn: -22, hf: 22, kf: 22, tn: [0, 26], tf: [0, 26] },
      { t: -10, hn: -52, kn: -52, hf: 58, kf: 6, tn: [0, 26], tf: [0, 26] }
    ]
  },
  'Kettlebell Thruster': { view: 'side', bell: 'both', anchor: 'fn', ms: 800, poses: [squatLow, { an: 176, en: 180, af: 176, ef: 180 }] },
  'Kettlebell Goblet Split Squat': {
    view: 'side', bell: 'both', anchor: 'ff', ms: 1000,
    poses: [{ hn: -22, kn: -24, hf: 18, kf: -4, ...goblet }, { t: 3, hn: -12, kn: -80, hf: 82, kf: -6, ...goblet }]
  },
  'Kettlebell Strict Press': { view: 'side', bell: 'n', anchor: 'fn', ms: 900, poses: [rackN, overN] },
  'Kettlebell Push Press': {
    view: 'side', bell: 'n', anchor: 'fn', ms: 450,
    poses: [rackN, { ...rackN, hn: 24, kn: -18, hf: 24, kf: -18 }, overN, overN, rackN]
  },
  'Kettlebell Floor Press': {
    view: 'side', bell: 'n', anchor: 'pelvis', ms: 900,
    poses: [{ ...lying, an: 0, en: 180, af: -20, ef: -85 }, { ...lying, an: 180, en: 180, af: -20, ef: -85 }]
  },
  'Push-Up on Kettlebells': {
    view: 'side', bell: 'two', anchor: 'fn', ms: 900, x: 30,
    poses: [plank, { ...plank, t: 88, an: -95, en: 12, af: -95, ef: 12 }]
  },
  'Kettlebell Clean and Press': {
    view: 'side', bell: 'n', anchor: 'fn', ms: 700,
    poses: [{ ...hingeLow, af: 10, ef: 10 }, { t: 4, an: 40, en: 75, af: 6, ef: 6 }, rackN, overN, rackN]
  },
  'Kettlebell Bent-Over Row': {
    view: 'side', bell: 'n', anchor: 'fn', ms: 800,
    poses: [{ t: 68, hn: 20, kn: -10, hf: 20, kf: -10, an: 0, en: 0, af: 40, ef: 30 }, { t: 68, hn: 20, kn: -10, hf: 20, kf: -10, an: -62, en: 8, af: 40, ef: 30 }]
  },
  'Kettlebell High Pull': { view: 'side', bell: 'n', anchor: 'fn', ms: 750, poses: [{ ...hingeLow, af: 10, ef: 10 }, { t: -2, an: 100, en: 205, af: 8, ef: 8 }] },
  'Kettlebell Renegade Row': {
    view: 'side', bell: 'two', anchor: 'fn', ms: 800, x: 30,
    poses: [plank, { ...plank, an: -80, en: 2 }, plank, { ...plank, af: -80, ef: 2 }]
  },
  'Kettlebell Gorilla Row': {
    view: 'side', bell: 'two', anchor: 'fn', ms: 800,
    poses: [
      { t: 78, hn: 42, kn: -16, hf: 42, kf: -16, an: 2, en: 2, af: 2, ef: 2 },
      { t: 78, hn: 42, kn: -16, hf: 42, kf: -16, an: -62, en: 6, af: 2, ef: 2 },
      { t: 78, hn: 42, kn: -16, hf: 42, kf: -16, an: 2, en: 2, af: 2, ef: 2 },
      { t: 78, hn: 42, kn: -16, hf: 42, kf: -16, an: 2, en: 2, af: -62, ef: 6 }
    ]
  },
  'Kettlebell Snatch': { view: 'side', bell: 'n', anchor: 'fn', ms: 750, poses: [{ ...hingeLow, af: 10, ef: 10 }, { t: 2, an: 120, en: 150, af: 8, ef: 8 }, overN, overN] },
  'Kettlebell Halo': {
    view: 'front', bell: 'both', anchor: 'feet', ms: 600,
    poses: [
      { hn: -8, kn: -8, hf: 8, kf: 8, tn: [0, 10], tf: [0, 10] },
      { hn: -8, kn: -8, hf: 8, kf: 8, tn: [-24, -22], tf: [-24, -22] },
      { hn: -8, kn: -8, hf: 8, kf: 8, tn: [0, -44], tf: [0, -44] },
      { hn: -8, kn: -8, hf: 8, kf: 8, tn: [24, -22], tf: [24, -22] }
    ]
  },
  'Kettlebell Russian Twist': {
    view: 'front', bell: 'both', anchor: 'pelvis', ms: 650,
    poses: [
      { t: -14, hn: -128, kn: -20, hf: 128, kf: 20, tn: [-30, 34], tf: [-30, 34] },
      { t: 14, hn: -128, kn: -20, hf: 128, kf: 20, tn: [30, 34], tf: [30, 34] }
    ]
  },
  'Kettlebell Farmer March': {
    view: 'side', bell: 'two', anchor: 'pelvis', ms: 500,
    poses: [{ hn: 82, kn: 2 }, {}, { hf: 82, kf: 2 }, {}]
  },
  'Kettlebell Windmill': {
    view: 'front', bell: 'n', anchor: 'feet', ms: 1200,
    poses: [{ hn: -16, kn: -16, hf: 16, kf: 16, an: 180, en: 180, af: 6, ef: 6 }, { t: 58, hn: -16, kn: -16, hf: 16, kf: 16, an: 180, en: 180, af: 2, ef: 2 }]
  },
  'Kettlebell Around the World': {
    view: 'front', bell: 'both', anchor: 'feet', ms: 550,
    poses: [
      { hn: -8, kn: -8, hf: 8, kf: 8, tn: [-30, 52], tf: [-30, 52] },
      { hn: -8, kn: -8, hf: 8, kf: 8, tn: [0, 62], tf: [0, 62] },
      { hn: -8, kn: -8, hf: 8, kf: 8, tn: [30, 52], tf: [30, 52] },
      { hn: -8, kn: -8, hf: 8, kf: 8, tn: [0, 62], tf: [0, 62] }
    ]
  },
  'Kettlebell Romanian Deadlift': {
    view: 'side', bell: 'both', anchor: 'fn', ms: 1000,
    poses: [{ an: 2, en: 2, af: 2, ef: 2 }, { t: 70, hn: 12, kn: -6, hf: 12, kf: -6, an: 0, en: 0, af: 0, ef: 0 }]
  },
  'Kettlebell Curl': { view: 'side', bell: 'n', anchor: 'fn', ms: 800, poses: [{ an: 4, en: 4, af: 4, ef: 4 }, { an: 6, en: 150, af: 4, ef: 4 }] },
  'Kettlebell Overhead Triceps Extension': {
    view: 'side', bell: 'both', anchor: 'fn', ms: 900,
    poses: [{ an: 172, en: 180, af: 172, ef: 180 }, { an: 172, en: 320, af: 172, ef: 320 }]
  },
  'Kettlebell Front Raise': { view: 'side', bell: 'both', anchor: 'fn', ms: 900, poses: [{ an: 6, en: 6, af: 6, ef: 6 }, { an: 92, en: 92, af: 92, ef: 92 }] }
};

/** Gym-workout names that use the same movement. */
const ALIAS: Record<string, string> = {
  'Kettlebell Swings': 'Two-Hand Kettlebell Swing',
  'Kettlebell Shoulder Press': 'Kettlebell Strict Press',
  'Single-Arm Kettlebell Row': 'Kettlebell Bent-Over Row',
  'Kettlebell Hammer Curl': 'Kettlebell Curl',
  "Kettlebell Farmer's Carry": 'Kettlebell Farmer March',
  'Kettlebell Bulgarian Split Squat': 'Kettlebell Goblet Split Squat'
};
export const moveFor = (name: string): Move | null => MOVES[name] ?? MOVES[ALIAS[name]] ?? null;

// ---------------------------------------------------------------- kinematics
type P = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const down = (a: number, len: number): P => [Math.sin(rad(a)) * len, Math.cos(rad(a)) * len];
const up = (a: number, len: number): P => [Math.sin(rad(a)) * len, -Math.cos(rad(a)) * len];
const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

function ik(s: P, target: P, bend: number): { e: P; h: P } {
  const dx = target[0] - s[0];
  const dy = target[1] - s[1];
  const d = Math.min(Math.hypot(dx, dy), L.ua + L.fa - 0.5);
  const base = Math.atan2(dy, dx);
  const off = Math.acos(Math.max(-1, Math.min(1, (L.ua ** 2 + d ** 2 - L.fa ** 2) / (2 * L.ua * d))));
  const a = base + bend * off;
  const e: P = [s[0] + Math.cos(a) * L.ua, s[1] + Math.sin(a) * L.ua];
  return { e, h: [s[0] + Math.cos(base) * d, s[1] + Math.sin(base) * d] };
}

export interface Frame {
  view: 'side' | 'front';
  pelvis: P; neck: P; head: P;
  hipN: P; hipF: P; shN: P; shF: P;
  kneeN: P; ankleN: P; toeN: P; kneeF: P; ankleF: P; toeF: P;
  elN: P; handN: P; elF: P; handF: P;
  bells: P[];
  ground: number;
  shadowX: number;
}

const GROUND = 186;

export function frameAt(move: Move, ms: number): Frame {
  const n = move.poses.length;
  const total = n * move.ms;
  const at = ((ms % total) + total) % total;
  const i = Math.floor(at / move.ms);
  const raw = (at - i * move.ms) / move.ms;
  const k = raw * raw * (3 - 2 * raw);
  const A = { ...BASE, ...move.poses[i] };
  const B = { ...BASE, ...move.poses[(i + 1) % n] };
  const g = (key: keyof typeof BASE) => lerp(A[key], B[key], k);
  const tgt = (a?: [number, number], b?: [number, number]): P | null => (a && b ? [lerp(a[0], b[0], k), lerp(a[1], b[1], k)] : null);

  const front = move.view === 'front';
  const t = g('t');
  const pelvis: P = [0, 0];
  const spine = up(t, L.torso);
  const neck = add(pelvis, spine);
  const head = add(neck, up(t, 8 + L.head));
  const perp: P = [Math.cos(rad(t)), Math.sin(rad(t))];
  const sw = front ? 12 : 0;
  const hw = front ? 8 : 0;
  const chest = add(pelvis, up(t, L.torso - 4));
  const shN: P = [chest[0] - perp[0] * sw, chest[1] - perp[1] * sw];
  const shF: P = [chest[0] + perp[0] * sw, chest[1] + perp[1] * sw];
  const hipN: P = [-hw, 0];
  const hipF: P = [hw, 0];

  const leg = (hip: P, h: number, kk: number, side: number) => {
    const knee = add(hip, down(h, L.thigh));
    const ankle = add(knee, down(kk, L.shin));
    const toe = add(ankle, front ? [side * 4, 2] : down(90, L.foot));
    return { knee, ankle, toe };
  };
  const ln = leg(hipN, g('hn'), g('kn'), -1);
  const lf = leg(hipF, g('hf'), g('kf'), 1);

  const arm = (sh: P, a: number, e: number, target: P | null, bend: number) => {
    if (target) {
      const r = ik(sh, add(chest, target), bend);
      return { el: r.e, hand: r.h };
    }
    const el = add(sh, down(a, L.ua));
    return { el, hand: add(el, down(e, L.fa)) };
  };
  const tn = tgt(move.poses[i].tn, move.poses[(i + 1) % n].tn);
  const tf = tgt(move.poses[i].tf, move.poses[(i + 1) % n].tf);
  const an = arm(shN, g('an'), g('en'), tn, front ? 1 : -1);
  const af = arm(shF, g('af'), g('ef'), tf, front ? -1 : -1);

  const bellAt = (el: P, hand: P): P => {
    const dx = hand[0] - el[0];
    const dy = hand[1] - el[1];
    const len = Math.hypot(dx, dy) || 1;
    return [hand[0] + (dx / len) * 9, hand[1] + (dy / len) * 9];
  };
  const bells: P[] = [];
  if (move.bell === 'n') bells.push(bellAt(an.el, an.hand));
  if (move.bell === 'f') bells.push(bellAt(af.el, af.hand));
  if (move.bell === 'two') bells.push(bellAt(an.el, an.hand), bellAt(af.el, af.hand));
  if (move.bell === 'both') {
    const mid: P = [(an.hand[0] + af.hand[0]) / 2, (an.hand[1] + af.hand[1]) / 2];
    const elm: P = [(an.el[0] + af.el[0]) / 2, (an.el[1] + af.el[1]) / 2];
    bells.push(bellAt(elm, mid));
  }

  const lowest = Math.max(
    ln.ankle[1] + 4, lf.ankle[1] + 4, ln.toe[1] + 3, lf.toe[1] + 3, ln.knee[1] + 6, lf.knee[1] + 6,
    pelvis[1] + 10, neck[1] + 10, head[1] + L.head, ...bells.map((b) => b[1] + 10)
  );
  const anchorX =
    move.anchor === 'fn' ? ln.ankle[0] : move.anchor === 'ff' ? lf.ankle[0] : move.anchor === 'feet' ? (ln.ankle[0] + lf.ankle[0]) / 2 : pelvis[0];
  const cx = move.x ?? (front ? 120 : move.anchor === 'pelvis' && t < -45 ? 140 : 112);
  const dx = cx - anchorX;
  const dy = GROUND - lowest;
  const m = (p: P): P => [p[0] + dx, p[1] + dy];
  return {
    view: move.view,
    pelvis: m(pelvis), neck: m(neck), head: m(head), hipN: m(hipN), hipF: m(hipF), shN: m(shN), shF: m(shF),
    kneeN: m(ln.knee), ankleN: m(ln.ankle), toeN: m(ln.toe), kneeF: m(lf.knee), ankleF: m(lf.ankle), toeF: m(lf.toe),
    elN: m(an.el), handN: m(an.hand), elF: m(af.el), handF: m(af.hand),
    bells: bells.map(m),
    ground: GROUND,
    shadowX: cx
  };
}
