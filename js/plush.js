// 인형의 관절과 눈꺼풀. 팔은 어깨에서 돌고 팔꿈치와 손목에서 부드럽게 굽는다: 등뼈처럼 이어진 스물다섯 점을 따라 털째로 휜다
import * as T from "three";
import { sm } from "./peaks.js";
const N = 24, cl = (x, a, b) => Math.max(a, Math.min(b, x));

/** 셰이더 글을 고친 같은 재질. 자리를 못 찾으면 바로 알린다. 원래 재질을 쓰는 스테이지는 그대로다 */
export function patch(m, uniforms, vs, fs = []) {
  const o = m.clone(), swap = (t, q) => q.reduce((s, [a, b]) => { if (!s.includes(a)) throw new Error("인형의 셰이더가 바뀌었다: " + a); return s.replace(a, () => b); }, t);
  o.uniforms = { ...m.uniforms, ...uniforms }; o.vertexShader = swap(m.vertexShader, vs); o.fragmentShader = swap(m.fragmentShader, fs); return o;
}

const FLEX = `uniform vec3 uSpine[${N + 1}];uniform float uLong;vec3 flexAt;vec2 flexTurn;void flex(vec3 q){float f=clamp(q.y/uLong,0.,1.)*${N}.;int i=int(min(f,${N - 1}.));vec3 s=mix(uSpine[i],uSpine[i+1],f-float(i));flexTurn=vec2(cos(s.z),sin(s.z));float y=q.y-clamp(q.y,0.,uLong);flexAt=vec3(s.x+flexTurn.x*q.x-flexTurn.y*y,s.y+flexTurn.y*q.x+flexTurn.x*y,q.z);}vec3 flexN(vec3 n){return vec3(flexTurn.x*n.x-flexTurn.y*n.y,flexTurn.y*n.x+flexTurn.x*n.y,n.z);}`;

/** 팔 하나. geo는 어깨(원점)에서 +y로 곧게 뻗은 털옷, a와 b는 위팔과 아래팔의 길이, hand는 손의 길이, soft는 팔꿈치가 굽는 구간 */
export function limb(geo, material, { a, b, hand, soft = .3 }) {
  const spine = Array.from({ length: N + 1 }, () => new T.Vector3()), long = a + b + hand;
  const m = patch(material, { uSpine: { value: spine }, uLong: { value: long } }, [["void main(){", FLEX + "void main(){flex(position);vec3 bent=flexN(normal);"], ["vec3 p=position+normal*h*.24*fur;", "vec3 p=flexAt+bent*h*.24*fur;"], ["mat3(modelMatrix)*normal", "mat3(modelMatrix)*bent"]]);
  const mesh = new T.Mesh(geo, m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = true;
  const wrist = new T.Vector2(), D = new T.Vector3(), P = new T.Vector3(), Z = new T.Vector3(), A = new T.Matrix4(), B = new T.Matrix4();
  /** 팔꿈치를 elbow, 손목을 curl만큼 굽힌다(라디안) */
  const bend = (elbow, curl) => { let x = 0, y = 0, was = 0; const step = long / N, turn = (l) => elbow * sm(a - soft, a + soft, l) + curl * sm(a + b - soft * .7, a + b + soft * .7, l); spine[0].set(0, 0, 0);
    for (let i = 1; i <= N; i++) { const l = i * step, now = turn(l), mid = (was + now) / 2; x -= Math.sin(mid) * step; y += Math.cos(mid) * step; spine[i].set(x, y, now); if (l - step < a + b && l >= a + b) wrist.set(x, y); was = now; } };
  /** 손목을 to(어깨의 부모 자리)에 놓는다. 팔꿈치는 pole 쪽으로 나온다 */
  const reach = (to, pole, curl = .3) => { D.set(...to).sub(mesh.position); const d = cl(D.length(), Math.abs(a - b) + .15 * a, (a + b) * .985); D.normalize(); bend(Math.PI - Math.acos(cl((a * a + b * b - d * d) / (2 * a * b), -1, 1)), curl);
    P.set(...pole); P.addScaledVector(D, -P.dot(D)).normalize(); Z.crossVectors(P, D); const l = wrist.length(), cx = wrist.x / l, cy = wrist.y / l;
    A.makeBasis(P, D, Z); B.set(cy, -cx, 0, 0, cx, cy, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); mesh.quaternion.setFromRotationMatrix(A.multiply(B)); };
  bend(0, 0); return { mesh, bend, reach, tip: (v) => { const e = spine[N]; mesh.updateWorldMatrix(true, false); return v.set(e.x, e.y, 0).applyMatrix4(mesh.matrixWorld); } };
}

/** 털 난 눈꺼풀 한 벌. 눈알을 감싼 반구가 앞으로 돌아 내려오고, 아래 눈꺼풀이 밀려 올라온다. set(down, up, tilt): 라디안. uLid는 눈알에 지는 그늘의 자리 */
export function lids(kit, material, eye, side, fur = .22) {
  const at = new T.Group(), roll = [new T.Group(), new T.Group()], shell = new T.SphereGeometry(1, 26, 9, 0, Math.PI * 2, 0, Math.PI / 2), uLid = { value: new T.Vector3(0, 1, 0) }, furs = [], [w, h, z] = eye.scale.toArray();
  at.position.copy(eye.position); at.rotation.copy(eye.rotation); at.scale.set(1, 1, z / h); eye.parent.add(at);
  roll.forEach((g, i) => { kit.part(shell, [0, 0, 0], [w * 1.13, h * 1.13, h * 1.13], [i ? Math.PI : 0, 0, 0], fur); const m = new T.Mesh(kit.knit(), material); m.frustumCulled = false; g.add(m); at.add(g); furs.push(m); });
  return { furs, uLid, set(down, up, tilt = 0) { at.rotation.z = side * tilt; roll[0].rotation.x = down; roll[1].rotation.x = -up; uLid.value.set(-Math.sin(side * tilt) * Math.cos(down), Math.cos(side * tilt) * Math.cos(down), Math.sin(down)); } };
}

/** 뒤늦게 따라오는 흔들림(귀, 머리칼) */
export const spring = (k = 90, c = 7) => { let x = 0, v = 0; return (to, dt, reset) => { if (reset) { x = v = 0; return 0; } const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { v += (k * (to - x) - c * v) * h; x += v * h; } return x; }; };
