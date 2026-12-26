/**
 * The 3D mannequin behind every exercise demo.
 *
 * Space: x = forwards, y = up, z = the figure's right. Units are metres; the figure is 1.78 m tall.
 * A pose fixes the pelvis, the lean of the trunk, and where the hands and feet are. Elbows and knees are then
 * worked out from fixed bone lengths, so limbs never stretch or come apart and planted hands and feet stay put.
 */
export type V3 = [number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => mul(a, 1 / (len(a) || 1));
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const rad = (d: number) => (d * Math.PI) / 180;

/** Turns v about a unit axis. */
const turn = (v: V3, axis: V3, deg: number): V3 => {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return add(add(mul(v, c), mul(cross(axis, v), s)), mul(axis, dot(axis, v) * (1 - c)));
};

export const BONE = { hip: 0.095, thigh: 0.43, shin: 0.42, sole: 0.085, ball: 0.14, low: 0.18, high: 0.32, shoulder: 0.2, upper: 0.29, fore: 0.26, grip: 0.075 };
const LOWER = BONE.fore + BONE.grip;

/**
 * Where a hand is:
 * w = a fixed point in the room, s = measured from its own shoulder (moves in an arc),
 * b = measured from the base of the neck along the chest's own forward, up and outward directions.
 * z is outwards, so the same numbers work for both hands.
 */
export type Hand = ['w' | 's' | 'b', number, number, number];
/** Ankle over x, sole at height y, z outwards; heel = heel lift in degrees; out = toes turned out.
 *  free = at is the ankle itself, off the floor; d and u then set the toe and sole directions outright. */
export type Foot = { at: V3; heel?: number; out?: number; free?: boolean; d?: V3; u?: V3 };

export interface Pose {
  /** Pelvis. y = 0 means as tall as the legs allow. */
  p: V3;
  /** Trunk lean in degrees: 0 upright, 90 face down, -90 face up. */
  l?: number;
  /** Pelvis lean when it differs from the chest (a curled or arched back). */
  pl?: number;
  /** Lean to the right, turn of the whole body, and turn of the chest over the hips. */
  side?: number;
  /** Sideways lean of the pelvis when it differs from the chest. */
  ps?: number;
  yaw?: number;
  tw?: number;
  /** Head tilt relative to the chest: + looks down, - looks up. */
  hd?: number;
  h?: Hand; hR?: Hand; hL?: Hand;
  f?: Foot; fR?: Foot; fL?: Foot;
  /** Direction the elbows and knees point, z outwards. */
  e?: V3; eR?: V3; eL?: V3;
  k?: V3; kR?: V3; kL?: V3;
  /** Direction from the grip to the kettlebell or single dumbbell. */
  bd?: V3;
  /** Milliseconds to reach this pose from the one before, then to hold it. */
  ms?: number;
  hold?: number;
  /** Short instruction shown while moving into this pose. */
  c?: string;
}

/** The same pose on the other side. */
export const mirror = (q: Pose): Pose => {
  const z = (v?: V3): V3 | undefined => v && [v[0], v[1], -v[2]];
  const n = (v?: number) => (v === undefined ? undefined : -v);
  const m: Pose = { ...q, p: [q.p[0], q.p[1], -q.p[2]], side: n(q.side), ps: n(q.ps), yaw: n(q.yaw), tw: n(q.tw), bd: z(q.bd), hR: q.hL, hL: q.hR, fR: q.fL, fL: q.fR, eR: q.eL, eL: q.eR, kR: q.kL, kL: q.kR };
  (Object.keys(m) as (keyof Pose)[]).forEach((k) => m[k] === undefined && delete m[k]);
  return m;
};

export interface Body {
  pelvis: V3; waist: V3; neck: V3; head: V3;
  up: V3; fwd: V3; right: V3;
  pUp: V3; pFwd: V3; pRight: V3; hUp: V3; hFwd: V3;
  /** Index 0 = right, 1 = left. */
  sh: V3[]; el: V3[]; wr: V3[]; grip: V3[];
  hip: V3[]; kn: V3[]; an: V3[]; toeDir: V3[]; soleUp: V3[];
  bd: V3 | null;
  /** How far a target was out of reach, for tests. */
  miss: number[];
}

type Basis = { up: V3; fwd: V3; right: V3 };
const basis = (lean: number, side: number, yaw: number): Basis => {
  let up: V3 = [Math.sin(rad(lean)), Math.cos(rad(lean)), 0];
  let fwd: V3 = [Math.cos(rad(lean)), -Math.sin(rad(lean)), 0];
  let right: V3 = [0, 0, 1];
  if (side) {
    up = turn(up, fwd, side);
    right = turn(right, fwd, side);
  }
  if (yaw) {
    up = turn(up, [0, 1, 0], -yaw);
    fwd = turn(fwd, [0, 1, 0], -yaw);
    right = turn(right, [0, 1, 0], -yaw);
  }
  return { up, fwd, right };
};
const blend = (a: Basis, b: Basis, k: number): Basis => {
  const up = norm(mix(a.up, b.up, k));
  const f = mix(a.fwd, b.fwd, k);
  const fwd = norm(sub(f, mul(up, dot(f, up))));
  return { up, fwd, right: cross(fwd, up) };
};

/** Two bones from a to a target, bending towards pole. */
const reach = (a: V3, target: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3; miss: number } => {
  const to = sub(target, a);
  const full = l1 + l2 - 0.002;
  const least = Math.abs(l1 - l2) + 0.03;
  const want = len(to);
  const d = Math.min(full, Math.max(least, want));
  const dir = norm(to);
  let side = sub(pole, mul(dir, dot(pole, dir)));
  if (len(side) < 1e-3) side = [0.01, 0, 1];
  side = norm(side);
  const x = (l1 * l1 + d * d - l2 * l2) / (2 * d);
  const y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return { mid: add(a, add(mul(dir, x), mul(side, y))), end: add(a, mul(dir, d)), miss: Math.abs(want - d) };
};

/** Between two offsets by angle and length, so a straight arm swings in an arc. */
const arc = (a: V3, b: V3, k: number): V3 => {
  const la = len(a);
  const lb = len(b);
  const ua = norm(a);
  const ub = norm(b);
  const th = Math.acos(Math.max(-1, Math.min(1, dot(ua, ub))));
  if (th < 0.02) return mix(a, b, k);
  const s = Math.sin(th);
  const u = s < 0.05 ? norm(mix(ua, ub, k)) : add(mul(ua, Math.sin((1 - k) * th) / s), mul(ub, Math.sin(k * th) / s));
  return mul(u, la + (lb - la) * k);
};

const out = (v: V3, side: number): V3 => [v[0], v[1], v[2] * side];
const pick = <T,>(one: T | undefined, both: T | undefined, d: T): T => one ?? both ?? d;
const STAND: Foot = { at: [0, 0, 0.12] };
const REST: Hand = ['s', 0.03, -0.6, 0.06];

const footOf = (f: Foot, side: number, yaw: number) => {
  const heel = f.heel ?? 0;
  const o = (f.out ?? 8) * side + (f.free ? yaw : 0);
  const flat: V3 = [Math.cos(rad(o)), 0, Math.sin(rad(o))];
  const dir = add(mul(flat, Math.cos(rad(heel))), [0, -Math.sin(rad(heel)), 0] as V3);
  const up = add(mul(flat, Math.sin(rad(heel))), [0, Math.cos(rad(heel)), 0] as V3);
  const at = out(f.at, side);
  if (f.free) return { an: at, dir: f.d ?? dir, up: f.u ?? up };
  // The ball of the foot stays where it is and the heel lifts around it.
  const ball = add(add(at, mul(flat, BONE.ball)), [0, 0.045 * Math.max(0, Math.sin(rad(heel))), 0] as V3);
  return { an: add(add(ball, mul(dir, -BONE.ball)), mul(up, BONE.sole)), dir, up };
};

const trunk = (q: Pose) => ({
  c: basis(q.l ?? 0, q.side ?? 0, (q.yaw ?? 0) + (q.tw ?? 0)),
  p: basis(q.pl ?? q.l ?? 0, q.ps ?? (q.side ?? 0) * 0.6, q.yaw ?? 0),
  h: basis((q.l ?? 0) + (q.hd ?? 0), (q.side ?? 0) * 0.8, (q.yaw ?? 0) + (q.tw ?? 0))
});

/** Standing height: the tallest pelvis both legs can reach. */
const tall = (q: Pose, b: Basis): V3 => {
  if (q.p[1] !== 0) return q.p;
  let y = 2;
  [1, -1].forEach((side, i) => {
    const a = footOf(pick(i ? q.fL : q.fR, q.f, STAND), side, q.yaw ?? 0).an;
    const h = add(add(q.p, mul(b.right, BONE.hip * side)), mul(b.up, -0.02));
    const flat = Math.hypot(a[0] - h[0], a[2] - h[2]);
    y = Math.min(y, a[1] - h[1] + Math.sqrt(Math.max(0, 0.843 ** 2 - flat ** 2)));
  });
  return [q.p[0], y, q.p[2]];
};

/** The body part-way (0 to 1) between two poses. */
export function solve(A: Pose, B: Pose, k: number): Body {
  const ta = trunk(A);
  const tb = trunk(B);
  const c = blend(ta.c, tb.c, k);
  const pb = blend(ta.p, tb.p, k);
  const hb = blend(ta.h, tb.h, k);
  const pelvis = mix(tall(A, ta.p), tall(B, tb.p), k);
  const waist = add(pelvis, mul(norm(mix(pb.up, c.up, 0.35)), BONE.low));
  const neck = add(waist, mul(norm(mix(c.up, pb.up, 0.15)), BONE.high));
  const head = add(neck, mul(norm(add(hb.up, mul(c.up, 0.6))), 0.205));
  const body: Body = {
    pelvis, waist, neck, head, up: c.up, fwd: c.fwd, right: c.right, pUp: pb.up, pFwd: pb.fwd, pRight: pb.right, hUp: hb.up, hFwd: hb.fwd,
    sh: [], el: [], wr: [], grip: [], hip: [], kn: [], an: [], toeDir: [], soleUp: [],
    bd: A.bd && B.bd ? norm(arc(A.bd, B.bd, k)) : A.bd ?? B.bd ?? null, miss: []
  };

  [1, -1].forEach((side, i) => {
    // Legs
    const fa = footOf(pick(i ? A.fL : A.fR, A.f, STAND), side, A.yaw ?? 0);
    const fb = footOf(pick(i ? B.fL : B.fR, B.f, STAND), side, B.yaw ?? 0);
    const an = mix(fa.an, fb.an, k);
    const toe = norm(mix(fa.dir, fb.dir, k));
    const hip = add(add(pelvis, mul(pb.right, BONE.hip * side)), mul(pb.up, -0.02));
    const kpole = (q: Pose, foot: { dir: V3 }): V3 => {
      const own = i ? q.kL ?? q.k : q.kR ?? q.k;
      return own ? out(own, side) : norm(add(add(mul([foot.dir[0], 0, foot.dir[2]] as V3, 1), mul(trunkFwd(q), 0.3)), [0, 0.15, 0] as V3));
    };
    const leg = reach(hip, an, BONE.thigh, BONE.shin, norm(mix(kpole(A, fa), kpole(B, fb), k)));
    body.hip.push(hip);
    body.kn.push(leg.mid);
    body.an.push(leg.end);
    body.toeDir.push(toe);
    body.soleUp.push(norm(mix(fa.up, fb.up, k)));

    // Arms. The shoulder blade follows the hand a little, as it does in life.
    const rest = add(add(neck, mul(c.right, BONE.shoulder * side)), mul(c.up, -0.035));
    const aim = (q: Pose): { v: V3; polar: boolean } => {
      const h = pick(i ? q.hL : q.hR, q.h, REST);
      const v = out([h[1], h[2], h[3]], side);
      if (h[0] === 's') return { v, polar: true };
      if (h[0] === 'w') return { v: sub(v, rest), polar: false };
      return { v: sub(add(add(add(neck, mul(c.fwd, h[1])), mul(c.up, h[2])), mul(c.right, h[3] * side)), rest), polar: false };
    };
    const a = aim(A);
    const b = aim(B);
    const rel = a.polar && b.polar ? arc(a.v, b.v, k) : mix(a.v, b.v, k);
    const stretch = Math.max(0, len(rel) - 0.5) / 0.125;
    const sh = add(rest, mul(norm(rel), 0.035 * Math.min(1, stretch)));
    const epole = (q: Pose): V3 => out(pick(i ? q.eL : q.eR, q.e, [-0.5, -0.8, 0.5]), side);
    const arm = reach(sh, add(rest, rel), BONE.upper, LOWER, norm(mix(epole(A), epole(B), k)));
    body.sh.push(sh);
    body.el.push(arm.mid);
    body.grip.push(arm.end);
    body.wr.push(mix(arm.mid, arm.end, BONE.fore / LOWER));
    body.miss.push(arm.miss, leg.miss);
  });
  return body;
}
const trunkFwd = (q: Pose): V3 => basis(0, 0, q.yaw ?? 0).fwd;

/* ------------------------------------------------------------------ */
/* Shapes                                                              */
/* ------------------------------------------------------------------ */

export type Muscle =
  | 'chest' | 'delts' | 'reardelts' | 'biceps' | 'triceps' | 'forearms' | 'lats' | 'traps' | 'lowback' | 'abs' | 'obliques' | 'glutes' | 'quads' | 'hams' | 'calves';

/** A tapered rod with round ends: from a (radius r) to b (radius s). */
export interface Cone { a: V3; r: number; b: V3; s: number; heat: number }

/** Order matters: 16 trunk shapes, then 6 per arm and 6 per leg. The drawing code relies on it. */
export function shapes(o: Body, m: Muscle[]): Cone[] {
  const on = (...x: Muscle[]) => (x.some((y) => m.includes(y)) ? 1 : 0);
  const at = (base: V3, f: number, u: number, r: number, B = o): V3 => add(add(add(base, mul(B.fwd, f)), mul(B.up, u)), mul(B.right, r));
  const pat = (f: number, u: number, r: number): V3 => add(add(add(o.pelvis, mul(o.pFwd, f)), mul(o.pUp, u)), mul(o.pRight, r));
  const L: Cone[] = [];
  const c = (a: V3, r: number, b: V3, s: number, heat = 0) => L.push({ a, r, b, s, heat });

  // Trunk
  c(pat(0, 0.005, -0.056), 0.097, pat(0, 0.005, 0.056), 0.097);
  c(pat(-0.052, -0.045, 0.066), 0.084, pat(-0.045, 0.02, 0.06), 0.072, on('glutes'));
  c(pat(-0.052, -0.045, -0.066), 0.084, pat(-0.045, 0.02, -0.06), 0.072, on('glutes'));
  c(pat(0.03, 0.05, 0), 0.085, at(o.neck, 0.038, -0.2, 0), 0.087, on('abs'));
  c(pat(-0.03, 0.05, 0), 0.08, at(o.neck, -0.03, -0.24, 0), 0.08, on('lowback'));
  c(add(mix(o.waist, o.neck, 0.12), mul(o.right, 0.066)), 0.084, pat(0.0, 0.045, 0.072), 0.082, on('obliques'));
  c(add(mix(o.waist, o.neck, 0.12), mul(o.right, -0.066)), 0.084, pat(0.0, 0.045, -0.072), 0.082, on('obliques'));
  c(at(o.neck, 0, -0.14, -0.076), 0.108, at(o.neck, 0, -0.14, 0.076), 0.108);
  c(at(o.neck, 0.06, -0.12, 0.05), 0.066, at(o.neck, 0.044, -0.085, 0.135), 0.058, on('chest'));
  c(at(o.neck, 0.06, -0.12, -0.05), 0.066, at(o.neck, 0.044, -0.085, -0.135), 0.058, on('chest'));
  c(at(o.neck, -0.035, -0.1, 0.122), 0.072, at(o.neck, -0.03, -0.27, 0.074), 0.056, on('lats'));
  c(at(o.neck, -0.035, -0.1, -0.122), 0.072, at(o.neck, -0.03, -0.27, -0.074), 0.056, on('lats'));
  c(at(o.neck, -0.022, -0.02, -0.1), 0.048, at(o.neck, -0.022, -0.02, 0.1), 0.048, on('traps'));
  const skull = o.head;
  c(at(o.neck, -0.012, -0.01, 0), 0.056, add(skull, mul(o.hUp, -0.07)), 0.051, on('traps') * 0.5);
  c(add(add(skull, mul(o.hUp, 0.028)), mul(o.hFwd, -0.008)), 0.092, add(add(skull, mul(o.hUp, -0.078)), mul(o.hFwd, 0.034)), 0.053);
  c(add(add(skull, mul(o.hUp, -0.01)), mul(o.hFwd, 0.03)), 0.068, add(add(skull, mul(o.hUp, -0.05)), mul(o.hFwd, 0.036)), 0.058);

  // Arms: shoulder, biceps, triceps, forearm, wrist, hand
  [0, 1].forEach((i) => {
    const s = o.sh[i];
    const e = o.el[i];
    const w = o.wr[i];
    const g = o.grip[i];
    const bone = norm(sub(e, s));
    let front = sub(norm(sub(w, e)), mul(bone, dot(norm(sub(w, e)), bone)));
    if (len(front) < 0.12) front = sub(o.fwd, mul(bone, dot(o.fwd, bone)));
    front = len(front) < 1e-3 ? o.up : norm(front);
    const rear = m.includes('reardelts') ? mul(o.fwd, -0.012) : ([0, 0, 0] as V3);
    c(add(add(s, mul(bone, -0.004)), rear), 0.071, add(s, mul(bone, 0.085)), 0.057, on('delts', 'reardelts'));
    c(add(add(s, mul(bone, 0.09)), mul(front, 0.019)), 0.044, add(add(s, mul(bone, 0.2)), mul(front, 0.016)), 0.043, on('biceps'));
    c(add(add(s, mul(bone, 0.07)), mul(front, -0.02)), 0.048, add(e, mul(front, -0.002)), 0.037, on('triceps'));
    c(add(e, mul(sub(w, e), 0.02)), 0.038, mix(e, w, 0.3), 0.044, on('forearms'));
    c(mix(e, w, 0.3), 0.043, w, 0.027, on('forearms'));
    if (g[1] < 0.09 && w[1] - g[1] > 0.04) {
      // Palm flat on the floor, fingers pointing the way the head does.
      const ahead = norm([o.up[0], 0, o.up[2]]);
      c(add(g, [0, 0.0, 0]), 0.032, add(g, add(mul(ahead, 0.085), [0, -0.018, 0])), 0.022);
    } else c(mix(w, g, 0.35), 0.032, add(g, mul(norm(sub(g, w)), 0.012)), 0.037);
  });

  // Legs: thigh, quads, hamstrings, calf, shin, foot
  [0, 1].forEach((i) => {
    const h = o.hip[i];
    const k = o.kn[i];
    const a = o.an[i];
    const bone = norm(sub(k, h));
    const shin = norm(sub(a, k));
    let front = sub(mul(shin, -1), mul(bone, dot(mul(shin, -1), bone)));
    if (len(front) < 0.1) front = add(front, mul(sub(o.toeDir[i], mul(bone, dot(o.toeDir[i], bone))), 0.5));
    front = norm(front);
    let back = sub(mul(bone, -1), mul(shin, dot(mul(bone, -1), shin)));
    if (len(back) < 0.1) back = add(back, mul(sub(o.toeDir[i], mul(shin, dot(o.toeDir[i], shin))), -0.5));
    back = norm(back);
    c(h, 0.09, k, 0.053);
    c(add(add(h, mul(bone, 0.07)), mul(front, 0.022)), 0.074, add(add(h, mul(bone, 0.33)), mul(front, 0.013)), 0.056, on('quads'));
    c(add(add(h, mul(bone, 0.08)), mul(front, -0.028)), 0.068, add(add(h, mul(bone, 0.34)), mul(front, -0.015)), 0.047, on('hams'));
    c(add(add(k, mul(shin, 0.06)), mul(back, 0.02)), 0.05, add(add(k, mul(shin, 0.19)), mul(back, 0.018)), 0.046, on('calves'));
    c(k, 0.052, a, 0.037);
    const heel = add(add(a, mul(o.toeDir[i], -0.045)), mul(o.soleUp[i], -0.046));
    c(heel, 0.042, add(add(a, mul(o.toeDir[i], 0.155)), mul(o.soleUp[i], -0.048)), 0.039);
  });
  return L;
}
