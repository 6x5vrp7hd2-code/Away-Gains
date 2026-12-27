/**
 * Every exercise in the app as a short loop of key poses for the 3D figure in rig.ts.
 * The kettlebell swing and get-up were checked against published coaching guides. The other movements follow
 * standard technique and have not been checked by a qualified trainer yet.
 * Each pose carries the short instruction shown under the picture.
 */
import { bench, dipBars, join, post, pullBar, seat, step } from './gear';
import type { Held, Setting } from './gear';
import { mirror, shapes, solve } from './rig';
import type { Body, Cone, Foot, Hand, Muscle, Pose, V3 } from './rig';
import { gearFor } from './gear';
import type { Gear } from './gear';

export type Shot = Pose & { held?: Held[] };
export interface Move {
  /** A pose may bring its own kit, for a bell that changes hands. */
  poses: Shot[];
  /** Muscles lit in amber. */
  m: Muscle[];
  held?: Held[];
  set?: Setting;
  /** Camera: degrees round from the figure's right side towards its front. */
  cam?: number;
  pitch?: number;
  /** Pose used for the still picture. */
  still?: number;
  /** Extra steps listed under the animation. */
  steps?: string[];
}

const flip = (f: Foot, o: Partial<Foot>): Foot => ({ ...f, ...o });
const ft = (x: number, z = 0.12, o = 8, y = 0): Foot => ({ at: [x, y, z], out: o });
const S = (x: number, y: number, z = 0.02): Hand => ['s', x, y, z];
const W = (x: number, y: number, z: number): Hand => ['w', x, y, z];
const B = (x: number, y: number, z: number): Hand => ['b', x, y, z];

/* ------------------------------------------------------------------ */
/* Standing lower body                                                 */
/* ------------------------------------------------------------------ */

const squat = (hand: Pose, m: Muscle[], held: Held[], o: { lean?: number; f?: Foot; low?: [number, number]; steps?: string[]; set?: Setting } = {}): Move => ({
  m, held, still: 1, cam: 38, set: o.set, steps: o.steps,
  poses: [
    { ...hand, p: [-0.01, 0, 0], l: 3, f: o.f ?? ft(0, 0.17, 18), ms: 1000, hold: 350, c: 'Drive up through your whole foot' },
    { ...hand, p: [o.low?.[0] ?? -0.24, o.low?.[1] ?? 0.47, 0], l: o.lean ?? 30, hd: -12, f: o.f ?? ft(0, 0.17, 18), k: [0.9, 0, 0.32], ms: 1900, hold: 250, c: 'Sit down between your heels' }
  ]
});
const barBack: Pose = { p: [0, 0, 0], h: B(-0.1, -0.05, 0.36), e: [-0.55, -1, 0.1] };
const goblet: Pose = { p: [0, 0, 0], h: B(0.27, -0.17, 0.065), e: [0.1, -1, 0.35], bd: [0, -1, 0] };

const hinge = (h: Hand, m: Muscle[], held: Held[], o: { f?: Foot; deep?: number } = {}): Move => ({
  m, held, still: 1, cam: 28,
  poses: [
    { p: [0, 0, 0], l: 1, h: S(0.12, -0.6, 0.0), f: o.f ?? ft(0, 0.11, 6), ms: 1200, hold: 300, c: 'Push your hips forward to stand tall' },
    { p: [-0.26, 0.86, 0], l: o.deep ?? 66, hd: -8, h, f: o.f ?? ft(0, 0.11, 6), ms: 2100, hold: 200, c: 'Push your hips back, back flat, knees soft' }
  ]
});

const lunge = (hand: Pose, held: Held[], m: Muscle[] = ['quads', 'glutes'], z = 0.11): Move => ({
  m, held, still: 1, cam: 40,
  poses: [
    { ...hand, p: [0, 0, 0], l: 2, fR: ft(0, z, 4), fL: ft(0, z, 4), ms: 1100, hold: 250, c: 'Drive through the front heel to stand' },
    { ...hand, p: [-0.26, 0.61, 0], l: 6, fR: ft(0, z, 4), fL: flip(ft(-0.86, z, 0), { heel: 58 }), kL: [0.8, -1, 0], ms: 1500, hold: 200, c: 'Step back and lower the back knee' }
  ]
});
const split = (hand: Pose, held: Held[]): Move => ({
  m: ['quads', 'glutes'], held, still: 1, cam: 40,
  poses: [
    { ...hand, p: [-0.32, 0.79, 0], l: 4, fR: ft(0, 0.12, 4), fL: flip(ft(-0.84, 0.12, 0), { heel: 40 }), kL: [1, -0.3, 0], ms: 1100, hold: 200, c: 'Push up through the front heel' },
    { ...hand, p: [-0.27, 0.61, 0], l: 6, fR: ft(0, 0.12, 4), fL: flip(ft(-0.84, 0.12, 0), { heel: 60 }), kL: [0.8, -1, 0], ms: 1700, hold: 200, c: 'Drop straight down, back knee to just above the floor' }
  ]
});
const bulgarian = (hand: Pose, held: Held[]): Move => {
  const rear: Foot = { at: [-0.86, 0.49, 0.1], heel: 150, free: true, out: 0 };
  return {
    m: ['quads', 'glutes'], held, still: 1, cam: 40, set: { boxes: [{ c: [-0.98, 0.405, -0.1], h: [0.16, 0.035, 0.3], rot: 0, tone: 3 }], rods: [{ a: [-0.98, 0, 0.1], b: [-0.98, 0.37, 0.1], r: 0.024, tone: 0 }, { a: [-0.98, 0, -0.3], b: [-0.98, 0.37, -0.3], r: 0.024, tone: 0 }] },
    poses: [
      { ...hand, p: [-0.12, 0.88, 0], l: 8, fR: ft(0, 0.1, 4), fL: rear, kL: [0.7, -1, 0], ms: 1200, hold: 200, c: 'Drive up through the front foot' },
      { ...hand, p: [-0.24, 0.56, 0], l: 16, fR: ft(0, 0.1, 4), fL: rear, kL: [0.7, -1, 0], ms: 1800, hold: 200, c: 'Back foot on the bench, drop straight down' }
    ]
  };
};
const hang: Pose = { p: [0, 0, 0], h: S(0.02, -0.61, 0.06) };
const none: Pose = { p: [0, 0, 0], h: B(0.13, -0.28, 0.08), e: [-0.2, -1, 0.8] };

/* ------------------------------------------------------------------ */
/* On a bench or the floor                                             */
/* ------------------------------------------------------------------ */

const FLAT = bench(-0.3, 0.62);
const benchBody = { p: [0, 0.555, 0] as V3, l: -90, pl: -88, f: ft(0.42, 0.22, 12), k: [0.4, 1, 0.2] as V3 };
const press = (m: Muscle[], held: Held[], z = 0.36, o: { low?: [number, number]; top?: number; set?: Setting; body?: Partial<Pose>; c?: [string, string]; e?: V3 } = {}): Move => ({
  m, held, still: 0, cam: 40, pitch: 14, set: o.set ?? FLAT,
  poses: [
    { ...benchBody, ...o.body, h: W(-0.45, 1.13, o.top ?? z), e: o.e ?? [0.5, -0.6, 1], ms: 1000, hold: 250, c: o.c?.[0] ?? 'Press up until your arms are straight' },
    { ...benchBody, ...o.body, h: W(o.low?.[0] ?? -0.34, o.low?.[1] ?? 0.735, z), e: o.e ?? [0.5, -0.6, 1], ms: 1900, hold: 200, c: o.c?.[1] ?? 'Lower slowly to your mid-chest' }
  ]
});
const FLOORB = { p: [0, 0.105, 0] as V3, l: -90, f: ft(0.47, 0.14, 8), k: [0.1, 1, 0] as V3 };

const INCL: Setting = seat(-0.12, 0.44, 57, 0.4);
const inclBody = { p: [0.02, 0.555, 0] as V3, l: -57, pl: -40, f: ft(0.46, 0.22, 12), k: [0.5, 1, 0.2] as V3 };
const incline = (held: Held[], z: number): Move => ({
  m: ['chest', 'delts'], held, still: 0, cam: 40, pitch: 8, set: INCL,
  poses: [
    { ...inclBody, h: W(-0.31, 1.42, held[0].t === 'bar' ? z : 0.22), e: [0.5, -1, 1], ms: 1000, hold: 250, c: 'Press up over your upper chest' },
    { ...inclBody, h: W(-0.13, 1.1, z), e: [0.1, -1, 0.9], ms: 1900, hold: 200, c: 'Lower to your upper chest, elbows slightly tucked' }
  ]
});

const SEATB: Setting = seat(-0.12, 0.44, 6, 0.42);
const sitBody = { p: [0.02, 0.545, 0] as V3, l: -5, f: ft(0.45, 0.2, 12), k: [1, 0.3, 0.2] as V3 };
const shoulderPress = (held: Held[], sit: boolean, o: { m?: Muscle[]; low?: Hand; z?: number } = {}): Move => ({
  m: o.m ?? ['delts', 'triceps'], held, still: 0, cam: 48, set: sit ? SEATB : undefined,
  poses: [
    { ...(sit ? sitBody : { p: [0, 0, 0] as V3, l: 0, f: ft(0, 0.15, 10) }), h: B(0.02, 0.6, o.z ?? 0.2), e: [0.2, -0.3, 1], ms: 1000, hold: 300, c: 'Press straight up until your arms lock' },
    { ...(sit ? sitBody : { p: [0, 0, 0] as V3, l: -3, f: ft(0, 0.15, 10) }), h: o.low ?? B(0.1, 0.12, 0.33), e: [0.15, -1, 0.5], ms: 1700, hold: 200, c: 'Lower to ear height, ribs down' }
  ]
});

const pushup = (o: { hz?: number; hx?: number; fy?: number; m?: Muscle[]; e?: V3 } = {}): Move => {
  const y0 = 0.05;
  const up = o.fy ?? 0;
  const toe: Foot = { at: [-1.065, up, 0.09], heel: 78, out: 0 };
  // The body turns about the toes as one straight line: ankle at (-0.872, 0.155 + step height).
  const line = (lean: number): V3 => [-0.872 + 0.845 * Math.sin((lean * Math.PI) / 180), 0.155 + up + 0.845 * Math.cos((lean * Math.PI) / 180), 0];
  const top = 66 + up * 41;
  const low = 87.5 + up * 31;
  const hx = o.hx ?? 0.36;
  const h = W(hx, y0, o.hz ?? 0.24);
  return {
    m: o.m ?? ['chest', 'triceps'], still: 1, cam: 34, pitch: 12, set: up ? { boxes: [{ c: [-1.02, up / 2, 0], h: [0.2, up / 2 - 0.01, 0.24], rot: 0, tone: 0 }] } : undefined,
    poses: [
      { p: line(top), l: top, hd: 4, h, e: o.e ?? [-1, 0.1, 0.8], f: toe, k: [0, -1, 0], ms: 900, hold: 200, c: 'Push the floor away, body in one line' },
      { p: line(low), l: low, hd: -4, h, e: o.e ?? [-1, 0.5, 0.8], f: toe, k: [0, -1, 0], ms: 1700, hold: 150, c: 'Lower your chest to just above the floor' }
    ]
  };
};

/* ------------------------------------------------------------------ */
/* Arms and shoulders, standing or seated                              */
/* ------------------------------------------------------------------ */

const stand: Pose = { p: [0, 0, 0], l: 0, f: ft(0, 0.13, 8), k: [1, 0, 0.1] };
const curl = (held: Held[], o: { base?: Pose; low?: Hand; high?: Hand; e?: V3; cam?: number; set?: Setting; m?: Muscle[] } = {}): Move => {
  const base = o.base ?? stand;
  const e: V3 = o.e ?? [-0.35, -1, 0.05];
  return {
    m: o.m ?? ['biceps'], held, set: o.set, still: 1, cam: o.cam ?? 36,
    poses: [
      { ...base, h: o.low ?? S(0.1, -0.6, 0.03), e, bd: [0.1, -1, 0], ms: 1900, hold: 250, c: 'Lower for 2 seconds until your arms are straight' },
      { ...base, h: o.high ?? S(0.22, -0.13, 0.03), e, bd: [0.6, -0.8, 0], ms: 1000, hold: 300, c: 'Curl up, elbows still at your sides' }
    ]
  };
};
const raise = (from: Hand, to: Hand, m: Muscle[], held: Held[], o: { base?: Pose; cam?: number; set?: Setting; c?: string; e?: V3; one?: boolean } = {}): Move => {
  const base = o.base ?? stand;
  const arms = (h: Hand): Partial<Pose> => (o.one ? { hR: h, hL: B(0.05, -0.42, 0.24), eL: [-0.6, -0.1, 1] } : { h });
  return {
    m, held, set: o.set, still: 1, cam: o.cam ?? 62,
    poses: [
      { ...base, ...arms(from), e: o.e ?? [-0.6, -0.1, 0.6], bd: [0.1, -1, 0], ms: 1900, hold: 200, c: 'Lower slowly, no swinging' },
      { ...base, ...arms(to), e: o.e ?? [-0.6, -0.1, 0.6], bd: [0.7, -0.7, 0], ms: 1100, hold: 350, c: o.c ?? 'Lead with your elbows, stop at shoulder height' }
    ]
  };
};
const pushdown = (held: Held[], z = 0.1): Move => ({
  m: ['triceps'], held, still: 1, cam: 34,
  poses: [
    { ...stand, l: 10, h: B(0.3, -0.18, z), e: [-0.5, -1, 0.15], ms: 1500, hold: 150, c: 'Let your forearms come up, elbows pinned' },
    { ...stand, l: 10, h: B(0.17, -0.6, z + 0.03), e: [-0.5, -1, 0.15], ms: 900, hold: 350, c: 'Push down until your arms are straight' }
  ]
});
const overhead = (held: Held[], z: number, base: Pose = stand): Move => ({
  m: ['triceps'], held, still: 1, cam: 30,
  poses: [
    { ...base, h: B(0.02, 0.58, z), e: [1, 0.6, 0.25], bd: [0, -1, 0], ms: 1000, hold: 250, c: 'Straighten your arms overhead' },
    { ...base, h: B(-0.2, 0.17, z), e: [1, 0.9, 0.25], bd: [-0.25, -1, 0], ms: 1800, hold: 250, c: 'Lower behind your head, elbows pointing up' }
  ]
});

/* ------------------------------------------------------------------ */
/* Back                                                                */
/* ------------------------------------------------------------------ */

const PULLSEAT: Setting = join({ boxes: [{ c: [0.0, 0.44, 0], h: [0.18, 0.035, 0.17], rot: 0, tone: 3 }], rods: [{ a: [0.02, 0.02, 0], b: [0.02, 0.4, 0], r: 0.028, tone: 0 }, { a: [0.3, 0.62, -0.22], b: [0.3, 0.62, 0.22], r: 0.045, tone: 3 }] });
const pulldown = (z: number, held: Held[], floor = false): Move => {
  const body = floor ? { p: [-0.05, 0.565, 0] as V3, fR: ft(0.36, 0.12, 4), fL: { at: [-0.47, 0.16, 0.12] as V3, heel: 60, free: true, out: 0 }, kL: [0.4, -1, 0] as V3 } : { p: [0, 0.585, 0] as V3, f: ft(0.36, 0.16, 8), k: [1, 0.4, 0.1] as V3 };
  return {
    m: ['lats', 'biceps'], held, still: 1, cam: 45, set: floor ? undefined : PULLSEAT,
    poses: [
      { ...body, l: -4, h: W(0.13, 1.665 - (floor ? 0.02 : 0), z), e: [0.3, -0.5, 1], ms: 1900, hold: 200, c: 'Let your arms go long, under control' },
      { ...body, l: -15, h: W(0.1, 1.29 - (floor ? 0.03 : 0), z), e: [-0.3, -1, 0.7], ms: 1100, hold: 350, c: 'Pull your elbows down to your ribs' }
    ]
  };
};
const pullup = (z: number, m: Muscle[]): Move => {
  const legs = (y: number): Partial<Pose> => ({ f: { at: [-0.3, y, 0.08], heel: 55, free: true, out: 0 }, k: [1, -0.3, 0] });
  const bar = 2.18;
  return {
    m, still: 1, cam: 45, set: pullBar(bar),
    poses: [
      { p: [-0.02, 1.13, 0], l: 0, h: W(0, bar, z), ...legs(0.42), e: [0.3, -0.5, 1], ms: 1900, hold: 250, c: 'Lower to a full hang' },
      { p: [-0.12, 1.585, 0], l: -8, h: W(0, bar, z), ...legs(0.87), e: [-0.1, -1, 0.6], ms: 1200, hold: 300, c: 'Pull until your chin clears the bar' }
    ]
  };
};
const bentRow = (h0: Hand, h1: Hand, held: Held[], m: Muscle[] = ['lats', 'traps', 'biceps']): Move => ({
  m, held, still: 1, cam: 32,
  poses: [
    { p: [-0.24, 0.87, 0], l: 55, hd: -8, h: h0, e: [-0.6, 0.3, 0.5], f: ft(0, 0.13, 8), ms: 1600, hold: 200, c: 'Hinge forward, back flat, arms long' },
    { p: [-0.24, 0.87, 0], l: 55, hd: -8, h: h1, e: [-0.7, 0.9, 0.45], f: ft(0, 0.13, 8), ms: 900, hold: 350, c: 'Pull to your belly button, squeeze' }
  ]
});
const supported = (held: Held[], set: Setting): Move => ({
  m: ['lats', 'traps', 'biceps'], held, set, still: 1, cam: 36,
  poses: [
    { p: [-0.1, 0.68, 0], l: 45, f: flip(ft(-0.52, 0.2, 8), { heel: 30 }), k: [1, -0.5, 0.3], h: S(0.05, -0.59, 0.02), e: [-0.6, 0.2, 0.5], ms: 1600, hold: 200, c: 'Chest on the pad, let your arms hang' },
    { p: [-0.1, 0.68, 0], l: 45, f: flip(ft(-0.52, 0.2, 8), { heel: 30 }), k: [1, -0.5, 0.3], h: S(-0.19, -0.28, 0.08), e: [-0.7, 0.9, 0.5], ms: 900, hold: 400, c: 'Row up and squeeze your shoulder blades' }
  ]
});
const seatedRow = (held: Held[], one = false, floor = false): Move => {
  const y = floor ? 0.115 : 0.5;
  const set: Setting = floor ? {} : { boxes: [{ c: [-0.1, 0.37, 0], h: [0.36, 0.035, 0.17], rot: 0, tone: 3 }, { c: [0.79, 0.4, 0], h: [0.02, 0.15, 0.24], rot: 10, tone: 0 }], rods: [{ a: [-0.1, 0.02, 0], b: [-0.1, 0.34, 0], r: 0.028, tone: 0 }] };
  const feet: Foot = floor ? { at: [0.78, 0.06, 0.11], heel: -75, free: true, out: 0 } : { at: [0.68, 0.34, 0.12], heel: -72, free: true, out: 0 };
  const far: Hand = one ? W(0.5, y + 0.44, 0.1) : W(0.53, y + 0.42, 0.06);
  const near: Hand = one ? W(-0.02, y + 0.27, 0.2) : W(0.13, y + 0.25, 0.06);
  const arms = (h: Hand): Partial<Pose> => (one ? { hR: h, hL: B(0.12, -0.44, 0.2) } : { h });
  return {
    m: ['lats', 'traps', 'biceps'], held, set, still: 1, cam: 32,
    poses: [
      { p: [0, y, 0], l: 8, f: feet, k: [0, 1, 0.1], ...arms(far), e: [-0.3, -1, 0.3], ms: 1600, hold: 200, c: 'Reach forward, back straight' },
      { p: [0, y, 0], l: -3, f: feet, k: [0, 1, 0.1], ...arms(near), e: [-1, -0.4, 0.25], ms: 1000, hold: 400, c: 'Pull to your stomach, chest tall' }
    ]
  };
};
const oneArmRow = (held: Held[]): Move => {
  // Left knee and hand on the bench, right foot on the floor.
  const body: Pose = { p: [-0.18, 0.87, 0], l: 78, pl: 74, hd: -10, fR: ft(-0.22, 0.24, 10), fL: { at: [-0.6, 0.5, 0.1], heel: 88, free: true, out: 0 }, kL: [0.5, -1, 0], hL: W(0.36, 0.5, 0.17), eL: [-0.6, 0, 0.6] };
  return {
    m: ['lats', 'biceps'], held, still: 1, cam: 30, set: { boxes: [{ c: [0, 0.405, -0.2], h: [0.66, 0.035, 0.15], rot: 0, tone: 3 }], rods: [{ a: [-0.5, 0, -0.2], b: [-0.5, 0.37, -0.2], r: 0.024, tone: 0 }, { a: [0.5, 0, -0.2], b: [0.5, 0.37, -0.2], r: 0.024, tone: 0 }] },
    poses: [
      { ...body, hR: S(0.06, -0.61, 0.02), eR: [-0.8, 0.4, 0.2], ms: 1600, hold: 200, c: 'Knee and hand on the bench, arm long' },
      { ...body, hR: S(-0.27, -0.24, 0.03), eR: [-0.6, 1, 0.15], ms: 900, hold: 350, c: 'Pull towards your hip, back flat' }
    ]
  };
};

/* ------------------------------------------------------------------ */
/* Kettlebells                                                         */
/* ------------------------------------------------------------------ */

const wide = ft(0, 0.2, 14);
/** Bottom of the swing: shins upright, hips above knees, shoulders above hips, bell above knee height. */
const hike = (one: boolean): Pose => ({
  p: [-0.27, 0.8, 0], l: 58, hd: -10, f: wide, k: [1, 0, 0.35], bd: [-0.85, -0.45, 0],
  ...(one ? { hR: ['w', -0.265, 0.645, 0.02] as Hand, hL: S(-0.34, -0.4, 0.22) } : { h: ['w', -0.265, 0.645, 0.03] as Hand }), e: [0.2, -0.5, 0.8]
});
const tallPose = (extra: Partial<Pose>): Pose => ({ p: [0.0, 0, 0], l: -2, f: wide, k: [1, 0, 0.3], ...extra });
const swing = (one: boolean, held: Held[]): Move => ({
  m: ['glutes', 'hams'], held, still: 1, cam: 26,
  poses: [
    { ...hike(one), ms: 620, c: 'Hinge: hips back, bell high between your thighs' },
    tallPose({ ...(one ? { hR: S(0.605, -0.06, -0.12), hL: S(-0.12, -0.57, 0.12) } : { h: S(0.59, -0.06, -0.16) }), bd: [1, -0.12, 0], e: [0, -1, 0.3], ms: 620, hold: 130, c: 'Snap your hips forward, bell floats to chest height' })
  ],
  steps: ['Feet wider than your hips, bell a foot in front of you.', 'Hike it back between your legs like a rugby pass. Shins stay upright.', 'Stand up fast. Your hips throw the bell; your arms only steer it.', 'At the top you are a standing plank: glutes and stomach tight, bell at chest height.', 'Wait for the bell to fall, then fold at the hips again.']
});
/** Rack: fist under the chin, elbow on the ribs, bell resting on the outside of the forearm. */
const rack: Partial<Pose> = { hR: B(0.17, -0.05, 0.18), eR: [0.05, -1, 0.05], bd: [0.2, -0.6, 0.77] };
const lock: Partial<Pose> = { hR: B(0.0, 0.615, 0.2), eR: [0.2, 0, 1], bd: [-0.6, -0.55, 0.55] };
const idle: Partial<Pose> = { hL: S(-0.05, -0.59, 0.12) };
const clean: Pose[] = [
  { ...hike(true), ms: 700, c: 'Hike the bell back, as in a swing' },
  tallPose({ p: [-0.04, 0.9, 0], l: 6, hR: S(0.2, -0.42, -0.06), eR: [-0.6, -0.8, 0.5], hL: S(-0.1, -0.58, 0.12), bd: [0.35, -0.94, 0], ms: 380, c: 'Snap your hips, elbow close, bell up your body' }),
  tallPose({ ...rack, ...idle, l: -1, ms: 330, hold: 350, c: 'Let it roll round into the rack: elbow on ribs, wrist straight' }),
  tallPose({ p: [-0.04, 0.9, 0], l: 6, hR: S(0.26, -0.42, -0.08), eR: [-0.6, -0.8, 0.5], hL: S(-0.1, -0.58, 0.12), bd: [0.6, -0.8, 0], ms: 380, c: 'Tip it off your arm and let it fall close to you' })
];
const FRONT = { f: ft(0, 0.18, 18) };
const getup: Pose[] = [
  { p: [0, 0.105, 0], l: -90, hR: W(-0.47, 0.76, 0.2), eR: [0, 0, 1], hL: W(-0.22, 0.05, 0.62), eL: [-1, 0, 0], fR: ft(0.46, 0.2, 8), kR: [0.2, 1, 0.1], fL: { at: [0.8, 0.06, 0.32], heel: -80, free: true, out: 15 }, kL: [0, 1, 0], hd: 10, ms: 1600, hold: 700, c: 'Lie down, arm locked, same-side knee bent' },
  { p: [0, 0.115, 0], l: -48, pl: -62, side: -14, tw: -22, hd: 6, hR: ['s', 0, 0.62, 0], eR: [0, 0, 1], hL: W(-0.12, 0.05, 0.5), eL: [-1, -0.6, 0.4], fR: ft(0.46, 0.2, 8), kR: [0.2, 1, 0.1], fL: { at: [0.8, 0.06, 0.32], heel: -80, free: true, out: 15 }, kL: [0, 1, 0], ms: 1500, hold: 450, c: 'Punch up and roll onto your elbow' },
  { p: [0, 0.115, 0], l: -24, pl: -32, side: -10, tw: -16, hR: ['s', 0, 0.62, 0], eR: [0, 0, 1], hL: W(-0.3, 0.06, 0.42), eL: [-1, 0, 0.6], fR: ft(0.46, 0.2, 8), kR: [0.2, 1, 0.1], fL: { at: [0.8, 0.06, 0.32], heel: -80, free: true, out: 15 }, kL: [0, 1, 0], ms: 1200, hold: 450, c: 'Push up onto your hand and sit tall' },
  { p: [0.04, 0.42, 0], l: -38, pl: -72, side: -20, tw: -12, hR: ['s', 0, 0.62, 0], eR: [0, 0, 1], hL: W(-0.36, 0.06, 0.42), eL: [-1, 0, 0.6], fR: ft(0.46, 0.2, 8), kR: [0.2, 1, 0.1], fL: { at: [0.78, 0.07, 0.3], heel: -70, free: true, out: 15 }, kL: [0, 1, 0], ms: 1200, hold: 350, c: 'Lift your hips off the floor' },
  { p: [-0.02, 0.5, -0.02], l: 14, pl: 8, side: -46, tw: 0, hd: 0, hR: ['s', 0, 0.62, 0.02], eR: [0, 0, 1], hL: W(-0.12, 0.06, 0.62), eL: [-1, 0, 0.4], fR: ft(0.42, 0.18, 8), kR: [0.6, 1, 0.1], fL: { at: [-0.44, 0.15, 0.14], heel: 62, free: true, out: 0 }, kL: [0.3, -1, 0], ms: 1500, hold: 450, c: 'Sweep your straight leg under and kneel on it' },
  { p: [0.0, 0.52, 0], l: 0, hR: ['s', 0, 0.62, 0.02], eR: [0, 0, 1], hL: S(-0.05, -0.58, 0.14), fR: ft(0.42, 0.13, 6), kR: [1, 0.5, 0], fL: { at: [-0.44, 0.15, 0.11], heel: 62, free: true, out: 0 }, kL: [0.3, -1, 0], ms: 1200, hold: 450, c: 'Bring your chest up tall, eyes forward' },
  { p: [0.4, 0, 0], l: 0, hR: ['s', 0, 0.62, 0.02], eR: [0, 0, 1], hL: S(-0.05, -0.59, 0.12), fR: ft(0.42, 0.13, 6), fL: ft(0.42, 0.13, 6), ms: 1500, hold: 700, c: 'Drive through the front foot and stand' }
];
/** The way down is the way up, backwards. */
const back = (a: Pose, c: string): Pose => ({ ...a, c, ms: 1200, hold: 150 });

/* ------------------------------------------------------------------ */
/* Movements from the full-body kettlebell guide                       */
/* ------------------------------------------------------------------ */

const BELL_R: Held[] = [{ t: 'kb', at: 'R' }];
const BELL_L: Held[] = [{ t: 'kb', at: 'L' }];
const BELL_2: Held[] = [{ t: 'kb', at: 'mid' }];
const DOWN: V3 = [0, -1, 0];
/** Standing in the rack or locked out overhead, feet as for a swing, so one flows into the next. */
const rackUp = (c: string, ms = 1000, hold = 200): Pose => tallPose({ ...rack, ...idle, l: 0, ms, hold, c });
const lockUp = (c: string, ms = 1000, hold = 300): Pose => tallPose({ ...lock, ...idle, l: 0, ms, hold, c });
const rackLow = (c: string): Pose => ({ p: [-0.18, 0.46, 0], l: 18, hd: -8, k: [0.9, 0, 0.36], f: wide, ...rack, hL: S(0.5, -0.2, 0.12), ms: 1400, hold: 200, c });
const stepLow = (arm: Partial<Pose>, c: string): Pose => ({ p: [-0.26, 0.61, 0], l: 4, ...arm, hL: S(0.1, -0.5, 0.26), fR: ft(0, 0.2, 14), fL: flip(ft(-0.86, 0.2, 0), { heel: 58 }), kL: [0.8, -1, 0], ms: 1500, hold: 200, c });
const rowBase: Pose = {
  p: [-0.16, 0.8, 0], l: 56, hd: -10, fL: ft(0.2, 0.12, 4), fR: flip(ft(-0.42, 0.14, 6), { heel: 26 }), hL: W(0.17, 0.6, 0.13), eL: [-1, -0.4, 0.5], bd: DOWN
};
const row: Pose[] = [
  { ...rowBase, hR: S(0.05, -0.6, 0.0), eR: [-0.8, 0.3, 0.2], ms: 1300, hold: 200, c: 'Same-side foot back, free forearm on your thigh' },
  { ...rowBase, hR: S(-0.27, -0.25, 0.03), eR: [-0.6, 1, 0.15], ms: 850, hold: 350, c: 'Pull to your hip pocket, squeeze your shoulder blade' }
];
const oneLeg: Pose[] = [
  { p: [0.0, 0.92, -0.03], l: 0, fL: ft(0, 0.06, 0), fR: { at: [-0.06, 0.16, 0.1], heel: 16, free: true, out: 0 }, hR: S(0.06, -0.6, 0), hL: S(0, -0.5, 0.34), bd: DOWN, ms: 1400, hold: 250, c: 'Stand on the opposite leg, bell in one hand' },
  { p: [-0.15, 0.86, 0], l: 76, hd: -6, fL: ft(0, 0.06, 0), fR: { at: [-0.95, 0.67, 0.1], heel: 92, free: true, out: 0 }, kR: [0, -1, 0], hR: S(0.02, -0.6, -0.03), hL: S(-0.05, -0.32, 0.46), bd: DOWN, ms: 1900, hold: 250, c: 'Hinge, free leg straight behind, hips square' }
];
const pull: Pose[] = [
  { p: [-0.26, 0.61, 0], l: 56, hd: -10, f: wide, k: [1, 0, 0.35], hR: W(0.08, 0.285, 0.02), eR: [0, 0, 1], hL: S(-0.12, -0.52, 0.24), bd: DOWN, ms: 1100, hold: 150, c: 'Bell on the floor, hips back, back flat' },
  tallPose({ l: -3, hR: S(0.2, -0.06, 0.1), eR: [-1, 0.45, 0.5], hL: S(-0.1, -0.57, 0.14), bd: [0.9, -0.42, 0], ms: 620, hold: 200, c: 'Drive your hips up, elbow high and back' })
];
const turned = { fR: ft(0, 0.28, -45), fL: ft(0, 0.28, 45) };
const windmill: Pose[] = [
  { p: [0, 0, 0], l: 0, ...turned, k: [1, 0, 0], ...lock, hL: S(0, -0.58, 0.14), hd: -8, ms: 1700, hold: 250, c: 'Bell locked out, feet turned 45 degrees away from it' },
  { p: [-0.07, 0.855, 0.12], l: 6, side: -68, ps: -28, tw: 14, ...turned, k: [1, 0, 0], hR: S(0, 0.625, 0.02), eR: [0, 0, 1], bd: [-0.6, -0.55, 0.55], hL: W(0.1, 0.36, 0.25), eL: [0, 0, 1], ms: 2300, hold: 350, c: 'Push your hip out, slide your hand down the front leg, eyes on the bell' }
];
const passAt = (hR: Hand, hL: Hand, held: Held[], c: string): Shot => ({ ...stand, f: ft(0, 0.15, 8), hR, hL, eR: [-0.5, -0.3, 1], eL: [-0.5, -0.3, 1], bd: DOWN, held, ms: 480, c });
const PF = W(0.27, 0.87, 0.04);
const PB = W(-0.23, 0.9, 0.05);
const PS = W(0.02, 0.84, 0.43);
const pass: Shot[] = [
  passAt(PF, PF, BELL_L, 'Front: swap hands at waist height'),
  passAt(PS, W(-0.05, 0.86, 0.38), BELL_R, 'Round the side, hips and stomach still'),
  passAt(PB, PB, BELL_R, 'Behind your back: swap hands'),
  passAt(W(-0.05, 0.86, 0.38), PS, BELL_L, 'Round the other side, stand tall')
];
const haloAt = (x: number, y: number, z: number, bd: V3, c: string): Pose => ({ ...stand, hR: B(x, y, z + 0.055), hL: B(x, y, 0.055 - z), e: x < 0 ? [0.7, 0.5, 1] : [0.2, -0.8, 0.9], bd, ms: 520, c });
const HALO = {
  front: haloAt(0.2, -0.1, 0, [0.15, 1, 0], 'Bell upside down at your chest, ribs down'),
  l: haloAt(0.05, 0.17, -0.22, [0, 0.55, -0.83], 'Circle slowly past one ear'),
  lb: haloAt(-0.12, 0.2, -0.16, [-0.5, -0.4, -0.76], 'Close round the back of your head'),
  back: haloAt(-0.18, 0.18, 0, [-0.35, -0.94, 0], 'Close round the back of your head'),
  rb: haloAt(-0.12, 0.2, 0.16, [-0.5, -0.4, 0.76], 'Round to the other ear'),
  r: haloAt(0.05, 0.17, 0.22, [0, 0.55, 0.83], 'Back to your chest, stomach tight')
};
const dip: Pose = tallPose({ ...rack, ...idle, p: [-0.02, 0.82, 0], l: 0, k: [1, 0, 0.35], ms: 420, c: 'Small dip of the knees, chest tall' });
const pushPress: Pose[] = [clean[0], clean[1], clean[2], dip, lockUp('Drive with your legs and punch the bell overhead', 420, 350), rackUp('Lower to the rack', 800, 150), clean[3]];
const thruster: Pose[] = [clean[0], clean[1], clean[2], rackLow('Drop straight into a front squat'), lockUp('Stand up fast and use the drive to press', 800, 350), rackUp('Back to the rack', 800, 100), clean[3]];
const cleanSquat: Pose[] = [clean[0], clean[1], clean[2], rackLow('Straight into a front squat, elbow in'), rackUp('Drive up tall', 900, 200), clean[3]];
const KBPUSH: Setting = { bells: [{ g: [0.36, 0.263, 0.6], d: DOWN, n: [1, 0, 0] }] };
const crossed: Partial<Pose> = { h: B(0.16, -0.16, -0.06), e: [0.3, -0.6, 1] };
const onHips: Partial<Pose> = { h: S(0.04, -0.4, 0.06), e: [-0.6, 0, 1] };
const mirrored = (m: Move): Move => ({
  ...m,
  held: m.held?.map((h) => (h.t === 'kb' ? { ...h, at: h.at === 'R' ? 'L' : h.at === 'L' ? 'R' : h.at } : h)),
  poses: m.poses.map((q) => ({ ...mirror(q), ...(q.held ? { held: q.held === BELL_R ? BELL_L : q.held === BELL_L ? BELL_R : q.held } : {}) })),
  cam: m.cam
});

/* ------------------------------------------------------------------ */
/* The list                                                            */
/* ------------------------------------------------------------------ */

const db = (ax: 'r' | 'n', at?: 'R' | 'L'): Held[] => [{ t: 'db', ax, at }];
const bar: Held[] = [{ t: 'bar' }];
const kb = (at: 'R' | 'L' | 'LR' | 'mid'): Held[] => [{ t: 'kb', at }];
const LEGPUSH: Setting = { boxes: [{ c: [-0.3, 0.6, 0], h: [0.045, 0.42, 0.17], rot: 42, tone: 3 }, { c: [0.06, 0.255, 0], h: [0.19, 0.04, 0.17], rot: 18, tone: 3 }], rods: [{ a: [-0.28, 0, 0], b: [-0.24, 0.5, 0], r: 0.035, tone: 0 }, { a: [0.05, 0.05, -0.32], b: [1.0, 1.05, -0.32], r: 0.022, tone: 1 }, { a: [0.05, 0.05, 0.32], b: [1.0, 1.05, 0.32], r: 0.022, tone: 1 }, { a: [1.0, 0, -0.32], b: [1.0, 1.05, -0.32], r: 0.022, tone: 0 }, { a: [1.0, 0, 0.32], b: [1.0, 1.05, 0.32], r: 0.022, tone: 0 }, { a: [-0.28, 0.03, 0], b: [0.1, 0.03, 0], r: 0.03, tone: 0 }] };
const plankFeet: Foot = { at: [-1.065, 0, 0.09], heel: 78, out: 0 };
const allFours = { p: [-0.02, 0.53, 0] as V3, l: 82, hd: -4 };
const kneeDown: Foot = { at: [-0.44, 0.07, 0.1], heel: 172, free: true, out: 0 };
const supine = { p: [0, 0.105, 0] as V3, l: -90 };

export const MOVES: Record<string, Move> = {
  // ---------------------------------------------------------------- legs
  'Barbell Back Squat': squat(barBack, ['quads', 'glutes'], bar, { lean: 36 }),
  'Kettlebell Goblet Squat': squat(goblet, ['quads', 'glutes'], kb('mid'), { lean: 20, low: [-0.17, 0.46], f: ft(0, 0.2, 22) }),
  'Heel-Elevated Dumbbell Goblet Squat': squat(goblet, ['quads', 'glutes'], [{ t: 'one' }], { lean: 12, low: [-0.12, 0.47], f: { at: [0, 0.045, 0.17], heel: 14, out: 14 }, set: { boxes: [{ c: [-0.03, 0.022, 0], h: [0.05, 0.022, 0.32], rot: 0, tone: 0 }] } }),
  'Hack Squat or 45° Leg Press': {
    m: ['quads', 'glutes'], held: [{ t: 'sled', rot: 48 }], set: LEGPUSH, still: 1, cam: 30,
    poses: [
      { p: [-0.02, 0.4, 0], l: -42, pl: -38, h: W(-0.06, 0.3, 0.27), f: { at: [0.6, 0.97, 0.14], heel: -48, free: true, out: 8 }, k: [-0.2, 1, 0.2], ms: 1300, hold: 250, c: 'Push through your whole foot, do not lock your knees' },
      { p: [-0.02, 0.4, 0], l: -42, pl: -40, h: W(-0.06, 0.3, 0.27), f: { at: [0.33, 0.7, 0.14], heel: -48, free: true, out: 8 }, k: [-0.4, 1, 0.45], ms: 1900, hold: 200, c: 'Lower until your hips are about to tuck' }
    ]
  },
  'Bodyweight Split Squat': split(none, []),
  'Bodyweight Reverse Lunge': lunge(none, []),
  'Dumbbell Reverse Lunge': lunge(hang, db('n')),
  'Kettlebell Reverse Lunge': lunge(goblet, kb('mid')),
  'Bulgarian Split Squat': bulgarian(none, []),
  'Dumbbell Bulgarian Split Squat': bulgarian(hang, db('n')),
  'Kettlebell Bulgarian Split Squat': bulgarian(goblet, kb('mid')),
  'Barbell Romanian Deadlift': hinge(S(0.0, -0.6, 0.02), ['hams', 'glutes', 'lowback'], bar),
  'Dumbbell Romanian Deadlift': hinge(S(-0.02, -0.6, 0), ['hams', 'glutes', 'lowback'], db('r')),
  'Kettlebell Romanian Deadlift': hinge(S(-0.02, -0.58, -0.13), ['hams', 'glutes', 'lowback'], kb('mid')),
  'Glute Bridge': {
    m: ['glutes', 'hams'], still: 1, cam: 28, pitch: 10,
    poses: [
      { ...FLOORB, h: W(-0.02, 0.05, 0.3), e: [0, -0.3, 1], ms: 1500, hold: 200, c: 'Lower one inch from the floor' },
      { ...FLOORB, p: [0.05, 0.37, 0], l: -118, pl: -124, hd: 34, h: W(-0.02, 0.05, 0.3), e: [0, -0.3, 1], ms: 1000, hold: 700, c: 'Drive your hips up and squeeze your glutes' }
    ]
  },
  'Barbell Hip Thrust': {
    m: ['glutes', 'hams'], held: [{ t: 'hips', bar: true }], still: 1, cam: 30, set: bench(-0.62, 0.16, 0.43),
    poses: [
      { p: [-0.12, 0.27, 0], l: -52, pl: -44, hd: 12, h: W(-0.02, 0.39, 0.3), e: [-0.5, -0.4, 1], f: ft(0.42, 0.18, 14), k: [0.3, 1, 0.2], ms: 1600, hold: 200, c: 'Shoulders on the bench, lower your hips' },
      { p: [-0.03, 0.49, 0], l: -88, pl: -92, hd: 28, h: W(0.05, 0.63, 0.3), e: [-0.5, -0.4, 1], f: ft(0.42, 0.18, 14), k: [0.3, 1, 0.2], ms: 1000, hold: 600, c: 'Drive up until your body is level, chin tucked' }
    ]
  },
  'Seated or Lying Leg Curl Machine': {
    m: ['hams'], held: [{ t: 'roller', side: 'back' }], set: seat(-0.12, 0.62, 12, 0.4), still: 1, cam: 30,
    poses: [
      { p: [0.02, 0.725, 0], l: -8, h: W(0.1, 0.66, 0.24), f: { at: [0.83, 0.62, 0.1], heel: -70, free: true, out: 0 }, k: [0, 1, 0], ms: 2000, hold: 200, c: 'Slow on the way back' },
      { p: [0.02, 0.725, 0], l: -8, h: W(0.1, 0.66, 0.24), f: { at: [0.27, 0.35, 0.1], heel: -5, free: true, out: 0 }, k: [1, 1, 0], ms: 1100, hold: 350, c: 'Curl your heels under the seat' }
    ]
  },
  'Leg Extension Machine': {
    m: ['quads'], held: [{ t: 'roller', side: 'front' }], set: seat(-0.12, 0.62, 12, 0.4), still: 1, cam: 30,
    poses: [
      { p: [0.02, 0.725, 0], l: -8, h: W(0.1, 0.66, 0.24), f: { at: [0.4, 0.29, 0.1], heel: 5, free: true, out: 0 }, k: [1, 1, 0], ms: 2000, hold: 200, c: 'Lower under control' },
      { p: [0.02, 0.725, 0], l: -8, h: W(0.1, 0.66, 0.24), f: { at: [0.85, 0.68, 0.1], heel: -65, free: true, out: 0 }, k: [0, 1, 0], ms: 1100, hold: 700, c: 'Straighten your legs and pause' }
    ]
  },
  'Sliding Floor Hamstring Curl': {
    m: ['hams', 'glutes'], still: 0, cam: 28, pitch: 10, set: { boxes: [] },
    poses: [
      { ...supine, p: [0.04, 0.36, 0], l: -118, pl: -122, hd: 34, h: W(-0.05, 0.05, 0.32), e: [0, -0.3, 1], f: { at: [0.42, 0.085, 0.11], heel: -10, free: true, out: 0 }, k: [0.2, 1, 0], ms: 1300, hold: 300, c: 'Pull your heels in, hips high' },
      { ...supine, p: [-0.02, 0.24, 0], l: -105, pl: -108, hd: 20, h: W(-0.05, 0.05, 0.32), e: [0, -0.3, 1], f: { at: [0.76, 0.07, 0.11], heel: -38, free: true, out: 0 }, k: [0.2, 1, 0], ms: 2000, hold: 150, c: 'Slide your heels away slowly, hips stay up' }
    ]
  },
  'Dumbbell Step-Up': {
    m: ['quads', 'glutes'], held: db('n'), set: step(0.44, 0.38, 0.2), still: 0, cam: 40,
    poses: [
      { ...hang, p: [0.06, 0.93, 0], l: 14, fR: { at: [0.36, 0.38, 0.11], out: 4 }, fL: flip(ft(0, 0.11, 4), { heel: 14 }), ms: 1500, hold: 250, c: 'Whole foot on the step, lean in slightly' },
      { ...hang, p: [0.36, 1.29, 0], l: 3, fR: { at: [0.36, 0.38, 0.11], out: 4 }, fL: { at: [0.33, 0.38, 0.11], out: 4 }, ms: 1200, hold: 300, c: 'Drive through the top foot to stand' }
    ]
  },
  'Standing Calf Raise': {
    m: ['calves'], still: 1, cam: 30, set: step(0.2, 0.13, 0.12),
    poses: [
      { p: [0.06, 0, 0], l: 1, h: S(0.02, -0.6, 0.06), f: { at: [0, 0.13, 0.1], heel: -22, out: 0 }, k: [1, 0, 0], ms: 1600, hold: 450, c: 'Drop your heels and pause' },
      { p: [0.09, 0, 0], l: 1, h: S(0.02, -0.6, 0.06), f: { at: [0, 0.13, 0.1], heel: 42, out: 0 }, k: [1, 0, 0], ms: 1000, hold: 600, c: 'Rise onto your toes and pause' }
    ]
  },
  'Back Extension': {
    m: ['lowback', 'glutes', 'hams'], still: 1, cam: 30, set: { boxes: [{ c: [0.03, 0.72, 0], h: [0.045, 0.17, 0.17], rot: 40, tone: 3 }], rods: [{ a: [0.05, 0, 0], b: [0.05, 0.66, 0], r: 0.03, tone: 0 }, { a: [-0.72, 0.03, 0], b: [0.25, 0.03, 0], r: 0.03, tone: 0 }, { a: [-0.56, 0.25, -0.2], b: [-0.56, 0.25, 0.2], r: 0.045, tone: 3 }, { a: [-0.6, 0.03, 0], b: [-0.56, 0.25, 0], r: 0.025, tone: 0 }] },
    poses: [
      { p: [-0.135, 0.91, 0], l: 118, pl: 88, hd: 0, h: B(0.11, -0.12, -0.08), e: [0, -0.6, 1], f: { at: [-0.68, 0.24, 0.1], heel: 38, free: true, out: 0 }, k: [1, 0.5, 0], ms: 2000, hold: 200, c: 'Fold at the hips, back flat' },
      { p: [-0.135, 0.91, 0], l: 42, pl: 42, hd: 0, h: B(0.11, -0.12, -0.08), e: [0, -0.6, 1], f: { at: [-0.68, 0.24, 0.1], heel: 38, free: true, out: 0 }, k: [1, 0.5, 0], ms: 1300, hold: 450, c: 'Rise until your body is straight, no further' }
    ]
  },
  'Superman Hold': {
    m: ['lowback', 'glutes'], still: 1, cam: 30, pitch: 12,
    poses: [
      { p: [0, 0.13, 0], l: 86, pl: 90, hd: -12, h: W(1.04, 0.075, 0.2), e: [0, 1, 0.4], f: { at: [-0.84, 0.085, 0.12], heel: 168, free: true, out: 0 }, k: [0, -1, 0], ms: 1000, hold: 400, c: 'Lie face down, arms ahead' },
      { p: [0, 0.115, 0], l: 72, pl: 88, hd: 4, h: W(1.0, 0.42, 0.2), e: [0, 1, 0.4], f: { at: [-0.815, 0.27, 0.12], heel: 172, free: true, out: 0 }, k: [0, -1, 0], ms: 1000, hold: 1800, c: 'Lift arms and legs together, and hold' }
    ]
  },

  // ---------------------------------------------------------------- chest
  'Barbell Bench Press': press(['chest', 'triceps'], bar, 0.36),
  'Close-Grip Bench Press': press(['triceps', 'chest'], bar, 0.2, { e: [0.9, -0.7, 0.35], low: [-0.32, 0.735], c: ['Press up, hands shoulder width', 'Lower to your lower chest, elbows tucked'] }),
  'Dumbbell Bench Press': press(['chest', 'triceps'], db('r'), 0.36, { top: 0.2, low: [-0.38, 0.72] }),
  'Kettlebell Floor Press': {
    m: ['chest', 'triceps'], held: kb('R'), still: 0, cam: 40, pitch: 16,
    poses: [
      { ...FLOORB, hR: W(-0.45, 0.72, 0.2), eR: [0.5, -0.5, 1], hL: W(-0.3, 0.05, 0.72), eL: [-1, 0, 0], bd: [-0.25, -0.75, 0.6], ms: 1000, hold: 250, c: 'Press straight up, wrist straight' },
      { ...FLOORB, hR: W(-0.34, 0.385, 0.4), eR: [0.5, -0.8, 0.8], hL: W(-0.3, 0.05, 0.72), eL: [-1, 0, 0], bd: [-0.1, -0.62, 0.78], ms: 1800, hold: 300, c: 'Lower until your upper arm rests on the floor' }
    ]
  },
  'Machine Chest Press': {
    m: ['chest', 'triceps'], held: [{ t: 'lever', from: [0.5, 1.75, 0.42] }], set: seat(-0.12, 0.44, 6, 0.42), still: 1, cam: 40,
    poses: [
      { ...sitBody, h: B(0.17, -0.14, 0.32), e: [-1, -0.5, 1], ms: 1800, hold: 200, c: 'Let the handles come back to your chest' },
      { ...sitBody, h: B(0.6, -0.12, 0.24), e: [-0.5, -0.6, 1], ms: 1000, hold: 250, c: 'Press forward, shoulder blades on the pad' }
    ]
  },
  'Incline Dumbbell Press': incline(db('r'), 0.34),
  'Incline Smith Machine Press': { ...incline(bar, 0.34), set: join(INCL, { rods: [{ a: [-0.22, 0, 0.62], b: [-0.22, 1.95, 0.62], r: 0.02, tone: 1 }, { a: [-0.22, 0, -0.62], b: [-0.22, 1.95, -0.62], r: 0.02, tone: 1 }] }) },
  'Dumbbell Chest Fly': {
    m: ['chest'], held: db('n'), set: FLAT, still: 1, cam: 62, pitch: 16,
    poses: [
      { ...benchBody, h: W(-0.45, 1.1, 0.1), e: [0, 0, 1], ms: 1200, hold: 250, c: 'Hug the dumbbells together over your chest' },
      { ...benchBody, h: W(-0.42, 0.66, 0.72), e: [0, -1, 0.5], ms: 2000, hold: 200, c: 'Open wide, elbows soft, feel the stretch' }
    ]
  },
  'Cable Chest Fly': {
    m: ['chest'], held: [{ t: 'cable', from: [-0.35, 1.5, 1.05], to: 'each' }], still: 1, cam: 62,
    poses: [
      { p: [0.02, 0.86, 0], l: 8, fR: ft(0.3, 0.1, 4), fL: flip(ft(-0.28, 0.1, 4), { heel: 14 }), h: B(0.1, -0.06, 0.72), e: [-0.6, -0.5, 0.8], ms: 1900, hold: 200, c: 'Open until your hands are level with your chest' },
      { p: [0.02, 0.86, 0], l: 8, fR: ft(0.3, 0.1, 4), fL: flip(ft(-0.28, 0.1, 4), { heel: 14 }), h: B(0.54, -0.12, 0.05), e: [0, -0.3, 1], ms: 1100, hold: 350, c: 'Bring your hands together, squeeze your chest' }
    ]
  },
  'High-to-Low Cable Fly': {
    m: ['chest'], held: [{ t: 'cable', from: [-0.35, 2.05, 1.0], to: 'each' }], still: 1, cam: 62,
    poses: [
      { p: [0.02, 0.86, 0], l: 12, fR: ft(0.3, 0.1, 4), fL: flip(ft(-0.28, 0.1, 4), { heel: 14 }), h: B(0.12, 0.08, 0.7), e: [-0.6, -0.3, 0.8], ms: 1900, hold: 200, c: 'Start high and wide, elbows soft' },
      { p: [0.02, 0.86, 0], l: 12, fR: ft(0.3, 0.1, 4), fL: flip(ft(-0.28, 0.1, 4), { heel: 14 }), h: B(0.34, -0.5, 0.05), e: [0, -0.1, 1], ms: 1100, hold: 350, c: 'Sweep down to the front of your hips' }
    ]
  },
  'Pec Deck Chest Fly': {
    m: ['chest'], held: [{ t: 'lever', from: [-0.05, 1.86, 0.2] }], set: SEATB, still: 1, cam: 58,
    poses: [
      { ...sitBody, h: B(0.1, -0.08, 0.72), e: [-0.6, -0.6, 0.6], ms: 1900, hold: 200, c: 'Let the arms open, chest tall' },
      { ...sitBody, h: B(0.54, -0.08, 0.07), e: [0, -0.3, 1], ms: 1100, hold: 350, c: 'Squeeze the handles together' }
    ]
  },
  'Push-Up': pushup(),
  'Wide Push-Up': pushup({ hz: 0.38, hx: 0.38, m: ['chest'], e: [-0.4, 0.4, 1] }),
  'Diamond Push-Up': pushup({ hz: 0.05, hx: 0.3, m: ['triceps', 'chest'], e: [-1, 0.2, 0.75] }),
  'Feet-Elevated Push-Up': pushup({ fy: 0.4, m: ['chest', 'delts'] }),
  'Pike Push-Up': {
    m: ['delts', 'triceps'], still: 1, cam: 30, pitch: 10,
    poses: [
      { p: [-0.16, 0.86, 0], l: 138, pl: 112, h: W(0.44, 0.075, 0.24), e: [-0.5, 0.3, 1], hd: 0, f: { at: [-0.52, 0, 0.1], heel: 48, out: 0 }, k: [1, 0, 0], ms: 1000, hold: 250, c: 'Hips high, push the floor away' },
      { p: [-0.06, 0.74, 0], l: 146, pl: 120, h: W(0.44, 0.075, 0.24), e: [-1, 0.4, 0.8], hd: -14, f: { at: [-0.52, 0, 0.1], heel: 56, out: 0 }, k: [1, 0, 0], ms: 1700, hold: 200, c: 'Lower your head towards the floor' }
    ]
  },
  'Chest Dips': {
    m: ['chest', 'triceps'], set: dipBars(1.14), still: 1, cam: 36,
    poses: [
      { p: [-0.12, 1.19, 0], l: 18, h: W(0, 1.14, 0.27), e: [-1, 0, 0.7], f: { at: [-0.5, 0.62, 0.08], heel: 55, free: true, out: 0 }, k: [1, -0.4, 0], ms: 1000, hold: 250, c: 'Push up until your arms are straight' },
      { p: [-0.22, 0.89, 0], l: 32, h: W(0, 1.14, 0.27), e: [-1, 0.4, 0.8], f: { at: [-0.58, 0.32, 0.08], heel: 55, free: true, out: 0 }, k: [1, -0.4, 0], ms: 1900, hold: 200, c: 'Lean forward, lower until shoulders meet elbows' }
    ]
  },

  // ---------------------------------------------------------------- triceps
  'Triceps Dips': {
    m: ['triceps'], set: dipBars(1.14, 0.24), still: 1, cam: 34,
    poses: [
      { p: [-0.01, 1.2, 0], l: 2, h: W(0, 1.14, 0.24), e: [-1, 0, 0.1], f: { at: [-0.3, 0.55, 0.08], heel: 50, free: true, out: 0 }, k: [1, -0.4, 0], ms: 1000, hold: 250, c: 'Push up until your arms are straight' },
      { p: [0.03, 0.91, 0], l: 6, h: W(0, 1.14, 0.24), e: [-1, 0.3, 0.1], f: { at: [-0.26, 0.26, 0.08], heel: 50, free: true, out: 0 }, k: [1, -0.4, 0], ms: 1900, hold: 200, c: 'Stay upright, elbows straight back' }
    ]
  },
  'Bench Dips': {
    m: ['triceps'], still: 1, cam: 28, set: { boxes: [{ c: [-0.32, 0.405, 0], h: [0.16, 0.035, 0.44], rot: 0, tone: 3 }], rods: [{ a: [-0.32, 0, 0.3], b: [-0.32, 0.37, 0.3], r: 0.024, tone: 0 }, { a: [-0.32, 0, -0.3], b: [-0.32, 0.37, -0.3], r: 0.024, tone: 0 }] },
    poses: [
      { p: [-0.02, 0.51, 0], l: -2, h: W(-0.18, 0.47, 0.24), e: [-1, 0, 0.1], f: ft(0.5, 0.12, 4), k: [0.6, 1, 0], ms: 1000, hold: 250, c: 'Push up, hips close to the bench' },
      { p: [0.05, 0.26, 0], l: -6, h: W(-0.18, 0.47, 0.24), e: [-1, 0.3, 0.1], f: ft(0.5, 0.12, 4), k: [0.4, 1, 0], ms: 1800, hold: 200, c: 'Bend your elbows to 90 degrees, no deeper' }
    ]
  },
  'Cable Triceps Pressdown': pushdown([{ t: 'cable', from: [0.42, 2.0, 0], to: 'mid', grip: 'bar' }], 0.12),
  'Band Triceps Pressdown': pushdown([{ t: 'band', from: [0.42, 2.0, 0], to: 'mid', grip: 'none' }], 0.1),
  'Overhead Rope Triceps Extension': {
    m: ['triceps'], held: [{ t: 'cable', from: [-0.75, 0.75, 0], to: 'mid', grip: 'rope' }], still: 1, cam: 28,
    poses: [
      { p: [0.05, 0.85, 0], l: 24, fR: ft(0.34, 0.11, 4), fL: flip(ft(-0.24, 0.11, 4), { heel: 16 }), h: B(-0.2, 0.19, 0.09), e: [1, 0.8, 0.25], ms: 1800, hold: 200, c: 'Hands behind your head, elbows forward' },
      { p: [0.05, 0.85, 0], l: 24, fR: ft(0.34, 0.11, 4), fL: flip(ft(-0.24, 0.11, 4), { heel: 16 }), h: B(0.16, 0.56, 0.14), e: [1, -0.2, 0.3], ms: 1000, hold: 350, c: 'Straighten your arms up and forward' }
    ]
  },
  'Dumbbell Overhead Triceps Extension': overhead([{ t: 'one' }], 0.045),
  'Kettlebell Overhead Triceps Extension': overhead(kb('mid'), 0.055),
  'Band Overhead Triceps Extension': overhead([{ t: 'band', from: [-0.1, 0.02, 0], to: 'mid', grip: 'none' }], 0.09),
  'Dumbbell Skull Crusher': {
    m: ['triceps'], held: db('n'), set: FLAT, still: 1, cam: 34, pitch: 12,
    poses: [
      { ...benchBody, h: W(-0.52, 1.13, 0.17), e: [0.2, 1, 0.1], ms: 1000, hold: 250, c: 'Straighten your arms over your shoulders' },
      { ...benchBody, h: W(-0.8, 0.77, 0.17), e: [0.25, 1, 0.05], ms: 1900, hold: 200, c: 'Bend only your elbows, lower beside your head' }
    ]
  },

  // ---------------------------------------------------------------- shoulders
  'Overhead Barbell Press': shoulderPress(bar, false, { low: B(0.12, -0.02, 0.27), z: 0.27 }),
  'Seated Dumbbell Shoulder Press': shoulderPress(db('r'), true),
  'Machine Shoulder Press': shoulderPress([{ t: 'lever', from: [-0.32, 1.3, 0.45] }], true, { low: B(0.09, 0.1, 0.33), z: 0.27 }),
  'Kettlebell Shoulder Press': {
    m: ['delts', 'triceps'], held: kb('R'), still: 1, cam: 48,
    poses: [
      { p: [0, 0, 0], l: -1, f: ft(0, 0.14, 8), ...rack, ...idle, ms: 1700, hold: 300, c: 'Back to the rack, elbow on your ribs' },
      { p: [0, 0, 0], l: -1, f: ft(0, 0.14, 8), ...lock, ...idle, ms: 1200, hold: 400, c: 'Press straight up, glutes tight, ribs down' }
    ]
  },
  'Arnold Press': {
    m: ['delts', 'triceps'], held: db('r'), set: SEATB, still: 1, cam: 50,
    poses: [
      { ...sitBody, h: B(0.24, 0.0, 0.1), e: [0.3, -1, 0.05], ms: 1800, hold: 200, c: 'Start with your palms facing you' },
      { ...sitBody, h: B(0.1, 0.17, 0.35), e: [0.05, -1, 0.5], ms: 900, c: 'Open your elbows and turn your palms forward' },
      { ...sitBody, h: B(0.02, 0.6, 0.2), e: [0.1, -0.3, 1], ms: 900, hold: 300, c: 'Press overhead' },
      { ...sitBody, h: B(0.1, 0.17, 0.35), e: [0.05, -1, 0.5], ms: 1000, c: 'Lower and turn back in' }
    ]
  },
  'Dumbbell Lateral Raise': raise(S(0.04, -0.6, 0.08), S(0.1, 0.0, 0.58), ['delts'], db('n')),
  'Seated Dumbbell Lateral Raise': raise(S(0.02, -0.52, 0.16), S(0.1, 0.0, 0.58), ['delts'], db('n'), { base: { ...sitBody, l: 0 }, set: seat(-0.12, 0.44, 0, 0) }),
  'Cable Lateral Raise': raise(S(0.1, -0.58, -0.02), S(0.1, 0.0, 0.58), ['delts'], [{ t: 'cable', from: [0.05, 0.1, -0.85], to: 'R' }], { one: true }),
  'Single-Arm Cable Lateral Raise': raise(S(0.1, -0.58, -0.02), S(0.1, 0.0, 0.58), ['delts'], [{ t: 'cable', from: [0.05, 0.1, -0.85], to: 'R' }], { one: true }),
  'Band Lateral Raise': raise(S(0.04, -0.6, 0.06), S(0.1, 0.0, 0.58), ['delts'], [{ t: 'band', from: [0.05, 0.01, 0.12], to: 'each', grip: 'none' }]),
  'Dumbbell Front Raise': raise(S(0.14, -0.59, -0.02), S(0.6, 0.06, -0.02), ['delts'], db('r'), { cam: 34, c: 'Raise to eye level, arms nearly straight' }),
  'Kettlebell Front Raise': raise(S(0.14, -0.57, -0.14), S(0.58, 0.06, -0.14), ['delts'], kb('mid'), { cam: 34, c: 'Raise to eye level, arms nearly straight' }),
  'Cable Front Raise': raise(S(0.1, -0.59, -0.02), S(0.6, 0.06, -0.02), ['delts'], [{ t: 'cable', from: [-0.7, 0.1, 0], to: 'mid', grip: 'bar' }], { cam: 34, c: 'Raise to eye level, arms nearly straight' }),
  'Band Front Raise': raise(S(0.14, -0.59, 0), S(0.6, 0.06, 0), ['delts'], [{ t: 'band', from: [0.05, 0.01, 0.12], to: 'each', grip: 'none' }], { cam: 34, c: 'Raise to eye level, arms nearly straight' }),
  'Cable Face Pull': {
    m: ['reardelts', 'traps'], held: [{ t: 'cable', from: [1.0, 1.62, 0], to: 'mid', grip: 'rope' }], still: 1, cam: 52,
    poses: [
      { p: [0, 0, 0], l: -3, f: ft(0, 0.13, 6), h: S(0.59, 0.06, -0.12), e: [0, -0.4, 1], ms: 1700, hold: 200, c: 'Reach towards the cable' },
      { p: [0, 0, 0], l: -5, f: ft(0, 0.13, 6), h: B(0.15, 0.14, 0.27), e: [-0.5, 0.15, 1], ms: 1000, hold: 500, c: 'Pull to your forehead, elbows high and wide' }
    ]
  },
  'Dumbbell Rear Delt Fly': {
    m: ['reardelts', 'traps'], held: db('n'), still: 1, cam: 55,
    poses: [
      { p: [-0.25, 0.86, 0], l: 66, hd: -8, f: ft(0, 0.13, 8), h: S(0.04, -0.58, -0.05), e: [0, 0.3, 1], ms: 1800, hold: 200, c: 'Hinge forward, arms hanging' },
      { p: [-0.25, 0.86, 0], l: 66, hd: -8, f: ft(0, 0.13, 8), h: S(0.12, -0.02, 0.57), e: [-0.4, 0.8, 0.4], ms: 1100, hold: 400, c: 'Open your arms wide, squeeze your upper back' }
    ]
  },
  'Band Pull-Apart': {
    m: ['reardelts', 'traps'], held: [{ t: 'apart' }], still: 1, cam: 58,
    poses: [
      { ...stand, h: S(0.6, -0.04, -0.06), e: [0, -0.4, 1], ms: 1700, hold: 200, c: 'Arms out in front at chest height' },
      { ...stand, h: S(0.16, -0.06, 0.58), e: [-0.6, -0.4, 0.5], ms: 1100, hold: 500, c: 'Pull the band apart to your chest' }
    ]
  },

  // ---------------------------------------------------------------- biceps
  'Standing Dumbbell Curl': curl(db('r')),
  'EZ-Bar Curl': curl([{ t: 'bar', half: 0.6, plate: 0.13 }]),
  'Cable Curl': curl([{ t: 'cable', from: [0.55, 0.1, 0], to: 'mid', grip: 'bar' }], { cam: 32 }),
  'Rope Hammer Curl': curl([{ t: 'cable', from: [0.55, 0.1, 0], to: 'mid', grip: 'rope' }], { cam: 32, m: ['biceps', 'forearms'], low: S(0.12, -0.58, -0.07), high: S(0.24, -0.12, -0.09) }),
  'Band Curl': curl([{ t: 'band', from: [0.05, 0.01, 0.12], to: 'each', grip: 'none' }]),
  'Band Hammer Curl': curl([{ t: 'band', from: [0.05, 0.01, 0.12], to: 'each', grip: 'none' }], { m: ['biceps', 'forearms'] }),
  'Dumbbell Hammer Curl': curl(db('n'), { m: ['biceps', 'forearms'] }),
  'Kettlebell Curl': curl(kb('mid'), { low: S(0.12, -0.57, -0.13), high: S(0.25, -0.12, -0.14) }),
  'Kettlebell Hammer Curl': curl(kb('LR'), { m: ['biceps', 'forearms'], low: S(0.04, -0.6, 0.06), high: S(0.22, -0.14, 0.07) }),
  'Incline Dumbbell Curl': curl(db('r'), { base: { ...inclBody, l: -42, pl: -30 }, set: seat(-0.12, 0.44, 42, 0.42), low: S(-0.02, -0.6, 0.05), high: S(0.24, -0.15, 0.05), cam: 40 }),
  'Machine Preacher Curl': curl([{ t: 'bar', half: 0.36, plate: 0 }], {
    base: { p: [-0.02, 0.575, 0], l: 12, f: ft(0.4, 0.19, 10), k: [1, 0.3, 0.2] }, low: S(0.46, -0.38, -0.02), high: S(0.38, 0.03, -0.02), e: [0.5, -1, 0.05], cam: 34,
    set: { boxes: [{ c: [0.0, 0.445, 0], h: [0.19, 0.035, 0.16], rot: 0, tone: 3 }, { c: [0.345, 0.755, 0], h: [0.035, 0.17, 0.24], rot: 38, tone: 3 }], rods: [{ a: [0, 0, 0], b: [0, 0.41, 0], r: 0.028, tone: 0 }, { a: [0.32, 0, 0], b: [0.32, 0.7, 0], r: 0.028, tone: 0 }] }
  }),
  'Concentration Curl': {
    m: ['biceps'], held: db('r', 'R'), set: bench(-0.08, 0.3), still: 1, cam: 50,
    poses: [
      { p: [-0.05, 0.545, 0], l: 42, hd: 4, f: ft(0.36, 0.33, 24), k: [1, 0.2, 0.75], hR: W(0.33, 0.3, 0.14), eR: [-0.5, -0.5, 0.6], hL: W(0.3, 0.6, 0.3), eL: [-0.3, 0.6, 1], ms: 1900, hold: 200, c: 'Elbow against your inner thigh, arm long' },
      { p: [-0.05, 0.545, 0], l: 42, hd: 4, f: ft(0.36, 0.33, 24), k: [1, 0.2, 0.75], hR: W(0.43, 0.78, 0.1), eR: [-0.2, -1, 0.35], hL: W(0.3, 0.6, 0.3), eL: [-0.3, 0.6, 1], ms: 1100, hold: 400, c: 'Curl towards your shoulder and squeeze' }
    ]
  },

  // ---------------------------------------------------------------- back
  'Lat Pulldown': pulldown(0.4, [{ t: 'cable', from: [0.13, 2.3, 0], to: 'mid', grip: 'bar', post: false }]),
  'Close-Grip Lat Pulldown': pulldown(0.11, [{ t: 'cable', from: [0.13, 2.3, 0], to: 'mid', grip: 'bar', post: false }]),
  'Band Lat Pulldown': pulldown(0.26, [{ t: 'band', from: [0.22, 2.15, 0], to: 'mid', grip: 'none' }], true),
  'Straight-Arm Cable Pulldown': {
    m: ['lats'], held: [{ t: 'cable', from: [0.85, 2.0, 0], to: 'mid', grip: 'bar' }], still: 1, cam: 32,
    poses: [
      { p: [-0.1, 0.89, 0], l: 24, hd: -8, f: ft(0, 0.13, 8), h: S(0.52, 0.31, 0), e: [0, -0.6, 1], ms: 1800, hold: 200, c: 'Arms long and high, hips back' },
      { p: [-0.1, 0.89, 0], l: 20, hd: -8, f: ft(0, 0.13, 8), h: S(0.1, -0.6, 0), e: [-0.3, -0.4, 1], ms: 1100, hold: 400, c: 'Sweep the bar down to your thighs' }
    ]
  },
  'Band Straight-Arm Pulldown': {
    m: ['lats'], held: [{ t: 'band', from: [0.85, 2.0, 0], to: 'mid', grip: 'none' }], still: 1, cam: 32, set: post(0.87, 2.05),
    poses: [
      { p: [-0.1, 0.89, 0], l: 24, hd: -8, f: ft(0, 0.13, 8), h: S(0.52, 0.31, 0), e: [0, -0.6, 1], ms: 1800, hold: 200, c: 'Arms long and high, hips back' },
      { p: [-0.1, 0.89, 0], l: 20, hd: -8, f: ft(0, 0.13, 8), h: S(0.1, -0.6, 0), e: [-0.3, -0.4, 1], ms: 1100, hold: 400, c: 'Sweep your hands down to your thighs' }
    ]
  },
  'Pull-Up': pullup(0.33, ['lats', 'biceps']),
  'Chin-Up': pullup(0.17, ['lats', 'biceps']),
  'Dumbbell Pullover': {
    m: ['lats', 'chest'], held: [{ t: 'one' }], set: FLAT, still: 1, cam: 32, pitch: 10,
    poses: [
      { ...benchBody, h: W(-0.45, 1.1, 0.045), e: [0, 0, 1], bd: [0, 1, 0], ms: 1300, hold: 250, c: 'Pull back over your chest' },
      { ...benchBody, h: W(-1.04, 0.71, 0.045), e: [0, 0.3, 1], bd: [-0.8, -0.6, 0], ms: 2000, hold: 200, c: 'Lower behind your head, elbows soft' }
    ]
  },
  'Chest-Supported Machine Row': supported([{ t: 'lever', from: [0.62, 0.2, 0.42] }], { boxes: [{ c: [0.2, 0.86, 0], h: [0.035, 0.34, 0.13], rot: -45, tone: 3 }], rods: [{ a: [0.24, 0, 0], b: [0.24, 0.82, 0], r: 0.03, tone: 0 }] }),
  'Chest-Supported Dumbbell Row': supported(db('n'), { boxes: [{ c: [0.2, 0.86, 0], h: [0.035, 0.34, 0.13], rot: -45, tone: 3 }], rods: [{ a: [0.24, 0, 0], b: [0.24, 0.82, 0], r: 0.03, tone: 0 }] }),
  'Seated Cable Row': seatedRow([{ t: 'cable', from: [1.15, 0.72, 0], to: 'mid', grip: 'bar' }]),
  'Single-Arm Cable Row': seatedRow([{ t: 'cable', from: [1.15, 0.75, 0.1], to: 'R' }], true),
  'Band Row': seatedRow([{ t: 'band', from: [0.86, 0.12, 0], to: 'mid', grip: 'none' }], false, true),
  'Single-Arm Band Row': seatedRow([{ t: 'band', from: [0.86, 0.12, 0.1], to: 'R', grip: 'none' }], true, true),
  'Barbell Bent-Over Row': bentRow(S(0.02, -0.6, 0.06), S(-0.2, -0.27, 0.06), bar),
  'Dumbbell Bent-Over Row': bentRow(S(0.02, -0.6, 0.02), S(-0.25, -0.24, 0.05), db('n')),
  'Kettlebell Bent-Over Row': bentRow(S(0.02, -0.58, 0.02), S(-0.24, -0.27, 0.06), kb('LR')),
  'Single-Arm Dumbbell Row': oneArmRow(db('n', 'R')),
  'Single-Arm Kettlebell Row': oneArmRow(kb('R')),

  // ---------------------------------------------------------------- core
  Plank: {
    m: ['abs', 'obliques'], still: 0, cam: 30, pitch: 10,
    poses: [
      { p: [-0.042, 0.318, 0], l: 79, hd: 2, h: W(0.75, 0.045, 0.14), e: [-1, -1, 0.1], f: plankFeet, k: [0, -1, 0], ms: 1600, hold: 1200, c: 'Elbows under shoulders, glutes tight' },
      { p: [-0.042, 0.325, 0], l: 79, pl: 80, hd: 2, h: W(0.75, 0.045, 0.14), e: [-1, -1, 0.1], f: plankFeet, k: [0, -1, 0], ms: 1600, hold: 1200, c: 'Hold a straight line and keep breathing' }
    ]
  },
  'Side Plank': {
    m: ['obliques', 'abs'], still: 1, cam: 12, pitch: 8,
    poses: (() => {
      const along: V3 = [0.95, 0.31, 0];
      const b = {
        yaw: 90, hL: W(0.53, 0.05, -0.33), eL: [0, -1, 0] as V3, hR: S(-0.56, -0.12, 0.12), eR: [0, 0.4, 1] as V3,
        fR: { at: [-0.8, 0.175, 0.01] as V3, free: true, d: [0, 0, 1] as V3, u: along }, fL: { at: [-0.83, 0.06, 0.01] as V3, free: true, d: [0, 0, 1] as V3, u: along }, kR: [0, 0, 1] as V3, kL: [0, 0, -1] as V3
      };
      return [
        { ...b, p: [0.02, 0.165, 0] as V3, side: -40, ps: -88, ms: 1300, hold: 250, c: 'Elbow under your shoulder, feet stacked' },
        { ...b, p: [0, 0.385, 0] as V3, side: -71, ps: -71, ms: 1200, hold: 2200, c: 'Lift your hips and hold a straight line' }
      ];
    })()
  },
  Crunch: {
    m: ['abs'], still: 1, cam: 28, pitch: 10,
    poses: [
      { ...FLOORB, h: B(0.02, 0.17, 0.1), e: [0, 0.2, 1], ms: 1600, hold: 200, c: 'Lower slowly, lower back stays down' },
      { ...FLOORB, l: -52, pl: -86, hd: 4, h: B(0.02, 0.17, 0.1), e: [0, 0.2, 1], ms: 1000, hold: 450, c: 'Curl your ribs towards your hips' }
    ]
  },
  'Reverse Crunch': {
    m: ['abs'], still: 1, cam: 28, pitch: 10,
    poses: [
      { ...supine, h: W(0.02, 0.05, 0.34), e: [0, -0.4, 1], f: { at: [0.42, 0.52, 0.1], heel: 0, free: true, out: 0 }, k: [0, 1, 0], ms: 1700, hold: 200, c: 'Lower your hips under control' },
      { ...supine, p: [-0.04, 0.2, 0], l: -90, pl: -136, h: W(0.02, 0.05, 0.34), e: [0, -0.4, 1], f: { at: [0.06, 0.84, 0.1], heel: -40, free: true, out: 0 }, k: [-1, 1, 0], ms: 1100, hold: 350, c: 'Curl your hips off the floor, no swinging' }
    ]
  },
  'Cable Crunch': {
    m: ['abs'], held: [{ t: 'cable', from: [0.88, 2.0, 0], to: 'mid', grip: 'rope' }], still: 1, cam: 32,
    poses: [
      { p: [-0.12, 0.5, 0], l: 14, h: B(0.13, 0.13, 0.11), e: [0.5, -1, 0.5], f: { at: [-0.52, 0.07, 0.12], heel: 172, free: true, out: 0 }, k: [0.5, -1, 0], ms: 1700, hold: 200, c: 'Kneel, hands beside your head' },
      { p: [-0.16, 0.48, 0], l: 98, pl: 32, hd: 12, h: B(0.13, 0.13, 0.11), e: [0.5, -1, 0.5], f: { at: [-0.52, 0.07, 0.12], heel: 172, free: true, out: 0 }, k: [0.5, -1, 0], ms: 1100, hold: 450, c: 'Curl your ribs to your hips, hips still' }
    ]
  },
  'Hanging Knee Raise': {
    m: ['abs'], set: pullBar(2.2), still: 1, cam: 38,
    poses: [
      { p: [0, 1.13, 0], l: 0, h: W(0, 2.2, 0.24), e: [0.3, -0.5, 1], f: { at: [0.03, 0.31, 0.09], heel: 35, free: true, out: 0 }, k: [1, 0, 0], ms: 1700, hold: 250, c: 'Lower slowly, no swinging' },
      { p: [0.05, 1.15, 0], l: 4, pl: -34, h: W(0, 2.2, 0.24), e: [0.3, -0.5, 1], f: { at: [0.28, 1.0, 0.09], heel: 25, free: true, out: 0 }, k: [1, 0.6, 0], ms: 1200, hold: 350, c: 'Curl your hips up, knees to chest' }
    ]
  },
  'Floor Dead Bugs': {
    m: ['abs'], still: 1, cam: 30, pitch: 14,
    poses: (() => {
      const bent: Foot = { at: [0.42, 0.52, 0.1], heel: 0, free: true, out: 0 };
      const long: Foot = { at: [0.82, 0.17, 0.1], heel: -60, free: true, out: 0 };
      const upA = W(-0.47, 0.7, 0.18);
      const far = W(-1.05, 0.2, 0.2);
      const b = { ...supine, e: [0, 0, 1] as V3, k: [0, 1, 0] as V3 };
      return [
        { ...b, hR: upA, hL: upA, f: bent, ms: 1300, hold: 250, c: 'Arms up, knees over hips, lower back flat' },
        { ...b, hR: upA, hL: far, fR: long, fL: bent, ms: 1600, hold: 350, c: 'Reach opposite arm and leg away' },
        { ...b, hR: upA, hL: upA, f: bent, ms: 1300, hold: 250, c: 'Back to the start' },
        { ...b, hR: far, hL: upA, fR: bent, fL: long, ms: 1600, hold: 350, c: 'Swap sides, back stays on the floor' }
      ];
    })()
  },
  'Bird-Dog': {
    m: ['lowback', 'glutes', 'abs'], still: 1, cam: 30, pitch: 10,
    poses: (() => {
      const hand = W(0.52, 0.06, 0.18);
      const reachH = W(1.08, 0.66, 0.2);
      const long: Foot = { at: [-0.86, 0.55, 0.1], heel: 95, free: true, out: 0 };
      const b = { ...allFours, e: [-1, 0, 0.2] as V3 };
      return [
        { ...b, h: hand, f: kneeDown, k: [0.4, -1, 0] as V3, ms: 1300, hold: 250, c: 'Hands under shoulders, knees under hips' },
        { ...b, hR: hand, hL: reachH, fR: long, fL: kneeDown, kR: [0, -1, 0] as V3, kL: [0.4, -1, 0] as V3, ms: 1300, hold: 700, c: 'Reach opposite arm and leg, hips level' },
        { ...b, h: hand, f: kneeDown, k: [0.4, -1, 0] as V3, ms: 1300, hold: 250, c: 'Back to the start' },
        { ...b, hR: reachH, hL: hand, fR: kneeDown, fL: long, kL: [0, -1, 0] as V3, kR: [0.4, -1, 0] as V3, ms: 1300, hold: 700, c: 'Swap sides without rocking' }
      ];
    })()
  },
  'Pallof Press': {
    m: ['obliques', 'abs'], held: [{ t: 'cable', from: [0.12, 1.22, -1.1], to: 'mid', grip: 'none' }], still: 1, cam: 58,
    poses: [
      { ...stand, f: ft(0, 0.17, 6), h: B(0.17, -0.2, 0.02), e: [-0.3, -1, 1], ms: 1500, hold: 250, c: 'Stand side-on, hands at your chest' },
      { ...stand, f: ft(0, 0.17, 6), h: B(0.55, -0.2, 0.02), e: [-0.2, -0.6, 1], ms: 1200, hold: 900, c: 'Press out and hold. Do not let it turn you' }
    ]
  },
  'Band Pallof Press': {
    m: ['obliques', 'abs'], held: [{ t: 'band', from: [0.12, 1.22, -1.1], to: 'mid', grip: 'none' }], set: post(0.12, 1.9, -1.12), still: 1, cam: 58,
    poses: [
      { ...stand, f: ft(0, 0.17, 6), h: B(0.17, -0.2, 0.02), e: [-0.3, -1, 1], ms: 1500, hold: 250, c: 'Stand side-on, hands at your chest' },
      { ...stand, f: ft(0, 0.17, 6), h: B(0.55, -0.2, 0.02), e: [-0.2, -0.6, 1], ms: 1200, hold: 900, c: 'Press out and hold. Do not let it turn you' }
    ]
  },

  // ---------------------------------------------------------------- kettlebell ballistics and carries
  'Two-Hand Kettlebell Swing': swing(false, kb('mid')),
  'Single-Arm Kettlebell Swing': swing(true, kb('R')),
  'Kettlebell Sumo Deadlift': {
    m: ['glutes', 'hams', 'quads'], held: kb('mid'), still: 0, cam: 36,
    poses: [
      { p: [-0.24, 0.56, 0], l: 46, hd: -10, h: W(0.04, 0.285, 0.035), e: [0, 0, 1], bd: [0, -1, 0], f: ft(0, 0.32, 32), k: [1, 0, 0.75], ms: 1500, hold: 200, c: 'Bell between your ankles, hips back, chest up' },
      { p: [0.0, 0, 0], l: -1, h: W(0.09, 0.8, 0.035), e: [0, 0, 1], bd: [0, -1, 0], f: ft(0, 0.32, 32), k: [1, 0, 0.75], ms: 1000, hold: 300, c: 'Push the floor away and stand tall' }
    ],
    steps: ['Feet wider than your shoulders, toes out, bell between your ankles.', 'Sit your hips back, keep your back flat and grip the handle with both hands.', 'Push the floor away and stand tall. Squeeze your glutes.', 'Send your hips back and lower the bell to the same spot.']
  },
  'Kettlebell Clean': { m: ['glutes', 'hams', 'biceps'], held: kb('R'), still: 2, cam: 30, poses: [...clean], steps: ['Hike the bell back as in a one-arm swing.', 'Snap your hips and keep your elbow close, as if zipping up a jacket.', 'Loosen your grip so the handle rolls round your hand. The bell should land softly, not bang your arm.', 'Finish with your elbow on your ribs and your wrist straight.'] },
  'Kettlebell Strict Press': {
    m: ['delts', 'triceps'], held: kb('R'), still: 1, cam: 48,
    poses: [
      { p: [0, 0, 0], l: -1, f: ft(0, 0.14, 8), ...rack, ...idle, ms: 1600, hold: 300, c: 'Rack: elbow on your ribs, wrist straight' },
      { p: [0, 0, 0], l: -1, f: ft(0, 0.14, 8), ...lock, ...idle, ms: 1100, hold: 400, c: 'Press straight up until your arm locks' }
    ],
    steps: ['Start in the rack with your glutes and stomach tight. Do not lean back.', 'Press up, letting your elbow turn out slightly as it rises.', 'Lock your elbow with your upper arm by your ear.', 'Pull the bell back down to the rack.']
  },
  'Kettlebell Front Squat': {
    m: ['quads', 'glutes'], held: kb('R'), still: 1, cam: 42,
    poses: [
      { p: [0, 0, 0], l: 0, ...FRONT, ...rack, hL: S(0.4, -0.38, 0.1), ms: 1000, hold: 250, c: 'Drive up and squeeze your glutes' },
      { p: [-0.18, 0.46, 0], l: 18, hd: -8, k: [0.9, 0, 0.36], ...FRONT, ...rack, hL: S(0.56, -0.16, 0.1), ms: 1700, hold: 250, c: 'Sit down between your hips, elbow in, chest tall' }
    ],
    steps: ['Hold the bell in the rack: elbow in, wrist straight.', 'Sit straight down between your hips, knees following your toes.', 'Keep your chest tall and do not let the bell pull you to one side.', 'Drive up through your whole foot.']
  },
  'Kettlebell Snatch': {
    m: ['glutes', 'hams', 'delts'], held: kb('R'), still: 2, cam: 30,
    poses: [
      { ...hike(true), ms: 800, c: 'Hike the bell back, as in a swing' },
      tallPose({ l: -2, hR: S(0.33, 0.12, 0.05), eR: [-0.5, 0.2, 0.9], hL: S(-0.12, -0.57, 0.12), bd: [0.85, 0.35, 0.1], ms: 420, c: 'Snap your hips and pull it high, elbow bent' }),
      tallPose({ ...lock, ...idle, l: 0, ms: 330, hold: 450, c: 'Punch your hand through and lock out' }),
      tallPose({ l: 0, hR: S(0.36, 0.06, 0.04), eR: [-0.4, -0.4, 0.8], hL: S(-0.12, -0.57, 0.12), bd: [0.8, -0.5, 0.1], ms: 420, c: 'Let it fall close to your body' })
    ],
    steps: ['Swing the bell back between your legs with one hand.', 'Snap your hips hard. As the bell rises, keep it close with a bent elbow.', 'Around head height, punch your hand up through the handle so the bell rolls over softly.', 'Lock out overhead, then drop it close to your body into the next swing.', 'Learn the one-arm swing first. If it bangs your forearm, use a lighter bell.']
  },
  'Turkish Get-Up': {
    m: ['delts', 'abs', 'obliques', 'glutes'], held: kb('R'), still: 5, cam: 38, pitch: 12,
    poses: [
      ...getup.map((q) => ({ ...q, bd: [-0.6, -0.55, 0.55] as V3 })),
      ...[5, 4, 3, 2, 1].map((i, n) => ({ ...back(getup[i], ['Step back and kneel', 'Hand down to the floor', 'Leg through, hips up', 'Sit down', 'Down to your elbow, then your back'][n]), bd: [-0.6, -0.55, 0.55] as V3 }))
    ],
    steps: ['Lie down with the bell pressed up in your right hand. Bend your right knee, foot flat. Left arm and leg out at 45 degrees.', 'Keep your eyes on the bell. Push through your right foot and roll onto your left elbow, then up onto your hand.', 'Lift your hips and sweep your left leg back until you are kneeling on it.', 'Bring your chest up tall, look forward and stand.', 'Reverse each step to lie back down. Swap hands and do the next one on the other side.', 'Practise with no weight first.']
  },
  "Kettlebell Farmer's Carry": {
    m: ['forearms', 'traps', 'abs'], held: kb('LR'), still: 0, cam: 38,
    poses: walk()
  },
  "Dumbbell Farmer's Carry": { m: ['forearms', 'traps', 'abs'], held: db('n'), still: 0, cam: 38, poses: walk() },
  'Kettlebell Deadlift': {
    m: ['glutes', 'hams', 'lowback'], held: BELL_2, still: 0, cam: 34,
    poses: [
      { p: [-0.29, 0.62, 0], l: 57, hd: -10, h: W(0.05, 0.29, 0.035), e: [0, 0, 1], bd: DOWN, f: ft(0, 0.15, 8), k: [1, 0, 0.3], ms: 1700, hold: 200, c: 'Bell between your ankles, hips back, flat back' },
      { p: [0, 0, 0], l: -1, h: W(0.1, 0.8, 0.035), e: [0, 0, 1], bd: DOWN, f: ft(0, 0.15, 8), k: [1, 0, 0.3], ms: 1100, hold: 300, c: 'Drive through your heels to stand tall' }
    ],
    steps: ['Stand with your feet hip-width apart and the bell between your ankles.', 'Push your hips back with a flat back and soft knees, and grip the handle.', 'Drive through your heels to stand tall.']
  },
  'Staggered-Stance Row': {
    m: ['lats', 'traps', 'biceps'], held: BELL_R, still: 1, cam: 30, poses: row,
    steps: ['Step the foot on the bell side back and hinge forward with a flat back.', 'Rest your free forearm on your front thigh.', 'Pull the bell to your hip pocket and squeeze your shoulder blade back.', 'Lower until your arm is long. Do all reps, then swap sides.']
  },
  'Kettlebell Halo': {
    m: ['delts', 'traps', 'abs'], held: BELL_2, still: 2, cam: 52,
    poses: [HALO.front, HALO.l, HALO.lb, HALO.back, HALO.rb, HALO.r, { ...HALO.front, hold: 250 }, HALO.r, HALO.rb, HALO.back, HALO.lb, HALO.l],
    steps: ['Hold the bell upside down by the sides of the handle, at chest height.', 'Circle it slowly round your head, keeping it close.', 'Keep your ribs down and your stomach tight. Your head stays still.', 'Do all reps one way, then change direction.']
  },
  'Kettlebell Gorilla Row': {
    m: ['lats', 'traps', 'biceps'], held: kb('LR'), still: 1, cam: 40,
    poses: (() => {
      const b: Pose = { p: [-0.33, 0.66, 0], l: 62, hd: -10, f: ft(0, 0.31, 22), k: [1, 0, 0.5], bd: DOWN };
      const floor = W(0.1, 0.275, 0.15);
      const top = S(-0.22, -0.27, 0.03);
      const el: V3 = [-0.6, 1, 0.2];
      return [
        { ...b, h: floor, e: [0, 0, 1] as V3, ms: 1000, hold: 200, c: 'Wide stance, deep hinge, bells on the floor' },
        { ...b, hR: top, eR: el, hL: floor, eL: [0, 0, 1] as V3, ms: 800, hold: 300, c: 'Row one bell to your ribs, push the other into the floor' },
        { ...b, h: floor, e: [0, 0, 1] as V3, ms: 1000, hold: 200, c: 'Lower it with control' },
        { ...b, hL: top, eL: el, hR: floor, eR: [0, 0, 1] as V3, ms: 800, hold: 300, c: 'Swap arms without twisting your body' }
      ];
    })(),
    steps: ['Take a wide stance over the bells and hinge down with a flat back.', 'Row one bell towards your ribs while you press the other into the floor.', 'Lower it and row the other side. Do not let your body twist.', 'Only one bell? Do all reps on one side, then swap.']
  },
  'Kettlebell Suitcase Carry': {
    m: ['obliques', 'forearms', 'traps'], held: BELL_R, still: 0, cam: 48,
    poses: walk().map((q, i) => ({ ...q, hR: S(0, -0.61, 0.07), hL: S([0.2, 0, -0.2, 0][i], -0.56, 0.12), c: 'Walk slowly and tall. Do not lean towards the bell' })),
    steps: ['Hold one bell at your side like a heavy suitcase.', 'Walk slowly with your shoulders level.', 'Do not lean towards the bell or away from it. Swap hands halfway.']
  },
  'Kettlebell Single-Leg Romanian Deadlift': {
    m: ['hams', 'glutes'], held: BELL_R, still: 1, cam: 24, poses: oneLeg,
    steps: ['Hold the bell in one hand and stand on the opposite leg.', 'Hinge at your hips and send your free leg straight back.', 'Keep both hips facing the floor and your back flat.', 'Squeeze your glute to stand. Rest your free hand on a wall if you wobble.']
  },
  'Kettlebell Split Squat': {
    ...split({ p: [0, 0, 0], hR: S(0.02, -0.61, 0.07), hL: S(0.04, -0.4, 0.06), eL: [-0.6, 0, 1], bd: DOWN }, BELL_R),
    steps: ['Take a long split stance with your back heel up.', 'Hold the bell at your side, or in the rack if that feels steadier.', 'Lower your back knee straight down, front shin upright, body tall.', 'Push up through the front heel. Do all reps, then swap sides.']
  },
  'Kettlebell Push-Up': {
    ...pushup(), set: KBPUSH,
    steps: ['Put the bell to one side and your hands flat on the floor.', 'Keep your elbows at about 45 degrees and lower your chest to the floor.', 'Push up with your body in one line.', 'Hands on the bell is a harder version. Only try it if the bell has a wide, flat base that cannot tip.']
  },
  'Kettlebell Clean to Front Squat': { m: ['glutes', 'quads', 'hams'], held: BELL_R, still: 3, cam: 38, poses: cleanSquat, steps: ['Swing the bell back between your legs and clean it to the rack.', 'Go straight into a front squat with your elbow in.', 'Drive up tall, then let the bell fall into the next swing.'] },
  'Dead Bug Pullover': {
    m: ['abs', 'lats'], held: BELL_2, still: 1, cam: 30, pitch: 14,
    poses: (() => {
      const bent: Foot = { at: [0.42, 0.52, 0.1], heel: 0, free: true, out: 0 };
      const long: Foot = { at: [0.82, 0.17, 0.1], heel: -60, free: true, out: 0 };
      const b = { ...supine, k: [0, 1, 0] as V3, e: [0.2, 0.2, 1] as V3 };
      const up = { h: W(-0.45, 0.72, 0.045), bd: [0, 1, 0] as V3 };
      const far = { h: W(-1.0, 0.32, 0.045), bd: [-0.94, 0.34, 0] as V3 };
      return [
        { ...b, ...up, f: bent, ms: 1300, hold: 250, c: 'Bell over your chest, knees over your hips' },
        { ...b, ...far, fR: long, fL: bent, ms: 2000, hold: 300, c: 'Lower the bell overhead as one leg goes long' },
        { ...b, ...up, f: bent, ms: 1300, hold: 250, c: 'Bring both back together' },
        { ...b, ...far, fR: bent, fL: long, ms: 2000, hold: 300, c: 'Other leg. Lower back stays on the floor' }
      ];
    })(),
    steps: ['Lie down with your knees bent at 90 degrees over your hips and the bell held over your chest.', 'Slowly lower the bell overhead while one leg goes straight.', 'Keep your lower back pressed into the floor. Go less far if it lifts.', 'Bring both back and swap legs.']
  },
  'Kettlebell Racked Reverse Lunge': { ...lunge({ p: [0, 0, 0], ...rack, hL: S(0.1, -0.5, 0.26) }, BELL_R, ['quads', 'glutes'], 0.13), steps: ['Hold the bell in the rack with your elbow on your ribs.', 'Step back with the opposite leg and lower until your knee gently taps the floor.', 'Drive through the front heel to stand.'] },
  'Kettlebell Overhead Reverse Lunge': { ...lunge({ p: [0, 0, 0], ...lock, hL: S(0.1, -0.5, 0.26) }, BELL_R, ['quads', 'glutes', 'delts'], 0.13), steps: ['Lock the bell out overhead, arm by your ear.', 'Step back into a lunge. Keep your ribs over your hips.', 'Drive up through the front heel. The arm never bends.', 'Lower the bell to the rack if your arm starts to drift.'] },
  'Kettlebell Clean to Thruster': { m: ['quads', 'glutes', 'delts'], held: BELL_R, still: 3, cam: 38, poses: thruster, steps: ['Clean the bell to the rack.', 'Drop straight into a front squat.', 'Stand up fast and use that drive to press the bell overhead.', 'Lower to the rack, then swing into the next rep.'] },
  'Kettlebell Deadlift to High Pull': { m: ['glutes', 'hams', 'traps', 'delts'], held: BELL_R, still: 1, cam: 32, poses: pull, steps: ['Start with the bell on the floor and your hips back.', 'Drive your hips up hard.', 'Pull your elbow high and back so the bell floats to chest height.', 'Guide it back down to the floor.'] },
  'Kettlebell Clean and Push Press': { m: ['delts', 'glutes', 'quads'], held: BELL_R, still: 4, cam: 38, poses: pushPress, steps: ['Clean the bell to the rack.', 'Dip your knees a little, chest tall.', 'Drive up with your legs and punch the bell overhead.', 'Use this in place of the snatch while you are learning.'] },
  'Kettlebell Windmill': { m: ['obliques', 'delts', 'hams'], held: BELL_R, still: 1, cam: 72, poses: windmill, steps: ['Lock the bell out overhead. Turn both feet 45 degrees away from it.', 'Push your hip out towards the bell side.', 'Slide your free hand down the inside of your front leg. Keep your eyes on the bell.', 'Go only as low as your back stays straight, then stand up the same way.'] },
  'Around-the-Body Pass': { m: ['abs', 'obliques', 'forearms'], still: 1, cam: 62, poses: pass, steps: ['Hold the bell in front of you at waist height.', 'Pass it round your body from hand to hand.', 'Keep your hips and stomach still. Do half the reps each way.'] },

  // ---------------------------------------------------------------- warm-ups
  'Bodyweight Squat': squat({ p: [0, 0, 0], h: S(0.58, 0.02, -0.04), e: [0, -0.4, 1] }, ['quads', 'glutes'], [], { lean: 28 }),
  'Hip Hinge': { ...hinge(S(0, 0, 0), ['hams', 'glutes'], []), poses: hinge(S(0, 0, 0), [], []).poses.map((q) => ({ ...q, ...crossed })) },
  'Hip Circles': { m: ['glutes', 'obliques'], still: 1, cam: 50, poses: ([[0.07, 0], [0, 0.09], [-0.07, 0], [0, -0.09]] as const).map(([x, z], i) => ({ ...stand, ...onHips, p: [x, 0.895, z] as V3, l: -x * 90, side: -z * 90, ps: z * 60, f: ft(0, 0.2, 10), ms: 520, c: i < 2 ? 'Hands on hips, draw slow, wide circles' : 'Change direction halfway' })) },
  'Arm Swings': { m: ['chest', 'reardelts'], still: 1, cam: 62, poses: [{ ...stand, h: S(0.42, -0.02, -0.34), e: [0.3, -0.5, 1], ms: 620, c: 'Swing across your chest' }, { ...stand, h: S(-0.08, 0.02, 0.61), e: [-0.6, -0.4, 0.5], ms: 620, hold: 60, c: 'Then open wide, easy and loose' }] },
  'Upper-Back Rotation': { m: ['obliques', 'lats'], still: 1, cam: 58, poses: [0, 42, 0, -42].map((tw, i) => ({ ...stand, ...crossed, f: ft(0, 0.17, 6), tw, ms: 900, hold: i % 2 ? 250 : 0, c: i % 2 ? 'Turn from your ribs, hips facing forward' : 'Arms crossed on your chest' })) },
  Inchworm: {
    m: ['hams', 'abs', 'delts'], still: 2, cam: 28,
    poses: (() => {
      const f = ft(0, 0.12, 4);
      const toes = flip(f, { heel: 62 });
      const fold: Pose = { p: [-0.2, 0.86, 0], l: 142, pl: 108, h: W(0.34, 0.05, 0.2), e: [-1, 0, 0.6], f, k: [1, 0, 0] };
      const half: Pose = { p: [0.16, 0.86, 0], l: 128, pl: 112, h: W(0.8, 0.05, 0.2), e: [-1, 0, 0.6], f: flip(f, { heel: 25 }), k: [1, 0, 0] };
      const out: Pose = { p: [0.86, 0.5, 0], l: 66, h: W(1.33, 0.05, 0.22), e: [-1, 0.1, 0.8], f: toes, k: [0, -1, 0] };
      return [
        { ...stand, f, ms: 1300, hold: 200, c: 'Stand tall' },
        { ...fold, ms: 1300, hold: 150, c: 'Fold down, hands to the floor, soft knees' },
        { ...half, ms: 1000, c: 'Walk your hands out' },
        { ...out, ms: 1000, hold: 500, c: 'Pause in a strong push-up position' },
        { ...half, ms: 1000, c: 'Walk your hands back in' },
        { ...fold, ms: 1000, hold: 100, c: 'Then stand up' }
      ];
    })()
  },
  'Kettlebell Russian Twist': twist(kb('mid')),
  'Dumbbell Russian Twist': twist([{ t: 'one' }]),
  'Russian Twist': twist([])
};

function walk(): Pose[] {
  const leg = (fwd: 'R' | 'L'): Pose => {
    const a: Foot = { at: [0.27, 0.1, 0.09], heel: -12, out: 4, free: true };
    const b: Foot = flip(ft(-0.3, 0.09, 4), { heel: 30 });
    return { p: [0, 0.885, 0], l: 0, h: S(0.0, -0.61, 0.07), fR: fwd === 'R' ? a : b, fL: fwd === 'R' ? b : a, ms: 420, c: 'Tall posture, shoulders down, short steps' };
  };
  const pass = (on: 'R' | 'L'): Pose => {
    const down = ft(0, 0.09, 4);
    const swingLeg: Foot = { at: [-0.06, 0.2, 0.09], heel: 22, free: true, out: 4 };
    return { p: [0, 0, 0], l: 0, h: S(0.0, -0.61, 0.07), fR: on === 'R' ? down : swingLeg, fL: on === 'R' ? swingLeg : down, ms: 420, c: 'Tall posture, shoulders down, short steps' };
  };
  return [leg('R'), pass('R'), leg('L'), pass('L')];
}
function twist(held: Held[]): Move {
  const b = { p: [0, 0.125, 0] as V3, l: -36, pl: -30, f: { at: [0.64, 0.12, 0.09] as V3, heel: -14, free: true, out: 0 } as Foot, k: [0, 1, 0.1] as V3, bd: [0, -1, 0] as V3, e: [0, -0.5, 1] as V3 };
  const mid = { h: B(0.33, -0.2, 0.05) };
  const right = { tw: 34, hR: B(0.24, -0.38, 0.27), hL: B(0.24, -0.38, -0.18) };
  const left = { tw: -34, hR: B(0.24, -0.38, -0.18), hL: B(0.24, -0.38, 0.27) };
  return {
    m: ['obliques', 'abs'], held, still: 1, cam: 62, pitch: 10,
    poses: [
      { ...b, ...mid, ms: 900, hold: 100, c: 'Lean back until your stomach is working' },
      { ...b, ...right, ms: 900, hold: 200, c: 'Turn your ribs, not just your arms' },
      { ...b, ...mid, ms: 900, hold: 100, c: 'Back through the middle' },
      { ...b, ...left, ms: 900, hold: 200, c: 'Turn to the other side, chest tall' }
    ]
  };
}

/** Names that are the same movement with the same kit. */
const SAME: Record<string, string> = {
  'Flat Dumbbell Press': 'Dumbbell Bench Press',
  'Kettlebell Swings': 'Two-Hand Kettlebell Swing'
};
MOVES['Dumbbell Swings'] = swing(false, [{ t: 'one' }]);
MOVES['Dumbbell Hip Thrust'] = { ...MOVES['Barbell Hip Thrust'], held: [{ t: 'hips', bar: false }] };

export const moveFor = (name: string): Move | null => MOVES[name] ?? MOVES[SAME[name]] ?? MOVES[name.replace(/\s*\([^)]+\)/, '')] ?? null;
/** File-safe name for the still picture. */
export const stillName = (name: string): string => {
  const own = MOVES[name] ? name : SAME[name] ?? name;
  return own.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
};

/* ------------------------------------------------------------------ */
/* Playback                                                            */
/* ------------------------------------------------------------------ */

/** One pose of a film: where it comes from, where it goes, and what is being shown. */
interface Step { a: Shot; b: Shot; part: number }
interface Part { move: Move; title: string; reps: string }
export interface Film { steps: Step[]; parts: Part[]; total: number; /** One camera for the whole film, or one per part. */ steady: boolean }

const span = (p: Pose) => (p.ms ?? 1000) + (p.hold ?? 0);
const film = (steps: Step[], parts: Part[], steady: boolean): Film => ({ steps, parts, steady, total: steps.reduce((n, s) => n + span(s.b), 0) });

/** One movement, looping. It opens in the first pose. */
export function filmFor(name: string, left = false): Film | null {
  const own = moveFor(name);
  if (!own) return null;
  const move = left ? mirrored(own) : own;
  const n = move.poses.length;
  return film(move.poses.map((_, i) => ({ a: move.poses[i], b: move.poses[(i + 1) % n], part: 0 })), [{ move, title: name, reps: '' }], true);
}

/** The figure standing still with the given muscles lit. */
export function muscleFilm(m: Muscle[]): Film {
  const pose: Shot = { p: [0, 0, 0], h: S(0.02, -0.47, 0.34), f: ft(0, 0.15, 14) };
  const move: Move = { m, poses: [pose], cam: 90, pitch: 3 };
  return film([{ a: pose, b: pose, part: 0 }], [{ move, title: '', reps: '' }], true);
}

/** Several movements one after another, each shown twice, with a cut between them. */
export function filmOf(list: { move: string; reps: string }[]): Film {
  const parts = list.map((x) => ({ move: moveFor(x.move) as Move, title: x.move, reps: x.reps }));
  const steps = parts.flatMap(({ move }, part) => {
    const p = move.poses;
    const opening: Step = { a: p[0], b: { ...p[0], ms: 1, hold: 700 }, part };
    const round = p.map((_, i): Step => ({ a: p[i], b: p[(i + 1) % p.length], part }));
    return [opening, ...round, ...(p.length > 6 ? [] : round)];
  });
  return film(steps, parts, false);
}

/** The three flows as they are really done: no cuts, and the bell never goes down. */
const FLOWS: Record<'chain' | 'grind' | 'rotate', { name: string; reps: string; seq: Shot[]; held?: Held[]; left?: boolean }[]> = (() => {
  const h1 = clean[0];
  const top = swing(true, BELL_R).poses[1];
  const two = swing(false, BELL_2).poses;
  const catchUp = [clean[0], clean[1], clean[2]];
  const swap = tallPose({ l: 4, hR: PF, hL: PF, eR: [-0.5, -0.3, 1], eL: [-0.5, -0.3, 1], bd: DOWN, ms: 800, hold: 150, c: 'Bring it down in front and change hands' });
  const gob = MOVES['Kettlebell Goblet Squat'].poses.map((q): Pose => ({ ...q, f: wide }));
  const right = [
    { name: 'Kettlebell Single-Leg Romanian Deadlift', reps: '4', seq: [oneLeg[0], oneLeg[1], oneLeg[0], oneLeg[1], oneLeg[0]] },
    { name: 'Staggered-Stance Row', reps: '4', seq: [row[0], row[1], row[0], row[1], row[0]] },
    { name: 'Kettlebell Clean to Thruster', reps: '4', seq: [...catchUp, thruster[3], thruster[4], thruster[5], swap] }
  ];
  return {
    chain: [
      { name: 'Single-Arm Kettlebell Swing', reps: '3', seq: [h1, top, h1, top] },
      { name: 'Kettlebell Clean', reps: '3', seq: catchUp },
      { name: 'Kettlebell Strict Press', reps: '3', seq: [lockUp('Press until your arm is by your ear'), rackUp('Lower to the rack'), lockUp('Press until your arm is by your ear'), rackUp('Lower to the rack')] },
      { name: 'Kettlebell Racked Reverse Lunge', reps: '3', seq: [stepLow(rack, 'Step back with the opposite leg, tap the knee'), rackUp('Drive back to standing'), stepLow(rack, 'Step back with the opposite leg, tap the knee'), rackUp('Drive back to standing')] },
      { name: 'Kettlebell Front Squat', reps: '3', seq: [rackLow('Sit straight down between your heels'), rackUp('Stand tall'), rackLow('Sit straight down between your heels'), rackUp('Stand tall', 1000, 500)] }
    ],
    grind: [
      ...right,
      ...right.map((x) => ({ ...x, left: true })),
      { name: 'Kettlebell Goblet Squat', reps: '6', seq: [gob[0], gob[1], gob[0], gob[1], gob[0]], held: BELL_2 },
      { name: 'Two-Hand Kettlebell Swing', reps: '10', seq: [two[0], two[1], two[0], two[1]], held: BELL_2 }
    ],
    rotate: [
      { name: 'Kettlebell Deadlift to High Pull', reps: '3', seq: [pull[0], pull[1], pull[0], pull[1]] },
      { name: 'Kettlebell Snatch', reps: '3', seq: [h1, MOVES['Kettlebell Snatch'].poses[1], lockUp('Punch your hand through and lock out', 330, 450)] },
      { name: 'Kettlebell Overhead Reverse Lunge', reps: '3', seq: [stepLow(lock, 'Step back, ribs over your hips'), lockUp('Drive up, arm still locked'), stepLow(lock, 'Step back, ribs over your hips'), lockUp('Drive up, arm still locked')] },
      { name: 'Kettlebell Windmill', reps: '2', seq: [windmill[0], windmill[1], windmill[0]] },
      { name: 'Around-the-Body Pass', reps: '6', seq: [rackUp('Bring the bell down to your waist', 900, 0), pass[1], pass[2], pass[3], pass[0], pass[1], pass[2], pass[3], { ...pass[0], hold: 500 }] }
    ]
  };
})();
export type FlowId = keyof typeof FLOWS;

export function filmOfFlow(id: FlowId, left = false): Film {
  const parts: Part[] = [];
  const shots: { q: Shot; part: number }[] = [];
  FLOWS[id].forEach((x, i) => {
    const base = moveFor(x.name) as Move;
    const one: Move = { ...base, poses: x.seq, held: x.held ?? BELL_R, set: undefined };
    const move = left !== Boolean(x.left) ? mirrored(one) : one;
    parts.push({ move, title: x.name, reps: x.reps + (id === 'grind' && i < 6 ? (x.left ? ' left' : ' right') : '') });
    move.poses.forEach((q) => shots.push({ q, part: i }));
  });
  const steps = shots.map(({ q, part }, i): Step => (i === 0 ? { a: q, b: { ...q, ms: 1, hold: 700 }, part } : { a: shots[i - 1].q, b: q, part }));
  return film(steps, parts, true);
}

/** The film for a whole session: a continuous flow, or each movement in turn. */
export const filmOfSession = (s: { flow?: FlowId; items: { move: string; reps: string }[] }, left = false): Film => (s.flow ? filmOfFlow(s.flow, left) : filmOf(s.items));

export interface Moment extends Step { k: number }
/** Where a film is at a time in its loop. */
export function moment(f: Film, ms: number): Moment {
  let t = ((ms % f.total) + f.total) % f.total;
  for (const s of f.steps) {
    if (t < span(s.b)) {
      const raw = Math.min(1, t / (s.b.ms ?? 1000));
      return { ...s, k: raw * raw * (3 - 2 * raw) };
    }
    t -= span(s.b);
  }
  return { ...f.steps[0], k: 0 };
}

/** Lifts done with the palms facing up. */
const UNDER = new Set(Object.entries(MOVES).filter(([n]) => /Curl|Chin-Up/.test(n) && !/Hammer|Leg|Hamstring/.test(n)).map(([, m]) => m));

export interface Scene { body: Body; cones: Cone[]; gear: Gear; m: Muscle[]; /** Palms-up grip. */ under: boolean }
export const sceneAt = (m: Move, a: Shot, b: Shot, k: number): Scene => {
  const body = solve(a, b, k);
  return { body, cones: shapes(body, m.m), gear: gearFor(b.held ?? m.held ?? [], m.set, body), m: m.m, under: UNDER.has(m) };
};

/** Every point the camera needs to keep in view over these moves. */
export function extent(moves: Move[]): V3[] {
  const pts: V3[] = [];
  const near = (c: V3, r: number) => [0, 1, 2].forEach((i) => [-1, 1].forEach((s) => { const q: V3 = [...c]; q[i] += s * r; pts.push(q); }));
  moves.forEach((m) => m.poses.forEach((p) => {
    const s = sceneAt(m, p, p, 1);
    s.cones.forEach((c) => { near(c.a, c.r); near(c.b, c.s); });
    s.gear.bells.forEach((b) => near([b.g[0] + b.d[0] * 0.17, b.g[1] + b.d[1] * 0.17, b.g[2] + b.d[2] * 0.17], 0.1));
    s.gear.discs.forEach((d) => near(d.a, d.r));
    s.gear.boxes.forEach((d) => near(d.c, Math.min(0.3, Math.max(...d.h))));
  }));
  pts.push([0, 0, 0]);
  return pts;
}
