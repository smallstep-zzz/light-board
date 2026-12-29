// 이야기에 나오는 것들의 몸과, 그것을 무대에 세우는 연장. 누가 언제 무엇을 하는지는 tales.js가 정한다
// 모두 앞(-z)을 보고 선다. 빛깔은 나오는 스테이지의 재료(FS)를 그대로 쓴다
import * as T from "three";
import { at, slopeX } from "./track.js";
import { mat, U } from "./world.js";
import { box, pipe, weld } from "./parts.js";

const TAU = Math.PI * 2, rnd = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
export const ball = (r, x = 0, y = 0, z = 0, k = [1, 1, 1], n = 24) => new T.SphereGeometry(r, n, Math.round(n * .7)).scale(...k).translate(x, y, z);
export const lathe = (pts, n = 32) => new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), n);
export const tube = (pts, r, n = 30, m = 10, shut = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), shut), n, r, m, shut);
export const cone = (p, d, l, r, n = 7) => { const v = new T.Vector3(...d).normalize(); return new T.ConeGeometry(r, l, n, 1).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v)).translate(...p); };
/** 세모꼴을 이어 붙인 접은 종이 */
export const folds = (...t) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(t.flat(2), 3)); g.computeVertexNormals(); return g; };
/** 몽글몽글한 털: 공의 겉에 작은 뭉치 n개를 돋운다 */
export function lumps(k, n, amp, seed = 3, w = 72) {
  const g = new T.SphereGeometry(1, w, Math.round(w * .7)), P = g.attributes.position, r = rnd(seed), C = Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996 + r() * .5, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q, y, Math.sin(a) * q, .8 + r() * .5]; }), R = 2.5 / Math.sqrt(n);
  for (let i = 0; i < P.count; i++) { const v = [P.getX(i), P.getY(i), P.getZ(i)]; let h = 0; for (const c of C) h = Math.max(h, c[3] * Math.sqrt(Math.max(0, 1 - ((v[0] - c[0]) ** 2 + (v[1] - c[1]) ** 2 + (v[2] - c[2]) ** 2) / (R * R)))); const m = 1 + amp * h; P.setXYZ(i, v[0] * m * k[0], v[1] * m * k[1], v[2] * m * k[2]); }
  g.computeVertexNormals(); return g;
}
/** z를 따라 굵기와 높이가 바뀌는 몸통: [z, 반지름, 가운데 높이, 옆 배수] */
export function hull(st, n = 26, k = 40) {
  const P = [], Q = [], I = [], c = new T.CatmullRomCurve3(st.map(([z, r, y]) => new T.Vector3(z, r, y))), w = new T.CatmullRomCurve3(st.map((q) => new T.Vector3(q[3] ?? 1, 0, 0)));
  for (let i = 0; i <= k; i++) { const { x: z, y: r, z: y } = c.getPoint(i / k), s = w.getPoint(i / k).x; for (let j = 0; j <= n; j++) { const a = j / n * TAU; P.push(Math.cos(a) * Math.max(0, r) * s, y + Math.sin(a) * Math.max(0, r), z); Q.push(j / n, i / k); if (i < k && j < n) { const p = i * (n + 1) + j; I.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2); } } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(Q, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}

const VS = `attribute vec4 paint;uniform float uT,uStill;varying vec3 vP,vN,vL;varying vec4 vC;varying float vK,vS,vG,vO,vE;varying vec2 vU,vW;
void main(){vec3 p=position,n=normal;float t=uT;vK=KK;vL=p;vU=uv;vC=paint;vG=1.;vO=1.;vE=0.;
#ifdef WRITHE
{float A=clamp(p.z/9.,0.,1.);n.x-=n.z*0.;p.x+=A*3.0*sin(p.z*.21-t*2.3);p.y+=A*1.9*sin(p.z*.16-t*1.8+1.);n=normalize(n+vec3(0.,0.,-1.)*(n.x*A*.63*cos(p.z*.21-t*2.3)+n.y*A*.30*cos(p.z*.16-t*1.8+1.)));}
#endif
#ifdef SWISH
{float A=.12+.10*max(0.,p.z+5.);p.x+=A*sin(p.z*.30-t*6.);n.x+=.2*cos(p.z*.30-t*6.);}
#endif
#ifdef TRAIL
{float A=max(0.,length(p)-.6);p+=vec3(.16,.12,0.)*A*sin(A*.8-t*3.+p.x);}
#endif
mat4 M=modelMatrix;
#ifdef USE_INSTANCING
M=M*instanceMatrix;
#endif
vW=p.xy;vec4 w=M*vec4(p,1.);vP=w.xyz;vS=-w.z;vN=normalize(mat3(M)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;

/** 한 스테이지의 출연진. FS는 그 스테이지의 재료 */
export function company(scene, FS) {
  const root = new T.Group(), mats = {}, M4 = new T.Matrix4(), V = new T.Vector3(), S = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(); root.visible = false; scene.add(root);
  const skin = (d = {}, u, fs = FS) => { const k = JSON.stringify(d), make = () => mat(VS, fs, { side: T.DoubleSide, defines: { KK: ".5", ...d }, ...(u ? { uniforms: { ...U, ...u } } : {}) }); return u || fs !== FS ? make() : (mats[k] ??= make()); };
  const add = (m, parent, pos) => { m.frustumCulled = false; m.position.set(...pos); parent.add(m); return m; };
  const part = (parent, parts, pos = [0, 0, 0], d, u, fs) => add(new T.Mesh(parts.isBufferGeometry ? parts : weld(parts), skin(d, u, fs)), parent, pos);
  const joint = (parent = root, pos = [0, 0, 0]) => { const g = new T.Group(); g.position.set(...pos); if (parent === root) g.visible = false; parent.add(g); return g; };
  const many = (parts, n, m) => { const x = new T.InstancedMesh(parts.isBufferGeometry ? parts : weld(parts), m ?? skin(), n); x.count = 0; return add(x, root, [0, 0, 0]); };
  const lay = (m, i, p, k, rx = 0, ry = 0, rz = 0) => { E.set(rx, ry, rz, "YXZ"); m.setMatrixAt(i, M4.compose(V.set(...p), Q.setFromEuler(E), Array.isArray(k) ? S.set(...k) : S.setScalar(k))); m.count = Math.max(m.count, i + 1); m.instanceMatrix.needsUpdate = true; };
  /** 길 위의 자리에 세운다. yaw 0이면 길을 따라 앞을 본다 */
  // 세로 화면은 옆이 좁아서, 길가에 선 것을 그만큼 앞으로 보낸다
  const reach = (u) => innerWidth < innerHeight ? 16 * Math.min(1, Math.max(0, Math.abs(u) - 3) / 4) : 0;
  const stand = (g, s, u, h, yaw = 0, k = 1, pitch = 0, roll = 0) => { g.visible = k > .001; g.position.set(...at(s + reach(u), u, h)); g.rotation.set(pitch, yaw - Math.atan(slopeX(s)), roll, "YXZ"); g.scale.setScalar(k); };
  /** 튀어 오르는 것들: x 0~1 */
  const spray = (m, n, p, x, R, H, z) => { m.count = 0; if (x <= 0 || x >= 1) return; for (let i = 0; i < n; i++) { const a = i * 2.39996, q = .35 + .65 * ((i * 37 % 17) / 17), v = .5 + .5 * ((i * 53 % 23) / 23); lay(m, i, [p[0] + Math.cos(a) * R * q * x, p[1] + H * v * 4 * x * (1 - x * 1.15), p[2] + Math.sin(a) * R * q * x * .6], z * (.4 + .9 * v) * (1 - x * x), a * x * 3, a, 0); } };
  /** 장면을 돌리고, 지나친 자리의 소리 이름을 돌려준다 */
  const play = (cues, scene) => { let was = 0; return (q, t, on) => { root.visible = on; if (!on) { was = 1e9; return null; } scene(q, t); const hit = q - was < 40 ? cues.find(([x]) => was < x && q >= x) : null; was = q; return hit?.[1] ?? null; }; };
  return { root, part, joint, many, lay, stand, spray, skin, play };
}

/** 다리 넷: 엉덩이와 무릎에서 굽는다. gait(걸음의 때, 넓이) */
function legs(C, body, spots, make) {
  const L = spots.map(([x, y, z, l1, l2, f]) => { const hip = C.joint(body, [x, y, z]), knee = C.joint(hip, [0, -l1, 0]); C.part(hip, make(0, l1, f)); C.part(knee, make(1, l2, f)); return { hip, knee, f }; });
  return (t, a) => L.forEach(({ hip, knee, f }, i) => { const q = t + [0, .5, Math.PI + .3, Math.PI + .8][i]; hip.rotation.x = Math.sin(q) * a; knee.rotation.x = (f ? 1 : -1) * Math.max(0, Math.cos(q)) * a * 1.35; });
}

/** 양. 얼굴과 다리는 검고 털은 희다. shear 0 북슬북슬 ~ 1 털을 다 깎인 맨몸. fluff에 털 대신 다른 것을 넣을 수 있다 */
export function sheep(C, { FUR, WOOL, STEM }, coat = [.66, .62, .55]) {
  const g = C.joint(), body = C.joint(g, [0, 1.12, 0]), dark = [.035, .032, .036], skin = [.60, .46, .42];
  const wool = C.part(body, lumpy([[lumps([.60, .56, .92], 90, .30), coat, WOOL], [ball(.16, 0, .05, 1.10, [1, 1.3, 1]), coat, WOOL]])), bare = C.part(body, [[hull([[-.92, .02, .12], [-.75, .30, .10], [-.3, .42, .0], [.3, .43, -.02], [.72, .36, .04], [.95, .04, .10]]), skin, FUR], [pipe([0, .08, .9], [0, -.12, 1.12], .05, .03), skin, FUR]]);
  const head = C.joint(body, [0, .42, -.92]), cap = C.part(head, [[lumps([.24, .20, .25], 26, .32, 9, 40).translate(0, .22, .06), coat, WOOL]]);
  C.part(head, [[hull([[-.62, .02, -.24], [-.56, .11, -.22], [-.36, .145, -.12], [-.10, .19, .02], [.14, .17, .06], [.26, .02, .05]], 20, 30), dark, FUR], [hull([[-.1, .16, .0], [.3, .24, -.22], [.55, .30, -.40]], 16, 12), dark, FUR], ...[-1, 1].flatMap((s) => [[ball(.12, s * .30, .06, .06, [1.75, .30, .75], 14).rotateZ(-s * .18), dark, FUR], [ball(.032, s * .135, .02, -.18, [.6, 1, 1.1], 10), [.75, .55, .20], STEM]])]);
  const walk = legs(C, body, [[-.27, -.30, -.52, .40, .44, 0], [.27, -.30, -.52, .40, .44, 0], [-.27, -.26, .55, .44, .44, 1], [.27, -.26, .55, .44, .44, 1]], (k, l) => k ? [[pipe([0, 0, 0], [0, -l + .08, 0], .062, .045), dark, FUR], [box(-.06, .06, -l, -l + .1, -.09, .06), [.02, .02, .022], FUR]] : [[pipe([0, .08, 0], [0, -l, 0], .13, .065), dark, FUR]]);
  return { g, body, head, wool, bare, cap, walk, shear(x) { const k = 1 - x; wool.visible = cap.visible = k > .02; wool.scale.setScalar(.70 + .30 * k); cap.scale.setScalar(.6 + .4 * k); } };
}
const lumpy = (p) => p;

/** 늑대. 등과 목에 거친 털이 뒤로 눕고, 턱이 벌어진다 */
export function wolf(C, { FUR, STEM }) {
  const g = C.joint(), body = C.joint(g, [0, 1.42, 0]), grey = [.27, .255, .245], pale = [.58, .55, .50], dark = [.08, .075, .075], r = rnd(41), q = [];
  const st = [[-1.15, .03, .34], [-.95, .30, .26], [-.55, .43, .02], [0, .38, .0], [.55, .29, .08], [.95, .30, .08], [1.22, .03, .10]], prof = (z) => { for (let i = 1; i < st.length; i++) if (z < st[i][0]) { const a = st[i - 1], b = st[i], k = (z - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } return [.05, .1]; };
  q.push([hull(st.map((x) => [...x, .80])), grey, FUR]); for (let i = 0; i < 1100; i++) { const z = -1.05 + 2.15 * r(), a = -1.0 + r() * (Math.PI + 2.0), [R, y] = prof(z), n = [Math.cos(a) * .8, Math.sin(a)], l = .13 + .13 * r() + (z < -.45 && a > .4 && a < 2.7 ? .13 : 0); q.push([cone([n[0] * R * .93, y + n[1] * R * .93, z], [n[0] * .55, n[1] * .55, 1.0], l, .024, 4), a < -.2 || a > Math.PI + .2 ? pale : r() < .3 ? dark : grey, FUR]); }
  C.part(body, q);
  const neck = C.joint(body, [0, .26, -.92]), nq = [[hull([[.28, .34, -.10, .85], [-.05, .30, .12, .85], [-.38, .22, .34, .9], [-.50, .03, .40]]), grey, FUR]]; for (let i = 0; i < 460; i++) { const k = r(), a = r() * TAU, R = .33 - .10 * k, z = .25 - .62 * k, y = -.08 + .42 * k; nq.push([cone([Math.cos(a) * R * .85, y + Math.sin(a) * R, z], [Math.cos(a) * .7, Math.sin(a) * .7, 1], .20 + .13 * r(), .028, 4), Math.sin(a) < -.2 ? pale : grey, FUR]); } C.part(neck, nq);
  const head = C.joint(neck, [0, .40, -.40]), jaw = C.joint(head, [0, -.08, -.04]);
  C.part(head, [[hull([[.20, .03, .02], [.05, .21, .03, .95], [-.12, .22, .02, .95], [-.28, .13, -.02, .9], [-.55, .085, -.045, .85], [-.70, .06, -.045, .9], [-.74, .01, -.045]]), grey, FUR], [ball(.05, 0, -.005, -.725, [1.1, .8, .8], 12), dark, STEM], ...[-1, 1].flatMap((s) => [[new T.ConeGeometry(.095, .32, 4, 1).scale(1, 1, .45).rotateZ(-s * .20).translate(s * .135, .30, .04), grey, FUR], [ball(.028, s * .115, .075, -.235, [1, .75, 1], 10), [2.2, 1.35, .28], STEM], [cone([s * .055, -.09, -.60], [0, -1, 0], .11, .018, 6), [.8, .76, .66], STEM], [cone([s * .20, -.02, -.02], [s, -.5, .9], .28, .08, 5), pale, FUR]])]);
  C.part(jaw, [[hull([[.10, .03, -.06], [-.05, .09, -.05, 1], [-.35, .060, -.03, 1], [-.60, .042, -.01], [-.64, .01, 0]]), pale, FUR], [box(-.045, .045, .0, .025, -.55, -.05), [.42, .10, .10], STEM], ...[-1, 1].map((s) => [cone([s * .042, .01, -.55], [0, 1, 0], .085, .015, 6), [.8, .76, .66], STEM])]);
  const tail = C.joint(body, [0, .12, 1.10]), tq = [[hull([[0, .06, 0], [.35, .15, -.08], [.8, .16, -.22], [1.2, .02, -.30]], 14, 16), grey, FUR]]; for (let i = 0; i < 90; i++) { const z = .1 + r() * 1.0, a = r() * TAU, R = .13; tq.push([cone([Math.cos(a) * R, -.24 * z + Math.sin(a) * R, z], [Math.cos(a) * .4, Math.sin(a) * .4, 1], .24, .04, 5), z > .85 ? dark : grey, FUR]); } C.part(tail, tq);
  const walk = legs(C, body, [[-.23, -.18, -.66, .56, .66, 0], [.23, -.18, -.66, .56, .66, 0], [-.22, -.10, .82, .60, .70, 1], [.22, -.10, .82, .60, .70, 1]], (k, l, f) => k ? [[pipe([0, 0, 0], [0, -l + .06, f ? .05 : 0], .075, .05), grey, FUR], [ball(.095, 0, -l + .05, -.05, [.85, .55, 1.4], 12), dark, FUR]] : [[pipe([0, .14, 0], [0, -l, 0], f ? .21 : .16, .085), grey, FUR]]);
  return { g, body, neck, head, jaw, tail, walk };
}

/** 심해아귀: 이마의 등불, 바늘 이빨, 크게 벌어지는 턱 */
export function angler(C, { DEEP, LURE, STEM }) {
  const g = C.joint(), skin = [.085, .070, .075], r = rnd(17), warp = (geo) => { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), b = 1 + .05 * Math.sin(x * 2.3 + y * 3.1) * Math.sin(z * 2.7 + 1) + .035 * Math.sin(x * 6 + z * 5) * Math.sin(y * 7); P.setXYZ(i, x * b, y * b, z * b); } geo.computeVertexNormals(); return geo; };
  const teeth = (up) => Array.from({ length: 24 }, (_, i) => { const a = Math.PI + (i + .5) / 24 * Math.PI, l = (.45 + .85 * r()) * (i % 3 ? 1 : 1.35); return [cone([Math.cos(a) * 2.42, 0, Math.sin(a) * 3.1], [Math.cos(a) * .25, up, Math.sin(a) * .05 + .12], l, .085, 6), [.72, .74, .62], STEM]; });
  C.part(g, [[warp(hull([[.2, 2.3, .25, 1.05], [1.6, 2.35, .2, 1], [3.6, 1.5, .1, .85], [5.4, .55, .1, .6], [6.2, .25, .1, .5]], 34, 40)), skin, DEEP], [warp(new T.SphereGeometry(1, 44, 20, 0, TAU, 0, Math.PI / 2).scale(2.5, 2.4, 3.2)), skin, DEEP], [new T.CircleGeometry(1, 40).rotateX(Math.PI / 2).scale(2.42, 1, 3.1).translate(0, .12, 0), [.12, .018, .022], STEM], ...teeth(-1), ...[-1, 1].flatMap((s) => [[ball(.30, s * 1.62, 1.35, -1.75), [.42, .46, .40], STEM], [ball(.17, s * 1.70, 1.38, -1.97, [1, 1, .6]), [.01, .01, .012], STEM]]), ...[-1, 1].map((s) => [folds([[s * 2.1, .3, 1.6], [s * 4.3, 1.2, 3.1], [s * 4.0, -.6, 3.5]], [[s * 2.1, .3, 1.6], [s * 4.0, -.6, 3.5], [s * 2.0, -.7, 2.3]]), skin, DEEP]), [folds([[0, 2.4, 1.2], [0, 4.0, 3.4], [0, 1.2, 4.4]]), skin, DEEP]]);
  const jaw = C.joint(g, [0, -.05, 1.0]); C.part(jaw, [[warp(new T.SphereGeometry(1, 44, 20, 0, TAU, Math.PI / 2, Math.PI / 2).scale(2.55, 1.9, 3.35)).translate(0, 0, -1), skin, DEEP], [new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(2.4, 1, 3.2).translate(0, -.35, -1), [.16, .022, .026], STEM], ...teeth(1).map(([q, c, a]) => [q.translate(0, 0, -1.1), c, a])]);
  const tail = C.joint(g, [0, .1, 5.9]); C.part(tail, [[folds([[0, 0, 0], [0, 1.9, 2.2], [0, .7, 2.0]], [[0, 0, 0], [0, .7, 2.0], [0, -.7, 2.0]], [[0, 0, 0], [0, -.7, 2.0], [0, -1.8, 2.3]]), skin, DEEP]]);
  const rod = C.joint(g, [0, 2.2, -1.0]); C.part(rod, [[tube([[0, 0, 0], [0, 1.9, -.6], [0, 2.5, -2.4], [0, 1.7, -3.9]], .085, 30, 8), skin, DEEP], [ball(.62, 0, 1.55, -4.0), [.35, 1.6, 1.35], LURE], ...Array.from({ length: 6 }, (_, i) => [tube([[0, 1.5, -4], [Math.cos(i) * .3, 1.0, -4.1], [Math.cos(i) * .4, .5, -4 + Math.sin(i) * .4]], .018, 8, 5), [.2, 1.0, .85], LURE])]);
  return { g, jaw, tail, rod };
}

/** 먹으로 그린 용. 몸은 뒤(+z)로 46m 끌린다. 잉어의 비늘과 붉은 무늬를 그대로 지닌다 */
export function dragon(C, { SCALE, INKY, u, FS }) {
  const g = C.joint(), LEN = 46, r = rnd(23), q = [[hull([[0, .85, 0], [4, 1.05, 0], [12, 1.45, 0], [24, 1.35, 0], [36, .8, 0], [44, .22, 0], [LEN, .02, 0]], 22, 150), [.55, 0, 0], SCALE]];
  for (let i = 0; i < 74; i++) { const z = .5 + i * .58, k = Math.min(1, (LEN - z) / 14); q.push([cone([0, (z < 24 ? 1.05 + .012 * z : 1.35 * k + .1), z], [0, 1, .9], 1.5 * k + .3, .26 * k + .05, 5), [.85, 0, 0], INKY]); }
  for (const [z, k] of [[10, 1], [27, .9]]) for (const s of [-1, 1]) { const f = [s * 3.1 * k, -2.9 * k, z - 1.2]; q.push([pipe([s * .8, -.4, z], [s * 2.6 * k, -1.2 * k, z + 1.4], .55 * k, .36 * k), [.6, 0, 0], INKY], [pipe([s * 2.6 * k, -1.2 * k, z + 1.4], f, .36 * k, .24 * k), [.6, 0, 0], INKY]); for (let j = -1; j < 3; j++) q.push([cone(f, [s * .25 + j * .35, -.55, j === 2 ? 1 : -1], 1.1 * k, .15 * k, 6), [.95, 0, 0], INKY]); }
  for (let i = 0; i < 9; i++) { const a = -1 + i * .25; q.push([cone([0, 0, LEN - 1.5], [Math.sin(a) * .2, Math.sin(a), 1.2], 4.2, .22, 5), [.9, 0, 0], INKY]); }
  C.part(g, q, [0, 0, 0], { WRITHE: 1 }, u, FS);
  const head = C.joint(g, [0, 0, 0]), jaw = C.joint(head, [0, -.42, -.5]), hq = [[hull([[.9, .75, .1, .95], [-.2, 1.10, .25, .95], [-1.2, .92, .22, .9], [-2.4, .56, .05, .95], [-3.7, .50, .02, 1.1], [-4.3, .30, .06, 1.2], [-4.45, .02, .06]]), [.62, 0, 0], INKY]];
  for (const s of [-1, 1]) { hq.push([tube([[s * .5, 1.0, -.2], [s * .9, 2.2, .9], [s * 1.1, 2.9, 2.6], [s * 1.0, 3.2, 4.0]], .17, 26, 8), [.35, 0, 0], INKY], [tube([[s * 1.0, 2.5, 1.5], [s * 1.6, 3.4, 1.7], [s * 1.8, 4.1, 2.3]], .11, 14, 7), [.35, 0, 0], INKY], [ball(.26, s * .72, .72, -1.55, [.8, 1, 1.1]), [-.6, 0, 0], INKY], [ball(.13, s * .86, .76, -1.72), [1, 0, 0], INKY], [cone([s * .42, 1.0, -1.7], [s * .5, .8, 1], 1.1, .20, 5), [.9, 0, 0], INKY], [ball(.22, s * .38, .42, -4.0, [1, .8, 1.2]), [.8, 0, 0], INKY]); for (let i = 0; i < 6; i++) hq.push([cone([s * .45, -.36, -3.9 + i * .5], [0, -1, 0], .38 + (i === 0 ? .35 : 0), .085, 6), [-.8, 0, 0], INKY]); }
  for (let i = 0; i < 46; i++) { const a = r() * TAU, R = .9; hq.push([cone([Math.cos(a) * R, .15 + Math.sin(a) * R, .1 + r() * .9], [Math.cos(a) * .9, Math.sin(a) * .9, 1.5], 1.7 + r() * 1.5, .20, 5), [.75 + r() * .2, 0, 0], INKY]); }
  C.part(head, hq, [0, 0, 0], {}, u, FS); for (const s of [-1, 1]) C.part(head, [[tube([[0, 0, 0], [s * 1.5, .5, -1.0], [s * 3.2, .2, .8], [s * 4.2, -.5, 3.6], [s * 4.6, .1, 6.0]], .065, 40, 6), [.9, 0, 0], INKY]], [s * .4, .1, -4.0], { TRAIL: 1 }, u, FS);
  C.part(jaw, [[hull([[.6, .55, -.1, 1], [-.6, .52, -.12, 1], [-2.0, .30, -.10, 1.3], [-3.2, .20, 0, 1.5], [-3.45, .02, 0]]), [.62, 0, 0], INKY], ...Array.from({ length: 10 }, (_, i) => [cone([(i % 2 ? 1 : -1) * .36, .05, -3.1 + (i >> 1) * .45], [0, 1, 0], .34, .07, 6), [-.8, 0, 0], INKY]), ...Array.from({ length: 9 }, (_, i) => [cone([(i % 3 - 1) * .3, -.25, -2.6 + i * .2], [0, -1, .9], 1.1 + r() * .7, .11, 5), [.85, 0, 0], INKY])], [0, 0, 0], {}, u, FS);
  return { g, head, jaw };
}

/** 종이학: 날개와 목이 접히고 펴진다 */
export function crane(C, PAPER) {
  const g = C.joint(), w = [1.35, 1.28, 1.12], d = [1.0, .96, .90], body = C.part(g, [[folds([[0, -.75, 0], [-.42, .1, 0], [0, .15, -1.5]], [[0, -.75, 0], [0, .15, -1.5], [.42, .1, 0]], [[0, -.75, 0], [0, .15, 1.6], [-.42, .1, 0]], [[0, -.75, 0], [.42, .1, 0], [0, .15, 1.6]], [[-.42, .1, 0], [0, .65, .1], [0, .15, -1.5]], [[.42, .1, 0], [0, .15, -1.5], [0, .65, .1]], [[-.42, .1, 0], [0, .15, 1.6], [0, .65, .1]], [[.42, .1, 0], [0, .65, .1], [0, .15, 1.6]]), w, PAPER]]);
  const wings = [-1, 1].map((s) => { const j = C.joint(g, [s * .15, .1, 0]); C.part(j, [[folds([[0, 0, -1.25], [0, 0, .25], [s * 2.6, .12, -.45]], [[s * 2.6, .12, -.45], [0, 0, .25], [s * 2.8, .02, .7]]), w, PAPER], [folds([[0, 0, .25], [0, 0, 1.35], [s * 2.8, .02, .7]]), d, PAPER]]); const tip = C.joint(j, [s * 2.7, .06, .1]); C.part(tip, [[folds([[-s * .1, .06, -.55], [s * .1, -.04, .6], [s * 2.5, 0, .75]]), w, PAPER]]); return { j, tip, s }; });
  const neck = C.joint(g, [0, .15, -1.2]), tail = C.joint(g, [0, .15, 1.2]); C.part(neck, [[folds([[-.14, 0, .2], [0, -.1, -.25], [0, 2.3, -1.55]], [[.14, 0, .2], [0, 2.3, -1.55], [0, -.1, -.25]], [[0, 2.3, -1.55], [0, 1.95, -1.42], [0, 1.72, -2.35]]), w, PAPER]]); C.part(tail, [[folds([[-.14, 0, -.2], [0, 1.9, 1.9], [0, -.1, .25]], [[.14, 0, -.2], [0, -.1, .25], [0, 1.9, 1.9]]), d, PAPER]]);
  const sheet = C.part(g, [[new T.PlaneGeometry(6.4, 6.4, 1, 1).rotateX(-Math.PI / 2), w, PAPER]]);
  return { g, pose(f, beat) { const k = Math.min(1, Math.max(0, f * 2 - .7)), o = Math.min(1, Math.max(0, f * 2.2)); sheet.visible = o < 1; sheet.scale.set(1 - o * .75, 1, 1 - o * .4); body.scale.set(k, k, .2 + .8 * k); body.visible = neck.visible = tail.visible = k > .01; neck.scale.setScalar(Math.max(.001, k)); tail.scale.setScalar(Math.max(.001, k)); neck.rotation.x = -(1 - k) * 1.2; tail.rotation.x = (1 - k) * 1.0; wings.forEach(({ j, tip, s }) => { j.visible = k > .01; j.scale.setScalar(Math.max(.001, k)); j.rotation.z = s * (.18 + .50 * Math.sin(beat)); tip.rotation.z = s * (.10 + .55 * Math.sin(beat - 1.0)); }); } };
}

