// 점점 작게에 나오는 인형 셋. 달토끼의 인형을 그대로 빌려 쓴다. 때는 지나온 거리(s, m)다
// 참새가 한가로이 날아가고, 공룡은 블록 바다 끝에서 솟아 해적선에 불을 뿜고, 토끼가 블록 달 뒤에서 내다보고, 참새와 공룡이 그 달을 훔쳐 달아난다
import * as T from "three";
import { at } from "./track.js";
import { U } from "./world.js";
import { POSE, blend, dolls, express, kitAim } from "./hide.js";
import { CUTS } from "./acts.js";
import { FIRE, FLEET, LAIR } from "./bricks.js";

const TAU = Math.PI * 2, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const key = (s, ...q) => { if (s <= q[0][0]) return q[0][1]; for (let i = 1; i < q.length; i++) if (s < q[i][0]) return mix(q[i - 1][1], q[i][1], ss(q[i - 1][0], q[i][0], s)); return q.at(-1)[1]; };
/** 공룡이 바다를 구르는 때, 닭다리를 물고 달아나는 동안, 달을 훔치는 동안 */
export const STOMP = 1320; const FLY = [540, 716], WADE = [1232, CUTS[3] + 24], PEEK = [1690, 1896], MEAT = [2030, 2152], THEFT = [2160, 2392];

export function buildCameo(scene) {
  // 인형은 이 선 아래로는 보이지 않는다. 달토끼의 산등성이 자리를 평평한 지평선이 대신한다
  const edge = new T.DataTexture(new Float32Array(1), 1, 1, T.RedFormat, T.FloatType), perch = { tops: edge, span: 2.05, at: () => edge.image.data[0] };
  let D = null, last = -1, warm = 0, mid = 0, line = 0, blinkR = 2, blinkD = 3, blinkS = 1, shake = 0, wasX = 0, wasY = 0; const V = new T.Vector3(), O = new T.Vector3(), mouth = new T.Vector3(), aim = new T.Vector3();
  const off = () => { if (D) for (const o of [D.rabbit.root, D.rabbit.moon, D.rabbit.hug, D.bird.root, D.dino.root, D.dino.fluff, ...D.poofs.map((q) => q.o)]) o.visible = false; };
  const seen = (p, cam) => { O.copy(p).sub(cam.position); const l = O.length(); return [Math.atan2(O.x, -O.z), Math.asin(O.y / l), l]; };
  return { clear() { if (last >= 0) off(); last = -1; },
    /** moon, leg: [방향, 높이, 멀기, 반지름, 칸 반지름, 돌림]. jaw: 불이 나오는 입끝과 그 방향 */
    update(p, cam, t, dt, calm) {
    if (!D) { D = dolls(scene, perch); warm = 3; } const s = p.s, jump = last < 0 || Math.abs(s - last) > 25, went = (x) => !jump && last < x && s >= x, ease = (a, b, k) => (jump ? b : a + (b - a) * (1 - Math.exp(-k * dt))), out = { cue: null, shake: 0, moon: null, leg: null, jaw: null }, on = ([a, b]) => s > a && s < b;
    const { rig, rabbit, bird, dino, arms, top } = D, dr = dino.rig; off(); if (warm > 0) { warm--; for (const o of [rabbit.root, bird.root, dino.root]) { o.visible = true; o.scale.setScalar(1e-4); } last = s; return out; }
    const w = U.uLook.value.w, tall = cam.fov * Math.PI / 360, half = Math.atan(Math.tan(tall) * cam.aspect), X = Math.min(half * .60, .44 * w), far = 400; mid = ease(mid, U.uLook.value.z, 5);
    V.set(...at(s + 330, 0)); line = ease(line, seen(V, cam)[1] - .004, 4); edge.image.data[0] = Math.sin(line); edge.needsUpdate = true; top.uTops.value = edge; top.uYaw.value = mid; top.uBehind.value = 0; top.uGlare.value = s < 960 ? .85 : 1.05; U.uBolt.value = 0;
    const H = Math.max(.12, U.uLook.value.y + .245 * w - line), px = innerHeight * Math.min(devicePixelRatio, 1.5) / 1.5 / (2 * tall), shells = (furs, u, z) => { const n = u.value = Math.round(cl(.24 * z * px, 9, 28)); for (const m of furs) m.geometry.instanceCount = n; }, span = (a, b, k = 14) => ss(a, a + k, s) * (1 - ss(b - k, b, s));

    const theft = on(THEFT), grab = 2204, run = cl((s - grab) / (THEFT[1] - 24 - grab)), hop = (k, f = 5.2) => Math.abs(Math.sin(t * f + k));
    // 달: 우주에서는 토끼가 뒤에 숨어 있고, 야시장에서는 하늘에 걸려 있다가 참새의 발에 들려 간다
    const mR = theft || s > 1960 ? Math.min(.17 * H, .30 * X) : Math.min(.25 * H, .42 * X), MR = 14.5, moonAz = mid - .50 * X, moonEl = line + .50 * H, bz = Math.min((theft ? .078 : .115) * H, .20 * X), lead = X * (-.50 + 2.1 * Math.max(0, s - grab) / 128 + 2.2 * cl((s - 2325) / 67) ** 2), GAP = X * .95, STEP = X * 1.05; let bAz = 0, bEl = 0;

    // 참새
    if (on(FLY) || on(MEAT) || theft) { let size = bz, yaw = 0, roll = 0, flap = 1, beat = 15, look = 0;
      if (on(FLY)) { size = H * key(s, [540, .040], [640, .034], [716, .038]); bAz = mid + X * key(s, [540, -2.1], [586, -.98], [640, -.56], [664, -.60], [716, -2.2]); bEl = line + H * (key(s, [540, .74], [590, .82], [640, .78], [672, .82], [716, .88]) + .018 * Math.sin(t * 1.7)); yaw = key(s, [646, 1.12], [682, TAU - 1.12]); roll = -.46 * Math.sin(yaw); beat = 8; flap = .55 + .45 * Math.max(0, Math.sin(t * .9)); }
      else if (on(MEAT)) { const k = (s - MEAT[0]) / (MEAT[1] - MEAT[0]); bAz = mid + X * mix(2.1, -3.1, k); bEl = line + H * (.83 + .03 * Math.sin(t * 5)); yaw = -1.1 + .5 * Math.sin(t * 2.2); roll = .12; look = .6; }
      else { const fly = ss(THEFT[0], grab, s); bAz = s < grab ? mix(mid - 2.8 * X, moonAz, fly) : mid + lead; bEl = moonEl + mR * .92 + 2.45 * bz + (s < grab ? .35 * H * (1 - fly) : H * (.05 * Math.sin(t * 4) - .08 * ss(0, .2, run))); yaw = 1.05; roll = -.10; beat = s < grab ? 13 : 22; look = -.4 * run; }
      const B = bird.root; kitAim(B, bAz, bEl, 384, size, cam); B.rotateZ(roll + .05 * Math.sin(t * 6)); B.visible = true; bird.body.rotation.set(.22, yaw, 0); bird.head.rotation.set(.05, look, 0); bird.wings.forEach((l, i) => { const a = .15 + flap * (1.15 + .80 * Math.sin(t * beat)); l.bend(.12 - flap * .6 * Math.cos(t * beat - .5), .10); l.mesh.rotation.set(0, on(FLY) ? -.35 : .3 * cl(a - .2), Math.PI + a); l.mesh.position.y = -.72; });
      const caw = on(FLY) ? 0 : .35 * Math.max(0, Math.sin(t * 7)); bird.chin.rotation.x = .62 * caw; bird.maw.scale.y = .02 + .085 * caw; bird.maw.position.y = -.03 - .035 * caw; bird.hair.rotation.z = 0; if ((blinkS -= dt) < -.13) blinkS = 1.2 + 2.2 * Math.abs(Math.sin(t * 5.3)); const shut = blinkS < 0 ? Math.sin(-blinkS / .13 * Math.PI) : 0; bird.lids.forEach((l) => l.set(mix(-1.2, .5, shut), mix(-1.2, -.45, shut), 0)); shells(bird.furs, bird.uShells, size);
      if (on(MEAT)) out.leg = [bAz + .1 * bz, bEl - 3.55 * bz, 384, 1.5 * bz, 5.5, .25 * Math.sin(t * 5), 1.2, .30 + .15 * Math.sin(t * 4)];
      if (went(556) || went(2044) || went(2100) || went(grab)) out.cue = "chirp"; }
    if (on(PEEK)) out.moon = [mid + X * key(s, [1690, 2.8], [1742, .34], [1858, .34], [1896, 3.0]), line + H * .47, 376, mR * 1.5, MR, .3, t * .10, .1];
    if (s > 2118 && s < THEFT[1]) out.moon = s < grab ? [moonAz, line + (moonEl - line) * ss(2118, 2170, s), 376, mR, MR, .2, .4, .06 * Math.sin(t * 9) * ss(2188, grab, s)] : [bAz, bEl - 2.45 * bz - mR * .92, 376, mR, MR, .2, .4, .12 * Math.sin(t * 5)];

    // 공룡: 바다에 처음부터 멀리 서 있다가 다가갈수록 커지고, 배마다 불을 뿜고, 닭다리를 쫓고, 달을 들고 가는 참새 밑에서 함께 달아난다
    const wade = on(WADE), chase = s > 2036 && s < 2170, flee = s > 2190 && s < THEFT[1];
    if (wade || chase || flee) { let dz = Math.min(.17 * H, .30 * X), az, up, yaw, roar = 0, far1 = 392, base = line, nod = 0;
      if (wade) { // 바다에서는 하늘이 아니라 정말 그 자리에 서 있다. 그래서 곁을 지나갈 수 있다
        const [S, u, Z] = LAIR, flash = FIRE.map(([f]) => span(f - 16, f + 24, 9)), k = flash[0] > flash[1] ? 0 : 1, T0 = FLEET[FIRE[k][1]];
        up = key(s, [1232, -2.2], [1252, -1.02], [STOMP - 16, -1.02], [STOMP, 2.30], [STOMP + 12, 1.95], [1572, 1.95]); V.set(...at(S, u, -2)); let q = seen(V, cam); base = q[1]; edge.image.data[0] = Math.sin(base); edge.needsUpdate = true; V.y += Z * up; q = seen(V, cam); az = q[0]; far1 = q[2]; dz = Z / far1; base = q[1] - dz * up; roar = Math.max(.15 + .15 * Math.sin(t * 2.3), ...flash);
        // 몸과 고개를 맞힐 배 쪽으로 돌린다
        const f = O.clone().negate().setY(0).normalize(), g = new T.Vector3(...at(T0[0], T0[1], 8)).sub(V), flat = Math.hypot(g.x, g.z), a = Math.atan2(g.x * f.z - g.z * f.x, g.x * f.x + g.z * f.z), on1 = Math.max(...flash); yaw = a * mix(.35, 1, on1) + .08 * Math.sin(t * .9) * (1 - on1); nod = Math.atan2(-g.y, flat) * on1; }
      else if (chase) { az = mid + X * mix(2.9, -2.6, (s - 2036) / 128); up = 1.95 + .45 * hop(0); yaw = -1.0; roar = .5 + .5 * Math.sin(t * 5); base += .05 * H; }
      else { az = mid + lead - GAP - 1.6 * X * (1 - ss(2190, 2222, s)) + .04 * X * Math.sin(t * 2.3); up = 1.95 + .45 * hop(1, 6); yaw = 1.0; roar = .35 + .25 * Math.sin(t * 6); base += .05 * H; }
      kitAim(dino.root, az, base + dz * up, far1, dz, cam); dino.root.visible = up > -2.6; dr.body.rotation.set(.10 - .10 * roar, yaw, wade ? .03 * Math.sin(t * 2) : .09 * Math.sin(t * 5.2)); dr.head.rotation.set(nod - .06 * roar + .05 * roar * Math.sin(t * 11), .08 * Math.sin(t * .9) * (nod ? 0 : 1), 0); dr.chin.rotation.set(.12 + .75 * roar, 0, 0);
      if ((blinkD -= dt) < -.16) blinkD = 1.4 + 2.4 * Math.abs(Math.sin(t * 6.1)); const shut = blinkD < 0 ? Math.sin(-blinkD / .16 * Math.PI) : 0; D.dLids.forEach((l) => l.set(mix(-1.05 + .5 * (wade ? roar : 0), .52, shut), mix(-1.1, -.48, shut), wade ? .3 * roar : 0)); D.dSlit.value = 1; D.dGaze.value.set(0, wade ? -.4 : .3);
      D.claws.forEach((l, i) => { const q = blend([.66, -1.50, 1.05, .5], [1.02, -.55 + .16 * Math.sin(t * 9 + i * 2), .80, .1], wade ? roar : .8); l.mesh.position.y = -1.04 + .10 * ss(-1.3, -.5, q[1]); l.reach(q.slice(0, 3), [1, -.7, -.3], q[3]); }); shells(dr.furs, dr.uShells, dz);
      if (wade) { dino.root.updateMatrixWorld(true); out.jaw = { at: dr.head.localToWorld(mouth.set(0, -.28, 1.18)), to: dr.head.getWorldDirection(aim) }; if (went(STOMP)) { out.cue = "thud"; shake = 1.1; } if (went(STOMP + 6) || FIRE.some(([f]) => went(f - 6))) out.cue = "roar"; } else if (went(2070)) out.cue = "roar"; }

    // 토끼: 달 뒤에서 잠깐 내다보고, 나중에는 달을 되찾으려 쫓는다
    const peer = on(PEEK), hunt = s > 2214 && s < THEFT[1] + 40;
    if (peer || hunt) { const rs = peer ? mR * .50 : Math.min(.125 * H, .22 * X), up = peer ? key(s, [1752, 0], [1780, 1], [1826, 1], [1846, 0]) : 0, m = out.moon, az = peer ? m[0] + up * mR * 1.15 : mid + lead - GAP - STEP + .05 * X * Math.sin(t * 1.9), el = peer ? m[1] + up * mR * 1.02 : line + .05 * H + rs * (3.7 + .5 * hop(2, 6.4));
      kitAim(rabbit.root, az, el, far, rs, cam); rabbit.root.visible = !peer || up > .02; const fury = hunt ? 1 : 0; if ((blinkR -= dt) < -.16) blinkR = 1.6 + 2.6 * Math.abs(Math.sin(t * 7.7)); const shut = blinkR < 0 && !hunt ? Math.sin(-blinkR / .16 * Math.PI) : 0;
      rig.gaze.value.set(peer ? -.3 : .55, peer ? -.7 : .35); D.uPupil.value = ease(D.uPupil.value, hunt ? .26 : .42, 6); rig.face.position.set(0, 0, 0); rig.face.rotation.set(.10, hunt ? .32 : -.15, peer ? -.42 : .10 * Math.sin(t * 6.4)); rig.uf.uSway.value.set(0, 0, 0); express(D, t, { fury, joy: peer ? .25 : 0, shut });
      D.torso.rotation.set(0, 0, 0); D.torso.updateMatrix(); D.turn.value.setFromMatrix4(D.torso.matrix); const rest = [.86, -.95, .95, 1, -.6, 0, .9]; [0, 1].forEach((i) => { const q = peer ? rest : blend(POSE.GUARD, POSE.RAISE, .5 + .5 * Math.sin(t * 6.4 + i * Math.PI)), e = arms[i].mesh, u = ss(-.7, .7, q[1]); e.position.set(.80 - .05 * u, -.26 + .17 * u, .04 + .12 * ss(.8, 1.7, q[2])); arms[i].reach([q[0], q[1] + 1, q[2] + .05], q.slice(3, 6), q[6]); });
      const vx = jump ? 0 : cl((az - wasX) / rs / Math.max(dt, .004), -6, 6), vy = jump ? 0 : cl((el - wasY) / rs / Math.max(dt, .004), -6, 6); wasX = az; wasY = el; D.uEar.value.set(D.sway[0](-.05 * vx, dt, jump), D.sway[1](-.03 * vy, dt, jump), 0); shells(D.furs, rig.uf.uShells, rs); if (went(1782)) out.cue = "sniff"; if (went(2262)) out.cue = "howl"; }
    shake *= Math.exp(-4 * dt); out.shake = calm ? 0 : shake; last = s; return out;
  } };
}
