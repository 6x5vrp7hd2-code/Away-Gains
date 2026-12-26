/** Draws the trainer and the kit with WebGL: lit skin and cloth, soft shadows, and steel that catches the light. */
import eyeMap from '../assets/human/eye.jpg';
import skinMap from '../assets/human/skin.jpg';
import { PARTS } from '../assets/human/data';
import { COUNT_V, heatOf, mats, pose, rest, shade, tris, uvs } from './human';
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
const SHAPES: Record<'rod' | 'plate' | 'head' | 'ball' | 'handle' | 'cube' | 'floor', Shape> = {
  rod: lathe([[0, 0], [0.86, 0], [1, 0.004], [1, 0.996], [0.86, 1], [0, 1]], 20),
  // A bumper plate: raised rim, dished face, steel hub.
  plate: lathe([[0.0, 0.06], [0.13, 0.06], [0.14, 0.2], [0.27, 0.2], [0.3, 0.3], [0.7, 0.3], [0.78, 0.06], [0.95, 0.02], [1, 0.16], [1, 0.84], [0.95, 0.98], [0.78, 0.94], [0.7, 0.7], [0.3, 0.7], [0.27, 0.8], [0.14, 0.8], [0.13, 0.94], [0, 0.94]], 56),
  head: lathe([[0, 0], [0.8, 0], [0.96, 0.1], [1, 0.26], [1, 0.74], [0.96, 0.9], [0.8, 1], [0, 1]], 36),
  ball: globe(),
  handle: tube([[-0.056, 0.105, 0], [-0.062, 0.07, 0], [-0.062, 0.04, 0], [-0.055, 0.017, 0], [-0.04, 0.003, 0], [-0.02, -0.001, 0], [0, -0.002, 0], [0.02, -0.001, 0], [0.04, 0.003, 0], [0.055, 0.017, 0], [0.062, 0.04, 0], [0.062, 0.07, 0], [0.056, 0.105, 0]], 0.0155),
  cube: cube(),
  floor: { v: [-9, 0, -9, 0, 1, 0, 9, 0, -9, 0, 1, 0, 9, 0, 9, 0, 1, 0, -9, 0, 9, 0, 1, 0], t: [0, 2, 1, 0, 3, 2] }
};
type Kind = keyof typeof SHAPES;

/* ---------------- shaders ---------------- */

const DEPTH_V = 'attribute vec3 p;uniform mat4 M,P;void main(){gl_Position=P*M*vec4(p,1.);}';
const DEPTH_F = 'precision mediump float;void main(){gl_FragColor=vec4(1.);}';
const VS = `attribute vec3 p,n;attribute vec2 uv;attribute vec4 a;uniform mat4 M,V,L;varying vec3 w,nn;varying vec2 t;varying vec4 q;varying vec4 s;varying vec3 r0;attribute vec3 r;
void main(){vec4 x=M*vec4(p,1.);w=x.xyz;nn=mat3(M[0].xyz/dot(M[0].xyz,M[0].xyz),M[1].xyz/dot(M[1].xyz,M[1].xyz),M[2].xyz/dot(M[2].xyz,M[2].xyz))*n;t=uv;q=a;r0=r;s=L*x;gl_Position=V*x;}`;
const FS = `#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec3 w,nn,r0;varying vec2 t;varying vec4 q;varying vec4 s;
uniform sampler2D skin,eye,sh;uniform vec3 cam,tone;uniform vec4 look;uniform vec2 spot;uniform float kind,ready,shOn;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float tap(vec2 u,float z){return step(z,texture2D(sh,u).r);}
float shadow(vec3 n,vec3 l){if(shOn<.5)return 1.;vec3 c=s.xyz/s.w*.5+.5;if(c.x<0.||c.y<0.||c.x>1.||c.y>1.)return 1.;float z=c.z-.0016-.004*(1.-max(dot(n,l),0.));float a=hash(vec3(gl_FragCoord.xy,1.))*6.283;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));float r=0.;
  for(int i=0;i<12;i++){float k=(float(i)+.5)/12.;float g=float(i)*2.39996;r+=tap(c.xy+R*vec2(cos(g),sin(g))*sqrt(k)*.0052,z);}return r/12.;}
vec3 bump(vec3 n,float h,float k){vec3 dx=dFdx(w),dy=dFdy(w);vec3 a=cross(dy,n),b=cross(n,dx);float d=dot(dx,a);vec3 g=(dFdx(h)*a+dFdy(h)*b)*sign(d);return normalize(abs(d)*n-k*g);}
/* Studio lights for the steel to mirror: a softbox above, a strip each side, dark floor. */
vec3 room(vec3 r){float up=smoothstep(-.1,1.,r.y);vec3 c=mix(vec3(.022,.019,.017),vec3(.10,.10,.11),up);c+=vec3(1.5,1.42,1.3)*smoothstep(.72,.9,dot(r,normalize(vec3(.35,.95,.55))));c+=vec3(.55,.36,.16)*smoothstep(.80,.95,dot(r,normalize(vec3(-.8,.25,-.55))));c+=vec3(.35,.38,.42)*smoothstep(.82,.96,dot(r,normalize(vec3(.3,.2,.93))));return c;}
float ggx(float nh,float a){float d=nh*nh*(a*a-1.)+1.;return a*a/(3.1416*d*d);}
void main(){
  vec3 n=normalize(nn),v=normalize(cam-w);if(!gl_FrontFacing&&kind<1.5)n=-n;
  vec3 key=normalize(vec3(.42,.86,.62)),rim=normalize(vec3(-.75,.45,-.55)),fil=normalize(vec3(.2,.15,.95));
  vec3 base;float rough=.55,f0=.03,ao=1.,wrap=.0,metal=0.;vec3 glow=vec3(0.);
  if(kind<.5){float m=q.x*255.;ao=q.y;float heat=q.z;
    if(m<.5){base=pow(texture2D(skin,vec2(t.x,1.-t.y)).rgb,vec3(2.2));if(ready<.5)base=vec3(.40,.23,.155);wrap=.32;rough=.46;f0=.028;n=bump(n,noise(r0*900.)+.6*noise(r0*2100.),.00011);}
    else if(m<1.5){float f=noise(r0*vec3(14.,6.,14.))+.5*noise(r0*vec3(30.,13.,30.));n=bump(n,f,.0035);float knit=sin(r0.y*2600.)*sin((r0.x+r0.z)*2600.);base=vec3(.215,.22,.23)*(.95+.05*knit);rough=.92;f0=.02;wrap=.12;}
    else if(m<2.5){float f=noise(r0*vec3(18.,5.,18.));n=bump(n,f,.005);base=vec3(.018,.018,.021);rough=.8;wrap=.05;float hem=smoothstep(.0,.004,abs(abs(r0.z)-.1)-.0);if(r0.y<.706&&r0.y>.7)base=vec3(.0);}
    else if(m<3.5){float y=r0.y;base=vec3(.022,.022,.025);rough=.62;float mesh=noise(r0*vec3(420.));base*=.8+.5*mesh;if(y<.027){base=vec3(.78,.76,.72);rough=.55;}else if(y<.0325)base=vec3(.80,.36,.03);
      float x=t.x;if(y>.058&&x>.38&&x<.70&&n.y>.35){float l=abs(fract(x*17.)-.5);if(l<.2){base=vec3(.72);rough=.8;}}if(t.y>.86)base=vec3(.028);}
    else if(m<5.5){base=pow(texture2D(eye,vec2(t.x,1.-t.y)).rgb,vec3(2.2));if(ready<.5)base=vec3(.6);rough=.12;f0=.05;wrap=.2;ao*=.75;}
    else{float layer=t.x,edge=t.y;vec3 c=r0*vec3(1.)*1000.;float strand=hash(floor(c*1.15));if(strand<.18+layer*.62||edge<.16+layer*.62*(.25+strand))discard;base=mix(vec3(.008,.0055,.004),vec3(.036,.023,.015),layer);rough=.88;f0=.02;wrap=.25;ao=mix(.35,1.,layer);}
    if(heat>.02&&m<2.5){float h=smoothstep(.12,.85,heat);vec3 hot=vec3(.95,.38,.015);base=mix(base,mix(hot,hot*(base/(dot(base,vec3(.33))+.02)),.45),h*(m<.5?.34:.42));glow=hot*h*.03;}
  }else if(kind<1.5){base=tone;rough=look.x;metal=look.y;f0=mix(.04,1.,metal);if(look.z>.5){float g=noise(w*vec3(260.));n=bump(n,g,.0006);base*=.85+.3*g;}}
  else{float d=length((w.xz-spot)*vec2(.62,.8));float g=noise(w*vec3(60.,1.,60.))*.5+noise(w*vec3(240.,1.,240.))*.5;base=vec3(.050,.045,.042)*(.75+.5*g);rough=.55+.25*g;float pool=smoothstep(2.1,.1,d);float sd=shadow(n,key);
    vec3 c=base*(.10+1.45*sd*max(dot(n,key),0.))*pool*vec3(1.,.93,.84);vec3 rr=reflect(-v,n);c+=room(rr)*(.02+.16*pow(1.-max(dot(n,v),0.),4.))*pool*.55*(.35+.65*sd);
    c=mix(vec3(.0024),c,clamp(pool*1.15,0.,1.));c=c*1.25;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);return;}
  float nv=max(dot(n,v),.02);float sd=shadow(n,key);
  float d0=dot(n,key);vec3 dif=vec3(max(d0,0.));if(wrap>0.){vec3 wr=vec3(wrap,wrap*.38,wrap*.22);dif=clamp((vec3(d0)+wr)/((1.+wr)*(1.+wr)),0.,1.);}
  vec3 lit=dif*sd*vec3(3.0,2.78,2.48);
  lit+=max(dot(n,rim)+wrap*.4,0.)*vec3(.62,.44,.26)*ao;lit+=max(dot(n,fil)*.7+.3,0.)*vec3(.36,.38,.42)*ao;
  lit+=mix(vec3(.10,.075,.06),vec3(.34,.34,.36),n.y*.5+.5)*ao*ao;
  vec3 F0=mix(vec3(f0),base,metal);float fr=pow(1.-nv,5.);vec3 F=F0+(1.-F0)*fr*(1.-rough)*.7;
  vec3 h=normalize(key+v);float a=rough*rough;float sp=ggx(max(dot(n,h),0.),a)*.25/(max(d0,.1)*.5+.5)*max(d0,0.);vec3 spec=F*min(sp,6.)*sd*vec3(3.0,2.8,2.5);
  if(kind<.5&&wrap>.3){float s2=ggx(max(dot(n,h),0.),.12)*.02*max(d0,0.);spec+=vec3(s2)*sd;}
  vec3 h2=normalize(rim+v);spec+=F*min(ggx(max(dot(n,h2),0.),a)*.25,4.)*max(dot(n,rim),0.)*vec3(.9,.62,.34)*ao;
  spec+=F*room(reflect(-v,n))*mix(.9,.25,rough)*ao*(1.+metal*1.6);
  vec3 c=base*(1.-metal)*lit*.42+spec+glow;
  c*=1.05;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);
}`;

const SHADOW = 1024;
const KEY: V3 = norm([0.42, 0.86, 0.62]);
/** Colour, roughness, metal, grain for each kind of kit. */
const FINISH: [V3, number, number, number][] = [[[0.03, 0.03, 0.033], 0.5, 0, 1], [[0.66, 0.67, 0.69], 0.34, 0.72, 0], [[0.75, 0.33, 0.02], 0.34, 0, 0], [[0.03, 0.028, 0.027], 0.55, 0, 1], [[0.10, 0.10, 0.105], 0.42, 0.5, 0]];
interface Item { kind: Kind; m: M4; tone: number }

export class Stage {
  private gl: WebGLRenderingContext;
  private at: Record<string, WebGLUniformLocation | null> = {};
  private main: WebGLProgram;
  private depth: WebGLProgram;
  private shapes = {} as Record<Kind, { v: WebGLBuffer; t: WebGLBuffer; n: number }>;
  private skinBuf: WebGLBuffer;
  private fixed: WebGLBuffer;
  private restBuf: WebGLBuffer;
  private index: WebGLBuffer;
  private buf = new Float32Array(COUNT_V * 6);
  private map: { fb: WebGLFramebuffer; tex: WebGLTexture } | null = null;
  private tex: WebGLTexture[] = [];
  private lit = '?';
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
    (Object.keys(SHAPES) as Kind[]).forEach((k) => {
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
    [skinMap, eyeMap].forEach((src, i) => {
      const tex = gl.createTexture() as WebGLTexture;
      this.tex[i] = tex;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([184, 130, 104]));
      const img = new Image();
      img.onload = () => {
        if (gl.isContextLost()) return;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        this.smooth(gl.LINEAR, true);
        this.ready++;
      };
      img.src = src;
    });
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

  /** Which points light up; only sent again when the muscles change. */
  private paint(m: Muscle[]): void {
    const key = m.join();
    if (key === this.lit) return;
    this.lit = key;
    const heat = heatOf(m);
    const b = new ArrayBuffer(COUNT_V * 12);
    const f = new Float32Array(b);
    const c = new Uint8Array(b);
    for (let i = 0; i < COUNT_V; i++) {
      f[3 * i] = uvs[2 * i];
      f[3 * i + 1] = uvs[2 * i + 1];
      c[12 * i + 8] = mats[i];
      c[12 * i + 9] = shade[i];
      c[12 * i + 10] = heat[i];
    }
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fixed);
    gl.bufferData(gl.ARRAY_BUFFER, b, gl.STATIC_DRAW);
  }

  private kit(g: Scene['gear']): Item[] {
    const out: Item[] = [];
    const along = (a: V3, b: V3, r: number): M4 => {
      const d = sub(b, a);
      const y = norm(d);
      const x = norm(cross(y, Math.abs(y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      return place(mul(x, r), d, mul(cross(x, y), r), a);
    };
    g.rods.forEach((r) => len(sub(r.b, r.a)) > 1e-3 && out.push({ kind: 'rod', m: along(r.a, r.b, r.r), tone: r.tone }));
    g.discs.forEach((d) => out.push({ kind: d.r > 0.1 ? 'plate' : 'head', m: along(d.a, d.b, d.r), tone: d.tone }));
    g.boxes.forEach((b) => {
      const t = (b.rot * Math.PI) / 180;
      const x: V3 = [Math.cos(t), Math.sin(t), 0];
      const y: V3 = [-Math.sin(t), Math.cos(t), 0];
      out.push({ kind: 'cube', m: place(mul(x, b.h[0]), mul(y, b.h[1]), [0, 0, b.h[2]], b.c), tone: b.tone });
    });
    g.bells.forEach((b) => {
      const z = cross(b.n, b.d);
      out.push({ kind: 'handle', m: place(b.n, b.d, z, b.g), tone: 4 });
      out.push({ kind: 'ball', m: place(mul(b.n, 0.098), mul(b.d, 0.093), mul(z, 0.098), add(b.g, mul(b.d, 0.166))), tone: 2 });
    });
    return out;
  }

  draw(s: Scene, cam: Camera): void {
    const gl = this.gl;
    this.paint(s.m);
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
    gl.clearColor(0.031, 0.031, 0.031, 1);
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.main);
    gl.uniformMatrix4fv(this.u('V'), false, m4(lens(cam.zoom[0], cam.zoom[1], 1.5, 16), look(cam.eye, cam.r, cam.u, cam.f)));
    gl.uniformMatrix4fv(this.u('L'), false, light);
    gl.uniform3fv(this.u('cam'), new Float32Array(cam.eye));
    gl.uniform2fv(this.u('spot'), new Float32Array(cam.spot));
    gl.uniform1f(this.u('ready'), this.ready);
    gl.uniform1f(this.u('shOn'), this.map ? 1 : 0);
    [this.tex[0], this.tex[1], this.map?.tex ?? this.tex[1]].forEach((x, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, x);
      gl.uniform1i(this.u(['skin', 'eye', 'sh'][i]), i);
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
    gl.drawElements(gl.TRIANGLES, tris.length, gl.UNSIGNED_SHORT, 0);
    // The kit and the floor
    [2, 3, 4].forEach((i) => gl.disableVertexAttribArray(i));
    const shape = (k: Kind, m: M4) => {
      const q = this.shapes[k];
      gl.uniformMatrix4fv(this.u('M'), false, m);
      link(0, q.v, 3, gl.FLOAT, false, 24, 0);
      link(1, q.v, 3, gl.FLOAT, false, 24, 12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.t);
      gl.drawElements(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0);
    };
    gl.uniform1f(this.u('kind'), 1);
    items.forEach((x) => {
      const [c, r, m, g] = FINISH[x.tone];
      gl.uniform3fv(this.u('tone'), new Float32Array(c));
      gl.uniform4f(this.u('look'), r, m, g, 0);
      shape(x.kind, x.m);
    });
    gl.uniform1f(this.u('kind'), 2);
    shape('floor', one);
  }

  close(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
