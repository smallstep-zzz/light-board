// 막마다 딴 세상인 스테이지를 짓는 연장: 재료를 칠하는 셰이더, 바닥, 놓고 움직이는 손, 부딪히면 튀는 조각. 달콤한 굴뚝과 겨울 호텔이 함께 쓴다
import * as T from "three";
import { ACT, at, slopeX, slopeY, trackGLSL } from "./track.js";
import { U, lightGLSL, mat } from "./world.js";
import { weld } from "./parts.js";

export const TAU = Math.PI * 2, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, dye = (c, k) => c.map((x) => x * k);
/** 재료. PLAIN 무광, GLOSS 칠한 것, METAL 비추는 쇠, WOOD, STONE, GLOW 스스로 빛남, PANE 불 켜진 창, WALL 회벽, LEAF 잎과 풀, CLOTH 천, CHOCO 녹은 윤, SUGAR 비치는 사탕, FOIL 구긴 은박, BRICK 벽돌 */
export const [PLAIN, GLOSS, METAL, WOOD, STONE, GLOW, PANE, WALL, LEAF, CLOTH, CHOCO, SUGAR, FOIL, BRICK] = Array.from({ length: 14 }, (_, i) => i);
/** 아직 오지 않은 세상은 바뀌는 물결이 닿을 때 자라난다. w: 이 자리의 막 */
export const SHOWN = `uniform float uCur,uFront;float shown(float s,out float w){w=clamp(floor(s/480.),0.,5.);return w>uCur+.5?smoothstep(uFront+4.,uFront-34.,s):1.;}`;
export const VS = SHOWN + `attribute vec4 paint;uniform float uT;varying vec3 vP,vN,vL;varying vec4 vC;varying float vK,vW;void main(){vec4 o=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vK=fract(sin(dot(floor(o.xz*3.),vec2(12.9,78.2)))*437.5);vec3 p=position*shown(-o.z,vW);vL=position;vC=paint;
#ifdef USE_INSTANCING_COLOR
 vC.rgb*=instanceColor;
#endif
 vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
/** more: 스테이지만의 손질. A 바탕색, em 스스로 내는 빛, gl 비추는 정도, sp 반짝임, w 잔무늬를 고칠 수 있다 */
export const fsOf = (more = "", head = "") => lightGLSL + head + `varying vec3 vP,vN,vL;varying vec4 vC;varying float vK,vW;
void main(){setW(-vP.z);vec3 n=normalize(vN),v=normalize(cameraPosition-vP),L=normalize(P(7)),K=P(4);if(dot(n,v)<0.)n=-n;int R=int(vC.a+.5);float d=length(cameraPosition-vP),near=smoothstep(110.,30.,d),w=vn3(vL*2.3+vK*9.)*.55+vn3(vL*9.)*.45,sp=0.,gl=0.,lod=2.6,al=1.;vec3 A=vC.rgb,em=vec3(0.);
 if(R==${GLOSS}){A*=.93+.12*w;gl=.30;sp=.5;}
 else if(R==${METAL}){vec3 q=vL*3.;float h=vn3(q*1.7+vK*5.);n=normalize(n+(vec3(h,vn3(q+9.),vn3(q+17.))-.5)*.10);em=A*env(reflect(-v,n),2.4)*1.75;A*=.30+.25*w;gl=.2;sp=1.;}
 else if(R==${WOOD}){float g=vn(vec2(vL.x*9.+vL.z*9.,vL.y*.7))*.6+vn(vec2(vL.x*31.+vL.z*27.,vL.y*1.3))*.4;A*=.62+.75*g;gl=.10;sp=.2;}
 else if(R==${STONE}){float g=vn3(vL*1.3+vK*7.)*.55+vn3(vL*5.)*.45;A*=.50+.95*g;}
 else if(R==${PANE}){float on=step(.40,h2(floor(vec2(vP.x+vP.z,vP.y)*.55)+floor(vK*40.)));A=vec3(.030,.040,.055);gl=.85;em=vC.rgb*on*(.75+.5*w);}
 else if(R==${WALL}){float g=vn3(vP*.35)*.5+vn3(vP*1.9)*.3+vn3(vP*7.)*.2;A*=.72+.52*g;}
 else if(R==${LEAF}){float g=vn3(vL*2.2+vK*30.)*.5+vn3(vL*9.)*.5;A*=.40+1.2*g;A*=.62+.5*smoothstep(-.6,.8,n.y);em=A*K*.5*pow(max(0.,dot(-v,L)),2.);}
 else if(R==${CLOTH}){float g=vn(vec2((vL.x+vL.z)*46.,vL.y*46.));A*=.72+.34*w+.18*(g-.5)*near;em=A*pow(1.-max(0.,dot(n,v)),3.)*.35;}
 else if(R==${CHOCO}){A*=.80+.30*w;gl=.60;lod=1.5;sp=1.2;}
 else if(R==${SUGAR}){float th=max(0.,dot(-v,L));em=vC.rgb*(env(refract(-v,n,.75)+vec3(0.,.001,0.),2.2)*.85+K*(.10+.55*th*th));A*=.35;gl=.9;lod=1.2;sp=1.8;}
 else if(R==${FOIL}){vec3 q=vL*1.6+vK*20.;vec3 c0=floor(q),f=vec3(h2(c0.xy+c0.z*7.),h2(c0.yz+c0.x*5.+3.),h2(c0.zx+c0.y*3.+8.))-.5;n=normalize(n+f*.55+(vec3(vn3(q*2.7),vn3(q*2.7+7.),vn3(q*2.7+13.))-.5)*.7);em=A*env(reflect(-v,n),1.6)*1.7;A*=.22;sp=1.6;}
 else if(R==${BRICK}){vec2 q=vec2(abs(n.x)>.6?vL.z:vL.x,vL.y)*vec2(1.1,2.6);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);A*=.62+.6*h2(floor(q))+.2*(w-.5);A=mix(A,vec3(.30,.27,.23),smoothstep(.44,.48,max(f.x,f.y))*near);}
 else if(R!=${GLOW})A*=.80+.38*w;
 ${more}
 float dl=max(0.,dot(n,L)),fr=pow(1.-max(0.,dot(n,v)),4.);vec3 E=env(normalize(n+vec3(0.,.7,0.)),5.)*1.25+K*(.16+.95*dl),H=normalize(L+v);
 vec3 c=A*E+em+env(reflect(-v,n),lod)*gl*(.06+.94*fr)+K*sp*pow(max(0.,dot(n,H)),44.);if(R==${GLOW})c=vC.rgb*(2.1+.2*sin(uT*5.+vK*9.));c+=boardLight(vP,n)*(A+.01);gl_FragColor=vec4(fogged(c,vP,0.),al);}`;

/** 바닥. HILL은 float part(float w,float s,float u)를 품은 GLSL, W는 막 여섯의 칠. 칠은 c(길)와 o(길 밖)를 적는다 */
export const floorOf = (HILL, W, head = "") => mat(trackGLSL + HILL + `float rise(float s,float u){float x=(s+30.)/480.,i=floor(x),f=smoothstep(0.,.125,x-i);return mix(part(clamp(i-1.,0.,5.),s,u),part(clamp(i,0.,5.),s,u),f);}
  attribute vec2 a;varying vec3 vP;varying vec2 vU;varying float vY;uniform float uBase;void main(){float s=uBase+a.y,u=a.x,k=slopeX(s),l=sqrt(1.+k*k);vY=rise(s,u);vP=vec3(roadX(s)+u/l,roadY(s)+vY,-s+u*k/l);vU=vec2(u,s);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
  lightGLSL + `uniform sampler2D uSea;uniform float uCur;uniform vec4 uSplat;varying vec3 vP;varying vec2 vU;varying float vY;
  /** 네모 타일: x 칸마다 다른 값, y 이음매 */
  vec2 tile(vec2 p,float g){vec2 f=abs(fract(p)-.5),a=fwidth(p);return vec2(h2(floor(p)),max(smoothstep(.5-g-a.x,.5-g*.4,f.x),smoothstep(.5-g-a.y,.5-g*.4,f.y))*smoothstep(.7,.2,max(a.x,a.y)));}
  /** 흐르는 물결의 기울기 */
  vec3 ripple(vec2 p,vec2 fl,float k,float d){vec4 a=texture2D(uSea,(p+fl*uT)/vec2(9.,15.)),b=texture2D(uSea,(mat2(.80,.60,-.60,.80)*p+fl*uT*.6)/vec2(4.3,6.));return normalize(vec3((a.b+b.b-1.)*k*exp(-d*.012),1.,(a.a+b.a-1.)*k*exp(-d*.012)));}
  ${head}
  void main(){float u=vU.x,s=vU.y,au=abs(u),wd=clamp(floor(s/480.),0.,5.),rag=-1e3;if(wd>uCur+.5){rag=s+10.*(vn(vP.xz*vec2(.16,.05))-.5)-uFront;if(rag>0.)wd=uCur;}int W=int(wd+.5);setW(s);vec3 up=vec3(0.,1.,0.),L=normalize(P(7)),K=P(4),q=cameraPosition-vP;float d=length(q),aa=fwidth(u)*1.2,fs=fwidth(s)*1.2,nr=exp(-d*.045);vec3 v=q/d,N=normalize(cross(dFdx(vP),dFdy(vP)));if(N.y<0.)N=-N;
   float road=1.-smoothstep(7.55-aa,7.55+aa,au),fr=pow(clamp(1.-v.y,0.,1.),4.),g=vn(vP.xz*17.)*.55+vn(vP.xz*47.)*.45,b=vn(vP.xz*.35)*.6+vn(vP.xz*1.4)*.4,big=vn(vP.xz*.021)*.6+vn(vP.xz*.06)*.4,rim=smoothstep(.05+aa,.025,abs(au-7.15)),dash=smoothstep(.05+aa,.03,au)*step(.5,fract(s/5.));
   vec3 E=env(up,6.)*1.25+K*.62*max(.25,dot(N,L)*.8+.35),r=reflect(-v,up),c,o,a=vec3(.075,.078,.082)*(.55+.75*g)*(.85+.3*b),S=vec3(.7);r.y=abs(r.y);
   ${W.map((x, i) => (i < 5 ? `${i ? "else " : ""}if(W==${i})` : "else") + `{${x}}`).join("\n   ")}
   c+=P(2)*rim*.55+P(3)*dash*.45;vec2 du=vU-uPS.yx;c*=1.-.60*exp(-(du.x*du.x*18.+du.y*du.y*2.2))*uPS.w;o*=1.-.40*exp(-max(0.,au-7.5)*1.6);c=mix(o,c,road);
   if(uSplat.w>0.){vec2 z=vU-uSplat.xy;float a=atan(z.y,z.x),R=uSplat.z*(1.+.30*sin(a*5.+uSplat.x)+.22*sin(a*11.+2.))*.5;c=mix(c,S*E*.95+env(r,2.)*.08,smoothstep(R,R-.10,length(z*vec2(1.,.55))));}
   c+=P(2)*.35*exp(-abs(rag)*.25)*.6;c+=boardLight(vP,up)*.10;gl_FragColor=vec4(fogged(c,vP,0.),1.);}`, { side: T.DoubleSide });

/** 놓고 움직이는 손. part(w, s, u)는 바닥의 HILL과 같은 높이를 돌려준다 */
export function hands(world, part, fs) {
  const { scene, kinds, free, inst } = world; U.uCur ??= { value: 0 }; U.uSplat ??= { value: new T.Vector4() };
  const m = mat(VS, fs, { side: T.DoubleSide }), still = mat(VS.replace("position*shown(-o.z,vW)", "position*max(1.,shown(-o.z,vW))"), fs, { side: T.DoubleSide }), geo = (q) => (q.isBufferGeometry ? q : weld(q)), all = [];
  const rise = (s, u) => { const x = (s + 30) / ACT, i = Math.floor(x), f = ss(0, .125, x - i), g = (k) => part(cl(k, 0, 5), s, u); return f < 1 ? g(i - 1) * (1 - f) + g(i) * f : g(i); };
  const kind = (n, q, count) => { kinds[n] = inst(geo(q), count, m); free.push(n); }, wear = (n, q) => { kinds[n] = inst(geo(q), 24, still); world.worn.push(n); };
  /** 스스로 움직이는 것. 보일 때를 부르는 쪽이 정한다 */
  const own = (o) => { o.frustumCulled = false; o.visible = false; scene.add(o); all.push(o); return o; }, solo = (q, n = 1, mt = m) => own(new T.InstancedMesh(geo(q), mt, n));
  let from = 0; const put = (k, s, u, h, ry, z, rx = 0, rz = 0) => { const q = Math.abs(u * slopeX(s)); if (s - q >= from && s + q < from + ACT) world.put(k, s, u, h, ry, z, rx, rz); }, ground = (k, s, u, dy, ry, z, rx, rz) => put(k, s, u, rise(s, u) + dy, ry, z, rx, rz);
  /** 길의 기울기를 따라 눕혀 놓는다. 이어 붙인 벽의 윗선이 계단처럼 끊기지 않게 */
  const lay = (k, s, u, h, ry, z) => put(k, s, u, h, ry, z, Math.atan(slopeY(s)) * Math.cos(ry));
  const M = new T.Matrix4(), V = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, "YXZ"), S = new T.Vector3();
  const pose = (o, n, s, u, h, z, rx = 0, ry = 0, rz = 0, tilt = true) => { V.set(...at(s, u, h)); E.set((tilt ? Math.atan(slopeY(s)) : 0) + rx, ry - Math.atan(slopeX(s)), rz); Array.isArray(z) ? S.set(...z) : S.setScalar(z); o.setMatrixAt(n, M.compose(V, Q.setFromEuler(E), S)); o.instanceMatrix.needsUpdate = true; };
  /** 방의 끝: 둥근 문이 뚫린 벽. 문에는 다음 방의 빛이 고여 있다가 다가가면 걷힌다 */
  const exit = (wall, trim, role, glow, w = 48, h = 30) => { const g = new T.Shape(); g.moveTo(-w, -14); g.lineTo(-w, h); g.lineTo(w, h); g.lineTo(w, -14); g.lineTo(10.4, -14); g.lineTo(10.4, 5.2); g.absarc(0, 5.2, 10.4, 0, Math.PI, false); g.lineTo(-10.4, -14); g.lineTo(-w, -14);
    const o = own(new T.InstancedMesh(geo([[new T.ExtrudeGeometry(g, { depth: 1.6, bevelEnabled: false, curveSegments: 24 }), wall, role], [new T.TorusGeometry(10.7, .55, 8, 48, Math.PI).translate(0, 5.2, 1.7), trim, METAL], ...[-1, 1].map((x) => [new T.BoxGeometry(1.1, 7, .9).translate(x * 10.7, 1.7, 1.7), trim, METAL])]), still, 1)), sh = new T.Shape(); sh.moveTo(-10.4, -1); sh.lineTo(10.4, -1); sh.lineTo(10.4, 5.2); sh.absarc(0, 5.2, 10.4, 0, Math.PI, false);
    const f = own(new T.InstancedMesh(new T.ShapeGeometry(sh, 24), new T.MeshBasicMaterial({ color: new T.Color(...glow), transparent: true, depthWrite: false, side: T.DoubleSide }), 1));
    return (S, s, on) => { o.visible = f.visible = on && s > S - 260 && s < S + 14; if (!o.visible) return; pose(o, 0, S, 0, 0, 1); pose(f, 0, S + .6, 0, 0, 1); f.material.opacity = .94 * ss(2, 34, S - s); }; };
  /** 부딪힌 자리에서 튀는 조각. set[막] = [모양, 크기, 자국 빛깔을 남기는가, 빛깔들] */
  const debris = (set) => { const N = 26, HUE = {}, bits = set.map((q, w) => { if (!q) return null; const o = solo(q[0], N); if (q[3]) { HUE[w] = q[3].map((c) => new T.Color(...c)); for (let i = 0; i < N; i++) o.setColorAt(i, HUE[w][0]); } return o; }), fly = [];
    return (p, dt, jump, calm) => { if (jump) { fly.length = 0; U.uSplat.value.w = 0; }
      for (const e of p.ev) if ((e.e === "crash" || e.e === "smash" || e.e === "roll") && e.o) { const w = Math.floor(e.o.s / ACT); if (!set[w]) continue; const n = calm ? 7 : e.e === "roll" ? 9 : 16; for (let i = 0; i < n; i++) { const a = i * 2.4, z = Math.random(); fly.push({ w, n: i, t: 0, s: e.o.s + .3, u: e.o.u + (z - .5) * 2.2, h: .3 + .7 * Math.random(), vs: p.v * (.55 + .55 * Math.random()), vu: Math.cos(a) * (3 + 5 * z), vh: 4 + 6 * Math.random(), r: 3 + 8 * z, z: set[w][1] * (.7 + .7 * z) }); } if (set[w][2]) U.uSplat.value.set(e.o.u, e.o.s, .1, 1); }
      U.uSplat.value.z += (3.4 - U.uSplat.value.z) * (1 - Math.exp(-7 * dt)); while (fly.length > 60) fly.shift();
      bits.forEach((o, w) => { if (!o) return; let n = 0; for (const q of fly) if (q.w === w && n < N) { const h = q.h + q.vh * q.t - 13 * q.t * q.t, y = h > .2 ? h : .2 + .5 * Math.abs(Math.sin(q.t * 7)) * Math.exp(-q.t * 2); pose(o, n, q.s + q.vs * q.t * (1 - .22 * q.t), q.u + q.vu * q.t, y, Math.max(.001, q.z * (1 - ss(1.5, 1.9, q.t))), q.t * q.r, q.n, q.t * q.r * .7); if (HUE[w]) o.setColorAt(n, HUE[w][q.n % HUE[w].length]); n++; } o.count = n; o.visible = n > 0; if (n && o.instanceColor) o.instanceColor.needsUpdate = true; });
      for (let i = fly.length; i--;) if ((fly[i].t += dt) > 1.9) fly.splice(i, 1); }; };
  return { m, still, lay, exit, rise, kind, wear, own, solo, put, ground, pose, debris, all, window: (s) => { from = s - s % ACT; return Math.floor((s - from) / 13); } };
}
/** 울퉁불퉁한 덩이 */
export function lump(n, sx, sy, sz, amp, det = 3) {
  const g = new T.IcosahedronGeometry(1, det).toNonIndexed(), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + amp * (Math.sin(x * 3.1 + n) * Math.sin(y * 3.7 + n * 2) + .6 * Math.sin(z * 5.3 + n * 3 + x * 3) + .35 * Math.sin(x * 9 + y * 7 + n)); P.setXYZ(i, x * k * sx, y * k * sy, z * k * sz); }
  const N = [], m = new Map(), key = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map((q) => Math.round(q * 1e3)).join(); g.computeVertexNormals(); const A = g.attributes.normal; for (let i = 0; i < P.count; i++) { const k = key(i), q = m.get(k) || m.set(k, new T.Vector3()).get(k); q.x += A.getX(i); q.y += A.getY(i); q.z += A.getZ(i); } for (let i = 0; i < P.count; i++) { const q = m.get(key(i)).clone().normalize(); A.setXYZ(i, q.x, q.y, q.z); } return g;
}
