// 파도 속으로의 볼거리. 파도에 말려 숨을 참는 동안 감각이 하나씩 지나간다: 물의 힘(파도) → 귀(울림으로 보는 어둠) → 코(흐르는 향기) → 돌(굳어 버린 물결) → 당기는 힘(자석) → 무게 없음(떠오른 바다)
// 모든 막이 저마다 다른 것의 파도다. 나자레의 가장 큰 파도에서 시작해, 잔물결마다 파랗게 빛나는 바두섬의 밤바다로 나온다. 파도와 물은 몸이 아는 그대로, 그 안의 세계만 낯설다
import * as T from "three";
import { ACT } from "./track.js";
import { BANDS, TAME } from "./sky.js";
import { HOME_FLOOR, HOME_RISE, real } from "./home.js";
import { U, add, landGLSL, lightGLSL, mat } from "./world.js";
import { box, pipe, weld } from "./parts.js";
import { lumps, tube } from "./cast.js";
import { waveTale } from "./tales.js";
import { buildWave } from "./wave.js";

const OUT = 130, BACK = 2620;   // 풍경을 떠나는 곳과 돌아오는 곳(m)
const [, MEDUSA, CORAL, PETAL, GLASS, STONE, IRON, PAINT, WATER, STEM] = [20, 18, 16, 14, 12, 10, 8, 6, 4, 2].map((x) => x / 20);   // 역할

const [DEEP, LURE] = [.25, .15];   // 심해어의 살갗, 등불
/** 다음 세계의 것은 앞줄(uFront)이 지나갈 때 생기고, 익숙한 풍경에서는 자리를 비운다 */
const VS = TAME + `attribute vec4 paint;uniform vec4 uPS;uniform float uT,uStill,uFront,uCur;varying vec3 vP,vN,vL;varying vec4 vC;varying float vK,vS;varying vec2 vU;
void main(){vec3 p=position,n=normal,o=instanceMatrix[3].xyz;float t=uT*(1.-.75*uStill);vK=fract(sin(dot(o.xz,vec2(12.9,78.2)))*437.5);vS=-o.z;vL=position;vU=uv;vC=paint;float D=vS-uPS.x,nr=exp(-abs(D)*.045),k=1.;
#ifndef HERALD
 k=floor(vS/480.)>uCur+.5?clamp((uFront-vS)/80.-vK*.25,0.,1.):tame(vS);k=k*k*(3.-2.*k);k+=.35*sin(k*6.28318)*(1.-k)*(1.-uStill);
#endif
#ifdef WOBBLE
 {float A=(.22+1.0*nr)*(1.-.8*uStill),y=max(0.,p.y);p.x+=A*.060*y*sin(t*5.2+y*.32+vK*20.);p.z+=A*.045*y*sin(t*4.3+y*.28+vK*31.);float s=1.+.045*A*sin(t*6.1+vK*13.);p.y*=s;p.xz/=sqrt(s);}
#endif
#ifdef SPIKE
 p.y*=.30+1.0*exp(-D*D/1500.)+.05*sin(t*8.+vK*40.);
#endif
#ifdef MEDUSAE
 {float b=sin(t*1.9+vK*19.),y=p.y;if(y>=-.01)p.xz*=1.+.12*b*(1.-y*.6);else{p.x+=.10*y*sin(t*1.5+y*.75+vK*9.+p.z*2.);p.z+=.10*y*cos(t*1.3+y*.65+vK*7.+p.x*2.);}p.y+=.22*b+.5*sin(t*.5+vK*30.);}
#endif
#ifdef FLOAT
 {float a=t*(.10+.14*vK)+vK*20.,c=cos(a),s=sin(a);p.xz=mat2(c,s,-s,c)*p.xz;n.xz=mat2(c,s,-s,c)*n.xz;a=.35*sin(t*.4+vK*15.)+.25;c=cos(a);s=sin(a);p.xy=mat2(c,s,-s,c)*p.xy;n.xy=mat2(c,s,-s,c)*n.xy;p.y+=FLOAT*sin(t*.7+vK*25.);}
#endif
#ifdef BALL
 {float w=.050*sin(n.x*3.+t*2.1+vK*9.)+.045*sin(n.y*4.-t*1.7+vK*5.)+.035*sin(n.z*5.+t*2.6);p*=1.+w*(1.-.7*uStill);n=normalize(n+.22*vec3(cos(n.x*3.+t*2.1+vK*9.),cos(n.y*4.-t*1.7),cos(n.z*5.+t*2.6)));p.y+=.35*sin(t*.8+vK*30.);}
#endif
 p*=k;vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix*instanceMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
/** sonar: 보드에서 퍼져 나간 울림이 닿은 자리 */
const LAMPS = lightGLSL + `
float sonar(vec3 p){float d=distance(p.xz,uPl.xz),a=0.;for(int i=0;i<2;i++){float R=fract(uT*.21+.5*float(i))*190.,k=d-R;a+=(exp(-pow(k/(2.5+R*.05),2.))+.42*step(k,0.)*exp(k*.045))*(1.-R/190.);}return a;}
vec3 studio(vec3 r,vec3 L){return env(r,2.2)+P(4)*(.025+1.9*smoothstep(.88,.995,dot(r,L))+.60*smoothstep(.09,.01,abs(r.y-.42))+.30*smoothstep(.07,.0,abs(r.x-.45)));}`;
const FS = LAMPS + BANDS + `uniform float uBeat;varying vec3 vP,vN,vL;varying vec4 vC;varying float vK,vS;varying vec2 vU;
void main(){setW(vS);vec3 n=normalize(vN),v=normalize(cameraPosition-vP),L=normalize(P(7)+vec3(0.,.25,.55));bool inn=dot(n,v)<0.;if(inn)n=-n;int R=int(vC.a*20.+.5);float d=length(cameraPosition-vP),nr=exp(-d*.03),nv=max(0.,dot(n,v)),dl=max(0.,dot(n,L)),fr=pow(1.-nv,3.);vec3 A=vC.rgb,up=env(normalize(n+vec3(0.,.8,0.)),5.),E=up*1.3+P(4)*(.22+.80*dl),c,rf=reflect(-v,n);
#ifdef PLAIN
 R=2;if(vC.a>.19&&vC.a<.21)A*=2.2;
#endif
 if(R==18){float s=sonar(vP),q=pow(1.-nv,1.8),rib=.75+.25*cos(atan(vL.z,vL.x)*16.);A=mix(A,A.bgr,step(.62,vK)*.6);c=A*(.05+q*.95*rib+.10*step(vL.y,0.))*(.50+.95*s)+A*.35*exp(-dot(vL.xz,vL.xz)*3.)*step(0.,vL.y);}
 else if(R==16){float s=sonar(vP),t=smoothstep(0.,7.,vL.y);A=mix(A,mix(vec3(.75,.20,.42),vec3(.20,.42,.85),step(.5,vK)),t*.8);c=A*(up*.9+P(4)*.25+s*(.35+.55*max(0.,dot(n,v))))+A*fr*(.10+.8*s);}
 else if(R==14){float r=length(vL.xz),t=smoothstep(.0,1.,vU.y);c=mix(vec3(.62,.50,.16),A,smoothstep(.30,.85,t));c*=(.80+.20*sin(vU.x*6.28318*30.))*(E+.05)+A*.0;c+=A*P(4)*.35*pow(max(0.,dot(-v,L)),2.)+A*fr*.18;if(inn)c*=.62+.25*t;}
 else if(R==12){float lv=vL.y-1.9-.06*sin(vL.x*2.+uT*1.4+vK*9.);vec3 q=env(refract(-v,n,.72),2.);vec3 T=mix(vec3(.62,.16,.26),mix(vec3(.75,.42,.08),vec3(.26,.20,.55),step(.66,vK)),step(.33,vK));c=lv<0.&&length(vL.xz)<3.?T*(q*1.1+.16+.30*pow(nv,2.))+T*exp(lv*2.5)*.18:q*vec3(.78,.86,.86)*.62;c+=studio(rf,L)*(.07+.75*fr);}
 else if(R==10){float h=vL.y*1.15+1.5*vn(vec2(vL.x*.22+vK*20.,vL.z*.22))+.35*sin(vL.x*.5+vL.z*.7+vK*9.)+vK*8.,g=vn(vL.xy*7.+vL.z*5.)*.6+vn(vL.xy*23.+vL.z*17.)*.4*nr;A=bands(h*1.7)*(.80+.30*g);c=A*(E*.95+.03)*(.72+.28*smoothstep(-.5,3.,vL.y));if(inn)c*=.80;}
 else if(R==8){vec3 e=studio(rf,L);c=vec3(.012,.013,.017)+e*(.20+.70*fr)*vec3(.92,.95,1.);c+=vC.r*vec3(.10)*E;}
 else if(R==6)c=A*E*(.85+.15*vn(vL.xy*3.))+studio(rf,L)*(.05+.45*fr);
 else if(R==5){float s=sonar(vP);c=A*(up*2.+P(4)*(.5+dl)+.10)*(.7+.6*vn3(vL*3.))+vec3(.16,.60,.60)*pow(1.-nv,2.2)*(.10+.75*s)+studio(rf,L)*.05;}
 else if(R==3)c=A*(.75+.35*uBeat)*(.6+.6*nv);
 else if(R==4){vec3 q=refract(-v,n,.75);q.y=-q.y*.9+.12;c=env(q,1.2)*vec3(.72,.92,1.)*1.05+studio(rf,L)*(.06+.85*fr)+vec3(.10,.22,.34)*pow(1.-nv,1.5);c+=vec3(1.)*.8*smoothstep(.965,.985,dot(n,normalize(v*.6+vec3(-.45,.65,0.))));}
 else c=A*E;
 c+=boardLight(vP,n)*(A*1.0+.02);gl_FragColor=vec4(hour(fogged(c,vP,0.)),1.);}`;

const ball = (r, x = 0, y = 0, z = 0, k = [1, 1, 1], n = 24) => new T.SphereGeometry(r, n, Math.round(n * .7)).scale(...k).translate(x, y, z);
const lathe = (pts, n = 32) => new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), n);
const grid = (N, M, f) => { const P = [], Q = [], I = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { P.push(...f(i / N, j / M)); Q.push(i / N, j / M); if (i < N && j < M) { const p = i * (M + 1) + j; I.push(p, p + 1, p + M + 1, p + 1, p + M + 2, p + M + 1); } } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(Q, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
export function buildShell(world, calm, home) {
  const { inst, put, free, kinds, set, scene } = world; Object.assign(U, { uHour: { value: 0 }, uStill: U.uStill ?? { value: calm ? 1 : 0 }, uCur: U.uCur ?? { value: 0 }, uWorld: U.uWorld ?? { value: 0 }, uEye: U.uEye ?? { value: new T.Vector3() } });
  const kind = (n, parts, count, d = {}) => { kinds[n] = inst(parts.isBufferGeometry ? parts : weld(parts), count, mat(VS, FS, { side: T.DoubleSide, defines: d })); free.push(n); }, own = (n, g, count, vs, fs, o) => { kinds[n] = inst(g, count, mat(vs, fs, o)); free.push(n); };
  const SAND = [.56, .40, .29], MILK = [.60, .52, .46];



  // 1 어둠: 해파리와 산호
  // 굴뚝해면, 부채산호, 가라앉은 배
  kind("xsponge", Array.from({ length: 6 }, (_, i) => { const a = i * 2.4, h = 3 + (i * 5 % 4) * 1.1, r = i ? 1.1 : 0; return [lathe([[.35, -.4], [.55, h * .4], [.8, h], [.62, h + .1], [.4, h * .5], [0, h * .4]], 18).rotateZ(Math.cos(a) * -.22).rotateX(Math.sin(a) * .22).translate(Math.cos(a) * r, 0, Math.sin(a) * r), i % 2 ? [.24, .20, .42] : [.12, .32, .36], CORAL]; }), 34);
  { const q = [], fan = (x, y, a, l, w, n) => { const X = x + Math.sin(a) * l, Y = y + Math.cos(a) * l; q.push([pipe([x, y, 0], [X, Y, .1 * n], w, w * .7), [.42, .10, .24], CORAL]); if (n) for (const d of [-.42, .06, .5]) fan(X, Y, a + d, l * .74, w * .66, n - 1); }; fan(0, -.4, 0, 2.1, .30, 4); kind("xfanc", q, 24); }
  kind("xwreck", home.boat(), 2, { PLAIN: 1 });

  { const q = [[lathe([[0, 1], [.32, .96], [.62, .82], [.86, .55], [1, .18], [.98, .02], [.86, .10], [.55, .38], [0, .52]], 40), [.16, .85, .80], MEDUSA]]; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, l = 2.6 + (i * 7 % 5) * .55; q.push([new T.PlaneGeometry(.045, l, 1, 12).rotateY(a).translate(Math.cos(a) * .92, -l / 2, Math.sin(a) * .92), [.16, .75, .85], MEDUSA]); } for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4; q.push([new T.PlaneGeometry(.24, 2.3, 1, 12).rotateY(a).translate(Math.cos(a) * .24, -1.0, Math.sin(a) * .24), [.45, .50, 1.], MEDUSA]); } kind("xjelly", q, 90, { MEDUSAE: 1 }); }
  { const q = [], r = ((k) => () => (k = k * 16807 % 2147483647) / 2147483647)(77), grow = (p, d, l, w, n) => { const e = p.map((x, i) => x + d[i] * l); q.push([pipe(p, e, w, w * .72), [.10, .34, .34], CORAL]); if (!n) return void q.push([ball(w * 1.1, ...e, [1, 1, 1], 8), [.30, .60, .55], CORAL]); for (let j = 0; j < 3; j++) { const a = j * 2.1 + r() * 1.4, s = .5 + r() * .3, u = [d[0] * .6 + Math.cos(a) * s, d[1] * .7 + .35, d[2] * .6 + Math.sin(a) * s], m = Math.hypot(...u); grow(e, u.map((x) => x / m), l * .70, w * .66, n - 1); } }; grow([0, -.4, 0], [0, 1, 0], 2.6, .42, 3); kind("xcoral", q, 80); }

  // 2 향기: 길 쪽으로 고개 숙인 나팔꽃, 향수병, 꽃에서 흘러나와 길을 건너는 띠
  { const c = new T.CatmullRomCurve3([[0, -1, 0], [.4, 4, 0], [-.4, 8.2, 0], [-2.6, 9.8, 0], [-4.2, 9.1, 0]].map((p) => new T.Vector3(...p))), rim = (g) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), k = Math.max(0, (r - .8) / 2), m = 1 + .22 * k * Math.cos(Math.atan2(z, x) * 5); P.setXYZ(i, x * m, P.getY(i) - .30 * k * Math.cos(Math.atan2(z, x) * 5), z * m); } g.computeVertexNormals(); return g; };
    [[.72, .16, .30], [.76, .36, .10], [.40, .22, .60]].forEach((col, i) => kind("xbell" + i, [[new T.TubeGeometry(c, 30, .17, 8), [.075, .13, .050], STEM], [rim(lathe([[.16, 0], [.30, .7], [.42, 1.8], [.60, 2.8], [1.0, 3.6], [1.8, 4.2], [2.7, 4.45]], 50)).rotateZ(2.0).translate(-4.2, 9.1, 0), col, PETAL], [new T.CylinderGeometry(.30, .20, .8, 10).rotateZ(2.0).translate(-4.4, 9.0, 0), [.075, .13, .05], STEM], ...[[.3, 3.2, .6], [.1, 5.4, -.7]].map(([x, y, z]) => [ball(1, x, y, z * 1.6, [.35, .10, 1.5], 14), [.060, .12, .045], STEM])], 26)); }
  kind("xflask", [[lathe([[0, 0], [1.6, 0], [2.0, .3], [2.1, 1.2], [1.95, 2.3], [1.4, 3.1], [.62, 3.55], [.55, 4.3], [.72, 4.4]], 40), [.5, .5, .5], GLASS], [ball(.72, 0, 5.1, 0, [1, 1.15, 1]), [.62, .42, .18], PAINT], [new T.CylinderGeometry(.60, .60, .35, 20).translate(0, 4.5, 0), [.62, .42, .18], PAINT]], 40);
  // 네모난 향수병과 길쭉한 병, 겹겹의 장미, 꽃가루가 묻은 수술
  kind("xvial", [[lathe([[0, 0], [1.1, 0], [1.2, .2], [1.2, 5], [.9, 5.6], [.42, 5.9], [.42, 6.6]], 6), [.5, .5, .5], GLASS], [new T.OctahedronGeometry(.95).scale(.8, 1.5, .8).translate(0, 7.9, 0), [.62, .42, .18], PAINT], [new T.TorusGeometry(.55, .13, 8, 20).rotateX(Math.PI / 2).translate(0, 6.6, 0), [.62, .42, .18], PAINT]], 30);
  [[.66, .10, .16], [.78, .50, .40]].forEach((c, i) => kind("xrose" + i, [[tube([[.3, -1, 0], [-.3, 2.4, 0], [.1, 5.2, 0]], .17, 16, 7), [.07, .13, .05], STEM], ...Array.from({ length: 17 }, (_, k) => { const a = k * 2.39996, R = .35 + k * .115, open = .15 + k * .055; return [grid(10, 6, (x, y) => { const b = (x - .5) * 1.75, r = R * (.55 + .5 * y) + open * y * y * 1.5; return [Math.cos(a + b) * r, 5.1 + y * (2.0 - k * .045) - .5 * y * y * open - .22 * Math.pow(Math.abs(x - .5) * 2, 2), Math.sin(a + b) * r]; }), c, PETAL]; }), ...[-1, 1].map((s) => [ball(1, s * .9, 2.4 + s * .5, 0, [1.2, .10, .55], 12), [.06, .12, .045], STEM])], 24));
  own("xscent", new T.PlaneGeometry(1, 1, 70, 1), 60, TAME + `uniform float uT,uStill,uFront,uCur;varying vec2 q;varying vec3 vP;varying float vK,vG;void main(){vec3 o=instanceMatrix[3].xyz,z=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),0.);float sd=sign(o.x-0.);q=uv;vK=fract(sin(dot(o.xz,vec2(12.9,78.2)))*437.5);vG=floor(-o.z/480.)>uCur+.5?clamp((uFront+o.z)/120.,0.,1.):tame(-o.z);float t=uT*(1.-.7*uStill),x=(uv.x-.5)*z.x,w=z.y*(.45+.55*sin(uv.x*3.14159));vP=o+vec3(x,2.4*sin(uv.x*7.+t*.8+vK*20.)+position.y*w,3.*sin(uv.x*4.-t*.5+vK*9.)-uv.x*14.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    LAMPS + `varying vec2 q;varying vec3 vP;varying float vK,vG;void main(){float y=(q.y-.5)*2.,s=vn(vec2(q.x*7.-uT*.55+vK*30.,y*3.+vK*9.))*.6+vn(vec2(q.x*15.-uT*.8,y*8.))*.4,a=(1.-y*y)*smoothstep(.0,.12,q.x)*smoothstep(1.,.7,q.x)*smoothstep(.25,.80,s)*smoothstep(3.,14.,distance(vP,cameraPosition));vec3 c=vK<.34?vec3(.95,.30,.46):vK<.67?vec3(1.,.58,.22):vec3(.55,.36,.95);gl_FragColor=vec4(c*a*.38*vG,1.);}`, { ...add, side: T.DoubleSide });

  // 3 돌이 된 파도: 모래가 굳어 물결 그대로 멈춘 바위들. 하나는 길 위로 말린 채 멈추었다
  { const swell = (H, R, lean, k) => grid(44, 18, (x, y) => { const a = x * 6.2832, w = 1 + .16 * Math.sin(a * 2 + k + y * 2.4) + .09 * Math.sin(a * 5 - k * 2 + y * 5), rr = R * w * Math.pow(1 - Math.pow(y, 1.8), .62) + .02, tw = lean * y * y; return [Math.cos(a) * rr + tw, H * y - .6 + .25 * Math.sin(y * 22), Math.sin(a) * rr * 1.5]; });
    kind("xswell0", [[swell(6.5, 5.2, 2.4, 1), [1, 1, 1], STONE]], 60); kind("xswell1", [[swell(10.5, 6.0, 4.6, 4), [1, 1, 1], STONE]], 60); kind("xswell2", [[swell(3.6, 4.4, -1.4, 7), [1, 1, 1], STONE]], 60);
    kind("xcurl", [[grid(46, 40, (x, y) => { const z = x * 2 - 1, taper = Math.pow(1 - Math.pow(Math.abs(z), 3), .5), a = -.75 + y * 6.2832, out = Math.sin(Math.min(1, Math.max(0, y * 2)) * Math.PI / 2), t = y < .5 ? y * 2 : 2 - y * 2, ang = -.80 + t * (3.55 * (.62 + .38 * taper)), th = y < .5 ? 0 : (4.6 * (1 - t) + .55) * Math.sin(Math.PI * Math.min(1, (y - .5) * 6)) ** .5, rx = 13.6 + th * 1.1 + .35 * Math.sin(z * 9 + t * 5), ry = 11.4 + th + .3 * Math.sin(z * 7 - t * 6); return [1.4 + Math.cos(ang) * rx + (0 * a * out), 3.8 + Math.sin(ang) * ry, z * 17 + 2.2 * Math.sin(t * 3)]; }), [1, 1, 1], STONE]], 1); }

  // 4 끌림: 다가가면 곤두서는 쇳물 가시, 길 위의 말굽자석, 떠 있는 쇠구슬
  { const q = [[ball(1, 0, 0, 0, [3.0, .55, 3.0], 30), [0, 0, 0], IRON]]; for (let i = 0; i < 26; i++) { const a = i * 2.39996, r = 2.7 * Math.sqrt(i / 26), h = 4.6 * Math.exp(-r * r * .22) + .5; q.push([new T.ConeGeometry(.52 * (1 - r * .10), h, 12, 5, true).translate(0, h / 2, 0).rotateX(r * .12 * Math.sin(a)).rotateZ(-r * .12 * Math.cos(a)).translate(Math.cos(a) * r, .30, Math.sin(a) * r), [0, 0, 0], IRON]); } kind("xspike", q, 200, { SPIKE: 1 }); }
  { const red = [.50, .035, .025], blue = [.030, .10, .42], st = [.8, .8, .8], q = [[new T.TorusGeometry(13.5, 1.7, 18, 40, Math.PI / 2), blue, PAINT], [new T.TorusGeometry(13.5, 1.7, 18, 40, Math.PI / 2).rotateZ(Math.PI / 2), red, PAINT]]; for (const s of [-1, 1]) q.push([new T.CylinderGeometry(1.7, 1.7, 5, 24).translate(s * 13.5, -2.5, 0), s < 0 ? red : blue, PAINT], [new T.CylinderGeometry(1.72, 1.72, 3.4, 24).translate(s * 13.5, -6.6, 0), st, IRON]); kind("xshoe", q, 8); }
  kind("xbead", [[ball(1, 0, 0, 0, [1, 1, 1], 28), [.6, .6, .6], IRON]], 90, { FLOAT: ".6" });

  // 나사, 너트, 용수철, 바늘이 길을 가리키는 나침반
  kind("xbolt", [[new T.CylinderGeometry(1.7, 1.7, 1.2, 6).translate(0, 7.4, 0), [.5, .5, .5], IRON], [new T.CylinderGeometry(.8, .8, 7.6, 20).translate(0, 3.2, 0), [.4, .4, .4], IRON], ...Array.from({ length: 11 }, (_, i) => [new T.TorusGeometry(.84, .13, 6, 24).rotateX(Math.PI / 2 + .12).translate(0, .1 + i * .52, 0), [.7, .7, .7], IRON])], 26);
  { const s = new T.Shape(Array.from({ length: 6 }, (_, i) => new T.Vector2(Math.cos(i / 6 * 6.2832) * 2.4, Math.sin(i / 6 * 6.2832) * 2.4))), h = new T.Path(); h.absarc(0, 0, 1.25, 0, 6.2832, true); s.holes = [h]; kind("xnut", [[new T.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: .15, bevelThickness: .15, bevelSegments: 2, curveSegments: 24 }).translate(0, 2.1, -.75), [.6, .6, .6], IRON]], 26); }
  kind("xcoil", [[tube(Array.from({ length: 73 }, (_, i) => [Math.cos(i * .6) * 1.5, i * .115, Math.sin(i * .6) * 1.5]), .22, 240, 8), [.8, .8, .8], IRON]], 20, { WOBBLE: 1 });
  kind("xcomp", [[lathe([[0, 0], [4, 0], [4.3, .3], [4.3, 1], [3.9, 1.1], [3.8, .6], [0, .6]], 48), [.62, .42, .18], PAINT], [new T.ConeGeometry(.6, 3.3, 4).scale(1, 1, .3).rotateX(-Math.PI / 2).translate(0, .95, -1.65), [.55, .035, .025], PAINT], [new T.ConeGeometry(.6, 3.3, 4).scale(1, 1, .3).rotateX(Math.PI / 2).translate(0, .95, 1.65), [.6, .6, .6], IRON]].map(([g, c, a]) => [g.rotateX(.65).translate(0, 2.6, 0), c, a]), 10);

  // 5 떠오름: 공중에 뜬 물방울, 그 사이를 떠다니는 배와 등대
  kind("xdrop", [[new T.SphereGeometry(1, 48, 34), [.1, .2, .3], WATER]], 130, { BALL: 1 }); kind("xboat", home.boat(), 22, { FLOAT: "1.1", PLAIN: 1 }); kind("xtower", home.tower(), 6, { FLOAT: "1.4", PLAIN: 1 }); kind("xpod", home.pod(), 40, { FLOAT: ".9", PLAIN: 1 });

  // 함께 떠오른 것들: 우산, 닻, 피아노 대신 병 속의 편지, 물고기
  [[.50, .035, .025], [.030, .10, .42], [.62, .42, .10]].forEach((c, i) => kind("xumb" + i, [[grid(48, 8, (x, y) => { const a = x * 6.2832, r = 2.7 * y, v = .22 * y * y * Math.abs(Math.sin(a * 4)); return [Math.cos(a) * r * (1 - .05 * Math.abs(Math.sin(a * 4))), 1.7 - 1.35 * y * y + v, Math.sin(a) * r]; }), c, PAINT], [pipe([0, -2.4, 0], [0, 2, 0], .06), [.2, .2, .2], PAINT], [new T.TorusGeometry(.35, .07, 6, 16, Math.PI).rotateX(Math.PI).translate(.35, -2.4, 0), [.30, .15, .06], PAINT]], 14, { FLOAT: "1.0" }));
  kind("xnote", [[lathe([[0, 0], [1.0, 0], [1.1, .3], [1.1, 3.2], [.45, 4.2], [.40, 5.2], [.5, 5.3]], 30), [.5, .5, .5], WATER], [new T.CylinderGeometry(.38, .36, .8, 14).translate(0, 5.4, 0), [.36, .22, .10], STEM], [new T.CylinderGeometry(.5, .5, 2.6, 16, 1, true).rotateZ(.15).translate(0, 1.7, 0), [.62, .54, .40], STEM]].map(([g, c, a]) => [g.translate(0, -2.6, 0), c, a]), 22, { FLOAT: ".9" });
  kind("xfish", [[grid(24, 20, (i, j) => { const a = i * 6.2832, z = j, r = Math.pow(Math.max(0, Math.sin(Math.pow(z, .75) * Math.PI)), .8); return [z * 5 - 2.5, Math.sin(a) * r * 1.15, Math.cos(a) * r * .5]; }), [.62, .30, .08], PAINT], [grid(8, 4, (i, j) => [2.3 + 1.7 * j, (i - .5) * 3.0 * j, .12 * Math.sin(i * 9)]), [.70, .44, .14], PAINT], [grid(8, 4, (i, j) => [-.8 + 2.4 * i, .95 + .9 * j * Math.sin(i * 3.1), 0]), [.70, .44, .14], PAINT], ...[-1, 1].map((s) => [ball(.16, -1.75, .25, s * .37, [1, 1, .5], 12), [.02, .02, .02], PAINT])], 40, { FLOAT: ".8" });

  // 떠도는 것: 바다눈, 꽃잎, 물방울
  { const N = 200, g = new T.InstancedBufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("i", new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: N * 4 }, () => Math.random())), 4)); g.instanceCount = N;
    const m = new T.Mesh(g, mat(`attribute vec4 i;uniform float uT,uWorld;uniform vec3 uX,uY,uEye;varying vec2 q;varying vec3 vP;varying float vK;void main(){q=position.xy*2.;vK=i.w;vec3 B=vec3(56.,30.,70.),V=uWorld==1.?vec3(.3,-.5,0.):uWorld==2.?vec3(2.,-.5,0.):vec3(.2,.7,0.);vec3 p=i.xyz*B+V*uT*(.7+.6*i.w);p.x+=sin(uT*.6+i.w*40.)*1.2;vec3 o=uEye+vec3(0.,6.,-33.);p=o+mod(p-o,B)-B*.5;float z=uWorld==1.?.10+.10*i.w:uWorld==2.?step(.6,i.w)*.34:.12+.30*i.w*i.w;vP=p+(uX*position.x+uY*position.y)*z;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      `uniform float uWorld,uT;varying vec2 q;varying vec3 vP;varying float vK;void main(){float r=length(q),a;vec3 c;if(uWorld==1.){a=smoothstep(1.,.1,r)*.5;c=vec3(.45,.95,.90);}else if(uWorld==2.){vec2 e=q;e.x*=1.3+.8*sin(uT*1.7+vK*40.);a=smoothstep(1.,.85,length(e*vec2(1.,.75+.3*e.y)))*.8;c=mix(vec3(.75,.30,.42),vec3(.80,.55,.40),fract(vK*7.));}else{a=smoothstep(1.,.92,r)*(.16+.55*smoothstep(.6,1.,r)+.8*smoothstep(.30,.12,length(q-vec2(-.35,.4))));c=vec3(.72,.86,1.);}a*=smoothstep(2.,7.,distance(vP,cameraPosition));gl_FragColor=vec4(c*.75,a);}`, { transparent: true, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.visible = false; scene.add(m); world.drift = m; }

  const floorM = mat(landGLSL + HOME_RISE + `attribute vec2 a;varying vec3 vP;varying vec2 vU;varying float vH;uniform float uBase,uT,uFront,uCur;void main(){float s=uBase+a.y,u=a.x,k=slopeX(s),l=sqrt(1.+k*k),y=ground(s,u),e=max(0.,abs(u)-8.2),wd=clamp(floor(s/480.),0.,5.);if(wd>uCur+.5&&s>uFront)wd=uCur;vH=0.;
    float hs=homeAt(s);if(u<0.&&wd==0.)hs*=1.-smoothstep(112.,138.,s);y+=hRise(u,s)*hs;
    // 파도 밑: 길옆은 물이고, 오른쪽 벽으로 끌려 올라간다
    if(wd==0.)y+=(1.-hs)*min(1.,e*.2)*(-.7+.35*sin(s*.16-uT*1.4+u*.3)+.2*sin(s*.31+u*.5+uT*2.));
    else if(hs>.5){}
    else if(wd==1.)y+=min(1.,e*.06)*(n1(s*.045+u*.11)*4.5+n1(u*.16-s*.02)*2.5-1.2);
    else if(wd==3.)y+=min(1.,e*.075)*(3.1*sin(s*.056+u*.10+1.2*sin(u*.05))+1.9*sin(u*.17-s*.043)+2.2);
    else if(wd==5.)y-=min(1.,e*.2)*.8;
    vec3 p=vec3(roadX(s)+u/l,y,-s+u*k/l);vP=p;vU=vec2(u,s);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    LAMPS + HOME_FLOOR + BANDS + `varying vec3 vP;varying vec2 vU;varying float vH;uniform float uBeat,uCur;uniform vec4 uLook;
    void main(){float u=vU.x,s=vU.y,au=abs(u),wd=clamp(floor(s/480.),0.,5.),rag=-1e3;if(wd>uCur+.5){rag=s+14.*vn(vP.xz*.12)+4.*vn(vP.xz*.6)-uFront;if(rag>0.)wd=uCur;}int W=int(wd+.5);setW(s);vec3 up=vec3(0.,1.,0.),L=normalize(P(7)+vec3(0.,.25,.55)),q=cameraPosition-vP;float d=length(q),aa=fwidth(u)*1.2,fs=fwidth(s)*1.2;vec3 v=q/d,N=normalize(cross(dFdx(vP),dFdy(vP)));if(N.y<0.)N=-N;
     float road=1.-smoothstep(7.55-aa,7.55+aa,au),fr=pow(clamp(1.-v.y,0.,1.),4.),br=vn(vec2(u*24.,s*.35))*.6+vn(vec2(u*70.,s*1.1))*.4*exp(-d*.08),rim=smoothstep(.05+aa,.025,abs(au-7.15)),dash=smoothstep(.05+aa,.03,au)*step(.5,fract(s/5.));
     vec3 E=env(up,6.)*1.2*P(6).y+P(4)*.45,r=reflect(-v,normalize(up+vec3((br-.5)*.10,0.,0.))),c=vec3(0.),o=vec3(0.),a=vec3(.05);r.y=abs(r.y);
     float hx=s+2.*vn(vP.xz*.5)-(W==0?uReal.x:uReal.y);bool hm=W==0?hx>0.:W==5&&hx<0.;
     if(hm){c=homeFloor(u,s,vP,d,a);o=c;
      if(uHome<4.5){if(u>11.5||(u<0.&&s>128.+5.*vn(vP.xz*.22))){o=sea(vP,v,d,vec3(.012,.115,.145),.42);float sh=u-15.5-1.6*sin(s*.23+uT*.7)-1.2*sin(s*.09-uT*.5),fo=smoothstep(2.2,.0,abs(sh))*smoothstep(.34,.66,vn(vP.xz*vec2(1.6,1.2)+uT*.3));o=mix(o,vec3(.62,.66,.66),fo*.7);}}
      // 가장 작은 파도: 얇은 물결이 나무 길 위로 밀려왔다 물러나며 가장자리만 빛난다
      else if(au<7.7){float l=7.5-au,rc=.5+3.6*vn(vec2(s*.085+(u<0.?40.:0.),uT*.42))*(.65+.35*sin(uT*1.1+s*.05)),fi=smoothstep(rc,rc-.5,l),br=smoothstep(.28,.66,vn(vP.xz*vec2(2.1,2.6)+uT*.2)*.6+vn(vP.xz*6.)*.4),cr=exp(-pow((l-rc)*2.6,2.));vec2 sp=floor(vP.xz*7.),w=vec2(u-uPS.y,s-uPS.x);float sk=step(.955,h2(sp))*smoothstep(.45,.1,length(fract(vP.xz*7.)-.5))*(.5+.5*sin(uT*4.+h2(sp+3.)*40.)),wk=exp(-w.x*w.x*2.2)*exp(-pow((w.y-1.)*.16,2.))*uPS.w;float gl=cr*br*1.15+fi*(sk*1.5+.10*br)+wk*br*.55;c=mix(c,c*.45+env(reflect(-v,up),2.)*.35,fi*.8)+mix(vec3(.010,.20,.85),vec3(.20,.85,1.),smoothstep(.3,1.1,gl))*gl;}
      // 바다 반딧불이: 물결이 부서지는 데와 보드가 지나간 데만 파랗게 빛난다
      else if(au>7.7){o=sea(vP,v,d,vec3(.004,.012,.020),.34);float wp=1.5*vn(vec2(s*.050,au*.10+uT*.05))+.5*vn(vec2(s*.19,uT*.12)),l=fract((au-7.7)*.085+wp-uT*.075),cr=smoothstep(.0,.05,l)*exp(-l*8.5),br=vn(vP.xz*vec2(1.1,1.7)+uT*.25)*.6+vn(vP.xz*3.7-uT*.3)*.4,wk=exp(-pow((s-uPS.x-4.)*.075,2.))*exp(-(au-7.7)*.20),ed=exp(-(au-7.7)*.9)*(.5+.5*sin(s*.4+uT*1.6));float gl=(cr*2.6*smoothstep(150.,30.,au)+wk*1.7+ed*.8)*smoothstep(.30,.68,br);vec2 sp=floor(vP.xz*4.5);gl+=step(.975,h2(sp))*(.5+.5*sin(uT*3.+h2(sp+3.)*40.))*(.25+cr*1.5+wk*2.)*smoothstep(60.,10.,d);o+=mix(vec3(.010,.20,.85),vec3(.20,.85,1.),smoothstep(.3,1.1,gl))*gl;}}
     // 젖은 아스팔트 위로 얇은 물이 파도 쪽으로 쓸려 간다
     else if(W==0){vec2 g=vec2(u*.42-uT*2.3,s*.30);float n0=vn(g)*.6+vn(g*vec2(2.7,3.1))*.4,fw=vn(vec2(u*.9-uT*5.,s*1.7+n0*3.))*.6+vn(vec2(u*2.1-uT*8.,s*4.3))*.4,sh=smoothstep(.50,.72,n0);vec3 m=normalize(up+vec3(n0-.5,0.,fw-.5)*.34),R2=reflect(-v,m);R2.y=abs(R2.y);float F=.05+.75*pow(1.-max(0.,dot(m,v)),4.);
      a=vec3(.040,.050,.054)*(.7+.6*br);c=a*E+vec3(.003,.020,.022)*sh+env(R2,1.6)*F*(.45+.5*sh)*vec3(.70,.95,.95)+vec3(.55,.66,.67)*smoothstep(.66,.84,fw)*sh*.20;
      o=vec3(.006,.085,.095)*(.6+.9*n0)+env(R2,1.6)*F*vec3(.7,.97,.97)+vec3(.60,.72,.73)*smoothstep(.62,.80,fw*.75+n0*.35)*.55;}
     else if(W==1){float S=sonar(vP);a=vec3(.024,.036,.044);c=a*E*1.6+env(r,2.4)*(.06+.3*fr)+vec3(.05,.42,.40)*S*.10;float h=vP.y+u*.02+s*.12+2.2*vn(vP.xz*.10),x=h*1.7,w=fwidth(x),l=smoothstep(.09+w,.03,abs(fract(x)-.5))*smoothstep(1.4,.4,w);vec3 K=mix(vec3(.06,.66,.60),vec3(.25,.34,.95),smoothstep(.35,.7,vn(vP.xz*.035)));o=vec3(.008,.020,.026)*(E*2.+.2)+K*(l*.62+.05)*S+K*l*.035;}
     else if(W==2){a=vec3(.125,.098,.118)*(.8+.4*br);c=a*E+env(r,2.6)*(.05+.40*fr);vec2 g=vec2(u*.10,s*.035-uT*.10*sign(u));g+=.9*vec2(vn(g*1.7+3.),vn(g*1.9+8.));float f=vn(g*vec2(5.,1.6))*.55+vn(g*vec2(13.,3.2))*.45,h=vn(g*vec2(1.6,.6)+4.);vec3 K=mix(mix(vec3(.50,.13,.22),vec3(.60,.28,.09),smoothstep(.35,.55,h)),vec3(.23,.13,.40),smoothstep(.55,.75,h));o=K*(.22+.95*smoothstep(.25,.80,f))*(E*.9+.10)+env(r,2.4)*(.03+.30*fr);}
     else if(W==3){float h=vP.y*1.5-roadY(s)*1.5+s*.055+2.4*vn(vP.xz*.045)+.8*vn(vP.xz*.16),dl=max(0.,dot(N,L)),g=vn(vP.xz*vec2(9.,9.))*.6+vn(vP.xz*31.)*.4*exp(-d*.05);vec3 K=bands(h+u*.10);a=mix(K,vec3(.46,.25,.145),.55)*(.62+.35*g);c=a*(E*1.05+.03)+env(r,3.)*(.02+.14*fr);o=bands(h*1.6)*(.80+.30*g)*(E*.80+P(4)*.85*dl+.04);}
     else if(W==4){a=vec3(.105,.108,.118)*(.85+.3*br);c=a*E+env(r,2.4)*(.08+.40*fr);c*=1.-.45*smoothstep(.025+fs*.5,.0,abs(fract(s/8.+.5)-.5)*8.)*smoothstep(.8,.2,fs);
      vec2 p2=vec2(au-14.,mod(s,56.)-28.),n1_=p2-vec2(4.,-14.),n2_=p2-vec2(4.,14.);vec2 B=n1_/(dot(n1_,n1_)+6.)-n2_/(dot(n2_,n2_)+6.);B=normalize(B+1e-4);vec2 g=vec2(dot(p2,B),dot(p2,vec2(-B.y,B.x)));float w=smoothstep(.9,.15,fwidth(vP.x)*2.4),f=vn(vec2(g.x*.9,g.y*5.)+7.)*.6+vn(vec2(g.x*2.2,g.y*11.))*.4;o=mix(vec3(.13),vec3(.040)+vec3(.50,.51,.54)*pow(smoothstep(.30,.85,f),2.),w)*(E*1.15+.05)+env(r,3.)*(.03+.22*fr);o+=(u<0.?vec3(.55,.05,.03):vec3(.03,.10,.50))*.30*exp(-(au-7.5)*.30);}
     else{a=vec3(.060,.062,.10);c=a*E+env(r,1.8)*(.14+.50*fr);vec2 g=vP.xz*.12;vec2 n2=vec2(vn(g+uT*.20)-.5,vn(g.yx*1.3-uT*.18)-.5);vec3 R2=reflect(-v,normalize(up+vec3(n2.x,0.,n2.y)*.16));R2.y=abs(R2.y);o=vec3(.012,.026,.060)+env(R2,.8)*(.30+.62*fr);vec2 t=vP.xz*.09,i=floor(t);float n=h2(i),T0=fract(uT*.28+n*7.),R=length(fract(t)-.5);o+=vec3(.5,.7,1.)*.20*exp(-pow((R-T0*.42)*34.,2.))*(1.-T0)*exp(-d*.012);}
     if(!hm){c+=(W==4?(u<0.?P(2):P(3)):P(2))*rim*.80+P(3)*dash*.45;}
     vec2 du=vU-uPS.yx;c*=1.-.60*exp(-(du.x*du.x*18.+du.y*du.y*2.2))*uPS.w;if(!hm)o*=1.-.45*exp(-(au-7.5)*1.6);c=mix(o,c,road);
     // 바뀌는 앞줄은 밀려가는 파도의 흰 가장자리다
     float fo=(W==0||W==5)&&abs(hx)<30.?abs(hx):abs(rag);c+=vec3(.80,.86,.88)*.55*exp(-fo*.55)*(.4+.8*vn(vP.xz*1.7));
     c+=boardLight(vP,up)*(a*1.1+.04);gl_FragColor=vec4(hour(fogged(c,vP,hm?0.:.05*(1.-road))),1.);}`, { side: T.DoubleSide });

  /** 13m마다 놓는 것들(world.js의 SET) */
  set.shell = (i, side, s, act, r) => {
    if (s < 0) return; const g = act.sky, l = s % ACT, odd = i % 2 === (side > 0 ? 0 : 1), any = (k, n) => k + Math.floor(r() * n), turn = () => r() * 6.3;
    if (l > ACT - 14 && g < 5) return;
    if (g === 0) return home.nazare(i, side, s, r);
    if (g === 1) { if (s > 610 && s < 850) return;   // 불빛 하나만 보이는 어둠
      if (r() < .85) put("xjelly", s + r() * 10, side * (11 + r() * 16), 7 + r() * 9, turn(), 1.5 + r() * 2.0); if (r() < .4) put("xjelly", s + 5, side * (30 + r() * 26), 12 + r() * 18, turn(), 4 + r() * 3); if (side > 0 && i % 6 === 2) put("xjelly", s, (r() - .5) * 5, 15, 0, 3.2); if (i === 64 && side < 0) put("xwreck", s, -21, 1.2, .9, 3.2, .1, .5); if (r() < .5) put(r() < .5 ? "xsponge" : "xfanc", s + r() * 10, side * (11 + r() * 6), 0, (r() - .5) * 1.5, .8 + r() * .7); if (r() < .5) put("xcoral", s + r() * 8, side * (11.5 + r() * 5), 0, turn(), .8 + r() * .6); if (r() < .5) put("xcoral", s + r() * 10, side * (24 + r() * 16), 1.5, turn(), 1.5 + r() * 1.2); return; }
    if (g === 2) { if (r() < .45) put("xrose" + Math.floor(r() * 2), s + 8, side * (10.5 + r() * 3), 0, r() * 6, .75 + r() * .45, 0, side * .18); if (odd) { const z = .95 + r() * .5; put(any("xbell", 3), s, side * (11.5 + r() * 2), 0, 0, [side * z, z, z]); put("xscent", s - 1, side * 2, 9.5 * z, 0, [side * 34, 2.8 + r() * 2, 1]); } else { const z = 1.0 + r() * .7; put(r() < .5 ? "xflask" : "xvial", s, side * (12.5 + z * 1.8 + r() * 3), 0, r() * 3, z * (.8 + r() * .4)); } if (r() < .55) { const z = 2 + r() * 1.4; put(any("xbell", 3), s + 6, side * (30 + r() * 16), -1, (r() - .5) * 1.4, [side * z, z, z]); } if (r() < .3) put("xflask", s + 7, side * (34 + r() * 20), 0, 0, 3 + r() * 2); return; }
    if (g === 3) { if (side > 0 && i === 130) put("xcurl", s, 0, 0, 0, 1); if (s > 1650 && s < 1722) return;   // 돌 물마루 둘레는 비운다
      if (r() < .55) put(any("xswell", 3), s + r() * 6, side * (17 + r() * 4), 0, side > 0 ? Math.PI : 0, .75 + r() * .4); if (r() < .65) put(any("xswell", 3), s + r() * 10, side * (34 + r() * 20), -.5, r() * 6.3, 1.5 + r() * 1.1); return; }
    if (g === 4) { if (r() < .5) { const m = Math.floor(r() * 3), z = 1 + r() * .8; put(["xbolt", "xnut", "xcoil"][m], s + 4, side * (10.6 + z + r() * 3), m === 1 ? -.6 : -.2, r() * 6, z, (r() - .5) * .7, (r() - .5) * .7); } if (i % 11 === (side > 0 ? 2 : 8)) put("xcomp", s, side * 13, 0, 0, 1.3); if (r() < .3) { const z = 3 + r() * 2; put(r() < .5 ? "xbolt" : "xnut", s + 9, side * (28 + r() * 14), 0, r() * 6, z, .3, side * .4); } for (let k = 0; k < (odd ? 2 : 1); k++) { const z = .75 + r() * .75; put("xspike", s + k * 6.5 + r() * 3, side * (10.4 + z * 2.4 + r() * 5), -.1, turn(), z); } if (r() < .7) put("xspike", s + 5, side * (26 + r() * 20), -.3, turn(), 2.2 + r() * 2.2); if (side > 0 && i % 9 === 4) put("xshoe", s, 0, 8, 0, 1); if (r() < .6) put("xbead", s + r() * 12, side * (9 + r() * 12), 4 + r() * 8, 0, .3 + r() * .9); return; }
    if (s > BACK) home.vaadhoo(i, side, s, r); if (s > BACK + 230) return;
    if (r() < .8) { const z = 1 + r() * 1.9; put("xdrop", s + r() * 10, side * (10 + z + r() * 9), 2.5 + z + r() * 6, 0, z); } if (r() < .6) { const z = 3 + r() * 5; put("xdrop", s + 5, side * (30 + r() * 30), 5 + r() * 22, 0, z); } if (side > 0 && r() < .5) put("xdrop", s, (r() - .5) * 14, 12 + r() * 5, 0, .8 + r() * 1.2);
    if (r() < .6) put("xumb" + Math.floor(r() * 3), s + 2, side * (9.5 + r() * 12), 5 + r() * 9, r() * 6, .8 + r() * .6); if (r() < .4) put("xnote", s + 6, side * (9 + r() * 9), 3 + r() * 6, r() * 6, .7 + r() * .5, .5, .6); if (i % 4 === (side > 0 ? 1 : 3)) for (let k = 0; k < 5; k++) put("xfish", s + k * 2.2, side * (12 + 1.6 * Math.sin(k * 2)), 6 + 1.3 * Math.cos(k * 1.7), 1.4, .38 + .1 * r()); if (odd && r() < .45) put("xboat", s + 4, side * (15 + r() * 10), 4 + r() * 9, turn(), 1 + r() * .5); if (r() < .3) put("xpod", s + 8, side * (11 + r() * 12), 3 + r() * 9, 0, .8 + r() * .5); if (i % 12 === (side > 0 ? 3 : 9)) put("xtower", s, side * 32, 9, 0, 1.2);
  };
  const tale = waveTale(world, FS, { STEM, DEEP, LURE }), wave = buildWave(world);
  /** 소리에 넘길 세계: 0 낮 바다, 1~6 여섯 세계, 7 노을 바다. 다른 스테이지에서는 -1 */
  return { floorM, cue: null, update(p, cam, on) {
    const hit = wave(p.s, on, U.uT.value); this.cue = tale(p.s, U.uT.value, on) || hit; if (!on) { world.drift.visible = false; return -1; }
    const now = Math.min(5, Math.max(0, Math.floor(p.s / ACT))); real(p.s, OUT, BACK); U.uHome.value = p.s < 1400 ? 4 : 5; U.uCur.value = U.uSky.value.x; U.uEye.value.copy(cam.position); U.uWorld.value = now; U.uHour.value = Math.min(1, Math.max(0, (p.s - 1545) / 320));   // 돌이 된 파도에서 하루가 지난다
    world.drift.visible = now === 1 || now === 2 || (now === 5 && p.s < BACK); return p.s < OUT ? 0 : p.s > BACK + 60 ? 7 : now + 1;
  } };
}
