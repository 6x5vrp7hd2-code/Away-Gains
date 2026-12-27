/** Draws the trainer and the kit with WebGL: lit skin and cloth, soft shadows, and steel that catches the light. */
import eyeMap from '../assets/human/eye.jpg';
import muscleMap from '../assets/human/muscle.jpg';
import skinMap from '../assets/human/skin.jpg';
import whichMap from '../assets/human/which.png';
import { PARTS } from '../assets/human/data';
import { COUNT_V, MUSCLES, mats, pose, rest, shade, tris, uvs } from './human';
import type { Scene } from './moves';
import { add, cross, len, mul, norm, sub } from './rig';
import type { Muscle, V3 } from './rig';

export interface Camera { eye: V3; r: V3; u: V3; f: V3; zoom: [number, number]; spot: [number, number] }

/** Looks from `yaw` degrees round to the front of the figure (0 = its right side) and frames every point given. */
export function frameCamera(points: V3[], yaw: number, pitch: number, aspect: number): Camera {
  const y = (yaw * Math.PI) / 180;
  const p = (pitch * Math.PI) / 180;
  const back: V3 = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
  const f = mul(back, -1);
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const rng = (ax: V3) => points.reduce(([a, b], q) => { const d = q[0] * ax[0] + q[1] * ax[1] + q[2] * ax[2]; return [Math.min(a, d), Math.max(b, d)]; }, [1e9, -1e9]);
  const [x0, x1] = rng(r);
  const [y0, y1] = rng(u);
  const [z0, z1] = rng(f);
  const centre = add(add(mul(r, (x0 + x1) / 2), mul(u, (y0 + y1) / 2)), mul(f, (z0 + z1) / 2));
  const half = Math.max((x1 - x0) / 2 / aspect, (y1 - y0) / 2, 0.5) + 0.07;
  const dist = 5.5;
  const z = half / (dist - (z1 - z0) / 2.4);
  const xs = points.map((q) => q[0]);
  const zs = points.map((q) => q[2]);
  return { eye: add(centre, mul(f, -dist)), r, u, f, zoom: [z * aspect, z], spot: [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2] };
}

type M4 = Float32Array;
const m4 = (a: M4, b: M4): M4 => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
};
/** Columns: three directions with their sizes, then the place. */
const place = (x: V3, y: V3, z: V3, at: V3): M4 => new Float32Array([...x, 0, ...y, 0, ...z, 0, ...at, 1]);
const look = (eye: V3, r: V3, u: V3, f: V3): M4 => {
  const d = (a: V3) => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]);
  return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, d(r), d(u), -d(f), 1]);
};
const lens = (zx: number, zy: number, n: number, f: number): M4 => new Float32Array([1 / zx, 0, 0, 0, 0, 1 / zy, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]);

/* ---------------- shapes for the kit ---------------- */

interface Shape { v: number[]; t: number[] }
/** Spins an outline (radius, height, both in the shape's own units) round its axis. */
const lathe = (line: [number, number][], n = 40): Shape => {
  const v: number[] = [];
  const t: number[] = [];
  // Each step of the outline has its own points, so edges stay crisp.
  for (let i = 0; i + 1 < line.length; i++) {
    const [r0, y0] = line[i];
    const [r1, y1] = line[i + 1];
    const l = Math.hypot(r1 - r0, y1 - y0) || 1;
    const nr = (y1 - y0) / l;
    const ny = -(r1 - r0) / l;
    const at = v.length / 6;
    for (let k = 0; k <= n; k++) {
      const a = (k / n) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      v.push(r0 * c, y0, r0 * s, nr * c, ny, nr * s, r1 * c, y1, r1 * s, nr * c, ny, nr * s);
      if (k < n) t.push(at + 2 * k, at + 2 * k + 1, at + 2 * k + 2, at + 2 * k + 2, at + 2 * k + 1, at + 2 * k + 3);
    }
  }
  return { v, t };
};
const tube = (path: V3[], r: number, n = 14): Shape => {
  const v: number[] = [];
  const t: number[] = [];
  path.forEach((p, i) => {
    const d = norm(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
    const a: V3 = [0, 0, 1];
    const b = cross(d, a);
    for (let k = 0; k < n; k++) {
      const w = (k / n) * Math.PI * 2;
      const q = add(mul(a, Math.cos(w)), mul(b, Math.sin(w)));
      v.push(...add(p, mul(q, r)), ...q);
      if (i + 1 < path.length) {
        const k1 = (k + 1) % n;
        t.push(i * n + k, (i + 1) * n + k, i * n + k1, i * n + k1, (i + 1) * n + k, (i + 1) * n + k1);
      }
    }
  });
  return { v, t };
};
const globe = (a = 28, b = 40): Shape => {
  const v: number[] = [];
  const t: number[] = [];
  for (let i = 0; i <= a; i++)
    for (let k = 0; k <= b; k++) {
      const p = (i / a) * Math.PI;
      const w = (k / b) * Math.PI * 2;
      const q: V3 = [Math.sin(p) * Math.cos(w), -Math.cos(p), Math.sin(p) * Math.sin(w)];
      v.push(...q, ...q);
      if (i < a && k < b) {
        const o = i * (b + 1) + k;
        t.push(o, o + b + 1, o + 1, o + 1, o + b + 1, o + b + 2);
      }
    }
  return { v, t };
};
/** A box of half size 1 with its faces separate. */
const cube = (): Shape => {
  const v: number[] = [];
  const t: number[] = [];
  ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as V3[]).forEach((n) => {
    const a: V3 = n[0] ? [0, 1, 0] : [1, 0, 0];
    const b = cross(n, a);
    const at = v.length / 6;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q]) => v.push(...add(add(n, mul(a, p)), mul(b, q)), ...n));
    t.push(at, at + 1, at + 2, at, at + 2, at + 3);
  });
  return { v, t };
};
/** A six-sided dumbbell head with bevelled edges. */
const hexagon = (): Shape => {
  const v: number[] = [];
  const t: number[] = [];
  const line: [number, number][] = [[0, 0], [0.62, 0], [0.86, 0.05], [1.04, 0.2], [1.04, 0.8], [0.86, 0.95], [0.62, 1], [0, 1]];
  for (let i = 0; i + 1 < line.length; i++)
    for (let k = 0; k < 6; k++) {
      const [a0, a1] = [k, k + 1].map((x) => ((x + 0.5) / 6) * Math.PI * 2);
      const p: V3[] = [[line[i][0] * Math.cos(a0), line[i][1], line[i][0] * Math.sin(a0)], [line[i + 1][0] * Math.cos(a0), line[i + 1][1], line[i + 1][0] * Math.sin(a0)], [line[i + 1][0] * Math.cos(a1), line[i + 1][1], line[i + 1][0] * Math.sin(a1)], [line[i][0] * Math.cos(a1), line[i][1], line[i][0] * Math.sin(a1)]];
      const m = (a0 + a1) / 2;
      const dr = line[i + 1][0] - line[i][0];
      const dy = line[i + 1][1] - line[i][1];
      const n = norm([dy * Math.cos(m), -dr, dy * Math.sin(m)]);
      const at = v.length / 6;
      p.forEach((q) => v.push(...q, ...n));
      t.push(at, at + 1, at + 2, at, at + 2, at + 3);
    }
  return { v, t };
};
/** A padded cushion: a box with rounded edges and a slightly full top. Half sizes in metres. */
const cushion = ([a, b, c]: V3): Shape => {
  const v: number[] = [];
  const t: number[] = [];
  const r = Math.min(a, b, c) * 0.62;
  const n = 14;
  ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as V3[]).forEach((f) => {
    const x: V3 = f[0] ? [0, 1, 0] : [1, 0, 0];
    const y = cross(f, x);
    const at = v.length / 6;
    // Points crowd towards the edges, where the curve is.
    const e = (i: number) => { const u = (i / n) * 2 - 1; return Math.sign(u) * Math.abs(u) ** 0.35; };
    for (let i = 0; i <= n; i++)
      for (let k = 0; k <= n; k++) {
        const q = add(add(f, mul(x, e(i))), mul(y, e(k)));
        const p: V3 = [q[0] * a, q[1] * b, q[2] * c];
        const inn: V3 = [Math.max(-a + r, Math.min(a - r, p[0])), Math.max(-b + r, Math.min(b - r, p[1])), Math.max(-c + r, Math.min(c - r, p[2]))];
        const d = norm(sub(p, inn));
        v.push(...add(inn, mul(d, r)), ...d);
        if (i < n && k < n) {
          const o = at + i * (n + 1) + k;
          t.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2);
        }
      }
  });
  return { v, t };
};
const SHAPES: Record<'rod' | 'plate' | 'head' | 'ball' | 'handle' | 'cube' | 'floor', Shape> = {
  rod: lathe([[0, 0], [0.86, 0], [1, 0.004], [1, 0.996], [0.86, 1], [0, 1]], 20),
  // A bumper plate: raised rim, dished face, steel hub.
  plate: lathe([[0.0, 0.06], [0.13, 0.06], [0.14, 0.2], [0.27, 0.2], [0.3, 0.3], [0.7, 0.3], [0.78, 0.06], [0.95, 0.02], [1, 0.16], [1, 0.84], [0.95, 0.98], [0.78, 0.94], [0.7, 0.7], [0.3, 0.7], [0.27, 0.8], [0.14, 0.8], [0.13, 0.94], [0, 0.94]], 56),
  head: hexagon(),
  ball: globe(),
  handle: tube([[-0.056, 0.105, 0], [-0.062, 0.07, 0], [-0.062, 0.04, 0], [-0.055, 0.017, 0], [-0.04, 0.003, 0], [-0.02, -0.001, 0], [0, -0.002, 0], [0.02, -0.001, 0], [0.04, 0.003, 0], [0.055, 0.017, 0], [0.062, 0.04, 0], [0.062, 0.07, 0], [0.056, 0.105, 0]], 0.0155),
  cube: cube(),
  floor: { v: [-9, 0, -9, 0, 1, 0, 9, 0, -9, 0, 1, 0, 9, 0, 9, 0, 1, 0, -9, 0, 9, 0, 1, 0], t: [0, 2, 1, 0, 3, 2] }
};
type Kind = keyof typeof SHAPES | `pad${string}`;

/* ---------------- shaders ---------------- */

const DEPTH_V = 'attribute vec3 p;uniform mat4 M,P;void main(){gl_Position=P*M*vec4(p,1.);}';
const DEPTH_F = 'precision mediump float;void main(){gl_FragColor=vec4(1.);}';
const VS = `attribute vec3 p,n;attribute vec2 uv;attribute vec4 a;uniform mat4 M,V,L;varying vec3 w,nn;varying vec2 t;varying vec4 q;varying vec4 s;varying vec3 r0;attribute vec3 r;
void main(){vec4 x=M*vec4(p,1.);w=x.xyz;nn=mat3(M[0].xyz/dot(M[0].xyz,M[0].xyz),M[1].xyz/dot(M[1].xyz,M[1].xyz),M[2].xyz/dot(M[2].xyz,M[2].xyz))*n;t=uv;q=a;r0=r;s=L*x;gl_Position=V*x;}`;
const FS = `#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec3 w,nn,r0;varying vec2 t;varying vec4 q;varying vec4 s;
uniform sampler2D skin,eye,sh,mus,who,lvl;uniform vec3 cam,tone;uniform vec4 feet[6];uniform float ana;uniform vec4 look;uniform vec2 spot;uniform float kind,ready,shOn;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float tap(vec2 u,float z){return step(z,texture2D(sh,u).r);}
float shadow(vec3 n,vec3 l){if(shOn<.5)return 1.;vec3 c=s.xyz/s.w*.5+.5;if(c.x<0.||c.y<0.||c.x>1.||c.y>1.)return 1.;float z=c.z-.0016-.004*(1.-max(dot(n,l),0.));float a=hash(vec3(gl_FragCoord.xy,1.))*6.283;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));float r=0.;
  for(int i=0;i<12;i++){float k=(float(i)+.5)/12.;float g=float(i)*2.39996;r+=tap(c.xy+R*vec2(cos(g),sin(g))*sqrt(k)*.0052,z);}return r/12.;}
vec3 bump(vec3 n,float h,float k){vec3 dx=dFdx(w),dy=dFdy(w);vec3 a=cross(dy,n),b=cross(n,dx);float d=dot(dx,a);vec3 g=(dFdx(h)*a+dFdy(h)*b)*sign(d);return normalize(abs(d)*n-k*g);}
/* What the steel mirrors: pale walls, dark floor, long lights overhead. */
vec3 room(vec3 r,float k){if(ana>.5){float u=smoothstep(-.1,1.,r.y);return mix(vec3(.02),vec3(.16),u)+vec3(1.3)*smoothstep(.75,.92,dot(r,normalize(vec3(.35,.95,.55))));}
  float e=.03+k*.5;vec3 c=mix(vec3(.055,.055,.058),vec3(.36,.365,.37),smoothstep(-.12-k,.10+k,r.y));float lamp=smoothstep(.66-e,.66+e,r.y)*mix(smoothstep(.34,.26,abs(fract(r.x/max(r.y,.2)*1.1)-.5)),.5,smoothstep(.1,.45,k));c+=vec3(1.9,1.88,1.82)*lamp;c+=vec3(.7,.72,.75)*smoothstep(.86-k*.5,.97,dot(r,normalize(vec3(-.75,.35,.55))))*(1.-.5*k);return c;}
float ggx(float nh,float a){float d=nh*nh*(a*a-1.)+1.;return a*a/(3.1416*d*d);}
float fbm(vec3 p){return noise(p)*.5+noise(p*2.1)*.27+noise(p*4.3)*.15+noise(p*9.1)*.08;}
vec3 film(vec3 c){c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
void main(){
  vec3 n=normalize(nn),v=normalize(cam-w);if(!gl_FrontFacing&&kind<1.5)n=-n;
  vec3 key=normalize(vec3(.42,.86,.62)),rim=normalize(vec3(-.75,.45,-.55)),fil=normalize(vec3(.2,.15,.95));
  if(kind>2.5){ /* walls: cast concrete, a panel joint every 1.6 m, black skirting, daylight from high up */
    vec2 h=w.xz-spot;float along=abs(n.x)>.5?w.z:w.x;float up=w.y;
    float f=fbm(vec3(along*1.3,up*1.3,n.x*3.+n.z*7.)),g=noise(vec3(along*9.,up*9.,3.)),fine=noise(vec3(along*70.,up*70.,1.));
    vec3 c=vec3(.40,.405,.41)*(.80+.34*f)*(.95+.08*g)*(.97+.05*fine);
    float pits=smoothstep(.86,.93,noise(vec3(along*58.,up*58.,5.)))*smoothstep(.5,.65,f);c*=1.-.14*pits;
    float jx=abs(fract(along/1.6+.18)-.5)*1.6,jy=abs(fract((up-.25)/1.35)-.5)*1.35;float jn=max(smoothstep(.009,.003,.8-jx),smoothstep(.009,.003,.675-jy));c*=1.-.45*jn;
    vec2 b=vec2(.8-jx,.675-jy)-vec2(.16,.16);c*=1.-.5*smoothstep(.018,.013,length(b));
    c*=mix(1.,.10,smoothstep(.125,.118,up));
    float ed=3.3-max(abs(h.x),abs(h.y));float co=3.3-min(abs(h.x),abs(h.y));
    float occ=(1.-.42*exp(-co*2.6))*(1.-.40*exp(-max(up,0.)*3.2));
    float sun=smoothstep(.0,.18,sin((along*.9+up*.62)*2.1)+.35)*smoothstep(.8,1.7,up)*smoothstep(3.0,2.2,up);
    float li=(.46+.30*smoothstep(0.,2.6,up)+.16*sun)*occ;
    gl_FragColor=vec4(film(c*li*1.55*vec3(1.,.985,.96)),1.);return;}
  vec3 base;float rough=.55,f0=.03,ao=1.,wrap=.0,metal=0.;vec3 glow=vec3(0.);
  if(kind<.5){float m=q.x*255.;ao=q.y;
    if(ana>.5&&(m<.5||m>6.5)){vec2 u=vec2(t.x,1.-t.y);float d=texture2D(mus,u).r;float id=floor(texture2D(who,u).r*17.+.5);vec4 k=texture2D(lvl,vec2((id+.5)/32.,.5));
      base=mix(vec3(.30,.305,.32),k.rgb*1.05,k.a)*(.10+1.02*d*d);if(r0.y>1.665)base*=.4;n=bump(n,d,.0060);rough=.40;f0=.045;wrap=.10;glow=k.rgb*k.a*.045*d;}
    else if(m<.5||m>6.5){
      float leg=smoothstep(.138,.141,r0.y)*step(r0.y,.80);
      if(leg>.5){float f=noise(r0*vec3(26.,9.,26.))+.6*noise(r0*vec3(60.,22.,60.));n=bump(n,f,.0016);float knit=sin(r0.y*2400.)*sin((r0.x+r0.z)*2400.);base=vec3(.021,.022,.026)*(.9+.1*knit);rough=.66;f0=.035;wrap=.08;float hem=smoothstep(.004,.0,abs(r0.y-.150));base*=1.-.5*hem;}
      else{base=pow(texture2D(skin,vec2(t.x,1.-t.y)).rgb,vec3(2.2));if(ready<.5)base=vec3(.40,.23,.155);base*=vec3(.90,.88,.88);wrap=.30;rough=.52;f0=.026;n=bump(n,noise(r0*900.)+.6*noise(r0*2100.),.00014);}
    }
    else if(m<1.5){float f=noise(r0*vec3(11.,5.,11.)+vec3(0.,r0.x*9.,0.))+.55*noise(r0*vec3(24.,10.,24.));n=bump(n,f,.0085);float knit=sin(r0.y*2600.)*sin((r0.x+r0.z)*2600.);base=vec3(.050,.052,.060)*(.93+.09*knit);rough=.86;f0=.025;wrap=.14;}
    else if(m<2.5){float f=noise(r0*vec3(18.,5.,18.));n=bump(n,f,.006);base=vec3(.030,.031,.035);rough=.74;wrap=.07;}
    else if(m<3.5){float y=r0.y;base=vec3(.026,.026,.029);rough=.62;float mesh=noise(r0*vec3(420.));base*=.8+.5*mesh;if(y<.024){base=vec3(.045,.045,.047);rough=.7;}else if(y<.0275)base=vec3(.80,.36,.03);
      float x=t.x;if(y>.058&&x>.38&&x<.70&&n.y>.35){float l=abs(fract(x*17.)-.5);if(l<.16){base=vec3(.09);rough=.8;}}if(t.y>.86)base=vec3(.028);}
    else if(m<5.5){if(ana>.5){base=vec3(.42);}else{base=pow(texture2D(eye,vec2(t.x,1.-t.y)).rgb,vec3(2.2));if(ready<.5)base=vec3(.6);}rough=.12;f0=.05;wrap=.2;ao*=.75;}
    else{float layer=t.x,edge=t.y;vec3 c=r0*1000.;float strand=hash(floor(c*1.5));float fade=smoothstep(1.60,1.70,r0.y);if(strand<.14+layer*.62||edge<.16+layer*.62*(.25+strand)||layer>.35+.65*fade+.1*strand)discard;base=mix(vec3(.010,.0075,.006),vec3(.030,.020,.014),layer)*(.7+.6*strand);rough=.8;f0=.03;wrap=.2;ao=mix(.4,1.,layer);if(ana>.5)base=vec3(.10,.10,.105);}
  }else if(kind<1.5){base=tone;rough=look.x;metal=look.y;f0=mix(.04,1.,metal);if(look.z>.5){float g=noise(w*vec3(170.));n=bump(n,g,.00028);base*=.90+.20*g;}
    if(look.w>2.5){float g=noise(r0*vec3(150.));n=bump(n,g,.00022);} /* vinyl */
    else if(look.w>1.5){float k=sin(r0.y*640.+atan(r0.z,r0.x)*9.)*sin(r0.y*640.-atan(r0.z,r0.x)*9.);float grip=smoothstep(.04,.07,abs(r0.y-.5))*smoothstep(.36,.34,abs(r0.y-.5));base*=1.-.30*grip*smoothstep(.1,-.4,k);rough=mix(rough,.5,grip);}
    else if(look.w>.5){float d=length(r0.xz);float s1=smoothstep(.008,.0,abs(d-.865)-.012);base=mix(base,vec3(.80,.36,.03),s1);if(d<.275){base=vec3(.55,.56,.58);metal=.8;f0=.9;rough=.36;}}
  }else{ /* floor */
    vec2 h=w.xz-spot;float d=length(h*vec2(.62,.8));float g=noise(w*vec3(90.,1.,90.)),g2=noise(w*vec3(260.,1.,260.)),big=fbm(vec3(w.x*1.1,2.,w.z*1.1));
    float sd=shadow(n,key);float con=1.;for(int i=0;i<6;i++){if(feet[i].w>0.){vec2 e=w.xz-feet[i].xy;con*=1.-feet[i].z*exp(-dot(e,e)/(feet[i].w*feet[i].w));}}
    if(ana>.5){float pool=smoothstep(2.0,.1,d);vec3 c=mix(vec3(.0095,.0095,.0105),vec3(.075,.075,.08),pool)*(.35+.65*mix(.45,1.,sd))*con;gl_FragColor=vec4(film(c),1.);return;}
    base=vec3(.115,.117,.12)*(.70+.55*big)*(.90+.18*g);base=mix(base,vec3(.30,.30,.31),smoothstep(.83,.90,g2)*.55);base*=1.-.25*smoothstep(.12,.06,g2);
    float sq=max(smoothstep(.007,.002,abs(abs(fract(w.x)-.5)-.5)),smoothstep(.007,.002,abs(abs(fract(w.z)-.5)-.5)));base*=1.-.38*sq;
    float ed=3.3-max(abs(h.x),abs(h.y));float occ=1.-.45*exp(-max(ed,0.)*2.4);
    vec3 c=base*((.62+1.05*max(dot(n,key),0.)*sd)*con)*occ;
    vec3 rr=reflect(-v,n);float fr=.03+.5*pow(1.-max(dot(n,v),0.),5.);c+=room(rr,.12)*fr*.55*(.4+.6*sd)*con*occ;
    gl_FragColor=vec4(film(c*1.12),1.);return;}
  float nv=max(dot(n,v),.02);float sd=shadow(n,key);
  float d0=dot(n,key);vec3 dif=vec3(max(d0,0.));if(wrap>0.){vec3 wr=vec3(wrap,wrap*.42,wrap*.26);if(ana>.5)wr=vec3(wrap);dif=clamp((vec3(d0)+wr)/((1.+wr)*(1.+wr)),0.,1.);}
  vec3 lit=dif*sd*vec3(2.45,2.38,2.25);
  lit+=max(dot(n,rim)+wrap*.4,0.)*(ana>.5?vec3(.62,.60,.58):vec3(.50,.52,.55))*ao;lit+=max(dot(n,fil)*.7+.3,0.)*vec3(.50,.51,.53)*ao;
  lit+=mix(vec3(.24,.225,.215),vec3(.74,.75,.77),n.y*.5+.5)*ao*ao*(ana>.5?.42:1.);
  vec3 F0=mix(vec3(f0),base,metal);float fr=pow(1.-nv,5.);vec3 F=F0+(1.-F0)*fr*(1.-rough)*.7;
  vec3 h=normalize(key+v);float a=rough*rough;float sp=ggx(max(dot(n,h),0.),a)*.25/(max(d0,.1)*.5+.5)*max(d0,0.);vec3 spec=F*min(sp,6.)*sd*vec3(2.4,2.35,2.25);
  vec3 h2=normalize(rim+v);spec+=F*min(ggx(max(dot(n,h2),0.),a)*.25,4.)*max(dot(n,rim),0.)*vec3(.6,.62,.66)*ao;
  float cloth=kind<.5&&ana<.5&&wrap<.2?1.:0.;spec+=F*room(reflect(-v,n),rough)*mix(.9,.30,rough)*ao*(1.+metal*1.1)*(1.-.72*cloth);spec*=1.-.45*cloth;
  gl_FragColor=vec4(film((base*(1.-metal)*lit*.42+spec+glow)*1.08),1.);
}`;

const SHADOW = 1024;
const KEY: V3 = norm([0.42, 0.86, 0.62]);
/** Colour, roughness, metal, grain for each kind of kit. */
const FINISH: [V3, number, number, number][] = [[[0.034, 0.035, 0.038], 0.46, 0, 1], [[0.62, 0.63, 0.65], 0.30, 0.82, 0], [[0.75, 0.33, 0.02], 0.34, 0, 0], [[0.022, 0.022, 0.024], 0.40, 0, 0], [[0.10, 0.10, 0.105], 0.42, 0.5, 0]];
/** Strong and light amber for the muscles that do most and those that help. */
const LIT: V3 = [0.96, 0.30, 0.012];
const PALE: V3 = [0.86, 0.40, 0.10];
interface Item { kind: Kind; m: M4; tone: number; mark?: number }
/** How brightly each muscle is lit, 0 to 1. */
export type Levels = Partial<Record<Muscle, number>>;

export class Stage {
  private gl: WebGLRenderingContext;
  private at: Record<string, WebGLUniformLocation | null> = {};
  private main: WebGLProgram;
  private depth: WebGLProgram;
  private shapes = {} as Record<string, { v: WebGLBuffer; t: WebGLBuffer; n: number }>;
  private skinBuf: WebGLBuffer;
  private fixed: WebGLBuffer;
  private restBuf: WebGLBuffer;
  private index: WebGLBuffer;
  private buf = new Float32Array(COUNT_V * 6);
  private map: { fb: WebGLFramebuffer; tex: WebGLTexture } | null = null;
  private tex: WebGLTexture[] = [];
  private lit = '?';
  private lamp: WebGLTexture;
  private asked = false;
  /** Goes up as each picture arrives, so a still view knows to redraw. */
  ready = 0;

  /** Throws if the browser has no WebGL. */
  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    if (!gl) throw new Error('no webgl');
    this.gl = gl;
    if (!gl.getExtension('OES_standard_derivatives')) throw new Error('old webgl');
    const make = (type: number, src: string) => {
      const x = gl.createShader(type) as WebGLShader;
      gl.shaderSource(x, src);
      gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) ?? 'shader');
      return x;
    };
    const link = (v: string, f: string) => {
      const p = gl.createProgram() as WebGLProgram;
      gl.attachShader(p, make(gl.VERTEX_SHADER, v));
      gl.attachShader(p, make(gl.FRAGMENT_SHADER, f));
      ['p', 'n', 'uv', 'a', 'r'].forEach((x, i) => gl.bindAttribLocation(p, i, x));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
      return p;
    };
    this.main = link(VS, FS);
    this.depth = link(DEPTH_V, DEPTH_F);
    const fill = (kind: number, data: BufferSource) => {
      const b = gl.createBuffer() as WebGLBuffer;
      gl.bindBuffer(kind, b);
      gl.bufferData(kind, data, gl.STATIC_DRAW);
      return b;
    };
    (Object.keys(SHAPES) as (keyof typeof SHAPES)[]).forEach((k) => {
      this.shapes[k] = { v: fill(gl.ARRAY_BUFFER, new Float32Array(SHAPES[k].v)), t: fill(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(SHAPES[k].t)), n: SHAPES[k].t.length };
    });
    this.skinBuf = gl.createBuffer() as WebGLBuffer;
    this.fixed = gl.createBuffer() as WebGLBuffer;
    this.restBuf = fill(gl.ARRAY_BUFFER, rest);
    this.index = fill(gl.ELEMENT_ARRAY_BUFFER, tris);
    if (gl.getExtension('WEBGL_depth_texture')) {
      const tex = gl.createTexture() as WebGLTexture;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT, SHADOW, SHADOW, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      this.smooth(gl.NEAREST, false);
      const colour = gl.createTexture() as WebGLTexture;
      gl.bindTexture(gl.TEXTURE_2D, colour);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SHADOW, SHADOW, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      this.smooth(gl.NEAREST, false);
      const fb = gl.createFramebuffer() as WebGLFramebuffer;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colour, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) this.map = { fb, tex };
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    this.lamp = gl.createTexture() as WebGLTexture;
    this.load(0, skinMap, [184, 130, 104]);
    this.load(1, eyeMap, [184, 130, 104]);
    this.load(2, '', [230, 230, 230]);
    this.load(3, '', [240, 240, 240]);
    const b = new ArrayBuffer(COUNT_V * 12);
    const f = new Float32Array(b);
    const c = new Uint8Array(b);
    for (let i = 0; i < COUNT_V; i++) {
      f[3 * i] = uvs[2 * i];
      f[3 * i + 1] = uvs[2 * i + 1];
      c[12 * i + 8] = mats[i];
      c[12 * i + 9] = shade[i];
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fixed);
    gl.bufferData(gl.ARRAY_BUFFER, b, gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);
  }

  private smooth(f: number, mip: boolean): void {
    const gl = this.gl;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  private u(name: string): WebGLUniformLocation | null {
    if (!(name in this.at)) this.at[name] = this.gl.getUniformLocation(this.main, name);
    return this.at[name];
  }

  /** A picture for the shader: one flat colour until the file arrives. */
  private load(i: number, src: string, flat: number[]): void {
    const gl = this.gl;
    const tex = this.tex[i] ?? (gl.createTexture() as WebGLTexture);
    if (!this.tex[i]) {
      this.tex[i] = tex;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(flat));
      this.smooth(gl.NEAREST, false);
    }
    if (!src) return;
    const img = new Image();
    img.onload = () => {
      if (gl.isContextLost()) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      // The map of which muscle is where must not be blended.
      if (i === 3) this.smooth(gl.NEAREST, false);
      else {
        gl.generateMipmap(gl.TEXTURE_2D);
        this.smooth(gl.LINEAR, true);
      }
      this.ready++;
    };
    img.src = src;
  }

  /** Lights the muscles; only sent again when they change. */
  private paint(on: Levels): void {
    if (!this.asked) {
      this.asked = true;
      this.load(2, muscleMap, []);
      this.load(3, whichMap, []);
    }
    const key = JSON.stringify(on);
    if (key === this.lit) return;
    this.lit = key;
    const b = new Uint8Array(32 * 4);
    MUSCLES.forEach((m, i) => {
      const k = on[m] ?? 0;
      if (!k) return;
      const mixed = PALE.map((v, c) => v + (LIT[c] - v) * Math.min(1, k));
      mixed.forEach((v, c) => (b[4 * i + c] = Math.round(v * 255)));
      b[4 * i + 3] = Math.round(255 * Math.min(1, 0.5 + 0.55 * k));
    });
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.lamp);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 32, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, b);
    this.smooth(gl.NEAREST, false);
  }

  /** A cushion of this size, made once. */
  private pad(h: V3): Kind {
    const k = `pad${h.map((x) => x.toFixed(3)).join()}` as Kind;
    if (!this.shapes[k]) {
      const gl = this.gl;
      const q = cushion(h);
      const fill = (kind: number, data: BufferSource) => {
        const b = gl.createBuffer() as WebGLBuffer;
        gl.bindBuffer(kind, b);
        gl.bufferData(kind, data, gl.STATIC_DRAW);
        return b;
      };
      this.shapes[k] = { v: fill(gl.ARRAY_BUFFER, new Float32Array(q.v)), t: fill(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(q.t)), n: q.t.length };
    }
    return k;
  }

  private kit(g: Scene['gear']): Item[] {
    const out: Item[] = [];
    const along = (a: V3, b: V3, r: number): M4 => {
      const d = sub(b, a);
      const y = norm(d);
      const x = norm(cross(y, Math.abs(y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      return place(mul(x, r), d, mul(cross(x, y), r), a);
    };
    g.rods.forEach((r) => len(sub(r.b, r.a)) > 1e-3 && out.push({ kind: 'rod', m: along(r.a, r.b, r.r), tone: r.tone, mark: r.tone === 1 && r.r > 0.0135 && r.r < 0.017 ? 2 : r.tone === 3 ? 3 : 0 }));
    g.discs.forEach((d) => out.push({ kind: d.r > 0.1 ? 'plate' : 'head', m: along(d.a, d.b, d.r), tone: d.tone, mark: d.r > 0.1 ? 1 : 0 }));
    g.boxes.forEach((b) => {
      const t = (b.rot * Math.PI) / 180;
      const x: V3 = [Math.cos(t), Math.sin(t), 0];
      const y: V3 = [-Math.sin(t), Math.cos(t), 0];
      if (b.tone === 3) {
        out.push({ kind: this.pad(b.h), m: place(x, y, [0, 0, 1], b.c), tone: 3, mark: 3 });
        // A steel plate under the cushion, away from the person.
        const s = b.rot || b.h[0] < b.h[1] ? (b.h[0] < b.h[1] ? mul(x, -(b.h[0] + 0.008)) : mul(y, -(b.h[1] + 0.008))) : mul(y, -(b.h[1] + 0.008));
        const thin = b.h[0] < b.h[1];
        out.push({ kind: 'cube', m: place(mul(x, thin ? 0.008 : b.h[0] * 0.86), mul(y, thin ? b.h[1] * 0.86 : 0.008), [0, 0, b.h[2] * 0.62], add(b.c, s)), tone: 4 });
      } else out.push({ kind: 'cube', m: place(mul(x, b.h[0]), mul(y, b.h[1]), [0, 0, b.h[2]], b.c), tone: b.tone });
    });
    g.bells.forEach((b) => {
      const z = cross(b.n, b.d);
      out.push({ kind: 'handle', m: place(b.n, b.d, z, b.g), tone: 4 });
      out.push({ kind: 'ball', m: place(mul(b.n, 0.098), mul(b.d, 0.093), mul(z, 0.098), add(b.g, mul(b.d, 0.166))), tone: 2 });
    });
    return out;
  }

  /** In the gym, or with the skin off and these muscles lit. */
  draw(s: Scene, cam: Camera, lit: Levels | null = null): void {
    const gl = this.gl;
    if (lit) this.paint(lit);
    pose(s.body, s.gear, s.under, this.buf);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skinBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.buf, gl.DYNAMIC_DRAW);
    const items = this.kit(s.gear);
    const one = place([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]);
    const link = (i: number, b: WebGLBuffer, n: number, type: number, norma: boolean, stride: number, off: number) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, type, norma, stride, off);
    };
    // Sunlight-style shadow map around the figure.
    const mid: V3 = [cam.spot[0], 0.8, cam.spot[1]];
    const lr = norm(cross([0, 1, 0], KEY));
    const lu = cross(KEY, lr);
    const lv = look(add(mid, mul(KEY, 4)), lr, lu, mul(KEY, -1));
    const w = 1.75;
    const lp = new Float32Array([1 / w, 0, 0, 0, 0, 1 / w, 0, 0, 0, 0, -2 / 7, 0, 0, 0, -(0.5 + 7.5) / 7, 1]);
    const light = m4(lp, lv);
    const people = PARTS.eye[0] + PARTS.eye[1];
    if (this.map) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.map.fb);
      gl.viewport(0, 0, SHADOW, SHADOW);
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      gl.useProgram(this.depth);
      [1, 2, 3, 4].forEach((i) => gl.disableVertexAttribArray(i));
      gl.uniformMatrix4fv(gl.getUniformLocation(this.depth, 'P'), false, light);
      const M = gl.getUniformLocation(this.depth, 'M');
      gl.uniformMatrix4fv(M, false, one);
      link(0, this.skinBuf, 3, gl.FLOAT, false, 24, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.index);
      gl.drawElements(gl.TRIANGLES, people, gl.UNSIGNED_SHORT, 0);
      items.forEach((x) => {
        const q = this.shapes[x.kind];
        gl.uniformMatrix4fv(M, false, x.m);
        link(0, q.v, 3, gl.FLOAT, false, 24, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.t);
        gl.drawElements(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    if (lit) gl.clearColor(0.075, 0.075, 0.08, 1);
    else gl.clearColor(0.5, 0.5, 0.5, 1);
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.main);
    gl.uniformMatrix4fv(this.u('V'), false, m4(lens(cam.zoom[0], cam.zoom[1], 1.5, 16), look(cam.eye, cam.r, cam.u, cam.f)));
    gl.uniformMatrix4fv(this.u('L'), false, light);
    gl.uniform3fv(this.u('cam'), new Float32Array(cam.eye));
    gl.uniform2fv(this.u('spot'), new Float32Array(cam.spot));
    gl.uniform1f(this.u('ready'), this.ready);
    gl.uniform1f(this.u('shOn'), this.map ? 1 : 0);
    gl.uniform1f(this.u('ana'), lit ? 1 : 0);
    // Soft contact shadows where the body meets the floor.
    const o = s.body;
    const low: number[] = [];
    [...o.an, ...o.grip, o.pelvis, o.neck].forEach((p, i) => {
      const lift = Math.max(0, p[1] - (i < 2 ? 0.09 : i < 4 ? 0.04 : 0.16));
      const toe = i < 2 ? mul(o.toeDir[i], 0.07) : ([0, 0, 0] as V3);
      low.push(p[0] + toe[0], p[2] + toe[2], Math.max(0, 0.62 - lift * 1.5), (i < 2 ? 0.12 : i < 4 ? 0.08 : 0.24) + lift * 0.5);
    });
    gl.uniform4fv(this.u('feet[0]'), new Float32Array(low));
    [this.tex[0], this.tex[1], this.map?.tex ?? this.tex[1], this.tex[2], this.tex[3], this.lamp].forEach((x, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, x);
      gl.uniform1i(this.u(['skin', 'eye', 'sh', 'mus', 'who', 'lvl'][i]), i);
    });
    gl.activeTexture(gl.TEXTURE0);
    // The trainer
    gl.uniform1f(this.u('kind'), 0);
    gl.uniformMatrix4fv(this.u('M'), false, one);
    link(0, this.skinBuf, 3, gl.FLOAT, false, 24, 0);
    link(1, this.skinBuf, 3, gl.FLOAT, false, 24, 12);
    link(2, this.fixed, 2, gl.FLOAT, false, 12, 0);
    link(3, this.fixed, 4, gl.UNSIGNED_BYTE, true, 12, 8);
    link(4, this.restBuf, 3, gl.FLOAT, false, 12, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.index);
    const parts = lit ? [PARTS.skin, PARTS.eye, PARTS.hair, PARTS.under] : [[0, PARTS.under[0]]];
    parts.forEach(([from, n]) => gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, from * 2));
    // The kit and the floor
    [2, 3].forEach((i) => gl.disableVertexAttribArray(i));
    const shape = (k: Kind, m: M4) => {
      const q = this.shapes[k];
      gl.uniformMatrix4fv(this.u('M'), false, m);
      link(0, q.v, 3, gl.FLOAT, false, 24, 0);
      link(1, q.v, 3, gl.FLOAT, false, 24, 12);
      link(4, q.v, 3, gl.FLOAT, false, 24, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.t);
      gl.drawElements(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0);
    };
    gl.uniform1f(this.u('kind'), 1);
    items.forEach((x) => {
      const [c, r, m, g] = FINISH[x.tone];
      gl.uniform3fv(this.u('tone'), new Float32Array(c));
      gl.uniform4f(this.u('look'), r, m, g, x.mark ?? 0);
      shape(x.kind, x.m);
    });
    gl.uniform1f(this.u('kind'), 2);
    shape('floor', one);
    if (!lit) {
      // Four walls round the lifter; the ones between them and the camera are left out.
      gl.uniform1f(this.u('kind'), 3);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      shape('cube', place([-3.3, 0, 0], [0, 2.6, 0], [0, 0, 3.3], [cam.spot[0], 2.59, cam.spot[1]]));
      gl.disable(gl.CULL_FACE);
    }
  }

  close(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
