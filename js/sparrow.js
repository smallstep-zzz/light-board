// 참새 꼬마 인형: 크림빛 둥근 몸, 버섯처럼 둥근 밤색 단발, 검은 단추 눈, 숯빛 펠트 부리와 발. 토끼와 같은 털(kit)로 짠다
// 머리 가운데가 원점이고 +z를 본다. 발바닥은 y -2.62쯤이다
import * as T from "three";
import { limb, lids } from "./plush.js";
const TAU = Math.PI * 2, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const SEAMS = [-2.75, -2.0, -1.28, -.40, .92, 1.62, 2.30, 3.05];   // 머리칼이 갈라지는 골(앞이 0)

/** 단발: 정수리에서 내려와 이마에서는 일자 앞머리로, 옆과 뒤에서는 턱까지 내려온다 */
function bob() {
  const A = 120, R = 30, IN = 5, P = [], I = [];
  for (let i = 0; i <= A; i++) { const a = (i / A - .5) * TAU, f = Math.abs(a), lock = sm(.80, .93, f), notch = .30 * Math.exp(-(((a + .40) / .085) ** 2)), hem = .30 + notch - .92 * lock - .10 * sm(1.0, 2.4, f), seam = SEAMS.reduce((q, s) => Math.max(q, Math.exp(-(((a - s) / .055) ** 2))), 0);
    for (let j = 0; j <= R + IN; j++) { const t = Math.min(1, j / R), y = hem > 0 ? hem + (1.10 - hem) * Math.cos(t * Math.PI / 2) ** (1 - .25 * t) : t < .62 ? 1.10 * Math.cos(t / .62 * Math.PI / 2) : hem * (t - .62) / .38;
      let r = y > 0 ? Math.sqrt(Math.max(0, 1 - (y / 1.10) ** 2)) * 1.20 : 1.20 + .17 * sm(0, .62, -y); r *= 1 - .050 * seam * sm(.10, .45, t) - .020 * Math.exp(-((t / .10) ** 2)); if (j > R) { const k = (j - R) / IN; r *= 1 - .20 * k; } const lift = j > R ? .05 * Math.sin((j - R) / IN * Math.PI * .5) : 0;
      P.push(Math.sin(a) * r * 1.02, y + lift, Math.cos(a) * r * .97 - .02); if (i < A && j < R + IN) { const k = i * (R + IN + 1) + j; I.push(k, k + 1, k + R + IN + 1, k + 1, k + R + IN + 2, k + R + IN + 1); } } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

export function buildSparrow(kit) {
  const { part, knit, furM, solid, puff, ball } = kit, root = new T.Group(), body = new T.Group(), head = new T.Group(); root.add(body); body.add(head); root.visible = false;
  const uShells = { value: 26 }, uf = { uShells, uGrain: { value: 30 }, uSway: { value: new T.Vector3() }, uTuck: { value: 0 }, uGrip: { value: 0 }, uPaw: { value: new T.Vector2() } }, furs = [], wool = (m, to) => { const o = new T.Mesh(knit(), m); o.frustumCulled = false; to.add(o); furs.push(o); return o; }, felt = (m, to) => { const g = knit(); g.instanceCount = 1; const o = new T.Mesh(g, m); o.frustumCulled = false; to.add(o); return o; };
  const cream = furM(`vec3 a=mix(vec3(1.70,1.42,1.14),vec3(.90,.80,.69),smoothstep(0.,.8,k));a*=.90+.16*tuft;`, "vec3(1.,.94,.84)", uf);
  const brown = furM(`vec3 a=mix(vec3(.060,.020,.009),vec3(.33,.130,.060),smoothstep(.0,.85,k));a=mix(a,vec3(.52,.235,.115),smoothstep(.62,1.,k)*(.25+.75*id));a*=.74+.45*tuft;`, "vec3(.85,.50,.28)", uf);
  // 날개: 갈색 어깨, 물결 진 짙은 띠, 흰 띠, 그 아래 밝은 갈색에 짙은 깃 두 줄
  const wingM = furM(`vec3 a=vec3(.60,.30,.135);float e=-.62-.05*abs(sin(vB.z*8.5))+.10*vB.z,y=-vB.y;a=mix(a,vec3(.060,.026,.014),step(y,e));a=mix(a,vec3(.92,.86,.78),step(y,e-.14));a=mix(a,vec3(.40,.175,.075),step(y,e-.25));a=mix(a,vec3(.10,.042,.020),step(y,e-.27)*smoothstep(.10,.05,abs(vB.z+.10+.25*(y+1.))));a*=(.42+.75*k)*(.80+.3*tuft);`, "vec3(.85,.50,.28)", uf);
  part(puff, [0, 0, 0], [1.03, .92, .94], undefined, .34); for (const s of [-1, 1]) part(puff, [s * .46, -.34, .42], [.50, .44, .48], undefined, .34); wool(cream, head);
  part(bob(), [0, .05, 0], [1, 1, 1], undefined, .46); const hair = wool(brown, head);
  part(puff, [0, -1.50, -.04], [1.20, 1.10, 1.10], undefined, .38); part(puff, [0, -1.72, .14], [1.16, .86, 1.02], undefined, .38); part(puff, [0, -.86, 0], [.92, .50, .84], undefined, .38); wool(cream, body);
  part(puff, [0, -1.95, -1.22], [.30, .20, .56], [.35, 0, 0], .5); part(puff, [0, -1.30, -.62], [.90, .84, .66], undefined, .42); wool(brown, body);
  // 날개: 어깨 공에서 돌고 가운데가 휜다. 왼쪽은 거울에 비춘 것이다
  const wings = [-1, 1].map((s) => { part(puff, [0, .02, 0], [.29, .32, .40], undefined, .42); part(puff, [0, .64, 0], [.21, .78, .56], undefined, .42); const side = new T.Group(), w = limb(knit(), wingM, { a: .55, b: .45, hand: .45, soft: .42 }); side.scale.x = s; body.add(side); side.add(w.mesh); furs.push(w.mesh); w.mesh.position.set(.93, -.80, .04); w.mesh.rotation.order = "ZYX"; return w; });
  // 부리: 옆으로 뾰족한 마름모. 가로로 한 줄 꿰맨 자리가 입이다
  const bill = new T.SphereGeometry(1, 32, 22), p = bill.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.max(0, 1 - Math.abs(x)) ** .55 * 1.05; p.setXYZ(i, x, y * Math.min(1, k + .06) * (y < 0 ? .72 : 1), z * (.35 + .75 * k)); } bill.computeVertexNormals();
  const coal = (line) => solid(`a=vec3(.052,.056,.070)*(.72+.55*vn(vL.xy*34.+vL.z*21.));${line}`, .10), cut = (up) => { const g = bill.clone(), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const e = -.10 + .06 * q.getX(i) ** 2; q.setY(i, up ? Math.max(q.getY(i), e) : Math.min(q.getY(i), e)); } g.computeVertexNormals(); return g; }, felted = coal(`a*=1.-.70*smoothstep(.10,.0,abs(vL.y+.10-.06*vL.x*vL.x));`);
  // 부리는 위아래가 따로다. bill.rotation.x로 아래 부리를 벌리면 붉은 입속이 보인다
  const beak = new T.Group(), chin = new T.Group(), add = (g, m, to) => { const o = new T.Mesh(g, m); o.frustumCulled = false; to.add(o); return o; }; beak.position.set(0, -.17, .90); head.add(beak); add(cut(true), felted, beak).scale.set(.25, .175, .27); chin.position.z = -.10; beak.add(chin); const low = add(cut(false), felted, chin); low.scale.set(.235, .175, .26); low.position.z = .10;
  const maw = add(ball, solid(`a=mix(vec3(.10,.012,.016),vec3(.62,.16,.15),smoothstep(-.2,.9,vL.z))*(.7+.5*vn(vL.xz*9.));`, .5), beak); maw.position.set(0, -.03, .03); maw.scale.set(.17, .02, .17);
  const glass = solid(`a=vec3(.006,.005,.006);vec3 e=normalize(vL);em=vec3(1.05,1.,.92)*smoothstep(.20,.13,length(e.xy-vec2(-.30,.42)))*step(0.,e.z)+vec3(.20,.20,.22)*smoothstep(.17,.05,length(e.xy-vec2(.34,-.36)))*step(0.,e.z);`, 1), eyes = [-1, 1].map((s) => { const o = new T.Mesh(ball, glass); o.position.set(s * .57, -.03, .82); o.scale.set(.172, .190, .13); o.rotation.y = s * .42; o.frustumCulled = false; head.add(o); return o; });
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) part(ball, [s * .55 + k * .125, -2.50, .72 + (k ? 0 : .06)], [.105, .115, .24], [0, k * .22, 0]); felt(coal(""), body);
  const brow = eyes.map((o, i) => lids(kit, cream, o, i ? 1 : -1, .16)); for (const l of brow) furs.push(...l.furs);
  return { chin, maw, lids: brow, root, body, head, hair, wings, beak, eyes, uf, furs, uShells };
}
