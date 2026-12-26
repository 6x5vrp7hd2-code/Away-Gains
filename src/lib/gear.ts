/** Kit held by, or standing around, the mannequin. */
import { add, cross, dot, len, mix, mul, norm, sub } from './rig';
import type { Body, V3 } from './rig';

/** Colours: 0 black steel, 1 bright steel, 2 amber, 3 padding. */
export type Tone = 0 | 1 | 2 | 3;
export interface Rod { a: V3; b: V3; r: number; tone: Tone }
export interface Disc { a: V3; b: V3; r: number; tone: Tone }
/** Half sizes, turned about the side-to-side axis by rot degrees. */
export interface Box { c: V3; h: V3; rot: number; tone: Tone }
export interface Bell { g: V3; d: V3; n: V3 }
export interface Gear { rods: Rod[]; discs: Disc[]; boxes: Box[]; bells: Bell[] }

export type Held =
  | { t: 'bar'; half?: number; plate?: number }
  | { t: 'db'; ax: 'r' | 'n'; at?: 'R' | 'L' }
  /** One dumbbell held by the top end in both hands. */
  | { t: 'one' }
  | { t: 'kb'; at: 'R' | 'L' | 'LR' | 'mid' }
  /** Cable or band from a fixed point. `each` mirrors the point for the left hand. */
  | { t: 'cable' | 'band'; from: V3; to: 'mid' | 'each' | 'R'; grip?: 'bar' | 'rope' | 'none'; post?: boolean }
  /** Band pulled between the two hands. */
  | { t: 'apart' }
  /** Machine arm from a pivot to each hand. */
  | { t: 'lever'; from: V3 }
  /** Padded roller on the shins (front) or heels (back), with its arm to a pivot at the knee. */
  | { t: 'roller'; side: 'front' | 'back' }
  | { t: 'sled'; rot: number }
  /** Barbell or dumbbell across the hips. */
  | { t: 'hips'; bar: boolean };

export interface Setting { rods?: Rod[]; boxes?: Box[]; discs?: Disc[]; bells?: Bell[] }

const rod = (a: V3, b: V3, r: number, tone: Tone = 0): Rod => ({ a, b, r, tone });
const box = (c: V3, h: V3, rot = 0, tone: Tone = 3): Box => ({ c, h, rot, tone });

/** A flat bench along x, with its feet. */
export const bench = (x: number, half = 0.6, y = 0.44): Setting => ({
  boxes: [box([x, y - 0.035, 0], [half, 0.035, 0.14])],
  rods: [rod([x - half + 0.12, 0.02, -0.12], [x - half + 0.12, 0.02, 0.12], 0.02), rod([x + half - 0.12, 0.02, -0.12], [x + half - 0.12, 0.02, 0.12], 0.02), rod([x - half + 0.12, 0.02, 0], [x - half + 0.12, y - 0.06, 0], 0.024), rod([x + half - 0.12, 0.02, 0], [x + half - 0.12, y - 0.06, 0], 0.024)]
});
/** Seat with a back pad. (x, y) is the back edge of the seat top; rot leans the pad back. */
export const seat = (x: number, y: number, rot: number, pad = 0.42): Setting => {
  const t = (rot * Math.PI) / 180;
  return {
    boxes: [box([x + 0.2, y - 0.035, 0], [0.21, 0.035, 0.15]), ...(pad ? [box([x - 0.03 - Math.sin(t) * pad, y + 0.03 + Math.cos(t) * pad, 0], [0.035, pad, 0.14], rot)] : [])],
    rods: [rod([x + 0.16, 0.02, 0], [x + 0.16, y - 0.06, 0], 0.028), rod([x - 0.12, 0.02, 0], [x + 0.42, 0.02, 0], 0.024)]
  };
};
export const step = (x: number, y: number, half = 0.18): Setting => ({ boxes: [box([x, y / 2, 0], [half, y / 2 - 0.005, 0.26], 0, 0)] });
export const join = (...s: Setting[]): Setting => ({ rods: s.flatMap((x) => x.rods ?? []), boxes: s.flatMap((x) => x.boxes ?? []), discs: s.flatMap((x) => x.discs ?? []) });
export const post = (x: number, h = 2.05, z = 0): Setting => ({ rods: [rod([x, 0, z], [x, h, z], 0.022, 1)] });
export const pullBar = (y: number): Setting => ({ rods: [rod([0, y, -0.62], [0, y, 0.62], 0.016, 1), rod([0, 0, -0.62], [0, y, -0.62], 0.022), rod([0, 0, 0.62], [0, y, 0.62], 0.022)] });
export const dipBars = (y: number, z = 0.27): Setting => ({ rods: [rod([-0.24, y, z], [0.24, y, z], 0.018, 1), rod([-0.24, y, -z], [0.24, y, -z], 0.018, 1), rod([0.24, 0, z], [0.24, y, z], 0.02), rod([0.24, 0, -z], [0.24, y, -z], 0.02), rod([-0.24, 0, z], [-0.24, y, z], 0.02), rod([-0.24, 0, -z], [-0.24, y, -z], 0.02)] });

export function gearFor(held: Held[], set: Setting | undefined, o: Body): Gear {
  const g: Gear = { rods: [...(set?.rods ?? [])], boxes: [...(set?.boxes ?? [])], discs: [...(set?.discs ?? [])], bells: [...(set?.bells ?? [])] };
  const [R, L] = o.grip;
  const mid = mix(R, L, 0.5);
  const fore = [0, 1].map((i) => norm(sub(o.grip[i], o.el[i])));

  const barbell = (c: V3, ax: V3, half: number, plate: number) => {
    g.rods.push(rod(sub(c, mul(ax, half)), add(c, mul(ax, half)), 0.014, 1));
    if (plate) [1, -1].forEach((s) => g.discs.push({ a: add(c, mul(ax, s * (half - 0.2))), b: add(c, mul(ax, s * (half - 0.12))), r: plate, tone: 0 }));
  };
  const dumbbell = (c: V3, ax: V3, big = 1) => {
    g.rods.push(rod(sub(c, mul(ax, 0.07)), add(c, mul(ax, 0.07)), 0.014, 1));
    [1, -1].forEach((s) => g.discs.push({ a: add(c, mul(ax, s * 0.062)), b: add(c, mul(ax, s * 0.062 + s * 0.062 * big)), r: 0.056 * big, tone: 0 }));
  };
  const bell = (grip: V3, d: V3, across: V3) => {
    let n = sub(across, mul(d, dot(across, d)));
    n = len(n) < 0.05 ? norm(cross(d, [0, 1, 0.01])) : norm(n);
    g.bells.push({ g: grip, d, n });
  };

  held.forEach((h) => {
    switch (h.t) {
      case 'bar':
        barbell(mid, norm(sub(R, L)), h.half ?? 0.92, h.plate ?? 0.2);
        break;
      case 'db':
        [0, 1].forEach((i) => {
          if (h.at && (h.at === 'R') !== (i === 0)) return;
          const across = sub(o.right, mul(fore[i], dot(o.right, fore[i])));
          const flat = len(across) < 0.2 ? o.up : norm(across);
          dumbbell(o.grip[i], h.ax === 'r' ? flat : norm(cross(fore[i], flat)));
        });
        break;
      case 'one': {
        const d = o.bd ?? ([0, -1, 0] as V3);
        dumbbell(add(mid, mul(d, 0.1)), d, 1.25);
        break;
      }
      case 'kb':
        if (h.at === 'mid') bell(mid, o.bd ?? norm(add(fore[0], fore[1])), o.right);
        else [0, 1].forEach((i) => {
          if (!h.at.includes(i ? 'L' : 'R')) return;
          bell(o.grip[i], o.bd ?? fore[i], o.right);
        });
        break;
      case 'cable':
      case 'band': {
        const tone: Tone = h.t === 'band' ? 2 : 1;
        const r = h.t === 'band' ? 0.011 : 0.006;
        const line = (from: V3, to: V3) => g.rods.push(rod(from, to, r, tone));
        if (h.to === 'each') {
          line(h.from, R);
          line([h.from[0], h.from[1], -h.from[2]], L);
        } else if (h.to === 'R') line(h.from, R);
        else if (h.grip === 'rope') {
          const knot = add(mid, mul(norm(sub(h.from, mid)), 0.13));
          line(h.from, knot);
          g.rods.push(rod(knot, R, 0.012, 3), rod(knot, L, 0.012, 3));
        } else if (h.t === 'band') {
          line(h.from, R);
          line(h.from, L);
        } else line(h.from, mid);
        if (h.grip === 'bar') {
          const ax = norm(sub(R, L));
          g.rods.push(rod(sub(L, mul(ax, 0.06)), add(R, mul(ax, 0.06)), 0.014, 1));
        } else if (h.grip !== 'rope' && h.grip !== 'none') {
          (h.to === 'R' ? [0] : [0, 1]).forEach((i) => g.rods.push(rod(add(o.grip[i], [0, -0.05, 0]), add(o.grip[i], [0, 0.05, 0]), 0.013, 0)));
        }
        if (h.post !== false && h.t === 'cable') {
          g.rods.push(rod([h.from[0], 0, h.from[2]], [h.from[0], Math.max(2.05, h.from[1]), h.from[2]], 0.024, 1));
          if (h.to === 'each') g.rods.push(rod([h.from[0], 0, -h.from[2]], [h.from[0], Math.max(2.05, h.from[1]), -h.from[2]], 0.024, 1));
        }
        break;
      }
      case 'apart':
        g.rods.push(rod(R, L, 0.011, 2));
        break;
      case 'lever':
        [0, 1].forEach((i) => {
          const s = i ? -1 : 1;
          g.rods.push(rod([h.from[0], h.from[1], h.from[2] * s], o.grip[i], 0.018, 0), rod(add(o.grip[i], [0, 0, -0.05 * s]), add(o.grip[i], [0, 0, 0.09 * s]), 0.016, 1));
        });
        break;
      case 'roller': {
        const c = mix(o.an[0], o.an[1], 0.5);
        const kn = mix(o.kn[0], o.kn[1], 0.5);
        const shin = norm(sub(c, kn));
        let f = sub(o.toeDir[0], mul(shin, dot(o.toeDir[0], shin)));
        f = [f[0], f[1], 0];
        const p = add(add(c, mul(norm(f), h.side === 'front' ? 0.085 : -0.085)), mul(shin, -0.03));
        g.rods.push(rod(add(p, [0, 0, -0.2]), add(p, [0, 0, 0.2]), 0.048, 3), rod(add(p, [0, 0, 0.23]), add(kn, [0, 0, 0.23]), 0.02, 0));
        break;
      }
      case 'sled': {
        const f = add(mix(o.an[0], o.an[1], 0.5), add(mul(o.soleUp[0], -0.115), mul(o.toeDir[0], 0.06)));
        g.boxes.push(box(f, [0.2, 0.022, 0.26], h.rot, 0));
        break;
      }
      case 'hips': {
        const c = add(o.pelvis, add(mul(o.pFwd, 0.135), mul(o.pUp, -0.02)));
        if (h.bar) barbell(c, [0, 0, 1], 0.92, 0.2);
        else dumbbell(c, [0, 0, 1], 1.25);
        break;
      }
    }
  });
  return g;
}
