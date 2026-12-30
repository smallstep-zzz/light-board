// 소나기 언덕의 먼 산맥. 침식된 능선을 한 번 계산해 입체로 세워 두고, 늘 보는 사람을 둘러싸게 한다(수 km 밖이라 다가오지 않는다).
import * as T from "three";
import { U, lightGLSL, mat } from "./world.js";
const NEAR = .45, FAR = 9.5, EYE = .36, SPAN = 2.05, COLS = 900, ROWS = 170;   // km, km, 골짜기에서 눈까지의 높이(km), 양옆 각도(rad)
export const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10), p = hash(i, j), q = hash(i + 1, j), r = hash(i, j + 1), s = hash(i + 1, j + 1); return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v; };
export const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 땅 높이(km). 능선은 날카롭고 골은 부드럽다: 높은 데일수록 잔주름이 짙다 */
export function land(x, z) {
  const R = Math.hypot(x, z), wx = x + .55 * (vn(x * .7 + 9, z * .7) - .5), wz = z + .55 * (vn(x * .7, z * .7 + 31) - .5);
  let f = .42, a = 1, w = 1, s = 0, t = 0; for (let o = 0; o < 7; o++) { const c = Math.cos(o * 1.1), d = Math.sin(o * 1.1); let r = 1 - Math.abs(vn((wx * c - wz * d) * f + o * 17, (wx * d + wz * c) * f + o * 5) * 2 - 1); r *= r; s += r * a * w; t += a; w = Math.min(1, Math.max(0, r * 1.5)); a *= .48; f *= 2.07; }
  s /= t; const range = .10 + .95 * sm(1.3, 4.2, R) * (.55 + .75 * vn(x * .33 + 4, z * .33 + 8)) + .35 * sm(5, 8, R);
  return s * range * 1.15 + .10 * (vn(x * 1.4, z * 1.4) - .4) + .035 * (vn(x * 4.1, z * 4.1) - .5);
}
const ROUGH = `uniform float uDay,uBolt;varying vec4 vD;varying vec3 vN,vV;
    // 무늬가 화소보다 잘아지면 스스로 지운다. 멀리서 자글거리지 않는다
    float fine(vec2 p,float f,float w){float k=smoothstep(.75,.25,w*f);return k<=0.?0.:(vn(p*f+f)-.5)*k;}
    float rough(vec2 p,float w){return fine(p,5.,w)+.55*fine(p.yx,12.,w)+.32*fine(p,29.,w)+.20*fine(p.yx,70.,w)+.13*fine(p,170.,w);}
`, GREEN = `void main(){setW(uPS.x+500.);vec2 p=vD.xy;float R=length(p),w=max(length(dFdx(p)),length(dFdy(p)))*.6,h=vD.w;vec3 v=normalize(vV);
     float e=max(.004,w*.7),r0=rough(p,w),rx=rough(p+vec2(e,0.),w),rz=rough(p+vec2(0.,e),w);vec3 g=vec3(rx-r0,0.,rz-r0)/e;vec3 n0=normalize(vN),n=normalize(n0-g*.045*(1.+2.*(1.-n0.y)));
     float slope=1.-n0.y,rock=smoothstep(.16,.36,slope+.20*r0+.10*smoothstep(.35,.75,h)),gully=smoothstep(.0,.5,vD.z),crest=smoothstep(.0,-.45,vD.z);
     vec3 lush=P(11)*vec3(.40,.66,.55),dry=P(11)*vec3(1.05,.86,.90),grass=mix(lush,dry,smoothstep(-.25,.35,fine(p,1.7,w)*1.5+r0*.6+.5*crest-.3*gully));grass=mix(grass,P(11)*vec3(.50,.33,.60)+.006,.75*smoothstep(.10,.34,fine(p.yx+3.,2.6,w)+.35*r0));
     vec3 stone=mix(vec3(.050,.050,.052),vec3(.150,.138,.120),smoothstep(-.30,.45,r0+.5*crest));stone*=.80+.40*vn(vec2(h*46.+r0*2.,R*2.));vec3 alb=mix(grass,stone,rock*.88);alb*=1.+.55*r0;
     float ao=clamp(1.-.75*gully+.12*crest,.25,1.15),li=max(0.,dot(n,normalize(P(7)))),cs=mix(1.,smoothstep(.30,.62,vn(p*.55+vec2(uT*.020,uT*.008))*.65+vn(p*1.5+uT*.03)*.35),.75*step(uDay,1.)+.75*smoothstep(4.99,5.2,uDay));
     vec3 c=alb*(env(normalize(n+vec3(0.,.5,0.)),5.)*1.25*P(6).y*ao+P(4)*li*1.55*cs*ao);c+=alb*vec3(.7,.8,1.)*uBolt*.8;
     float hz=1.-exp(-pow(R*P(5).x*46.,1.1)*mix(1.,.55,smoothstep(.0,.7,h)));vec3 air=env(normalize(vec3(v.x,max(v.y,0.)+.10,v.z)),3.4);gl_FragColor=vec4(mix(c,air*.92,clamp(hz,0.,.97)),1.);}`;
/** height 땅 높이, paint 색칠하는 셰이더(void main), more 거기에 넘길 값, yaw 산맥을 통째로 돌린 각도, eye 골짜기에서 눈까지의 높이. 적지 않으면 소나기 언덕의 산이다 */
export function buildPeaks(scene, { height = land, paint = GREEN, more = {}, yaw = { value: 0 }, eye = EYE } = {}) {
  const W = COLS + 1, n = W * ROWS, H = new Float32Array(n), P = new Float32Array(n * 3), N = new Float32Array(n * 3), D = new Float32Array(n * 4), line = new Float32Array(W).fill(-1), rad = Array.from({ length: ROWS }, (_, j) => NEAR * (FAR / NEAR) ** (j / (ROWS - 1))), az = (i) => (i / COLS * 2 - 1) * SPAN;
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < W; i++) { const R = rad[j], x = Math.sin(az(i)) * R, z = -Math.cos(az(i)) * R, h = height(x, z), k = j * W + i, y = h - eye - R * R * .0011, l = Math.hypot(R, y), far = 790 + 360 * j / (ROWS - 1); H[k] = h; P.set([x / l * far, y / l * far, z / l * far], k * 3); if (R > 1.6 && R < 5) line[i] = Math.max(line[i], y / l); }
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < W; i++) { const k = j * W + i, a = az(i), i0 = Math.max(0, i - 1), i1 = Math.min(COLS, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(ROWS - 1, j + 1), ha = (H[j * W + i1] - H[j * W + i0]) / ((az(i1) - az(i0)) * rad[j]), hr = (H[j1 * W + i] - H[j0 * W + i]) / (rad[j1] - rad[j0]), s = Math.sin(a), c = Math.cos(a), nx = -(ha * c + hr * s), nz = -(ha * s - hr * c), l = Math.hypot(nx, 1, nz); N.set([nx / l, 1 / l, nz / l], k * 3);
    let q = 0; for (const d of [3, 8]) q += (H[j * W + Math.max(0, i - d)] + H[j * W + Math.min(COLS, i + d)] + H[Math.max(0, j - d) * W + i] + H[Math.min(ROWS - 1, j + d) * W + i]) / 4 - H[k]; D.set([s * rad[j], -c * rad[j], q * 14 / rad[j] ** .7, H[k]], k * 4); }
// 보는 자리가 늘 한가운데이므로 앞 능선에 가려 끝내 안 보이는 조각은 처음부터 뺀다. 나머지는 방위 순서로 묶어 화면에 드는 토막만 그린다
  const SLICE = 25, e = (j, i) => { const k = (j * W + Math.max(0, Math.min(COLS, i))) * 3; return P[k + 1] / Math.hypot(P[k], P[k + 1], P[k + 2]); }, sky = new Float32Array(n);   // sky: 그 줄보다 앞에 있는 능선의 높이
  for (let i = 0; i < W; i++) { sky[i] = -1; for (let j = 1; j < ROWS; j++) sky[j * W + i] = Math.max(sky[(j - 1) * W + i], e(j - 1, i)); }
  const ix = [], from = []; for (let c = 0; c < COLS; c += SLICE) { from.push(ix.length); for (let j = 0; j < ROWS - 1; j++) for (let i = c; i < c + SLICE; i++) { const k = j * W + i, front = Math.min(...[-1, 0, 1, 2].map((q) => sky[j * W + Math.max(0, Math.min(COLS, i + q))])); if (Math.max(e(j, i), e(j, i + 1), e(j + 1, i), e(j + 1, i + 1)) > front - .003) ix.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); } } from.push(ix.length);
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(N, 3)); g.setAttribute("d", new T.BufferAttribute(D, 4)); g.setIndex(new T.Uint32BufferAttribute(ix, 1));
  const m = new T.Mesh(g, mat(`attribute vec4 d;varying vec4 vD;varying vec3 vN,vV;void main(){vD=d;mat3 m=mat3(modelMatrix);vN=m*normal;vV=m*position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+vV,1.);}`, lightGLSL + ROUGH + paint, { uniforms: { ...U, ...more } })); m.frustumCulled = false; scene.add(m);
  const F = new T.Vector3(); m.onBeforeRender = (_, __, cam) => { cam.getWorldDirection(F); const t = Math.tan(cam.fov * Math.PI / 360), r = Math.sin(Math.atan(Math.hypot(t, t * cam.aspect))) / Math.hypot(F.x, F.z), wide = r < 1 ? Math.asin(r) + .02 : 9, a = Math.atan2(F.x, -F.z) - yaw.value, cut = (q) => Math.max(0, Math.min(from.length - 1, (q / SPAN * .5 + .5) * COLS / SLICE)), lo = from[Math.floor(cut(a - wide))]; g.setDrawRange(lo, from[Math.ceil(cut(a + wide))] - lo); };
  const tex = new T.DataTexture(line, W, 1, T.RedFormat, T.FloatType); tex.needsUpdate = true;
  /** tops: 토끼가 숨는 앞쪽 능선의 높이(방향의 y). at(az)는 같은 값을 돌려준다 */
  return { mesh: m, tops: tex, span: SPAN, at: (a) => { const x = Math.max(0, Math.min(COLS - 1, ((a - yaw.value) / SPAN * .5 + .5) * COLS)), i = Math.floor(x); return line[i] + (line[i + 1] - line[i]) * (x - i); } };
}
