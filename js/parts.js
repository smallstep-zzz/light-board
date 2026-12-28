// 도형을 만들고 색을 입혀 하나로 붙이는 연장. tricks.js와 거울 사막의 볼거리가 함께 쓴다
import * as T from "three";
/** 조각들을 한 덩이로 묶는다: [모양, 색, 역할] */
export function weld(parts) {
  const P = [], N = [], C = [], Q = []; for (const [g0, c, a = 1] of parts) { const g = g0.index ? g0.toNonIndexed() : g0, n = g.attributes.position.count, q = g.attributes.uv; for (const v of g.attributes.position.array) P.push(v); for (const v of g.attributes.normal.array) N.push(v); for (let i = 0; i < n; i++) { C.push(...c, a); Q.push(q ? q.getX(i) : 0, q ? q.getY(i) : 0); } }
  const g = new T.BufferGeometry(); for (const [k, d, n] of [["position", P, 3], ["normal", N, 3], ["paint", C, 4], ["uv", Q, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(d, n)); return g;
}
export const box = (x0, x1, y0, y1, z0, z1) => new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
export const pipe = (a, b, r0, r1 = r0) => { const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), g = new T.CylinderGeometry(r1, r0, d.length(), 8); return g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())).translate(...A.addScaledVector(d, .5)); };
