/** Poses the trainer: turns the exercise rig's joints into a moving body, with real skin weights and gripping hands. */
import { COUNT, DATA, JOINTS, TRIS_AT } from '../assets/human/data';
import type { Gear } from './gear';
import { add, cross, dot, len, mix, mul, norm, sub } from './rig';
import type { Body, Muscle, V3 } from './rig';

type Q4 = [number, number, number, number];
const NS = 60;
const MUSCLES: Muscle[] = ['chest', 'delts', 'reardelts', 'biceps', 'triceps', 'forearms', 'lats', 'traps', 'lowback', 'abs', 'obliques', 'glutes', 'quads', 'hams', 'calves'];

const raw = (() => {
  const s = atob(DATA);
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return b.buffer;
})();
const N = COUNT;
const pos16 = new Uint16Array(raw, 0, N * 3);
const uv16 = new Uint16Array(raw, N * 6, N * 2);
const nrm8 = new Int8Array(raw, N * 10, N * 3);
const seg = new Uint8Array(raw, N * 13, N * 4);
const wgt = new Uint8Array(raw, N * 17, N * 4);
export const mats = new Uint8Array(raw, N * 21, N);
export const shade = new Uint8Array(raw, N * 22, N);
const mid = new Uint8Array(raw, N * 23, N * 2);
const mwt = new Uint8Array(raw, N * 25, N * 2);
export const tris = new Uint16Array(raw, TRIS_AT);
const from16 = (a: Uint16Array) => Float32Array.from(a, (v) => (v / 65535) * 3 - 1);
export const rest = from16(pos16);
export const uvs = from16(uv16);
export const COUNT_V = N;

/** How strongly each point lights up for these muscles. */
export const heatOf = (m: Muscle[]): Uint8Array => {
  const on = MUSCLES.map((x) => m.includes(x));
  return Uint8Array.from({ length: N }, (_, i) => Math.min(255, (on[mid[2 * i]] ? mwt[2 * i] : 0) + (on[mid[2 * i + 1]] ? mwt[2 * i + 1] : 0)));
};

/* ---------------- turning ---------------- */

const qmul = (a: Q4, b: Q4): Q4 => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
];
const about = (axis: V3, a: number): Q4 => {
  const s = Math.sin(a / 2);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(a / 2)];
};
const qrot = (q: Q4, v: V3): V3 => {
  const u: V3 = [q[0], q[1], q[2]];
  const t = mul(cross(u, v), 2);
  return add(add(v, mul(t, q[3])), cross(u, t));
};
/** Shortest turn from one direction to another. */
const swing = (a: V3, b: V3): Q4 => {
  const c = cross(a, b);
  const w = 1 + dot(a, b);
  if (w < 1e-4) return about(norm(Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0])), Math.PI);
  const l = Math.hypot(c[0], c[1], c[2], w);
  return [c[0] / l, c[1] / l, c[2] / l, w / l];
};
const slerp = (a: Q4, b: Q4, k: number): Q4 => {
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = d < 0 ? -1 : 1;
  const q = [0, 1, 2, 3].map((i) => a[i] * (1 - k) + b[i] * s * k) as Q4;
  const l = Math.hypot(...q);
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
};
/** The turn that carries the first pair of directions onto the second. */
const frame = (d0: V3, s0: V3, d1: V3, s1: V3): Q4 => {
  const q = swing(d0, d1);
  const s = qrot(q, s0);
  const a = norm(sub(s, mul(d1, dot(s, d1))));
  const b = norm(sub(s1, mul(d1, dot(s1, d1))));
  return qmul(about(d1, Math.atan2(dot(cross(a, b), d1), dot(a, b))), q);
};

/* ---------------- the body at rest ---------------- */

const J = JOINTS as unknown as Record<'R' | 'L', Record<'hip' | 'kn' | 'an' | 'sh' | 'el' | 'wr' | 'ball' | 'clav', V3> & { fing: V3[][] }> & { spine: V3[] };
const flat = (v: V3, d: V3): V3 => norm(sub(v, mul(d, dot(v, d))));
const side = (S: 'R' | 'L') => {
  const j = J[S];
  const f = j.fing;
  const k = mix(f[2][0], f[3][0], 0.35);
  const hd = norm(sub(k, j.wr));
  const across = flat(sub(f[1][0], f[4][0]), hd);
  let palm = cross(hd, across);
  const curl = sub(f[2][3], f[2][0]);
  const h = dot(palm, flat(curl, hd)) > 0 ? 1 : -1;
  palm = mul(palm, h);
  const arm = norm(sub(j.el, j.sh));
  const fore = norm(sub(j.wr, j.el));
  return { j, f, hd, across, palm, h, arm, fore, hinge: norm(cross(arm, fore)), hold: add(add(mix(j.wr, k, 0.93), mul(palm, 0.026)), mul(across, -0.002)) };
};
const RIGHT = side('R');
const LEFT = side('L');
/** Palm angle round the forearm: 0 faces the way the elbow bends, 90 faces the body, 180 faces away. */
const palmAngle = (d: V3, hinge: V3, h: number, n: V3): number => {
  const f = cross(hinge, d);
  return Math.atan2(dot(n, mul(cross(d, f), h)), dot(n, f));
};

const DQ = new Float32Array(NS * 8);
/** The same turns as plain matrices, for the shoulders and hips, where the smoother blend would swell. */
const MX = new Float32Array(NS * 12);
const flatter = new Float32Array(N);
for (let v = 0; v < N; v++) {
  let w = 0;
  for (let k = 0; k < 4; k++) {
    const q = seg[4 * v + k] % 26;
    const l = seg[4 * v + k] >= 8 && (q === 8 || q === 9 || q === 3);
    if (l) w += wgt[4 * v + k] / 255;
  }
  flatter[v] = Math.min(0.85, w * 1.6);
}
const set = (i: number, q: Q4, at: V3, was: V3) => {
  const t = sub(at, qrot(q, was));
  const o = i * 8;
  const c = [qrot(q, [1, 0, 0]), qrot(q, [0, 1, 0]), qrot(q, [0, 0, 1])];
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 3; k++) MX[i * 12 + r * 4 + k] = c[k][r];
    MX[i * 12 + r * 4 + 3] = t[r];
  }
  DQ[o] = q[0]; DQ[o + 1] = q[1]; DQ[o + 2] = q[2]; DQ[o + 3] = q[3];
  DQ[o + 4] = 0.5 * (t[0] * q[3] + t[1] * q[2] - t[2] * q[1]);
  DQ[o + 5] = 0.5 * (-t[0] * q[2] + t[1] * q[3] + t[2] * q[0]);
  DQ[o + 6] = 0.5 * (t[0] * q[1] - t[1] * q[0] + t[2] * q[3]);
  DQ[o + 7] = -0.5 * (t[0] * q[0] + t[1] * q[1] + t[2] * q[2]);
};
const base = (fwd: V3, up: V3): Q4 => frame([0, 1, 0], [1, 0, 0], up, fwd);

/** What each hand is on: the direction of the bar or handle, or nothing. */
function grips(o: Body, gear: Gear): (V3 | null)[] {
  return o.grip.map((g) => {
    let axis: V3 | null = null;
    let best = 0.05;
    gear.rods.forEach((r) => {
      const d = sub(r.b, r.a);
      const l = len(d);
      if (l < 0.05) return;
      const k = Math.min(1, Math.max(0, dot(sub(g, r.a), d) / (l * l)));
      const far = len(sub(g, add(r.a, mul(d, k))));
      // A strap or cable runs into the fist; it is the handle that is gripped.
      if (far < best && (r.r > 0.0115 || (far < 0.02 && !axis))) {
        best = far;
        axis = norm(d);
      }
    });
    gear.bells.forEach((b) => {
      if (len(sub(g, b.g)) < 0.09) axis = b.n;
    });
    return axis;
  });
}

const THUMB = [1, -0.6, 0.9];
/** Writes positions and directions for every point: x y z nx ny nz. */
export function pose(o: Body, gear: Gear, under: boolean, out: Float32Array): void {
  const pq = base(o.pFwd, o.pUp);
  const cq = base(o.fwd, o.up);
  const hq = base(o.hFwd, o.hUp);
  // Spine: a smooth bend from the pelvis to the chest.
  const S = J.spine;
  const p0: V3 = [0.0, 0.938, 0];
  const w0: V3 = [-0.005, 1.118, 0];
  const n0: V3 = [0.005, 1.438, 0];
  set(0, pq, o.pelvis, p0);
  [0.12, 0.38, 0.7].forEach((k, i) => {
    const q = slerp(pq, cq, k);
    const y = S[i][1];
    const was: V3 = [S[i][0], y, 0];
    const t = (y - p0[1]) / (w0[1] - p0[1]);
    const line = t < 1 ? mix(o.pelvis, o.waist, Math.max(0, t)) : mix(o.waist, o.neck, (y - w0[1]) / (n0[1] - w0[1]));
    set(i + 1, q, add(line, mul(qrot(q, [1, 0, 0]), S[i][0])), was);
  });
  set(4, cq, o.neck, n0);
  const headAt: V3 = [0.015, 1.643, 0];
  const nq = slerp(cq, hq, 0.35);
  set(5, nq, add(o.neck, qrot(nq, [0, 0.03, 0])), add(n0, [0, 0.03, 0]));
  const nq2 = slerp(cq, hq, 0.72);
  set(6, nq2, mix(o.neck, o.head, 0.5), mix(n0, headAt, 0.5));
  set(7, hq, o.head, headAt);

  const axis = grips(o, gear);
  [RIGHT, LEFT].forEach((R, i) => {
    const b = i * 26;
    const s = i ? -1 : 1;
    const j = R.j;
    const sh = o.sh[i];
    const el = o.el[i];
    const arm = norm(sub(el, sh));
    const g = o.grip[i];
    let fore = norm(sub(g, el));
    let hinge = cross(arm, fore);
    hinge = len(hinge) < 0.02 ? flat(qrot(cq, R.hinge), arm) : norm(hinge);
    const floor = !axis[i] && g[1] < 0.09 && o.wr[i][1] - g[1] > 0.04;
    // Hand
    let hd = floor ? norm([o.up[0], 0, o.up[2]] as V3) : fore;
    if (floor && len([o.up[0], 0, o.up[2]] as V3) < 0.2) hd = norm([o.fwd[0], 0, o.fwd[2]]);
    let n: V3;
    if (floor) n = [0, -1, 0];
    else if (axis[i]) {
      const x = flat(axis[i] as V3, hd);
      const a = cross(hd, x);
      const t = palmAngle(fore, hinge, R.h, a);
      // Two ways round the bar; take the one a wrist can reach.
      const deg = (v: number) => { let q = v; while (q < -Math.PI / 2) q += 2 * Math.PI; while (q > 1.5 * Math.PI) q -= 2 * Math.PI; return q; };
      const one = deg(t);
      const two = deg(t + Math.PI);
      const want = under ? 0.35 : 2.35;
      n = Math.abs(one - want) <= Math.abs(two - want) ? a : mul(a, -1);
    } else {
      const lift = Math.min(1, Math.max(0, (dot(fore, [0, 1, 0]) + 0.75) / 0.6));
      const t = Math.PI * (0.5 + 0.42 * lift);
      const f = cross(hinge, fore);
      n = add(mul(f, Math.cos(t)), mul(cross(fore, f), R.h * Math.sin(t)));
    }
    n = flat(n, hd);
    const hand = frame(R.hd, R.palm, hd, n);
    const wrist = axis[i] || !floor ? sub(g, qrot(hand, sub(R.hold, j.wr))) : add(o.wr[i], [0, 0, 0]);
    const wr = floor ? add(g, sub([0, 0.028, 0], mul(hd, 0.055))) : wrist;
    fore = norm(sub(wr, el));
    const fq = frame(R.fore, R.hinge, fore, flat(hinge, fore));
    let twist = palmAngle(fore, flat(hinge, fore), R.h, flat(floor ? qrot(frame(hd, n, fore, n), n) : n, fore)) - palmAngle(R.fore, R.hinge, R.h, flat(R.palm, R.fore));
    while (twist < -Math.PI * 0.75) twist += 2 * Math.PI;
    while (twist > Math.PI * 1.25) twist -= 2 * Math.PI;
    const turn = twist * R.h;
    // Shoulder blade, upper arm, forearm
    const c0 = j.clav;
    const cAt = add(o.neck, qrot(cq, sub(c0, n0)));
    const cl = qmul(swing(qrot(cq, norm(sub(j.sh, c0))), norm(sub(sh, cAt))), cq);
    set(b + 8, slerp(cq, cl, 0.9), cAt, c0);
    const full = frame(R.arm, R.hinge, arm, flat(hinge, arm));
    const loose = qmul(swing(qrot(cl, R.arm), arm), cl);
    set(b + 9, slerp(loose, full, 0.45), sh, j.sh);
    set(b + 10, full, sh, j.sh);
    set(b + 11, qmul(about(fore, turn * 0.22), fq), el, j.el);
    set(b + 12, qmul(about(fore, turn * 0.74), fq), wr, j.wr);
    set(b + 13, hand, wr, j.wr);
    // Fingers close round whatever is held.
    const shut = axis[i] ? 1 : 0;
    R.f.forEach((f, k) => {
      let q = hand;
      let at = add(wr, qrot(hand, sub(f[0], j.wr)));
      for (let m = 0; m < 3; m++) {
        const dir = norm(sub(f[m + 1], f[m]));
        let ax = norm(cross(dir, R.palm));
        let a = shut * [1.12, 1.45, 0.75][m] * (k === 1 ? 0.95 : 1) + (floor ? -0.22 * (m === 0 ? 1 : 0.4) : shut ? 0 : 0.12);
        if (k === 0) {
          ax = m === 0 ? norm(add(mul(R.hd, R.h * THUMB[0]), mul(R.across, THUMB[1]))) : norm(cross(dir, add(mul(R.palm, 0.6), mul(R.across, -0.8))));
          a = shut * [THUMB[2], 0.55, 0.65][m];
        }
        q = qmul(q, about(ax, a));
        set(b + 14 + 3 * k + m, q, at, f[m]);
        at = add(at, qrot(q, sub(f[m + 1], f[m])));
      }
    });

    // Leg
    const hip = add(o.hip[i], mul(o.pRight, 0.012 * s));
    const up = o.soleUp[i];
    const toe = o.toeDir[i];
    const an = sub(o.an[i], mul(up, 0.011));
    const kn = o.kn[i];
    const th = norm(sub(kn, hip));
    const shin = norm(sub(an, kn));
    const zero: V3 = [0, 0, -1];
    let kh = cross(norm(sub(kn, o.hip[i])), norm(sub(o.an[i], kn)));
    kh = len(kh) < 0.03 ? flat(cross(toe, up), th) : norm(kh);
    if (dot(kh, cross(up, toe)) < -0.2 && len(cross(th, shin)) < 0.12) kh = mul(kh, -1);
    const t0 = norm(sub(j.kn, j.hip));
    const s0 = norm(sub(j.an, j.kn));
    const tq = frame(t0, flat(zero, t0), th, flat(kh, th));
    const sw = qmul(swing(qrot(pq, t0), th), pq);
    set(b + 29, slerp(sw, tq, 0.35), hip, j.hip);
    set(b + 30, tq, hip, j.hip);
    const sq = frame(s0, flat(zero, s0), shin, flat(kh, shin));
    set(b + 31, sq, kn, j.kn);
    const ball0 = j.ball;
    const f0 = norm([ball0[0] - j.an[0], 0, ball0[2] - j.an[2]] as V3);
    const foot = frame(f0, [0, 1, 0], toe, up);
    set(b + 32, foot, an, j.an);
    const ballAt = add(an, qrot(foot, sub(ball0, j.an)));
    const tipped = toe[1] < -0.12 && ballAt[1] < 0.14;
    set(b + 33, tipped ? frame(f0, [0, 1, 0], norm([toe[0], 0, toe[2]]), [0, 1, 0]) : foot, ballAt, ball0);
  });

  // Blend and move every point.
  for (let v = 0; v < N; v++) {
    let a0 = 0, a1 = 0, a2 = 0, a3 = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0;
    const f = seg[4 * v] * 8;
    for (let k = 0; k < 4; k++) {
      let w = wgt[4 * v + k];
      if (!w) continue;
      const q = seg[4 * v + k] * 8;
      if (DQ[f] * DQ[q] + DQ[f + 1] * DQ[q + 1] + DQ[f + 2] * DQ[q + 2] + DQ[f + 3] * DQ[q + 3] < 0) w = -w;
      a0 += w * DQ[q]; a1 += w * DQ[q + 1]; a2 += w * DQ[q + 2]; a3 += w * DQ[q + 3];
      b0 += w * DQ[q + 4]; b1 += w * DQ[q + 5]; b2 += w * DQ[q + 6]; b3 += w * DQ[q + 7];
    }
    const l = 1 / Math.sqrt(a0 * a0 + a1 * a1 + a2 * a2 + a3 * a3);
    a0 *= l; a1 *= l; a2 *= l; a3 *= l; b0 *= l; b1 *= l; b2 *= l; b3 *= l;
    const x = rest[3 * v], y = rest[3 * v + 1], z = rest[3 * v + 2];
    let cx = a1 * z - a2 * y + a3 * x, cy = a2 * x - a0 * z + a3 * y, cz = a0 * y - a1 * x + a3 * z;
    const e = 6 * v;
    out[e] = x + 2 * (a1 * cz - a2 * cy) + 2 * (a3 * b0 - b3 * a0 + a1 * b2 - a2 * b1);
    out[e + 1] = y + 2 * (a2 * cx - a0 * cz) + 2 * (a3 * b1 - b3 * a1 + a2 * b0 - a0 * b2);
    out[e + 2] = z + 2 * (a0 * cy - a1 * cx) + 2 * (a3 * b2 - b3 * a2 + a0 * b1 - a1 * b0);
    const m = flatter[v];
    if (m > 0.02) {
      let lx = 0, ly = 0, lz = 0;
      for (let k = 0; k < 4; k++) {
        const w = wgt[4 * v + k] / 255;
        if (!w) continue;
        const q = seg[4 * v + k] * 12;
        lx += w * (MX[q] * x + MX[q + 1] * y + MX[q + 2] * z + MX[q + 3]);
        ly += w * (MX[q + 4] * x + MX[q + 5] * y + MX[q + 6] * z + MX[q + 7]);
        lz += w * (MX[q + 8] * x + MX[q + 9] * y + MX[q + 10] * z + MX[q + 11]);
      }
      out[e] += (lx - out[e]) * m; out[e + 1] += (ly - out[e + 1]) * m; out[e + 2] += (lz - out[e + 2]) * m;
    }
    const nx = nrm8[3 * v] / 127, ny = nrm8[3 * v + 1] / 127, nz = nrm8[3 * v + 2] / 127;
    cx = a1 * nz - a2 * ny + a3 * nx; cy = a2 * nx - a0 * nz + a3 * ny; cz = a0 * ny - a1 * nx + a3 * nz;
    out[e + 3] = nx + 2 * (a1 * cz - a2 * cy);
    out[e + 4] = ny + 2 * (a2 * cx - a0 * cz);
    out[e + 5] = nz + 2 * (a0 * cy - a1 * cx);
  }
}
