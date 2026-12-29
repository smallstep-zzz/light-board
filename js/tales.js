// 한 번뿐인 장면들. 물건마다 거기 있을 까닭이 하나씩 있고, 할 일을 마치면 떠난다. 되풀이하지 않고, 걸음 대신 자세와 숨으로 살아 있게 한다
//  종이 달밤: 책장이 학으로 접혀 날아가 버린다. 잉어가 가장 높은 데서 용이 되고, 먹으로 그린 용이라 불꽃 숲에서 꼬리부터 탄다. 협곡에서는 길 한가운데 떨어진 빛기둥을 뚫고 지나간다
//  스르르 잠든 밤: 이불 언덕 하나가 숨을 쉰다. 자고 있는 커다란 양이다. 길 건너에서 늑대가 털실을 당기자 양이 홀랑 벗겨진다. 끝에서는 둘이 기대어 잔다
//  파도 속으로: 깜깜한 물속에 불빛 하나. 저도 모르게 따라가 보면 아귀의 이마다
// 모두 온 거리(p.s)만으로 정해져, 어디서 시작해도 같은 장면이 나온다
import * as T from "three";
import { at } from "./track.js";

import { ball, company, crane, dragon, angler, sheep, wolf } from "./cast.js";

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k, lin = (a, b, x) => cl((x - a) / (b - a)), on = (a, b, x) => x > a && x < b;
const pop = (k) => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(1 - k, 3) * Math.cos(k * 9);   // 튀어나와 조금 지나쳤다 제자리로

export function paperTale({ scene, kinds }, FS, { PAPER, INK, SEAL }) {
  const C = company(scene, FS), uBurn = { value: 0 };
  // 불은 꼬리에서 머리로 올라오고, 지나간 자리는 재가 되어 사라진다
  const burnt = FS.replace("uniform float uBeat;", "uniform float uBeat,uBurn;").replace("void main(){if(vG<=.001)discard;", "void main(){float bz=vL.z-46.*(1.-uBurn)+3.*fbm(vL*.9);if(uBurn>0.&&bz>0.)discard;").replace("gl_FragColor=", "if(uBurn>0.)c=mix(c*(1.-.85*smoothstep(-9.,-1.,bz)),vec3(1.,.40,.06)*1.5,smoothstep(-1.6,-.1,bz));gl_FragColor=");
  const bird = crane(C, PAPER), koi = C.joint(), D = dragon(C, { SCALE: SEAL, INKY: INK, u: { uBurn }, FS: burnt }), drops = C.many([[ball(1, 0, 0, 0, [1, 1, 1], 10), [.95, 0, 0], INK]], 46), ember = C.many(kinds.fleaf.geometry, 5, kinds.mflame.material);
  C.part(koi, kinds.ikoi.geometry.clone()); drops.renderOrder = 1;
  return C.play([[240, "flap"], [696, "roar"], [1080, "roar"], [1696, "line"]], (q, t) => {
    for (const m of [drops, ember]) m.count = 0;
    // 학: 길 위의 책장이 접혀 날아오르고, 그대로 멀리 떠난다.
    if (on(150, 318, q)) { const f = lin(188, 232, q), up = ss(222, 262, q), off = ss(262, 318, q), sway = Math.sin(q * .017) * 5; C.stand(bird.g, Math.max(238, q + 17) + 120 * off, sway * up + 16 * off, mix(2.4, 6, up) + 40 * off, -.25 * up - .5 * off, mix(1.2, .85, up), .42 * up + .85 * (1 - up), .2 * up); bird.pose(f, t * 8); }
    else bird.g.visible = false;
    // 잉어가 뛰어올라, 가장 높은 데서 용이 된다
    const j = lin(612, 672, q); koi.visible = j > 0 && j < .62; if (koi.visible) C.stand(koi, 716, mix(-24, 6, j / .62), -5 + 21 * Math.sin(cl(j / .62) * Math.PI * .55), -1.1, 2.0, .9 - 1.0 * j, 0); C.spray(drops, 46, at(716, 5, 15), lin(645, 700, q), 20, 9, .9);
    const grow = lin(646, 694, q), gone = ss(830, 900, q), life = on(646, 900, q) || on(1040, 1255, q);   // 먹구름 위로 사라졌다가 불꽃 숲에서 꼬리에 불이 붙은 채 나온다
    D.g.visible = life; uBurn.value = lin(1075, 1235, q);
    if (life) { const look = ss(1055, 1080, q) * (1 - ss(1175, 1200, q)), panic = lin(1075, 1130, q), face = 1 - ss(815, 900, q), lead = mix(40, 25, face) + 10 * panic, w = q * .021; C.stand(D.g, q + lead, mix(8.5 * Math.sin(w) * (1 + .3 * panic), -5.5 + 2 * Math.sin(w * 2), face), mix(12.5 + 2.6 * Math.sin(w * 1.7) + 4 * panic, 8.6 + 1.2 * Math.sin(t * 1.1), face) + (q < 1000 ? 46 * gone : 34 * (1 - ss(1040, 1075, q))), -.16 * Math.cos(w) + (Math.PI - .42) * face, pop(grow) * .92, .04 * Math.cos(w * 1.7) - .10 * face, .1 * Math.sin(w));
      D.head.rotation.set(-.1 + .1 * Math.sin(t * 1.3), look * 2.3, 0); D.jaw.rotation.x = -(.18 + .16 * Math.sin(t * 5) + .55 * Math.max(panic, ss(690, 712, q) * (1 - ss(770, 790, q)))); if (uBurn.value > 0 && uBurn.value < 1) { D.g.updateMatrixWorld(); for (let i = 0; i < 4; i++) { const z = 46 * (1 - uBurn.value) - i * 1.3, v = new T.Vector3(3 * cl(z / 9) * Math.sin(z * .21 - t * 2.3), 1.9 * cl(z / 9) * Math.sin(z * .16 - t * 1.8 + 1), z).applyMatrix4(D.g.matrixWorld); C.lay(ember, i, v.toArray(), 6.5 - i); } } }
  });
}

/** 스르르 잠든 밤에서 언덕과 잠든 양이 함께 쉬는 숨. clock.js의 바닥, audio.js의 숨소리와 같은 박자다 */
export const BREATH = 1.1;
export function sleepTale({ scene }, FS, { FUR, FLEECE, FLAT, YARN }) {
  const C = company(scene, FS), roles = { FUR, WOOL: FLEECE, STEM: FLAT }, hill = sheep(C, roles), W = wolf(C, roles), hero = sheep(C, roles), A = new T.Vector3(), B = new T.Vector3();
  const clew = C.joint(), line = C.part(C.root, [[new T.CylinderGeometry(1, 1, 1, 7).rotateX(Math.PI / 2), [.80, .72, .58], FLAT]]); C.part(clew, [[ball(1, 0, 0, 0, [1, 1, 1], 36), [.74, .66, .52], YARN]]);
  // 자는 양의 눈꺼풀
  const lids = [hill, hero].map((o) => C.part(o.head, [-1, 1].map((x) => [ball(.040, x * .137, .02, -.18, [.62, 1.05, 1.15], 10), [.035, .032, .036], FUR]))); hill.head.position.set(0, .10, -1.02);
  const rest = (o, h) => { o.g.visible = false; o.body.rotation.set(0, 0, 0); o.body.position.y = h; o.head.rotation.set(0, 0, 0); o.walk(0, .04); };
  return C.play([[686, "bounce"]], (q, t) => {
    rest(hill, 1.12); rest(hero, 1.12); rest(W, 1.42); W.neck.rotation.set(0, 0, 0); W.jaw.rotation.set(0, 0, 0); W.tail.rotation.set(0, 0, 0); clew.visible = line.visible = false;
    // 언덕인 줄 알았는데 숨을 쉰다
    if (on(180, 478, q)) { const b = Math.sin(t * BREATH), k = 15; C.stand(hill.g, 424, -37, -8.5, Math.PI + 1.2, k); hill.g.scale.set(k * (1 + .012 * b), k * (1 + .045 * b), k * (1 + .012 * b)); hill.head.rotation.set(-.10 + .02 * b, .1, .10); }
    // 길을 가로지른 팽팽한 털실: 늑대는 버티고 서서 당기고, 양은 저도 모르게 풀린다. 마지막 한 올이 툭 빠진다
    lids[1].visible = q > 2690;
    if (on(520, 720, q)) { const S = 700, tug = lin(560, 684, q), off = tug >= 1, pull = off ? 0 : .5 + .5 * Math.sin(q * .16), R = mix(.6, 3.4, tug);
      hero.shear(tug); C.stand(hero.g, S + 2, 13.2 - .6 * pull, 0, -Math.PI / 2 - .35, 4.2); hero.head.rotation.set(off ? -.35 : .1, off ? 1.15 : .25, 0); if (off) hero.body.rotation.z = .05 * Math.sin(t * 34);
      C.stand(W.g, S, -13.2 - .6 * pull, 0, -Math.PI / 2, 4.2, off ? .10 : .02 * pull); W.walk(.9, .34); W.neck.rotation.x = off ? .35 : -.15 - .15 * pull; W.jaw.rotation.x = off ? -.5 : -.12; W.tail.rotation.y = .5 * Math.sin(t * 6);
      C.stand(clew, S - 4, -19 , R, 0, R, 0, q * .05);
      if (!off) { W.g.updateMatrixWorld(); hero.g.updateMatrixWorld(); A.set(0, -.1, -.6).applyMatrix4(W.head.matrixWorld); B.set(0, .2, 1.0).applyMatrix4(hero.body.matrixWorld); line.visible = true; line.position.copy(A).lerp(B, .5); line.position.y += .10 * Math.sin(t * 40) * pull; line.lookAt(B); line.scale.set(.14, .14, A.distanceTo(B)); } }
    // 서로 기대어 잠든다
    if (q > 2690) { const b = .02 * Math.sin(t * BREATH); hero.shear(.35); C.stand(W.g, 2820, -10.8, 0, -1.9, 2.7); W.body.position.y = .42 + b; W.neck.rotation.x = -.75; W.head.rotation.x = -.05; W.tail.rotation.y = .9; C.stand(hero.g, 2824, -12.6, .5, -2.2, 2.5); hero.body.position.y = .62 + b; hero.head.rotation.set(-.5, .5, 0); }
  });
}

export function waveTale({ scene }, FS, { STEM, DEEP, LURE }) {
  const C = company(scene, FS), F = angler(C, { DEEP, LURE, STEM });
  return C.play([[742, "roar"]], (q, t) => {
    F.g.visible = on(520, 850, q); if (!F.g.visible) return;
    const open = ss(690, 742, q) * (1 - ss(784, 798, q)), away = ss(790, 846, q);
    F.g.children.forEach((o) => { o.visible = o === F.rod || q > 716; });   // 가까이 가기 전에는 불빛만 보인다
    C.stand(F.g, 800, 2.5 * Math.sin(t * .5) * (1 - open), 12.5 + .6 * Math.sin(t * .9) + away * 18, Math.PI, 2.5, .10 * open); F.jaw.rotation.x = -.72 * open - .04; F.tail.rotation.y = .4 * Math.sin(t * 2.5); F.rod.rotation.set(.10 * Math.sin(t * .8), .12 * Math.sin(t * .6), 0);
  });
}
