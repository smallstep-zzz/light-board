// 하늘을 뺀 세상: 길과 땅, 소품, 장애물, 빛알, 문, 빛줄기, 물고기와 고래. 모두 uEnv(하늘 그림)의 색을 받는다.
import * as T from "three";
import { ACT, at, rng, roadY, slopeX, slopeY, trackGLSL } from "./track.js";
import { noiseGLSL, skyGLSL } from "./sky.js";
import { STAGES, pack } from "./acts.js";

const v3 = () => Array.from({ length: 12 }, () => new T.Vector3());
export const U = {
  uT: { value: 0 }, uVP: { value: new T.Vector3(0, 0, -1) }, uSky: { value: new T.Vector3(0, 0, 0) }, uCut: { value: new T.Vector2(0, 0) }, uP: { value: 0 }, uTear: { value: 0 }, uBolt: { value: 0 }, uBeat: { value: 0 },
  uEnv: { value: null }, uA: { value: v3() }, uB: { value: v3() }, uFront: { value: -1e4 },
  uPl: { value: new T.Vector3() }, uFwd: { value: new T.Vector3(0, 0, -1) }, uPS: { value: new T.Vector4() }, uGlow: { value: new T.Vector3() }, uHead: { value: new T.Vector2() }, uTail: { value: 0 }, uSpark: { value: new T.Vector4() },
  uDay: { value: 0 }, uSpot: { value: 0 }, uLand: { value: Array.from({ length: 10 }, () => new T.Vector4()) },
};
export const setAct = (slot, a) => pack(a).forEach((v, k) => U[slot].value[k].fromArray(v));

export const lightGLSL = noiseGLSL + trackGLSL + `
uniform sampler2D uEnv; uniform vec3 uA[12],uB[12]; uniform float uFront,uT,uTail; uniform vec3 uPl,uFwd,uGlow; uniform vec4 uPS,uSpark; uniform vec2 uHead;uniform float uSpot;
float wv=0.; void setW(float s){wv=1.-smoothstep(uFront-16.,uFront,s);} vec3 P(int i){return mix(uA[i],uB[i],wv);}
vec3 env(vec3 d,float l){return textureLod(uEnv,vec2(atan(d.x,-d.z)/6.28318+.5,asin(clamp(d.y,-1.,1.))/3.14159+.5),l).rgb;}
vec3 headCol(){return mix(vec3(.75,.93,1.),vec3(1.,.28,.03),uHead.y);}
// 보드가 비추는 빛: 전조등, 밑불, 후미등, 불꽃
vec3 boardLight(vec3 p,vec3 n){vec3 h=uPl+uFwd*.7+vec3(0,.34,0),v=p-h;float d=length(v);vec3 l=v/d;float c=smoothstep(.86,.985,dot(l,uFwd))+.35*smoothstep(.55,.95,dot(l,uFwd))/(1.+d*.2);
  vec3 o=headCol()*uHead.x*c*26./(d*d*.35+14.)*(.35+.65*max(0.,dot(n,-l)));vec3 g=p-uPl-vec3(0,.10,0);o+=uGlow*.30/(dot(g,g)+.09);
  vec3 r=p-uPl+uFwd*.75-vec3(0,.2,0);o+=vec3(1.,.03,.03)*uTail*.5/(dot(r,r)+.12);vec2 z=p.xz-uPl.xz;o+=vec3(1.,.86,.64)*uSpot*smoothstep(3.6,2.3,length(z))*(.25+.75*max(0.,n.y))*3.4;vec3 k=p-uSpark.xyz;return o+vec3(1.,.36,.08)*uSpark.w*2.2/(dot(k,k)+.6);}
vec3 fogged(vec3 c,vec3 pos,float low){vec3 v=pos-cameraPosition;float d=length(v);v/=d;vec3 m=P(5);float f=1.-exp(-pow(d*m.x,1.35));f=max(f,smoothstep(560.,740.,d));f=clamp(f+low*(1.-exp(-d*m.x*2.5)),0.,1.);
  vec3 q=normalize(vec3(v.x,mix(max(v.y,.015)+.02,v.y,P(10).x),v.z));c=mix(c,env(q,2.6)*.92,f);float e=abs(-pos.z-uFront);return c+(P(2)+.25)*exp(-e*.16)*step(-pos.z,uFront+30.)*.9;}
vec3 heatOn(vec3 pos,vec3 n,float s){float x=fbm(pos*s+vec3(0.,-uT*.25,uT*.1));return heatRamp(x*1.35-.15+n.y*.16);}
`;
export const mat = (vs, fs, o = {}) => new T.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: fs, ...o });
export const add = { blending: T.AdditiveBlending, transparent: true, depthWrite: false };

export const PROP_VS = `uniform float uT;varying vec3 vP,vN,vC;void main(){mat4 m=modelMatrix;
#ifdef USE_INSTANCING
m=m*instanceMatrix;
#endif
vec4 w=m*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(m)*normal);vC=color.rgb;
#ifdef USE_COLOR_ALPHA
if(color.a<.95)vC.rg*=.22+1.5*smoothstep(.55,.0,fract(uT*.8-color.a*1.111)); // 전구 줄이 물결처럼 켜진다
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`;
const PROP_FS = lightGLSL + `varying vec3 vP,vN,vC;uniform float uSolid;
void main(){setW(-vP.z);vec3 n=normalize(vN),v=normalize(cameraPosition-vP);if(dot(n,v)<0.)n=-n;vec3 mx=P(5),my=P(6);vec3 L=normalize(P(7));
 vec3 alb=mix(P(0),P(9),.1+vC.b)*1.5;vec3 c=alb*(env(normalize(n+vec3(0,.6,0)),5.)*1.15*my.y+P(4)*max(0.,dot(n,L))*2.2);
 float fr=pow(1.-max(0.,dot(n,v)),3.);c+=env(reflect(-v,n),3.)*(fr*.5+.012)*my.y;
 if(mx.y>.01){vec3 h=heatOn(vP,n,.16);c=mix(c,h*(.72+.28*dot(n,L)),mx.y*smoothstep(.02,.16,vC.b));}
 if(mx.z>.01)c+=P(2)*caustic(vP.xz*.16+vP.y*.09,uT)*.35*mx.z*(.4+.6*max(0.,n.y));
 c+=boardLight(vP,n)*(alb*3.+.02);
 float w3=min(vC.r,vC.g);c+=(P(2)*(vC.r-w3)+P(3)*(vC.g-w3)+P(8)*w3)*2.6*mix(1.,.55,mx.y);
 gl_FragColor=vec4(fogged(c,vP,0.),1.);}`;

// 길 옆 땅의 모양. 막마다 land = [왼쪽 벼랑, 오른쪽 벼랑, 평평함, 풀 키]이고, 문 앞뒤에서 이어진다
const landGLSL = trackGLSL + `uniform vec4 uLand[10];
vec4 land(float s){float x=s/480.-.5,i=floor(x);return mix(uLand[int(clamp(i,0.,9.))],uLand[int(clamp(i+1.,0.,9.))],smoothstep(.42,.58,x-i));}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(fract(sin(i*91.7)*4375.5),fract(sin((i+1.)*91.7)*4375.5),f);}
float ground(float s,float u){float e=max(0.,abs(u)-7.6);vec4 g=land(s);float r=n1(s*.021+sign(u)*7.)*n1(u*.05+s*.011),c=u<0.?g.x:g.y,k=max(0.,e-3.-4.*r);
 return roadY(s)-(e*.17+e*e*.0004)*(1.-g.z)-g.z*max(0.,e-80.)*.28+min(e*.22,14.)*(r*2.4-.5)*smoothstep(0.,30.,e)*(1.-g.z*.85)*(1.-c)-c*(k*.9+k*k*.05);}`;
const ROAD_VS = landGLSL + `attribute vec2 a;varying vec3 vP;varying vec2 vU;varying vec3 vT;uniform float uBase;
void main(){float s=uBase+a.y,u=a.x,k=slopeX(s),l=sqrt(1.+k*k);float y=ground(s,u);vec3 p=vec3(roadX(s)+u/l,y,-s+u*k/l);vP=p;vU=vec2(u,s);vT=normalize(vec3(k,slopeY(s),-1.));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const ROAD_FS = lightGLSL + `varying vec3 vP,vT;varying vec2 vU;
void main(){float u=vU.x,s=vU.y,au=abs(u);setW(s);vec3 mx=P(5),my=P(6);float d=length(cameraPosition-vP);vec3 v=(cameraPosition-vP)/d;vec3 c;float aa=fwidth(u)*1.2,road=1.-smoothstep(7.6-aa,7.6+aa,au);
 if(road>0.){vec3 X=normalize(cross(vT,vec3(0,1,0)));vec3 n=normalize(cross(X,vT));float near=exp(-d*.05);
  float w1=vn(vec2(u*1.7,s*.24)),w2=vn(vec2(u*9.,s*1.6)),puddle=smoothstep(.38,.68,vn(vec2(u*.33,s*.07)+3.));
  vec3 nn=normalize(n+X*((w1-.5)*.10+(w2-.5)*.14*near)*(1.-puddle*.8)+vT*(w2-.5)*.05*near);vec3 r=reflect(-v,nn);r.y=abs(r.y);
  float F=.10+.90*pow(1.-max(0.,dot(nn,v)),3.2);vec3 re=env(normalize(r+vec3(0,.05,0)),mix(3.6,.8,puddle));
  c=P(1)*(.10+.05*w2)*(env(vec3(0,1,0),6.)*1.2+.1)+P(1)*P(4)*.10;c+=re*F*my.x*mix(.55,1.05,puddle);
  // 바퀴 자국 결을 따라 흐르는 빛: 빠를수록 길게 보인다
  float st=pow(vn(vec2(u*5.5+3.,s*.035-uT*.6)),5.);c+=mix(P(2),P(3),step(0.,sin(u*2.3)))*st*(.05+uPS.z*uPS.z*1.6)*my.x*.8;
  if(mx.z>.01)c+=P(2)*caustic(vP.xz*.30,uT)*.42*mx.z;
  c+=boardLight(vP,n)*(P(1)*.7+.09+.10*puddle);
  float du=u-uPS.y,ds=s-uPS.x;c*=1.-.65*exp(-(du*du*18.+ds*ds*2.2))*uPS.w;
  float edge=smoothstep(.075+aa,.05,abs(au-7.05));c+=P(2)*edge*2.4;c+=P(2)*exp(-abs(au-7.05)*2.2)*.22;
  float dash=smoothstep(.05+aa,.03,abs(u))*step(.5,fract(s/9.));c+=P(3)*dash*1.1;
  float g=abs(mod(s+240.,480.)-240.);float ch=smoothstep(.22,.12,abs(fract((s-au*.8)/6.)-.5)-.12)*smoothstep(70.,20.,g)*step(au,5.6)*step(1.2,au);c+=P(3)*ch*.55*(.5+.5*sin(uT*9.-s*.25));
 }else{vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(n.y<0.)n=-n;float r=vn(vP.xz*.35),r2=vn(vP.xz*1.7),field=P(10).z;
  c=mix(P(0),P(1),.25+.5*r)*(env(vec3(0,1,0),6.)*1.0*my.y+P(4)*max(0.,dot(n,normalize(P(7))))*1.4)*(.6+.5*r2);c=mix(c,P(11)*(.55+.6*r2)*(env(vec3(0,1,0),6.)*1.5*my.y+P(4)*.8),field*.85);c+=env(reflect(-v,n),4.)*pow(1.-max(0.,dot(n,v)),4.)*.35;
  float ct=abs(fract(vP.y*.34+r*.8)-.5);c+=P(3)*smoothstep(.03+fwidth(vP.y)*.34,.0,ct)*.16*exp(-d*.006)*(1.-field);           // 등고선 빛
  if(mx.y>.01)c=mix(c,heatOn(vP,n,.05)*.8,mx.y*smoothstep(.52,.56,vn(vP.xz*.045)));
  if(mx.z>.01)c+=P(2)*caustic(vP.xz*.10,uT)*.30*mx.z;
  vec2 q=vP.xz*.16,k=floor(q);float h=h2(k);float px=max(.10,fwidth(q.x)*1.1);float dot_=smoothstep(px,px*.3,length(fract(q)-.25-.5*h22(k)))*step(h,.30)*min(1.,.02/(px*px));
  vec3 lc=h<.12?P(2):h<.20?P(3):h<.27?vec3(1.,.5,.12):vec3(.5,.85,1.);c+=lc*dot_*my.z*3.2*smoothstep(14.,40.,au)*(.7+.3*sin(uT*2.+h*90.));
  c+=boardLight(vP,n)*.10;c+=P(2)*exp(-(au-7.6)*.9)*.10;}
 gl_FragColor=vec4(fogged(c,vP,.12*(1.-road)),1.);}`;

const BILL_VS = `attribute vec4 i;varying vec2 q;varying float vS,vD;uniform vec3 uX,uY;void main(){q=position.xy*2.;vec3 p=i.xyz+(uX*position.x+uY*position.y)*i.w;vS=-i.z;vD=length(cameraPosition-i.xyz);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;

export function buildWorld(props) {
  const scene = new T.Scene(), geo = (n) => { for (const g of props) { const o = g.getObjectByName(n); if (o) return o.geometry; } throw Error("모델 없음: " + n); }, api = { scene };
  U.uX = { value: new T.Vector3() }; U.uY = { value: new T.Vector3() }; U.uBase = { value: 0 }; U.uSolid = { value: 0 };

  // 하늘
  const tri = new T.BufferGeometry(); tri.setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); api.tri = tri;
  U.uInv = { value: new T.Matrix4() };
  const skies = [], skyOf = (k) => skies[k] ||= [mat(`varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,.99999,1.);}`, skyGLSL(k) + `varying vec2 q;uniform mat4 uInv;void main(){vec4 a=uInv*vec4(q,1.,1.);gl_FragColor=vec4(skyAll(normalize(a.xyz/a.w-cameraPosition)),1.);}`, { depthWrite: false }),
    mat(`varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}`, skyGLSL(k) + `varying vec2 q;void main(){float a=q.x*3.14159,e=q.y*1.5708;gl_FragColor=vec4(min(skyAll(vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e))),vec3(6.)),1.);}`, { depthTest: false, depthWrite: false })];
  const sky = new T.Mesh(tri, null); sky.frustumCulled = false; sky.renderOrder = 10; /* 가려진 곳은 그리지 않도록 마지막에 */ scene.add(sky);

  // 길과 땅: 격자 하나가 플레이어를 따라오고, 모양은 셰이더가 만든다
  const us = [-280, -200, -140, -100, -72, -52, -38, -28, -20, -14, -10, -7.61, -7.6, -5, -2.5, 0, 2.5, 5, 7.6, 7.61, 10, 14, 20, 28, 38, 52, 72, 100, 140, 200, 280], ss = [];
  for (let s = -24; s < 760; s += s < 120 ? 2 : s < 320 ? 4 : 8) ss.push(s);
  const a = [], ix = []; for (const s of ss) for (const u of us) a.push(u, s);
  for (let j = 0; j < ss.length - 1; j++) for (let k = 0; k < us.length - 1; k++) { const o = j * us.length + k; ix.push(o, o + 1, o + us.length, o + 1, o + us.length + 1, o + us.length); }
  const rg = new T.BufferGeometry(); rg.setAttribute("a", new T.BufferAttribute(new Float32Array(a), 2)); rg.setAttribute("position", new T.BufferAttribute(new Float32Array(a.length / 2 * 3), 3)); rg.setIndex(ix);
  const road = new T.Mesh(rg, mat(ROAD_VS, ROAD_FS, { side: T.DoubleSide })); road.frustumCulled = false; scene.add(road);

  // 소품
  const pm = mat(PROP_VS, PROP_FS, { vertexColors: true, side: T.DoubleSide }), inst = (g, n, m = pm) => { const x = new T.InstancedMesh(g, m, n); x.frustumCulled = false; x.count = 0; scene.add(x); return x; };
  const tint = (g, c) => { const n = g.attributes.position.count; g.setAttribute("color", new T.BufferAttribute(new Float32Array(n * 3).map((_, i) => c[i % 3]), 3)); return g; };
  const kinds = { b0: inst(geo("building0"), 40), b1: inst(geo("building1"), 40), b2: inst(geo("building2"), 40), b3: inst(geo("building3"), 40), pole: inst(geo("pole"), 40), t0: inst(geo("tree0"), 60), t1: inst(geo("tree1"), 60),
    tube: inst(tint(new T.CylinderGeometry(.07, .07, 1, 6), [1, 0, .5]), 60), tube2: inst(tint(new T.CylinderGeometry(.07, .07, 1, 6), [0, 1, .5]), 60), ball: inst(tint(new T.IcosahedronGeometry(1, 4), [0, 0, .7]), 60),
    barrier: inst(geo("barrier"), 24), ramp: inst(geo("ramp"), 12), drum: inst(geo("drum"), 24), gate: inst(tint(new T.TorusGeometry(1, .011, 5, 4), [1, 0, .5]), 24) };
  const many = { casino0: 24, casino1: 24, theatre: 24, pyramid: 10, sign0: 24, sign1: 24, sign2: 24, palm: 60, wheel: 6, arch: 6, farm: 30, villa0: 48, villa1: 48, villa2: 48, villa3: 48, hanok: 24, pojang: 16, lanterns: 24, vending: 24, wood0: 220, wood1: 220, woodf: 260, ti0: 400, ti1: 400, rock: 90 }; for (const k in many) kinds[k] = inst(geo(k), many[k]);
  const zig = new T.Shape([[.10, .62], [-.30, -.06], [-.02, -.06], [-.12, -.62], [.30, .12], [.03, .12], [.24, .62]].map((q) => new T.Vector2(...q))); kinds.item = inst(tint(new T.ExtrudeGeometry(zig, { depth: .10, bevelSize: .02, bevelThickness: .02, bevelSegments: 1 }).translate(0, 0, -.05), [.9, .9, 1]), 12);
  const FREE = ["b0", "b1", "b2", "b3", "pole", "t0", "t1", "tube", "tube2", "ball", ...Object.keys(many)]; let acts = STAGES[0].acts; Object.assign(api, { kinds, inst, geo });
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), V = new T.Vector3();
  const put = api.put = (k, s, u, h, ry, sc, rx = 0, rz = 0) => { const m = kinds[k]; if (m.count >= m.instanceMatrix.count) return; V.set(...at(s, u, h)); E.set(rx, ry - Math.atan(slopeX(s)), rz, "YXZ"); Q.setFromEuler(E); S.setScalar(sc); if (Array.isArray(sc)) S.set(...sc); m.setMatrixAt(m.count++, M.compose(V, Q, S)); };
  // 셰이더의 ground()와 같은 계산(나무가 없는 80m 밖은 뺐다): 나무 밑동을 땅에 맞춘다
  const LAND0 = [0, 0, 0, 0], landOf = (i) => acts[Math.max(0, Math.min(acts.length - 1, i))].land || LAND0, fr = (x) => x - Math.floor(x), sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const n1 = (x) => { const i = Math.floor(x), f = sm(0, 1, x - i), h = (k) => fr(Math.sin(k * 91.7) * 4375.5); return h(i) + (h(i + 1) - h(i)) * f; };
  const ground = (s, u) => { const x = s / ACT - .5, i = Math.floor(x), f = sm(.42, .58, x - i), g = landOf(i).map((v, k) => v + (landOf(i + 1)[k] - v) * f), e = Math.max(0, Math.abs(u) - 7.6), r = n1(s * .021 + Math.sign(u) * 7) * n1(u * .05 + s * .011), c = u < 0 ? g[0] : g[1], k = Math.max(0, e - 3 - 4 * r); return -(e * .17 + e * e * .0004) * (1 - g[2]) + Math.min(e * .22, 14) * (r * 2.4 - .5) * sm(0, 30, e) * (1 - g[2] * .85) * (1 - c) - c * (k * .9 + k * k * .05); };
  const PITCH = 13; let last = -1, lastThing = -1;
  // 거리 모양. 앞면이 길을 보게: 오른쪽 0, 왼쪽 반 바퀴
  const SET = {
    vegas(i, side, s, act, r) { const face = side > 0 ? 0 : Math.PI, m = (i % 7 + 7) % 7;
      if (act.farm) { if (r() < .42) put("farm", s, side * (12.5 + r() * 12), -1.2, face + (r() - .5) * .3, 1 + r() * .25); if (side > 0 && i % 3 === 0) put("pole", s, 9.4, 0, 0, 1.15, 0, (r() - .5) * .35); if (r() < .22) put(["sign0", "sign1", "sign2"][Math.floor(r() * 3)], s, side * (10 + r() * 4), -.5, (r() - .5) * .6, .8, 0, side * (.12 + r() * .3)); return; }
      const back = act.back || 0; if (m === (side > 0 ? 2 : 5)) { if (i % 2) put("pyramid", s, side * (24 + back), -2, face, 1); else put("wheel", s, side * (40 + back), -3, side * 1.15, 1); }
      else put(["casino0", "casino1", "theatre", "theatre"][Math.floor(r() * 4)], s, side * (13 + r() * 2 + back), 0, face, [1, .8 + r() * .55, 1]);
      if (r() < .5) put(["casino0", "casino1"][Math.floor(r() * 2)], s, side * (40 + back + r() * 30), -6, face, 1.5 + r() * .7);
      if (i % 2) put("palm", s, side * 9.0, -.2, r() * 6.3, .85 + r() * .3); else if (r() < .75) put(["sign0", "sign1", "sign2"][Math.floor(r() * 3)], s + 3, side * 9.9, 0, 0, .72 + r() * .25);
      if (side > 0 && m === 0 && s % ACT > 70 && s % ACT < ACT - 70) put("arch", s, 0, 0, 0, 1); },
    seoul(i, side, s, act, r) { const face = side > 0 ? 0 : Math.PI, m = (i % 5 + 5) % 5;
      const h = act.homes[Math.floor(r() * act.homes.length)]; put(h, s, side * (h === "hanok" ? 10.4 : 9.5 + r() * .5), 0, face, [1, 1 + (h === "hanok" ? 0 : r() * .3), 1.03]);
      if (r() < .5) put(["villa0", "villa1", "villa3"][Math.floor(r() * 3)], s, side * (24 + r() * 16), r() * 5, face, 1.4 + r() * .4);
      if (r() < .2) put("pojang", s + 3, side * 9.0, 0, face, .72); else if (r() < .3) put("vending", s + (r() - .5) * 8, side * 8.4, 0, 0, .95);
      if (side > 0 && i % 2 === 0) put("pole", s + 6, 8.3, 0, 0, .95); if (side > 0 && m % 2 === 0) put("lanterns", s, 0, .6, 0, [.98, 1, 1]); },
    dawn(i, side, s0, act, r) { const near = (u, d) => { const s = s0 + r() * PITCH; return [s, side * (u + r() * d)]; }, set = (k, [s, u], z, lift = 0) => { const h = ground(s, u); if (h > -7) put(k, s, u, h + lift, r() * 6.3, z); };
      const plant = act.plant, coast = act.open && plant === "wood";
      if (plant === "wood" && !(coast && side < 0)) { for (let n = coast ? 1 : 2; n--;) set(r() < .5 ? "wood0" : "wood1", near(coast ? 17 : 10.5, 6), .62 + r() * .5); for (let n = 2; n--;) set(r() < .5 ? "wood0" : "wood1", near(18, 14), .8 + r() * .5); for (let n = 3; n--;) set("woodf", near(32, 40), .9 + r() * .5); }
      if (plant === "ti" || (coast && side > 0)) { const z = coast ? .6 : 1; for (let n = coast ? 2 : 5; n--;) set(r() < .5 ? "ti0" : "ti1", near(coast ? 10 : 8.8, 2.6), z * (.8 + r() * .5)); if (!coast) for (let n = 4; n--;) set(r() < .5 ? "ti0" : "ti1", near(12.5, 9), 1.4 + r() * .9); }
      if (r() < (plant === "rock" || coast ? .55 : .15)) set("rock", near(8.9, 4), .3 + r() * r() * 1.1, -.1); },
  };
  function scenery(base) {
    for (const k of FREE) kinds[k].count = 0;
    for (let i = base - 2; i < base + 46; i++) for (const side of [-1, 1]) {
      const s = i * PITCH, act = acts[Math.max(0, Math.min(acts.length - 1, Math.floor(s / ACT)))], r = rng(i * 77 + side * 13 + 5000), drop = (u) => -(Math.abs(u) - 8) * .17, x = r();
      if (act.set) { if (i < base + ({ seoul: 34, dawn: act.plant === "wood" && !act.open ? 26 : 34 }[act.set] || 46)) SET[act.set](i, side, s, act, r); continue; }
      if (x < act.town) { const u = side * (11 + r() * 5), far = r(); put("b" + Math.floor(r() * 4), s, u, drop(u) - 2.5 - r() * 3, side > 0 ? 0 : Math.PI, 1); if (far < .6) { const w = side * (34 + r() * 26); put("b" + Math.floor(r() * 4), s, w, drop(w) - 5, side > 0 ? 0 : Math.PI, 1.2 + r() * .7); } }
      else if (r() < act.tree) { const u = side * (10 + r() * 9); put(r() < .5 ? "t0" : "t1", s + r() * 6, u, drop(u) - .3, r() * 6.3, .75 + r() * .7); }
      if (r() < act.tree * .8) { const u = side * (24 + r() * 30); put(r() < .5 ? "t0" : "t1", s + r() * 8, u, drop(u) - 1, r() * 6.3, 1 + r() * .9); }
      if (r() < act.tube) { const l = 7 + r() * 13, u = side * (9.5 + r() * 9); put(r() < .6 ? "tube" : "tube2", s, u, 3 + r() * 9, 0, [1, l, 1], (r() - .5) * .6, -side * (.35 + r() * .5)); }
      if (r() < act.ball * .55) { const u = side * (13 + r() * 40), z = 1.2 + r() ** 2 * 5; put("ball", s, u, 4 + r() * 20, 0, z); }
      if (side < 0 && i % 2 === 0) put("pole", s, 9, 0, 0, 1);
    }
    for (const k in kinds) kinds[k].instanceMatrix.needsUpdate = true;
  }
  function gates(s) {
    kinds.gate.count = 0; const next = Math.round(s / ACT);
    for (let g = Math.max(1, next); g <= Math.min(acts.length, next + 1); g++) for (let i = 0; i < 9; i++) put("gate", g * ACT - 44 + i * 9, 0, 4.2 + i * .25, 0, 10.5 + i * .5, 0, Math.PI / 4 + i * .21 + g);
    kinds.gate.instanceMatrix.needsUpdate = true;
  }
  // 빛알
  const quad = new T.PlaneGeometry(1, 1), ig = (n) => { const g = new T.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute("position", quad.attributes.position); g.setAttribute("i", new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage)); g.instanceCount = 0; return g; };
  const orbG = ig(160), orbs = new T.Mesh(orbG, mat(BILL_VS, lightGLSL + `varying vec2 q;varying float vS,vD;void main(){setW(vS);float r=length(q);if(r>1.)discard;float k=.5+.5*sin(uT*5.-vS*.4);vec3 c=vec3(1.)*smoothstep(.20,.08,r)*2.2+mix(P(3),P(2),.35)*(smoothstep(.05,.0,abs(r-.36-.05*k))*1.8+.55*exp(-r*5.)*(1.-r));gl_FragColor=vec4(c*smoothstep(260.,120.,vD),1.);}`, add)); orbs.frustumCulled = false; scene.add(orbs);
  const itG = ig(12), itM = new T.Mesh(itG, mat(BILL_VS, lightGLSL + `varying vec2 q;varying float vS,vD;void main(){float r=length(q);if(r>1.)discard;float a=atan(q.y,q.x),k=.5+.5*sin(uT*7.);vec3 c=vec3(1.,.78,.18)*(smoothstep(.045,.0,abs(r-.62-.05*k))*1.9*step(.18,fract(a*.9549+uT*.8))+.5*exp(-r*3.2)*(1.-r)+pow(max(0.,cos(a*4.+uT)),30.)*exp(-r*4.)*1.2);gl_FragColor=vec4(c*smoothstep(340.,170.,vD),1.);}`, add)); itM.frustumCulled = false; scene.add(itM);
  // 공기 속 빛줄기: 속도만큼 길어진다
  const LN = 220, lg = new T.InstancedBufferGeometry(); lg.index = quad.index; lg.setAttribute("position", quad.attributes.position); const lr = rng(5); lg.setAttribute("i", new T.InstancedBufferAttribute(new Float32Array(LN * 4).map(() => lr()), 4)); lg.instanceCount = LN;
  const lines = new T.Mesh(lg, mat(trackGLSL + `attribute vec4 i;uniform vec4 uPS;varying vec2 q;varying float f,vS;varying vec4 j;void main(){j=i;q=position.xy*2.;float s=uPS.x-8.+mod(i.x*300.-uPS.x*(1.+.3*i.y),300.);float len=.6+uPS.z*uPS.z*16.*(.4+i.w);float side=i.z<.5?-1.:1.;float u=side*(8.2+pow(fract(i.z*2.),2.)*46.),h=.4+i.y*i.y*24.;s+=position.y*len;vS=s;
    float k=slopeX(s),l=sqrt(1.+k*k);vec3 p=vec3(roadX(s)+u/l,roadY(s)+h,-s+u*k/l);vec4 c=viewMatrix*vec4(p,1.);c.x+=position.x*(.05+.0016*-c.z);f=smoothstep(300.,170.,s-uPS.x)*smoothstep(.25,.7,uPS.z);gl_Position=projectionMatrix*c;}`,
    lightGLSL + `varying vec2 q;varying float f,vS;varying vec4 j;void main(){setW(vS);vec3 c=j.y<.45?P(2):j.y<.85?P(3):vec3(1.);gl_FragColor=vec4(c*max(0.,1.-abs(q.x))*pow(max(0.,1.-abs(q.y)),1.5)*f*1.5,1.);}`, add)); lines.frustumCulled = false; scene.add(lines);
  // 풀과 갈대: 한 뭉치에 줄기 다섯. 키는 막의 land가 정한다
  const RN = 5200, tuft = []; for (let b = 0; b < 5; b++) { const a = b * 1.26 + .4, x = Math.cos(a), z = Math.sin(a), l = .75 + .25 * ((b * 37 % 10) / 10); for (const [w, h] of [[-1, 0], [1, 0], [-.8, .55], [.8, .55], [0, 1]]) tuft.push(x * .10 + w * .028 * -z, h * l, z * .10 + w * .028 * x); }
  const tg = new T.InstancedBufferGeometry(); tg.setAttribute("position", new T.BufferAttribute(new Float32Array(tuft), 3)); tg.setIndex(Array.from({ length: 5 }, (_, b) => [0, 1, 2, 1, 3, 2, 2, 3, 4].map((k) => k + b * 5)).flat()); tg.setAttribute("i", new T.InstancedBufferAttribute(new Float32Array(RN * 4).map(() => lr()), 4)); tg.instanceCount = RN;
  const reeds = new T.Mesh(tg, mat(landGLSL + `attribute vec4 i;uniform vec4 uPS;uniform float uT;varying vec3 vP;varying float vH,vR;void main(){float s=uPS.x-7.+mod(i.x*170.-uPS.x,170.),d=s-uPS.x,u=(i.z<.5?-1.:1.)*(7.95+pow(i.y,1.7)*30.);float H=land(s).w*(.65+.7*i.w)*smoothstep(163.,115.,d)*(1.+.25*pow(i.y,1.7));
    float k=slopeX(s),l=sqrt(1.+k*k);vec3 p=vec3(roadX(s)+u/l,ground(s,u)-.05,-s+u*k/l);float h=position.y;vec3 q=position;q.xz=mat2(cos(i.w*6.3),-sin(i.w*6.3),sin(i.w*6.3),cos(i.w*6.3))*q.xz*(1.+h*2.2)*(.6+H*.6);
    float g=sin(uT*1.7+s*.13+u*.2)*.16+sin(uT*3.9+i.x*60.)*.05+.10,wake=exp(-d*d*.02)*exp(-(abs(u)-7.)*.5)*uPS.z;q.x+=(g+sign(u)*wake*.7)*h*h*H;p+=vec3(q.x,h*H*(1.-wake*.3),q.z);vP=p;vH=h;vR=i.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    lightGLSL + `varying vec3 vP;varying float vH,vR;void main(){setW(-vP.z);vec3 my=P(6),alb=P(11)*(.35+.9*vH)*(.7+.6*vR);vec3 v=normalize(vP-cameraPosition);vec3 c=alb*(env(vec3(0,1,0),6.)*1.5*my.y+P(4)*(.55+1.3*pow(max(0.,dot(v,normalize(P(7)))),3.)*vH));c+=boardLight(vP,vec3(0,1,0))*(alb*1.6+.012)*(.3+.7*vH);gl_FragColor=vec4(fogged(c,vP,0.),1.);}`, { side: T.DoubleSide })); reeds.frustumCulled = false; reeds.visible = false; scene.add(reeds);
  // 무대 조명: 위에서 라이더를 따라오는 빛기둥
  const beam = new T.Mesh(new T.CylinderGeometry(.35, 1, 1, 40, 1, true).translate(0, .5, 0), mat(`uniform vec3 uPl;uniform float uT;varying vec3 vP,vN;varying float vY;void main(){vec3 p=position;vY=p.y;p.xz*=2.7;p.y=p.y*17.-.2;p.x+=vY*sin(uT*.45)*2.2;p.z-=vY*2.5;p+=uPl;vP=p;vN=normalize(vec3(normal.x,.15,normal.z));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    lightGLSL + `varying vec3 vP,vN;varying float vY;void main(){vec3 v=normalize(cameraPosition-vP);float e=pow(abs(dot(normalize(vN.xz),normalize(v.xz))),2.2),n=.7+.6*vn(vec2(vP.x*.5+uT*.3,vP.y*.35-uT*.2));gl_FragColor=vec4(vec3(1.,.86,.64)*e*n*uSpot*(.07+.38*vY*vY)*smoothstep(1.,.75,vY)*smoothstep(1.2,4.5,distance(cameraPosition,vP)),1.);}`, { ...add, side: T.DoubleSide })); beam.frustumCulled = false; scene.add(beam);
  // 물고기 떼와 고래
  U.uFish = { value: new T.Vector4(0, 0, 0, 0) }; const FN = 1700, fg = new T.InstancedBufferGeometry(); fg.setAttribute("position", new T.BufferAttribute(new Float32Array([0, 0, -.5, .06, .13, 0, .06, -.13, 0, -.06, .13, 0, -.06, -.13, 0, 0, 0, .34, 0, .15, .55, 0, -.15, .55]), 3)); fg.setIndex([0, 1, 2, 0, 4, 3, 0, 3, 1, 0, 2, 4, 1, 5, 2, 3, 4, 5, 1, 3, 5, 2, 5, 4, 5, 6, 7]);
  fg.setAttribute("i", new T.InstancedBufferAttribute(new Float32Array(FN * 4).map(() => lr()), 4)); fg.instanceCount = FN;
  const fish = new T.Mesh(fg, mat(`attribute vec4 i;uniform vec4 uFish;uniform float uT;varying vec3 vP;varying float vG;
    void main(){float R=pow(i.x,.45),th=i.y*6.283+uT*(.34+.5*(1.-R))*(1.+.2*i.w),y=(i.z-.5)*2.;float sq=sqrt(max(0.,1.-y*y));vec3 c=vec3(cos(th)*R*46.*sq,y*17.+sin(uT*.6+i.y*9.)*2.5,sin(th)*R*34.*sq);c.x+=sin(uT*.35+y*2.)*7.;
     vec3 f=normalize(vec3(-sin(th)*46.,cos(uT*.6+i.y*9.)*6.,cos(th)*34.)),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);vec3 p=position*(1.5+i.w*1.5)*uFish.w;p.x+=sin(uT*13.+i.x*40.+position.z*4.)*.12*(position.z+.4)*uFish.w;
     float roll=sin(uT*1.1+i.y*12.+i.z*5.);vG=pow(abs(roll),12.);vec3 w=uFish.xyz+c+r*p.x+u*p.y-f*p.z;vP=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    lightGLSL + `varying vec3 vP;varying float vG;void main(){setW(-vP.z);vec3 c=vec3(.006,.07,.16)+vec3(.10,.75,.78)*.16+vec3(.55,1.,.92)*vG*2.4;gl_FragColor=vec4(mix(c,env(normalize(vP-cameraPosition),3.),.15),1.);}`, { side: T.DoubleSide })); fish.frustumCulled = false; scene.add(fish);
  const whale = new T.Mesh(geo("whale"), mat(PROP_VS.replace("vec4 w=m*", "vec3 position=position;position.y+=sin(uT*1.1-position.z*.16)*(.35+.10*max(0.,-position.z)*.6);position.y+=sin(uT*1.1+.6)*max(0.,abs(position.x)-2.4)*.22*step(-3.,position.z);vec4 w=m*"), PROP_FS, { vertexColors: true, side: T.DoubleSide })); whale.frustumCulled = false; whale.visible = false; scene.add(whale);

  /** 매 순간: 창을 옮기고 보이는 것만 다시 놓는다 */
  api.stage = (k) => { acts = STAGES[k].acts; U.uLand.value.forEach((v, i) => v.set(...landOf(i))); reeds.visible = acts.some((a) => a.land?.[3]); [sky.material, api.envMat] = skyOf(k); last = -1; };
  api.update = (p, L, act, local, camera) => {
    const spot = (i) => acts[Math.min(acts.length - 1, i)].spot || 0; U.uDay.value = p.s / ACT; U.uSpot.value = spot(act) + (spot(act + 1) - spot(act)) * sm(ACT - 120, ACT, local); beam.visible = U.uSpot.value > .01;
    U.uBase.value = Math.floor(p.s / 8) * 8;
    const b = Math.floor(p.s / PITCH); if (b !== last) { last = b; scenery(b); gates(p.s); }
    kinds.barrier.count = kinds.ramp.count = kinds.drum.count = 0;
    for (let i = p.ti; i < L.things.length && L.things[i].s < p.s + 420; i++) { const o = L.things[i]; put(o.kind, o.s, o.u, 0, 0, o.hit ? .001 : 1, Math.atan(slopeY(o.s))); }
    for (const k of ["barrier", "ramp", "drum"]) kinds[k].instanceMatrix.needsUpdate = true;
    let n = 0; const ar = orbG.attributes.i.array;
    for (let i = p.oi; i < L.orbs.length && n < 160 && L.orbs[i].s < p.s + 260; i++) { const o = L.orbs[i]; if (o.taken) continue; const q = at(o.s, o.u, o.h); ar[n * 4] = q[0]; ar[n * 4 + 1] = q[1]; ar[n * 4 + 2] = q[2]; ar[n * 4 + 3] = 1.7; n++; }
    orbG.instanceCount = n; orbG.attributes.i.needsUpdate = true;
    n = 0; kinds.item.count = 0; const ia = itG.attributes.i.array; for (let i = p.ii; i < L.items.length && n < 12 && L.items[i].s < p.s + 340; i++) { const o = L.items[i]; if (o.taken) continue; const h = o.h + .35 + Math.sin(U.uT.value * 3 + i) * .12, q = at(o.s, o.u, h); put("item", o.s, o.u, h, U.uT.value * 2.6, 1.25); ia.set([...q, 3.4], n++ * 4); } itG.instanceCount = n; itG.attributes.i.needsUpdate = kinds.item.instanceMatrix.needsUpdate = true;
    camera.matrixWorld.extractBasis(U.uX.value, U.uY.value, V);
    // 바다: 떼는 앞 하늘에 떠 있고, 고래는 앞에서 와서 사선으로 가로지른다
    const seaOn = acts[act].show.includes("sea"), sea = seaOn ? Math.min(1, local / 40, (ACT + 60 - local) / 60) : 0; fish.visible = sea > 0; const f = at(p.s + 135, 0); U.uFish.value.set(f[0] - 34, f[1] + 58, f[2], Math.max(0, sea));
    const w = (local - 150) / 240; whale.visible = seaOn && w > 0 && w < 1;
    if (whale.visible) { const q = at(p.s + 125 - w * 50, 66 - w * 118); whale.position.set(q[0], roadY(p.s) + 21 + Math.sin(w * Math.PI) * 5, q[2]); whale.rotation.set(Math.sin(U.uT.value * .5) * .08, -Math.PI * .36, .22, "YXZ"); whale.scale.setScalar(1.9); }
  };
  api.reset = () => { last = -1; };
  return api;
}
