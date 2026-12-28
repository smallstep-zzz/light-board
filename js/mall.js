// 거울 사막의 백화점: 넓은 통로 양옆의 가게, 위층 난간, 다리, 에스컬레이터, 손님. 빛은 시원했다 따스해지기를 되풀이한다
import * as T from "three";
import { EXIT, IN } from "./acts.js";
import { rng } from "./track.js";
import { U, add, lightGLSL, mat } from "./world.js";
import { box, pipe, weld } from "./parts.js";
import { MALL, SCREEN, ZONES, atlas, decor, loft, sign, store } from "./stores.js";
export { MALL };
const FRONT = 13.6, TOP = 17.6, WAL = [.105, .052, .024], WAL2 = [.17, .088, .042], BRASS = [.62, .40, .13], INK = [.012, .012, .014], CREAM = [.62, .57, .49], WHITE = [.74, .74, .73];
const cyl = (x, y, z, r, h, n = 14, r2 = r) => new T.CylinderGeometry(r2, r, h, n).translate(x, y + h / 2, z), WARM = [2.6, 1.5, .62], COOL = [2.0, 2.4, 2.7];

const FS = lightGLSL + MALL + `uniform sampler2D uSign;uniform float uBeat;` + SCREEN + `varying vec3 vP,vN;varying vec4 vC;varying vec2 vW;varying float vK;
void main(){setW(-vP.z);vec3 n=normalize(vN),v=normalize(cameraPosition-vP);if(dot(n,v)<0.)n=-n;float s=-vP.z,u=vP.x-roadX(s),au=abs(u),y=vP.y-roadY(s),a=vC.a,g=vn(vP.zy*1.7+vP.x)*.6+vn(vP.zy*vec2(3.,17.)+vP.x*5.)*.4;vec3 L=lamp(s),alb=vC.rgb;
 if(abs(a-.4)<.04){gl_FragColor=vec4(screen(vW,floor(vC.r)+fract(vC.r+vK))*exp(-distance(cameraPosition,vP)*.0016),1.);return;}
 bool metal=abs(a-.9)<.04,glass=abs(a-.8)<.04;if(!metal&&!glass)alb*=.74+.5*g;
 float in1=smoothstep(${FRONT}+.2,${FRONT}+1.4,au)*step(y,5.7);in1=max(in1,smoothstep(17.,17.6,au)*step(6.,y)*step(y,11.25));vec3 shop=(mix(L,vec3(1.0,.86,.70),.62)+tone(s)*.35)*(.95+.55*smoothstep(0.,5.,y>6.?y-6.2:y))*(1.-.45*zoneAt(s,1722.,1956.));
 // 천장 전체가 큰 등이라 위를 보는 면이 밝고, 가게 앞은 매립등이 부챗살로 훑는다
 vec3 hall=L*(.30+.30*max(0.,n.y)+.22*max(0.,dot(n,normalize(vec3(-sign(u)*.8,.35,.5))))+.05*smoothstep(0.,14.,y));float x=fract(s/2.1667)-.5;hall+=L*.75*exp(-x*x*22.)*exp(-max(0.,5.35-y)*.75)*step(y,5.5)*smoothstep(${FRONT}-.8,${FRONT}-.1,au);hall+=tone(s)*(.42*smoothstep(8.,13.,au)+.50*smoothstep(9.,17.,y));
 vec3 c=alb*mix(hall,shop,in1)*(.55+.45*smoothstep(-.1,.7,y));
 if(metal||glass){vec3 r=reflect(-v,n);float f=.06+.94*pow(max(0.,1.-max(0.,dot(n,v))),4.),b=smoothstep(.35,.5,abs(fract(r.y*3.+r.x)-.5));c+=(metal?alb*1.1:vec3(f))*L*(.18+.55*b*max(0.,r.y+.3));}
 c+=boardLight(vP,n)*(alb*1.6+.01);
 if(abs(a-.7)<.04)c=vC.rgb*.62;if(abs(a-.6)<.04)c=vC.rgb*L*.82;
 if(abs(a-.5)<.04)c=texture2D(uSign,vW).rgb*vC.rgb;
 gl_FragColor=vec4(mix(c,L*.34,1.-exp(-distance(cameraPosition,vP)*.0016)),1.);}`;
// 고래 배 속을 지나기 전에는 보이면 안 되므로 접어 둔다. 손님은 제자리에서 조금씩 몸을 옮긴다
const VS = `attribute vec4 paint;uniform float uOut,uT;varying vec3 vP,vN;varying vec4 vC;varying vec2 vW;varying float vK;void main(){mat4 m=modelMatrix;vec3 p=position;vec3 o=vec3(0.);
#ifdef USE_INSTANCING
m=m*instanceMatrix;o=instanceMatrix[3].xyz;
#endif
vK=fract(sin(dot(o.xz,vec2(12.9,78.2)))*437.5);
#ifdef CROWD
p.x+=sin(uT*(.7+vK)+vK*40.)*.035*p.y;p.z+=sin(uT*(.5+vK*.8)+vK*70.)*.03*p.y;
#endif
vec4 w=m*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(m)*normal);vC=paint;
vW=uv;
gl_Position=uOut<.5?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*w;}`;

/** 가게 하나: 앞면이 x = 0, 안쪽이 +x, 너비 13m. kind가 업종이다 */
function shop(kind) {
  const r = rng(kind * 31 + 5), p = [], B = (c, a, ...q) => p.push([box(...q), c, a]), W = 6.5, H = 5.6, D = 8;
  const skin = [WAL, WHITE, INK, [.035, .070, .052], [.42, .20, .12], [.018, .030, .062]][kind], back = [WAL2, [.62, .56, .54], [.30, .29, .28], [.09, .12, .085], CREAM, [.035, .055, .11]][kind], glow = [WARM, [2.5, 2.2, 2.0], COOL, WARM, WARM, [1.3, 1.9, 2.7]][kind];
  B(back, 1, D, D + .3, 0, H, -W, W); B([.30, .27, .24], 1, 0, D, H - .1, H + .6, -W, W); B([.34, .28, .22], .9, .1, D, -.02, .03, -W, W);
  for (const z of [-1, 1]) B(skin, 1, -.15, D, 0, H, z * W - (z > 0 ? .35 : 0), z * W + (z > 0 ? 0 : .35));
  for (const x of [2, 5]) for (const z of [-4, 0, 4]) B(glow.map((q) => q * .9), .7, x - .12, x + .12, H - .15, H - .10, z - 1.1, z + 1.1);
  // 벽 선반: 빛나는 등판 앞에 물건이 늘어선다
  const wall = (z0, z1, y0, rows, fill) => { B(glow.map((q) => q * .32), .7, D - .06, D - .02, y0, y0 + rows * .72, z0, z1); for (let i = 0; i <= rows; i++) B(skin, 1, D - .5, D, y0 + i * .72 - .04, y0 + i * .72, z0, z1); for (let i = 0; i < rows; i++) for (let z = z0 + .15; z < z1 - .1;) z += fill(D - .28, y0 + i * .72, z); };
  const bottle = (x, y, z) => { const c = [[.03, .012, .010], [.012, .035, .016], [.20, .10, .025], [.05, .008, .012]][r() * 4 | 0]; p.push([cyl(x, y, z, .055, .32, 8), c, .9], [cyl(x, y + .32, z, .02, .13, 6), r() < .5 ? BRASS : c, .9]); return .17; };
  const jar = (x, y, z) => { const q = .10 + r() * .14; p.push([cyl(x, y, z, .06, q, 10), [[.72, .60, .52], [.62, .36, .32], [.78, .76, .70]][r() * 3 | 0]], [cyl(x, y + q, z, .045, .06, 10), BRASS, .9]); return .21; };
  const book = (x, y, z) => { const w = .05 + r() * .05, h = .38 + r() * .18; p.push([box(x - .12, x + .12, y, y + h, z, z + w - .008), [[.30, .06, .035], [.05, .10, .16], [.40, .30, .14], [.07, .14, .08], [.42, .40, .35]][r() * 5 | 0]]); return w; };
  if (kind === 0) {   // 와인 가게: 호두나무 격자 위 칸마다 오크통이 등을 받고 서 있다
    B(WAL, 1, -.75, .15, 3.62, 3.82, -W, W); B(WAL, 1, -.75, .15, 5.42, 5.6, -W, W); B(WAL2, 1, .12, .2, 3.8, 5.45, -W, W);
    for (let i = 0; i <= 6; i++) B(WAL, 1, -.75, .15, 3.8, 5.45, -W + i * 2.13 - .09, -W + i * 2.13 + .12);
    for (let i = 0; i < 6; i++) { const z = -W + 1.07 + i * 2.13, c = [.74, .56, .38]; p.push([new T.LatheGeometry([[0, 0], [.42, 0], [.50, .30], [.52, .62], [.50, .94], [.42, 1.24], [0, 1.24]].map((q) => new T.Vector2(...q)), 20).translate(-.32, 3.83, z), c]); for (const y of [.14, 1.0]) p.push([cyl(-.32, 3.83 + y, z, .485, .07, 20), [.05, .045, .04], .9]); p.push([new T.CircleGeometry(.10, 12).rotateX(Math.PI / 2).translate(-.35, 5.40, z), [6, 3.7, 1.6], .7]); }
    for (const z of [-3.9, 4.0]) wall(z - 1.9, z + 1.9, .35, 5, bottle);
    p.push([new T.SphereGeometry(1, 28, 12).scale(.10, .55, 1.25).translate(D - .1, 4.6, 0), [2.6, 1.45, .12], .7]);
    B([.62, .33, .018], 1, 3.0, 4.6, 0, 1.05, -1.9, 1.9); B([2.2, 1.25, .16], .7, 2.95, 3.0, .85, .95, -1.85, 1.85); B([.62, .33, .018], 1, 2.9, 4.7, 2.75, 3.45, -2.0, 2.0); for (const z of [-1.85, 1.85]) B(BRASS, .9, 3.0, 3.08, 1, 2.8, z - .04, z + .04); for (let z = -1.6; z < 1.7;) z += bottle(3.4, 1.05, z) * 1.5;
    B([.12, .75, 1.9], .7, D - .9, D - .85, .3, 2.9, -1.2, 1.2); for (let z = -1.05; z < 1.1; z += .3) for (const y of [.35, 1.2, 2.05]) bottle(D - 1.05, y, z);
    for (const z of [-5.0, 5.2]) { B(WAL2, 1, 1.2, 2.2, 0, .8, z - .7, z + .7); for (let q = -.5; q < .6; q += .24) bottle(1.6, .8, z + q); }
  } else if (kind === 1) {   // 화장품: 흰 돌 아치
    B(skin, 1, -.15, .3, 4.0, H, -W, W); for (const z of [-2.2, 2.2]) B(skin, 1, -.15, .3, 0, 4.1, z - .35, z + .35); B(glow, .7, -.17, -.13, 3.9, 3.98, -W + .3, W - .3);
    for (const z of [-4.2, 0, 4.2]) wall(z - 1.6, z + 1.6, .6, 4, jar); for (const [x, z] of [[2, -4.2], [2, 4.2], [3.6, 0]]) { p.push([cyl(x, 0, z, 1.0, .95, 32), WHITE], [cyl(x, .95, z, 1.12, .08, 32), BRASS, .9]); for (let k = 0; k < 9; k++) jar(x + Math.cos(k * .7) * .75, 1.03, z + Math.sin(k * .7) * .75); }
  } else if (kind === 2) {   // 옷 가게: 검은 쇠 틀, 마네킹, 옷걸이
    B(INK, .9, -.12, .12, 4.3, H, -W, W); for (const z of [-6.1, -2.0, 2.0, 6.1]) B(INK, .9, -.06, .06, 0, 4.4, z - .07, z + .07);
    const cloth = [[.36, .31, .25], [.05, .055, .07], [.26, .075, .05], [.46, .44, .40], [.09, .11, .085]]; for (const z of [-5, -3.1, 3.1, 5]) { B([.52, .50, .47], 1, .5, 1.9, 0, .28, z - .75, z + .75); person(p, 1.2, .28, z, cloth[(z + 5) % 5 | 0], cloth[(z + 7) % 5 | 0], [.58, .56, .53], null, -Math.PI / 2); }
    for (const x of [3.4, 5.6]) for (const s of [-1, 1]) { p.push([pipe([x, 1.75, s * 1.6], [x, 1.75, s * 5.4], .025), BRASS, .9]); for (let z = 1.7; z < 5.3; z += .13) p.push([box(x - .27, x + .27, .72 + r() * .18, 1.68, s * z - .035, s * z + .035), cloth[r() * 5 | 0]]); } wall(-1.4, 1.4, .8, 4, jar);
  } else if (kind === 3) {   // 책방
    B(skin, 1, -.2, .3, 4.1, H, -W, W); for (const z of [-3.3, 3.3]) B(skin, 1, -.2, .3, 0, 4.2, z - .22, z + .22); B(BRASS, .9, -.22, -.18, 4.05, 4.12, -W, W); wall(-6, 6, .3, 6, book);
    for (const [x, z] of [[1.6, -4.7], [1.6, 4.7], [4, -2.6], [4, 2.6]]) { B(WAL2, 1, x - .5, x + .5, 0, .85, z - 1.2, z + 1.2); for (let q = -1; q < 1; q += .34) B([[.40, .09, .05], [.07, .14, .22], [.52, .42, .22]][r() * 3 | 0], 1, x - .2, x + .2, .85, .9 + r() * .3, z + q, z + q + .27); }
  } else if (kind === 4) {   // 찻집: 불 켜진 진열장과 매단 등
    B(skin, 1, -.6, .3, 4.2, H, -W, W); for (let i = 0; i < 13; i++) B(i % 2 ? [.55, .50, .42] : [.42, .15, .08], 1, -1.5, -.1, 3.95, 4.2, -W + i, -W + i + 1);
    B(skin, 1, 1.2, 2.2, 0, .55, -4.8, 2.4); B([2.0, 1.35, .70], .7, 1.3, 2.1, .56, .60, -4.7, 2.3); B(BRASS, .9, 1.15, 2.25, 1.32, 1.38, -4.85, 2.45); for (let z = -4.5; z < 2.2; z += .32) p.push([new T.SphereGeometry(.11, 10, 6).scale(1, .7, 1).translate(1.65, .68, z), [[.42, .22, .08], [.50, .10, .10], [.60, .50, .34]][r() * 3 | 0]]);
    for (let z = -5; z < 6; z += 1.8) p.push([pipe([2.6, 3.1, z], [2.6, 5.5, z], .012), INK], [new T.SphereGeometry(.2, 16, 10).translate(2.6, 3.0, z), [4.2, 2.5, 1.0], .7]); for (const z of [3.6, 5.2]) { p.push([cyl(1.6, .72, z, .45, .05, 24), CREAM], [cyl(1.6, 0, z, .05, .72, 8), INK]); for (const k of [-.75, .75]) p.push([cyl(1.6, .42, z + k * .9, .2, .06, 16), WAL2], [cyl(1.6, 0, z + k * .9, .03, .42, 6), INK]); } wall(-5, 3, 1.3, 4, jar);
  } else {   // 시계와 보석: 짙은 남색 벽에 작은 진열창
    B(skin, 1, -.2, .2, 3.4, H, -W, W); B(skin, 1, -.2, .2, 0, 1.0, -W, -1.8); B(skin, 1, -.2, .2, 0, 1.0, 1.8, W); for (const z of [-6.1, -4.1, -2, 2, 4.1, 6.1]) B(skin, 1, -.2, .2, .9, 3.5, z - .3, z + .3);
    for (const z of [-5.1, -3.05, 3.05, 5.1]) { B([1.6, 1.8, 2.0], .7, .15, .9, 1.0, 1.05, z - .7, z + .7); B([.05, .08, .16], 1, .95, 1.0, 1, 3.4, z - .75, z + .75); for (const k of [-.4, 0, .4]) p.push([new T.TorusGeometry(.12, .035, 8, 20).rotateY(Math.PI / 2).translate(.5, 1.45 + Math.abs(k) * .4, z + k), BRASS, .9]); B(BRASS, .9, -.23, -.19, .98, 1.03, z - .8, z + .8); }
    B([.08, .10, .16], .9, 3.6, 4.5, 0, 1, -3, 3); B([1.5, 1.8, 2.2], .7, 3.7, 4.4, 1.0, 1.04, -2.9, 2.9); for (const z of [-3.6, 0, 3.6]) wall(z - 1.2, z + 1.2, .9, 4, jar);
  }
  p.push(sign(kind, kind === 0 ? -.80 : kind === 4 ? -.64 : -.24, 4.85, 0, 6.6)); return weld(p);
}
/** 사람: 얼굴은 그리지 않는다. 겉옷, 바지, 머리카락의 덩어리만 */
function person(p, x, y, z, coat, pants, skin = [.42, .27, .19], hair = [.014, .011, .010], turn = 0) {
  const put = (g) => g.rotateY(turn).translate(x, y, z), cap = (a, b, r, r2 = r) => put(pipe(a, b, r, r2)), ball = (r, X, Y, Z, sx = 1, sy = 1, sz = 1) => put(new T.SphereGeometry(r, 9, 6).scale(sx, sy, sz).translate(X, Y, Z));
  for (const k of [-1, 1]) { p.push([cap([k * .10, .06, 0], [k * .09, .86, 0], .062, .088), pants], [ball(.085, k * .10, .05, -.05, .8, .6, 1.5), INK], [cap([k * .235, 1.36, 0], [k * .29, 1.04, .02], .070, .060), coat], [cap([k * .29, 1.05, .02], [k * .25, .80, -.10], .060, .048), coat], [ball(.048, k * .245, .76, -.12), skin], [ball(.082, k * .215, 1.37, 0), coat]); }
  p.push([put(new T.LatheGeometry([[0, .66], [.235, .68], [.245, .84], [.215, 1.05], [.235, 1.26], [.205, 1.40], [.09, 1.47], [0, 1.48]].map((q) => new T.Vector2(...q)), 18).scale(1, 1, .66)), coat], [cap([0, 1.44, 0], [0, 1.56, 0], .055), skin], [ball(.105, 0, 1.64, -.01, .88, 1.12, 1), skin]); if (hair) p.push([ball(.118, 0, 1.67, .018, .95, 1.08, 1), hair]);
}
export function buildMall(world) {
  const { kinds, inst, put, free, scene } = world, kind = (n, g, k, m) => { kinds[n] = inst(g, k, m); free.push(n); names.push(n); }, names = [], make = (d = {}) => mat(VS, FS, { side: T.DoubleSide, defines: d }), solid = make();
  U.uOut = { value: 0 }; U.uSign = { value: atlas() };
  for (let i = 0; i < 16; i++) kind("shop" + i, i < 6 ? shop(i) : store(i), 24, solid); for (let i = 0; i < 8; i++) kind("loft" + i, loft(i), 30, solid); for (const [n, g, k] of decor()) kind(n, g, k, solid);
  // 한 마디(13m)의 몸통: 위층 두 켜, 난간, 기둥, 활처럼 휜 천장. 양옆을 한꺼번에 그린다
  const hull = [], B = (c, a, ...q) => hull.push([box(...q), c, a]);
  for (const k of [-1, 1]) { const X = (a, b) => (k > 0 ? [a, b] : [-b, -a]);
    for (const y of [5.9, 11.4]) { B(CREAM, 1, ...X(12.6, 23), y - .3, y + .3, -6.5, 6.5); B([1.5, 1.5, 1.5], .6, ...X(12.52, 12.62), y - .12, y - .02, -6.5, 6.5); B(BRASS, .9, ...X(12.62, 12.72), y + 1.32, y + 1.40, -6.5, 6.5); for (const z of [-4.3, 0, 4.3]) B(BRASS, .9, ...X(12.65, 12.70), y + .3, y + 1.35, z - .03, z + .03);
      if (y > 8) B([.40, .37, .33], 1, ...X(17, 17.3), y, y + 5.5, -6.5, 6.5); if (y > 8) for (const z of [-3.4, 3.4]) { B([.95, .93, .88], .6, ...X(16.93, 17), y + .5, y + 3.7, z - 2.3, z + 2.3); for (const q of [-2.3, -.8, .8, 2.3]) B(INK, 1, ...X(16.85, 16.95), y + .3, y + 3.8, z + q - .05, z + q + .05); B(INK, 1, ...X(16.8, 16.95), y + 3.7, y + 4.2, z - 2.4, z + 2.4); } for (const z of [-4, 0, 4]) B([2.2, 2.2, 2.2], .6, ...X(14.6, 15), y > 8 ? 15.1 : y + 5.12, y > 8 ? 15.16 : y + 5.18, z - .2, z + .2); }
    B([.46, .42, .37], 1, ...X(12.75, 13.6), 0, 17, -6.55, -5.95); B(CREAM, 1, ...X(13.2, 17.4), 15.2, 15.6, -6.5, 6.5); B(CREAM, 1, ...X(21.9, 22.2), 0, 18, -6.5, 6.5); }
  const arc = (i, r, h) => { const t = i / 16 * Math.PI; return [Math.cos(t) * r, TOP - 3.2 + Math.sin(t) * h]; };
  for (let i = 0; i < 16; i++) { const [a, b] = [arc(i, 13.4, 6.2), arc(i + 1, 13.4, 6.2)], g = new T.BufferGeometry(), light = i > 5 && i < 10; g.setAttribute("position", new T.Float32BufferAttribute([a[0], a[1], -6.5, b[0], b[1], -6.5, b[0], b[1], 6.5, a[0], a[1], -6.5, b[0], b[1], 6.5, a[0], a[1], 6.5], 3)); g.computeVertexNormals(); hull.push([g, light ? [1.12, 1.12, 1.12] : [.58, .56, .53], light ? .6 : 1]); const [c, d] = [arc(i, 13.1, 5.9), arc(i + 1, 13.1, 5.9)]; for (const z of [-6.5, -2.17, 2.17]) hull.push([pipe([...c, z], [...d, z], .13), WHITE]); }
  kind("hull", weld(hull), 48, solid);
  // 이층을 잇는 다리와 에스컬레이터
  const span = []; span.push([box(-12.7, 12.7, 5.6, 6.2, -1.7, 1.7), CREAM], [box(-12.6, 12.6, 5.54, 5.6, -.12, .12), [2.2, 2.2, 2.2], .6]); for (const z of [-1.7, 1.7]) span.push([box(-12.7, 12.7, 7.22, 7.30, z - .05, z + .05), BRASS, .9], [box(-12.7, 12.7, 5.7, 5.78, z - .06, z + .06), [1.7, 1.7, 1.7], .6]); kind("bridge", weld(span), 8, solid);
  const es = []; { const up = (z) => Math.max(0, Math.min(1, (4.6 - z) / 9.2)) * 6; for (let i = 0; i < 26; i++) { const z = 6 - i * .46; es.push([box(-.55, .55, up(z) - .4, up(z), z - .46, z), [.16, .16, .17], .9]); } for (const x of [-.75, .75]) for (let i = 0; i < 12; i++) { const z = 6 - i, a = [x, up(z) + 1.0, z], b = [x, up(z - 1) + 1.0, z - 1]; es.push([pipe(a, b, .06), INK], [pipe([x, up(z) - .05, z], [x, up(z - 1) - .05, z - 1], .05), [1.5, 1.5, 1.5], .6], [pipe([x * .98, up(z) - .4, z], [x * .98, up(z - 1) - .4, z - 1], .22), [.45, .45, .46], .9]); } } kind("esca", weld(es), 10, solid);
  // 등: 허공에 뜬 커다란 고리
  kind("ring", weld([[new T.TorusGeometry(3.4, .10, 8, 64).rotateX(Math.PI / 2 + .10).translate(0, 12.6, 0), [2.6, 2.6, 2.6], .6], [new T.TorusGeometry(2.2, .08, 8, 48).rotateX(Math.PI / 2 - .14).translate(.3, 13.9, 0), [2.4, 2.4, 2.4], .6], [new T.TorusGeometry(3.4, .16, 6, 64).rotateX(Math.PI / 2 + .10).translate(0, 12.74, 0), BRASS, .9], ...[-1, 1].map((k) => [pipe([k * 3.4, 12.6, 0], [k * 1.2, 19, 0], .015), BRASS, .9])]), 14, solid);
  const tr = rng(3), tree = [[cyl(0, 0, 0, .55, .75, 24, .72), [.50, .47, .42]], [pipe([0, .6, 0], [.08, 2.1, .05], .07, .045), [.10, .065, .04]]]; for (let i = 0; i < 210; i++) { const a = tr() * 6.28, q = Math.acos(tr() * 2 - 1), R = .55 + tr() * .55, g = new T.PlaneGeometry(.13, .34).rotateX(tr() * 6).rotateY(tr() * 6).translate(Math.sin(q) * Math.cos(a) * R, 2.75 + Math.cos(q) * R * 1.15, Math.sin(q) * Math.sin(a) * R), k = .6 + tr() * .8; tree.push([g, [.055 * k, .13 * k, .040 * k]]); } kind("tree", weld(tree), 40, solid);
  const folk = make({ CROWD: 1 }), N = [.030, .042, .085], K = [.016, .016, .019], C = [.52, .44, .34], R = [.26, .040, .038], O = [.12, .13, .10], G = [.24, .24, .25]; [[N, K], [K, N], [C, G], [R, K], [O, C], [G, N]].forEach(([a, b], i) => { const q = []; person(q, 0, 0, 0, a, b, undefined, i % 3 === 2 ? [.09, .045, .022] : undefined); if (i % 2) q.push([box(-.46, -.22, .28, .62, -.20, -.04), [[.55, .30, .02], [.6, .58, .54], [.30, .05, .05]][i >> 1]]); kind("folk" + i, weld(q), 60, folk); });
  const glass = mat(`uniform float uOut;varying vec3 vP;varying vec2 q;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vP=w.xyz;q=uv;gl_Position=uOut<.5?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*w;}`, lightGLSL + MALL + `varying vec3 vP;varying vec2 q;void main(){float b=smoothstep(.75,.95,vn(vec2(vP.z*.35+q.y*.8,1.)));gl_FragColor=vec4(lamp(-vP.z)*(.022+.07*b+.08*smoothstep(.95,1.,q.y)),1.);}`, { ...add, side: T.DoubleSide }); kind("pane", new T.PlaneGeometry(13, 1.05).rotateY(Math.PI / 2), 190, glass);
  // 들어가는 앞면과 나가는 문: 얼음 위에 홀로 선 건물. 창에 불이 켜져 있다
  const gate = (outside) => { const q = [], b = (c, a, ...x) => q.push([box(...x), c, a]), w = 11, h = 11.5; for (const k of [-1, 1]) { const X = (a, c) => (k > 0 ? [a, c] : [-c, -a]); b(outside ? [.15, .16, .18] : CREAM, 1, ...X(w, 31), -.5, 25, -1, 1); b(BRASS, .9, ...X(w - .4, w), 0, h + .4, -1.4, 1.4); if (outside) for (let x = 13.4; x < 30; x += 3.2) { b([.95, .62, .28], .6, ...X(x, x + 2.2), 1.2, 21, .98, 1.06); for (let y = 4.4; y < 21; y += 3.3) b(INK, 1, ...X(x - .05, x + 2.25), y, y + .22, 1, 1.14); b(INK, 1, ...X(x + 1.05, x + 1.15), 1.2, 21, 1, 1.12); } }
    b(outside ? [.15, .16, .18] : CREAM, 1, -w, w, h, 25, -1, 1); b(BRASS, .9, -w, w, h, h + .4, -1.4, 1.4); b([2.6, 2.6, 2.6], .6, -w + .4, w - .4, h - .12, h, -1.1, 1.1); if (outside) { b([.18, .19, .21], 1, -33, 33, 24.6, 25.6, -2, 2.4); for (const R of [2.6, 3.5]) q.push([new T.TorusGeometry(R, .13, 8, 64).translate(0, 18, 1.25), [2.4, 2.4, 2.4], .6]); }
    const m = new T.Mesh(weld(q), solid); m.frustumCulled = false; scene.add(m); return m; };
  const front = gate(true), back = gate(false);

  /** 13m마다 놓는다(world.js의 SET이 부른다) */
  const place = (i, side, s, r) => {
    const m = s + 6.5, z = ZONES.findLastIndex((q) => m >= q[0]), [, low, up, hang] = ZONES[z], n = Math.floor((m - ZONES[z][0]) / 13), face = side > 0 ? 0 : Math.PI, k = low[(n + (side > 0 ? 3 : 0)) % low.length], q = up[(n + (side > 0 ? 1 : 0)) % up.length];
    put("shop" + k, m, side * FRONT, 0, face, 1); put("loft" + q, m, side * 17, 6.2, face, 1); for (const y of [6.72, 12.22]) put("pane", m, side * 12.67, y, 0, 1);
    if (side > 0) { put("hull", m, 0, 0, 0, 1); if (n % 3 === 1) put(hang, m, 0, 0, hang === "ring" ? r() * 3 : (n % 2) * Math.PI, 1); if (i % 9 === 4) { put("bridge", m, 0, 0, 0, 1); put("ticker", m, 0, 0, 0, 1); } }
    if (i % 11 === (side > 0 ? 2 : 7)) put("esca", m, side * 10.9, 0, 0, 1);
    else if (z === 1) { if (i % 2) put("dine", m, side * 10.9, 0, 0, 1); }
    else if (z === 2) { if (i % 3 === 1) put("hoop", m, side * 10.4, 0, face, 1); }
    else if (z === 0 && i % 3 === 1) put("scent", m, side * 10.2, 0, 0, 1);
    else if (i % 3 === (side > 0 ? 0 : 1)) put("tree", m + 5, side * 9.8, 0, r() * 6, 1);
    const crowd = 1.4 + r() * 3; for (let j = 0; j < crowd; j++) put("folk" + Math.floor(r() * 6), s + .8 + r() * 11.4, side * (10.8 + r() * 2.4), 0, r() * 6.28, .97 + r() * .13); for (let j = 0; j < 2; j++) if (r() < .75) put("folk" + Math.floor(r() * 6), s + r() * 12, side * (13.4 + r() * 2.6), 6.2, side * 1.57 + (r() - .5), 1);
  };
  // 길을 막는 물건: 낮은 것(2.6 x .8)은 뛰어넘고 높은 것(1.7 x 1.7)은 비켜 간다. 밑단의 붉은 빛이 '피하라'는 표시다
  const RED = [.34, .022, .026], TAN = [.42, .22, .085], base = (q, w, d) => q.push([box(-w, w, .02, .10, d - .02, d + .04), [3.2, .10, .05], .7], [box(-w, w, .02, .10, -d - .04, -d + .02), [3.2, .10, .05], .7]), bag = (q, x, y, z, w, h, c) => q.push([box(x - w, x + w, y, y + h, z - .1, z + .1), c], [new T.TorusGeometry(w * .5, .012, 6, 14, Math.PI).translate(x, y + h, z), INK]), trunk = (q, x0, x1, y0, y1, d, c) => { q.push([box(x0, x1, y0, y1, -d, d), c]); for (const t of [.22, .78]) { const x = x0 + (x1 - x0) * t; q.push([box(x - .035, x + .035, y0, y1 + .008, -d - .01, d + .01), BRASS, .9]); } }; const wares = [];
  const ware = (n, q) => { kinds[n] = inst(weld(q), 16, solid); wares.push(n); };
  { const q = []; q.push([box(-1.3, 1.3, .22, .46, -.42, .42), RED]); for (let x = -1.08; x < 1.2; x += .43) q.push([new T.SphereGeometry(.24, 12, 8).scale(.9, .28, 1.6).translate(x, .46, 0), RED]); for (const x of [-1.15, 1.15]) for (const z of [-.3, .3]) q.push([cyl(x, 0, z, .035, .24, 8), BRASS, .9]); bag(q, -.75, .5, 0, .19, .26, CREAM); bag(q, -.30, .5, .05, .13, .2, [.55, .30, .02]); bag(q, .85, .5, 0, .17, .24, INK); base(q, 1.3, .42); ware("low0", q); }   // 붉은 벨벳 의자와 쇼핑백
  { const q = []; trunk(q, -1.3, -.50, .1, .72, .30, RED); trunk(q, -.44, .42, .1, .80, .34, TAN); trunk(q, .48, 1.3, .1, .62, .30, [.030, .045, .11]); for (const x of [-.9, 0, .9]) q.push([new T.TorusGeometry(.11, .02, 6, 14, Math.PI).translate(x, x ? (x < 0 ? .70 : .60) : .78, 0), INK]); base(q, 1.3, .36); ware("low1", q); }   // 여행 가방
  { const q = [], f = rng(8); q.push([box(-1.3, 1.3, .08, .42, -.34, .34), BRASS, .9]); for (let i = 0; i < 150; i++) { const x = f() * 2.5 - 1.25, z = f() * .56 - .28, y = .42 + f() * .22, c = f() < .5; q.push([new T.SphereGeometry(c ? .07 : .06, 6, 4).scale(1, .8, 1).translate(x, y + (c ? .08 : 0), z), c ? [[.62, .03, .05], [.70, .16, .22], [.72, .55, .46]][f() * 3 | 0] : [.035, .11, .035]]); } base(q, 1.3, .36); ware("low2", q); }   // 꽃 상자
  { const q = [], g = (w, y, h, c, r) => { q.push([box(-w, w, y, y + h, -w * .8, w * .8), c], [box(-.07, .07, y, y + h + .01, -w * .8 - .01, w * .8 + .01), r, .9], [box(-w - .01, w + .01, y, y + h + .01, -.07, .07), r, .9]); }; g(.85, .08, .62, RED, BRASS); g(.64, .70, .50, CREAM, [.5, .03, .04]); g(.42, 1.20, .34, [.030, .10, .075], BRASS); for (const k of [-1, 1]) q.push([new T.TorusGeometry(.11, .035, 8, 16).scale(1.2, .8, 1).translate(k * .13, 1.63, 0), BRASS, .9]); base(q, .85, .70); ware("tall0", q); }   // 선물 상자 탑
  { const q = [box(-.85, .85, .16, .26, -.55, .55)].map((g) => [g, RED]); for (const x of [-.7, .7]) for (const z of [-.42, .42]) q.push([new T.CylinderGeometry(.1, .1, .06, 14).rotateX(Math.PI / 2).translate(x, .1, z), INK]); for (const z of [-.48, .48]) q.push([new T.TorusGeometry(.78, .035, 8, 24, Math.PI).translate(0, .92, z), BRASS, .9], [pipe([-.78, .2, z], [-.78, .92, z], .035), BRASS, .9], [pipe([.78, .2, z], [.78, .92, z], .035), BRASS, .9]); q.push([pipe([0, 1.7, -.48], [0, 1.7, .48], .035), BRASS, .9]); trunk(q, -.66, .66, .27, .72, .38, TAN); trunk(q, -.52, .56, .73, 1.10, .34, RED); trunk(q, -.36, .30, 1.11, 1.40, .28, [.030, .045, .11]); base(q, .85, .58); ware("tall1", q); }   // 짐수레
  { const q = []; q.push([cyl(0, .02, 0, .85, .16, 32), INK], [cyl(0, .18, 0, .62, .62, 32), WHITE], [cyl(0, .80, 0, .70, .06, 32), BRASS, .9], [box(-.42, .42, .86, 1.42, -.2, .2), [1.5, .62, .16], .7], [box(-.46, .46, .84, .92, -.24, .24), WHITE], [box(-.22, .22, 1.02, 1.24, .2, .215), CREAM], [cyl(0, 1.42, 0, .09, .08, 14), BRASS, .9], [cyl(0, 1.50, 0, .17, .20, 18), INK]); base(q, .7, .72); ware("tall2", q); }   // 커다란 향수병
  return { names, place, front, back, wares };
}
