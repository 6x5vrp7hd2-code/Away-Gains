/** Draws the mannequin and its kit with WebGL, as one smooth body lit by a spotlight. */
import { add, cross, mix, mul, norm, sub } from './rig';
import type { Cone, V3 } from './rig';
import type { Gear } from './gear';

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;
varying vec2 v;
uniform vec4 A[40];uniform vec4 B[40];uniform vec4 S[5];
uniform vec4 RA[18];uniform vec4 RB[18];uniform int nR;
uniform vec4 DA[8];uniform vec4 DB[8];uniform int nD;
uniform vec4 XC[6];uniform vec4 XH[6];uniform vec2 XR[6];uniform int nX;
uniform vec4 KG[2];uniform vec3 KD[2];uniform vec3 KN[2];
uniform vec4 GB;uniform vec3 eye,cr,cu,cf;uniform vec2 zoom;uniform vec2 spot;uniform float px;
float rod(vec3 p,vec4 a,vec4 b){vec3 q=p-a.xyz,d=b.xyz-a.xyz;float l=max(length(d),1e-4);float k=clamp((a.w-b.w)/l,-.9,.9);float y=dot(q,d)/l;float x=sqrt(max(dot(q,q)-y*y,0.));float t=clamp((y-x*k/sqrt(1.-k*k))/l,0.,1.);return length(q-d*t)-mix(a.w,b.w,t);}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float limb(vec3 p,int o,float d,float k1){
  vec4 a[6];vec4 b[6];
  return d;}
float body(vec3 p){
  float d=1e3,t=length(p-S[0].xyz)-S[0].w;
  if(t>.3)d=t;else{for(int i=0;i<16;i++){float r=rod(p,A[i],vec4(B[i].xyz,mod(B[i].w,2.)));d=i==0?r:sm(d,r,i<13?.05:.075);}}
  float q=length(p-S[1].xyz)-S[1].w;
  if(q>.12)d=min(d,q);else{float m=rod(p,A[16],vec4(B[16].xyz,mod(B[16].w,2.)));float e=m;for(int i=17;i<22;i++)e=sm(e,rod(p,A[i],vec4(B[i].xyz,mod(B[i].w,2.))),.03);d=min(sm(d,m,.06),e);}
  q=length(p-S[2].xyz)-S[2].w;
  if(q>.12)d=min(d,q);else{float m=rod(p,A[22],vec4(B[22].xyz,mod(B[22].w,2.)));float e=m;for(int i=23;i<28;i++)e=sm(e,rod(p,A[i],vec4(B[i].xyz,mod(B[i].w,2.))),.03);d=min(sm(d,m,.06),e);}
  q=length(p-S[3].xyz)-S[3].w;
  if(q>.12)d=min(d,q);else{float e=1e3;for(int i=28;i<34;i++)e=sm(e,rod(p,A[i],vec4(B[i].xyz,mod(B[i].w,2.))),.035);float n=length(p-A[28].xyz)-A[28].w;d=min(sm(d,max(n,e),.07),e);}
  q=length(p-S[4].xyz)-S[4].w;
  if(q>.12)d=min(d,q);else{float e=1e3;for(int i=34;i<40;i++)e=sm(e,rod(p,A[i],vec4(B[i].xyz,mod(B[i].w,2.))),.035);float n=length(p-A[34].xyz)-A[34].w;d=min(sm(d,max(n,e),.07),e);}
  return d;}
float disc(vec3 p,vec4 a,vec4 b){vec3 q=p-a.xyz,d=b.xyz-a.xyz;float l=length(d);d/=l;float y=dot(q,d);float x=length(q-d*y)-a.w+.012;y=abs(y-l*.5)-l*.5+.012;return min(max(x,y),0.)+length(max(vec2(x,y),0.))-.012;}
vec2 gear(vec3 p){
  float far=length(p-GB.xyz)-GB.w;if(far>.3)return vec2(far,0.);
  vec2 d=vec2(1e3,0.);float r;
  for(int i=0;i<18;i++){if(i>=nR)break;r=rod(p,RA[i],vec4(RB[i].xyz,RA[i].w));if(r<d.x)d=vec2(r,RB[i].w);}
  for(int i=0;i<8;i++){if(i>=nD)break;r=disc(p,DA[i],DB[i]);if(r<d.x)d=vec2(r,DB[i].w);}
  for(int i=0;i<6;i++){if(i>=nX)break;vec3 q=p-XC[i].xyz;q.xy=vec2(XR[i].x*q.x-XR[i].y*q.y,XR[i].y*q.x+XR[i].x*q.y);vec3 e=abs(q)-XH[i].xyz+.015;r=length(max(e,0.))+min(max(e.x,max(e.y,e.z)),0.)-.015;if(r<d.x)d=vec2(r,XC[i].w);}
  for(int i=0;i<2;i++){if(KG[i].w<.5)continue;vec3 q=p-KG[i].xyz;float y=dot(q,KD[i]),x=dot(q,KN[i]);float z=dot(q,cross(KD[i],KN[i]));
    float s=length(vec3(x,(y-.165)*(y>.165?1.08:1.),z))-.098;
    vec2 h=vec2(abs(x)-.042,y-.045);h=vec2(length(max(vec2(h.x,-h.y),0.))+min(max(h.x,-h.y),0.)-.045,z);
    if(y>.09){h=vec2(abs(x)-.08+(y-.09)*.15,z);}
    r=max(length(h)-.0155,y-.17);r=sm(r,s,.02);if(r<d.x)d=vec2(r,2.);}
  return d;}
float all(vec3 p){return min(body(p),gear(p).x);}
vec3 nrm(vec3 p){vec2 e=vec2(.0015,-.0015);return normalize(e.xyy*all(p+e.xyy)+e.yyx*all(p+e.yyx)+e.yxy*all(p+e.yxy)+e.xxx*all(p+e.xxx));}
float shade(vec3 p,vec3 l){float r=1.,t=.02;for(int i=0;i<18;i++){float h=all(p+l*t);r=min(r,6.*h/t);t+=clamp(h*.8,.03,.16);if(r<.02||t>2.2)break;}return clamp(r,0.,1.);}
void main(){
  vec3 rd=normalize(cf+cr*v.x*zoom.x+cu*v.y*zoom.y);
  float t=0.,near=1e3;bool hit=false;
  float tf=rd.y<-1e-4?-eye.y/rd.y:1e3;
  vec3 c0=vec3(spot.x,.9,spot.y);float b=dot(c0-eye,rd);t=max(b-2.2,.1);float end=min(b+2.2,tf);
  for(int i=0;i<70;i++){float d=all(eye+rd*t);if(d<.0012){hit=true;break;}near=min(near,d/t);t+=d*.95;if(t>end)break;}
  vec3 key=normalize(vec3(.35,.95,.55));vec3 col=vec3(.028);
  if(tf<30.){vec3 p=eye+rd*tf;float r=length((p.xz-spot)*vec2(.62,.8));float pool=smoothstep(1.35,.15,r);
    float ao=clamp(all(p+vec3(0.,.07,0.))/.07,0.,1.)*.6+.4;float sh=r<1.3?shade(p+vec3(0.,.004,0.),key):1.;
    col=mix(vec3(.028),vec3(.19,.145,.112),pool*(.3+.7*sh)*ao);}
  vec3 bg=col;
  float cover=hit?1.:clamp(1.-near/px,0.,1.)*0.;
  if(hit){vec3 p=eye+rd*t;vec3 n=nrm(p);float db=body(p);vec2 g=gear(p);vec3 base;float gloss=.25;
    if(db<g.x){float w=0.,h=0.;for(int i=0;i<40;i++){float ht=step(2.,B[i].w);float r=rod(p,A[i],vec4(B[i].xyz,mod(B[i].w,2.)));float k=exp(-max(r,0.)*150.);w+=k;h+=k*ht;}
      h=smoothstep(.22,.62,h/max(w,1e-4));base=mix(vec3(.43,.42,.41),vec3(1.,.6,.06),h);}
    else{base=g.y<.5?vec3(.1,.1,.105):g.y<1.5?vec3(.62,.62,.64):g.y<2.5?vec3(.94,.55,.05):vec3(.17,.165,.16);gloss=g.y<1.5?.5:.2;}
    float w0=clamp((dot(n,key)+.35)/1.35,0.,1.);float df=w0*w0;
    float sky=.5+.5*n.y;float ao=(clamp(all(p+n*.05)/.05,0.,1.)*.5+clamp(all(p+n*.16)/.16,0.,1.)*.5)*.75+.25;
    float rim=pow(1.-max(dot(n,-rd),0.),3.);vec3 hv=normalize(key-rd);
    float fill=max(dot(n,normalize(vec3(-.5,.15,.8))),0.);
    col=base*(df*1.05*(.45+.55*ao)+(sky*.3+.1+fill*.3)*ao)+gloss*pow(max(dot(n,hv),0.),36.)*ao+rim*vec3(.17,.14,.1)*sky*ao;}
  gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(.92)),1.);
}`.replace(/float limb[\s\S]*?return d;}\n/, '');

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

export class Stage {
  private gl: WebGLRenderingContext;
  private at: Record<string, WebGLUniformLocation | null> = {};
  private prog: WebGLProgram;

  /** Throws if the browser has no WebGL. */
  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    if (!gl) throw new Error('no webgl');
    this.gl = gl;
    const make = (type: number, src: string) => {
      const s = gl.createShader(type) as WebGLShader;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    this.prog = gl.createProgram() as WebGLProgram;
    gl.attachShader(this.prog, make(gl.VERTEX_SHADER, VERT));
    gl.attachShader(this.prog, make(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(this.prog);
    if (!gl.getProgramParameter(this.prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(this.prog) ?? 'link');
    gl.useProgram(this.prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(this.prog, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  }

  private u(name: string): WebGLUniformLocation | null {
    if (!(name in this.at)) this.at[name] = this.gl.getUniformLocation(this.prog, name);
    return this.at[name];
  }

  draw(body: Cone[], gear: Gear, cam: Camera): void {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const v4 = (name: string, rows: number[][]) => gl.uniform4fv(this.u(`${name}[0]`), new Float32Array(rows.flat()));
    v4('A', body.map((c) => [...c.a, c.r]));
    // The working-muscle flag travels with the second radius: 2 is added when it is lit.
    v4('B', body.map((c) => [...c.b, c.s + (c.heat >= 1 ? 2 : 0)]));
    const ball = (list: { a: V3; b: V3; r: number }[]): number[] => {
      const pts = list.flatMap((c) => [c.a, c.b]);
      const lo: V3 = [0, 1, 2].map((i) => Math.min(...pts.map((q) => q[i]))) as V3;
      const hi: V3 = [0, 1, 2].map((i) => Math.max(...pts.map((q) => q[i]))) as V3;
      const c = mix(lo, hi, 0.5);
      const r = Math.max(...list.map((q) => Math.max(Math.hypot(...sub(q.a, c)), Math.hypot(...sub(q.b, c))) + q.r));
      return [...c, r];
    };
    v4('S', [[0, 16], [16, 22], [22, 28], [28, 34], [34, 40]].map(([a, b]) => ball(body.slice(a, b))));
    const rods = gear.rods.slice(0, 18);
    const discs = gear.discs.slice(0, 8);
    const boxes = gear.boxes.slice(0, 6);
    if (rods.length) {
      v4('RA', rods.map((r) => [...r.a, r.r]));
      v4('RB', rods.map((r) => [...r.b, r.tone]));
    }
    if (discs.length) {
      v4('DA', discs.map((r) => [...r.a, r.r]));
      v4('DB', discs.map((r) => [...r.b, r.tone]));
    }
    if (boxes.length) {
      v4('XC', boxes.map((r) => [...r.c, r.tone]));
      v4('XH', boxes.map((r) => [...r.h, 0]));
      gl.uniform2fv(this.u('XR[0]'), new Float32Array(boxes.flatMap((r) => [Math.cos((r.rot * Math.PI) / 180), -Math.sin((r.rot * Math.PI) / 180)])));
    }
    gl.uniform1i(this.u('nR'), rods.length);
    gl.uniform1i(this.u('nD'), discs.length);
    gl.uniform1i(this.u('nX'), boxes.length);
    const none = { g: [0, 0, 0] as V3, d: [0, -1, 0] as V3, n: [0, 0, 1] as V3 };
    const bells = [gear.bells[0], gear.bells[1]];
    v4('KG', bells.map((b) => [...(b ?? none).g, b ? 1 : 0]));
    gl.uniform3fv(this.u('KD[0]'), new Float32Array(bells.flatMap((b) => (b ?? none).d)));
    gl.uniform3fv(this.u('KN[0]'), new Float32Array(bells.flatMap((b) => (b ?? none).n)));
    const every = [
      ...rods, ...discs, ...boxes.map((b) => ({ a: b.c, b: b.c, r: Math.hypot(...b.h) })), ...gear.bells.map((b) => ({ a: b.g, b: add(b.g, mul(b.d, 0.17)), r: 0.11 }))
    ];
    gl.uniform4fv(this.u('GB'), new Float32Array(every.length ? ball(every) : [0, -50, 0, 0]));
    gl.uniform3fv(this.u('eye'), new Float32Array(cam.eye));
    gl.uniform3fv(this.u('cr'), new Float32Array(cam.r));
    gl.uniform3fv(this.u('cu'), new Float32Array(cam.u));
    gl.uniform3fv(this.u('cf'), new Float32Array(cam.f));
    gl.uniform2fv(this.u('zoom'), new Float32Array(cam.zoom));
    gl.uniform2fv(this.u('spot'), new Float32Array(cam.spot));
    gl.uniform1f(this.u('px'), (cam.zoom[1] * 2) / this.canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  close(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
