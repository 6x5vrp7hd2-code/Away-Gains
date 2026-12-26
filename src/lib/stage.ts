/** Draws the trainer and the kit with WebGL: skin, hair, face, vest, shorts and trainers, lit by a spotlight. */
import { add, cross, mix, mul, norm, sub } from './rig';
import type { Body, Cone, V3 } from './rig';
import type { Gear } from './gear';

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;
varying vec2 v;
uniform vec4 A[40];uniform vec4 B[40];uniform vec4 S[5];
uniform vec4 RA[18];uniform vec4 RB[18];uniform int nR;
uniform vec4 DA[8];uniform vec4 DB[8];uniform int nD;
uniform vec4 XC[6];uniform vec4 XH[6];uniform vec2 XR[6];uniform int nX;
uniform vec4 KG[2];uniform vec3 KD[2];uniform vec3 KN[2];
uniform vec3 HP,HU,HF;uniform vec3 PP,PU,PF;uniform vec3 SU[2];uniform vec4 HG[2];uniform vec3 HX[2],HN[2];
uniform vec4 GB;uniform vec3 eye,cr,cu,cf;uniform vec2 zoom;uniform vec2 spot;uniform float px;
float rod(vec3 p,vec4 a,vec4 b){vec3 q=p-a.xyz,d=b.xyz-a.xyz;float l=max(length(d),1e-4);float k=clamp((a.w-b.w)/l,-.9,.9);float y=dot(q,d)/l;float x=sqrt(max(dot(q,q)-y*y,0.));float t=clamp((y-x*k/sqrt(1.-k*k))/l,0.,1.);return length(q-d*t)-mix(a.w,b.w,t);}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float limb(vec3 p,int o,float d,float k1){
  vec4 a[6];vec4 b[6];
  return d;}
/* Four fingers and a thumb: wrapped round whatever is held, or open and straight. */
float hand(vec3 p,vec4 g,vec3 x,vec3 n){
  vec3 q=p-g.xyz;vec3 d=cross(n,x);vec3 h=vec3(dot(q,x),dot(q,d),dot(q,n));float e=1e3;
  for(int i=0;i<4;i++){float o=(float(i)-1.5)*.0205;float a=abs(float(i)-1.2);
    if(g.w>.5){e=min(e,rod(h,vec4(o,-.016,.024,.0125),vec4(o,.022,.018,.0118)));e=min(e,rod(h,vec4(o,.022,.018,.0118),vec4(o,.018,-.018,.0105)));}
    else{vec3 k=vec3(o*1.02,.022,0.);vec3 m=vec3(o*1.12,.062-a*.004,-.006);e=min(e,rod(h,vec4(k,.0115),vec4(m,.0102)));e=min(e,rod(h,vec4(m,.0102),vec4(o*1.16,.094-a*.009,-.02,.0084)));}}
  float palm=rod(h,vec4(-.016,-.018,.006,.022),vec4(.016,-.016,.006,.022));palm=sm(palm,rod(h,vec4(-.02,.004,.006,.0165),vec4(.02,.004,.006,.0165)),.02);
  palm=sm(palm,rod(h,vec4(0.,-.075,.002,.0265),vec4(0.,-.02,.006,.023)),.03);
  e=sm(e,palm,.012);
  return sm(e,g.w>.5?rod(h,vec4(.03,-.022,-.004,.0135),vec4(.012,.014,-.026,.0105)):rod(h,vec4(.026,-.02,-.004,.0135),vec4(.052,.022,-.016,.0095)),.012);}
vec3 inHead(vec3 p){vec3 q=p-HP;return vec3(dot(q,HF),dot(q,HU),dot(q,cross(HF,HU)));}
float hairline(vec3 h){return clamp(.012+h.x*.62,-.07,.052)-abs(h.z)*.12;}
/* Nose, ears, brow, chin and hair, in the head's own directions. */
float head(vec3 p,float d){
  vec3 h=inHead(p);h.z=abs(h.z);
  d=sm(d,rod(h,vec4(.083,.004,0.,.007),vec4(.101,-.03,0.,.0125)),.016);
  d=sm(d,rod(h,vec4(.074,.022,.006,.012),vec4(.062,.022,.04,.012)),.018);
  d=sm(d,rod(h,vec4(.062,-.088,0.,.026),vec4(.03,-.074,.034,.022)),.03);
  vec3 e=(h-vec3(-.004,-.012,.088))/vec3(.018,.031,.013);d=min(d,(length(e)-1.)*.0115);
  d+=.0045*exp(-dot(h-vec3(.082,.003,.032),h-vec3(.082,.003,.032))*5500.);
  float cap=rod(h,vec4(-.01,.031,0.,.0965),vec4(-.01,-.05,0.,.066));
  float cut=hairline(h)-h.y;return min(d,max(cap,cut));}
/* Loose training shorts: a sleeve over each thigh, cut square at the hem. */
float shorts(vec3 p,int o){vec4 a=o<1?A[28]:A[34],b=o<1?B[28]:B[34];vec3 d=b.xyz-a.xyz;vec3 e=a.xyz+d*.56;float r=rod(p,vec4(a.xyz,.101),vec4(e,.088));float y=dot(p-e,normalize(d));return max(r,y);}
float body(vec3 p){
  float d=1e3,t=length(p-S[0].xyz)-S[0].w;
  if(t>.3)d=t;else{for(int i=0;i<16;i++){float r=rod(p,A[i],vec4(B[i].xyz,mod(B[i].w,2.)));d=i==0?r:sm(d,r,i<13?.042:i<14?.06:.05);}
    if(length(p-HP)<.2)d=head(p,d);}
  float q=length(p-S[1].xyz)-S[1].w;
  if(q>.12)d=min(d,q);else{float m=rod(p,A[16],vec4(B[16].xyz,mod(B[16].w,2.)));float e=m;for(int i=17;i<21;i++)e=sm(e,rod(p,A[i],vec4(B[i].xyz,mod(B[i].w,2.))),.045);if(length(p-HG[0].xyz)<.17)e=sm(e,hand(p,HG[0],HX[0],HN[0]),.022);d=min(sm(d,m,.06),e);}
  q=length(p-S[2].xyz)-S[2].w;
  if(q>.12)d=min(d,q);else{float m=rod(p,A[22],vec4(B[22].xyz,mod(B[22].w,2.)));float e=m;for(int i=23;i<27;i++)e=sm(e,rod(p,A[i],vec4(B[i].xyz,mod(B[i].w,2.))),.045);if(length(p-HG[1].xyz)<.17)e=sm(e,hand(p,HG[1],HX[1],HN[1]),.022);d=min(sm(d,m,.06),e);}
  q=length(p-S[3].xyz)-S[3].w;
  if(q>.12)d=min(d,q);else{float e=1e3;for(int i=28;i<34;i++)e=sm(e,rod(p,A[i],vec4(B[i].xyz,mod(B[i].w,2.))),.05);float n=length(p-A[28].xyz)-A[28].w;d=min(sm(d,max(n,e),.07),e);d=min(d,shorts(p,0));}
  q=length(p-S[4].xyz)-S[4].w;
  if(q>.12)d=min(d,q);else{float e=1e3;for(int i=34;i<40;i++)e=sm(e,rod(p,A[i],vec4(B[i].xyz,mod(B[i].w,2.))),.05);float n=length(p-A[34].xyz)-A[34].w;d=min(sm(d,max(n,e),.07),e);d=min(d,shorts(p,1));}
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
    float skin=0.;
    if(db<g.x){
      float w=0.,h=0.,vest=0.,foot=0.,hd=0.,armw=0.;int side=0;float best=1e3;
      for(int i=0;i<40;i++){float ht=step(2.,B[i].w);float r=rod(p,A[i],vec4(B[i].xyz,mod(B[i].w,2.)));float k=exp(-max(r,0.)*150.);w+=k;h+=k*ht;
        if(i<12)vest+=k;if(i==33||i==39)foot+=k;if(i==14||i==15)hd+=k;if(i>15&&i<28)armw+=k;}
      w=max(w,1e-4);h=smoothstep(.22,.62,h/w);vest=smoothstep(.44,.56,vest/w);foot=smoothstep(.5,.62,foot/w);
      vec3 tone=vec3(.60,.375,.262);base=tone;skin=1.;gloss=.2;
      vec3 hl=inHead(p);
      if(length(hl)<.17&&hd/w>.35){
        float z=abs(hl.z);float stub=smoothstep(-.03,-.06,hl.y)*smoothstep(-.02,.03,hl.x);base=mix(base,vec3(.36,.24,.185),stub*.3);
        if(hl.x>.03){float lip=smoothstep(.0085,.004,abs(hl.y+.057+z*.08))*smoothstep(.024,.017,z);base=mix(base,vec3(.50,.25,.20),lip*.75);base=mix(base,vec3(.2,.09,.08),smoothstep(.0022,.0008,abs(hl.y+.0565))*smoothstep(.022,.017,z));
          vec2 ey=vec2((z-.032)/.0125,(hl.y-.002)/.0062);float eye=smoothstep(1.15,.8,length(ey));base=mix(base,vec3(.78,.76,.73),eye);
          base=mix(base,vec3(.05,.035,.03),smoothstep(1.2,.85,length(vec2((z-.031)/.0058,(hl.y-.002)/.0062))));
          float brow=smoothstep(.0052,.003,abs(hl.y-.0195-(z-.03)*-.06))*smoothstep(.051,.046,z)*smoothstep(.013,.018,z);base=mix(base,vec3(.08,.055,.045),brow);}
        float hr=smoothstep(-.003,.004,hl.y-hairline(hl))*smoothstep(.0,.006,length(hl-vec3(-.012,.0,0.))-.085);
        if(hl.y>hairline(hl)&&rod(vec3(hl.x,hl.y,z),vec4(-.01,.031,0.,.0965),vec4(-.01,-.05,0.,.066))<.004){base=vec3(.06,.042,.034);skin=0.;gloss=.12;}
      }
      vec3 q=p-PP;float up=dot(q,PU);
      base=mix(base,vec3(.50,.50,.505),vest);skin*=1.-vest;
      float sh=min(shorts(p,0),shorts(p,1));
      float side1=step(dot(q,cross(PF,PU)),0.);vec3 hp=side1<.5?A[28].xyz:A[34].xyz,kn=side1<.5?B[28].xyz:B[34].xyz;float along=dot(p-hp,kn-hp)/dot(kn-hp,kn-hp);
      bool hips=length(p-hp)<.215&&along<.56&&up<.062&&length(p-HG[0].xyz)>.1&&length(p-HG[1].xyz)>.1&&armw/w<.3;
      if(!hips&&along<.56&&length(p-hp)<.215&&up>=.062&&armw/w<.3&&vest<.5){base=vec3(.50,.50,.505);skin=0.;}
      if(sh<.003||hips||(vest>.5&&up<.062)){base=vec3(.105,.105,.115);skin=0.;gloss=.1;
        float hem=min(abs(dot(p-mix(A[28].xyz,B[28].xyz,.56),normalize(B[28].xyz-A[28].xyz))),abs(dot(p-mix(A[34].xyz,B[34].xyz,.56),normalize(B[34].xyz-A[34].xyz))));
        if(sh<.003&&hem<.011)base=vec3(.92,.52,.05);
        if(up>.045&&vest>.5)base=vec3(.17,.17,.18);}
      if(foot>.01){float l=length(p-A[33].xyz)<length(p-A[39].xyz)?0.:1.;vec3 a=l<.5?A[33].xyz:A[39].xyz;vec3 su=l<.5?SU[0]:SU[1];float y=dot(p-a,su);
        vec3 shoe=y<-.012?vec3(.82,.81,.79):vec3(.12,.12,.13);if(y>-.012&&y<-.003)shoe=vec3(.92,.52,.05);base=mix(base,shoe,foot);skin*=1.-foot;}
      base=mix(base,mix(vec3(1.,.55,.04),base*vec3(1.9,1.1,.3),.25),h*.88);
      skin*=1.-h*.6;}
    else{base=g.y<.5?vec3(.1,.1,.105):g.y<1.5?vec3(.62,.62,.64):g.y<2.5?vec3(.94,.55,.05):vec3(.17,.165,.16);gloss=g.y<1.5?.5:.2;}
    float w0=clamp((dot(n,key)+.35)/1.35,0.,1.);float df=w0*w0;
    float sky=.5+.5*n.y;float ao=(clamp(all(p+n*.05)/.05,0.,1.)*.5+clamp(all(p+n*.16)/.16,0.,1.)*.5)*.75+.25;
    float rim=pow(1.-max(dot(n,-rd),0.),3.);vec3 hv=normalize(key-rd);
    float fill=max(dot(n,normalize(vec3(-.5,.15,.8))),0.);
    vec3 warm=mix(vec3(1.),vec3(1.12,.93,.86),skin*(1.-w0));
    col=base*warm*(df*1.12*(.45+.55*ao)+(sky*.32+.12+fill*.34)*ao)+gloss*pow(max(dot(n,hv),0.),36.)*ao+rim*vec3(.17,.14,.1)*sky*ao;}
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

  draw(body: Cone[], gear: Gear, cam: Camera, o: Body): void {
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
    const v3 = (name: string, v: number[]) => gl.uniform3fv(this.u(name), new Float32Array(v));
    v3('HP', o.head);
    v3('HU', o.hUp);
    v3('HF', o.hFwd);
    v3('PP', o.pelvis);
    v3('PU', o.pUp);
    v3('PF', o.pFwd);
    v3('SU[0]', o.soleUp.flat());
    // Each hand closes round the bar, handle or bell it is on; with nothing there it stays open.
    const hands = o.grip.map((g, i) => {
      const along = norm(sub(g, o.wr[i]));
      let axis: V3 | null = null;
      let best = 0.05;
      gear.rods.forEach((r) => {
        const d = sub(r.b, r.a);
        const l = Math.hypot(...d) || 1e-4;
        const k = Math.min(1, Math.max(0, ((g[0] - r.a[0]) * d[0] + (g[1] - r.a[1]) * d[1] + (g[2] - r.a[2]) * d[2]) / (l * l)));
        const far = Math.hypot(...sub(g, add(r.a, mul(d, k))));
        if (far < best && l > 0.05) {
          best = far;
          axis = norm(d);
        }
      });
      gear.bells.forEach((b) => {
        if (Math.hypot(...sub(g, b.g)) < 0.09) axis = b.n;
      });
      const floor = !axis && g[1] < 0.09 && o.wr[i][1] - g[1] > 0.04;
      const dir: V3 = floor ? norm([o.up[0], 0, o.up[2]]) : along;
      let x: V3 = axis ?? (floor ? cross(dir, [0, 1, 0]) : sub(o.el[i], o.sh[i]));
      x = sub(x, mul(dir, x[0] * dir[0] + x[1] * dir[1] + x[2] * dir[2]));
      if (Math.hypot(...x) < 0.12) x = cross(dir, o.up);
      if (Math.hypot(...x) < 0.05) x = cross(dir, o.fwd);
      x = norm(x);
      let n: V3 = cross(x, dir);
      // Palms face in towards the body, or down to the floor.
      const inward: V3 = floor ? [0, -1, 0] : sub(o.waist, g);
      if (n[0] * inward[0] + n[1] * inward[1] + n[2] * inward[2] > 0) {
        n = mul(n, -1);
        x = mul(x, -1);
      }
      return { at: [...(floor ? add(g, [0, -0.008, 0]) : g), axis ? 1 : 0], x, n };
    });
    v4('HG', hands.map((h) => h.at));
    v3('HX[0]', hands.flatMap((h) => h.x));
    v3('HN[0]', hands.flatMap((h) => h.n));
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
