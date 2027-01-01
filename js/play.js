// 주행 규칙. 화면을 모른다. step()이 한 순간을 나아가고, 일어난 일은 p.ev에 담긴다.
import { BALANCE as B } from "./balance.js";
import { BOWL, HALF, KIND, along, bowl, broad, bend, drop, top, grade, slopeX, slopeY, stretch } from "./track.js";
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
/** 작은 x에서만 쓴다(|x| < 1). 왜 직접 구하는지는 track.js의 sin */
function exp(x) { let r = 1; for (let n = 10; n > 0; n--) r = 1 + r * x / n; return r; }
const GRAV = 20;
export const start = () => ({ s: 0, u: 0, h: 0, v: 14, vu: 0, vh: 0, air: false, airT: 0, steer: 0, slide: 0, charge: 0, boost: 0, pad: 0, burst: 0, light: 0, got: 0, near: 0, hits: 0, hurt: 0, spin: 0, warn: 0, items: B.FIRST, gauge: 0, turbo: 0, rush: 0, rushV: 0, wind: 0, t: 0, onRamp: false, done: false, ti: 0, oi: 0, ii: 0, ev: [], rail: null, railT: 0, slip: 0, flow: 0, flowT: 0, score: 0, gold: 0, pop: 0, lip: false, spun: 0, drifts: 0, points: 0, wall: 0, out: 0, climb: 0, whirl: 0, wallT: 0 });
const rampH = (x, k = 1) => { const t = (x + 2.6) / 5.2; return .02 + (.9 * t * t + .1 * t) * 1.15 * k; }, RAIL = .55;

const { FLOW, POCKET, TURBO, FILL, TWIRL } = B;   // 숫자는 balance.js에 있다
/** 쉬움에서는 번개와 빛의 힘이 덜 찬다 */
const half = (p) => (p.follow ? B.EASY : 1);
/** 굽은 길이 바깥으로 미는 빠르기. 쉬움(p.follow)에서는 길을 저절로 따라가므로 없다. 가만히 있으면 길가까지 밀리고, 기울이는 힘(8.5 + v/10)보다는 약하다 */
export const drift = (p) => p.follow ? 0 : clamp(-bend(p.s) / (stretch(p.s) * stretch(p.s) * stretch(p.s)) * p.v * p.v * .4, -9, 9);
/** 멋지게 해낸 일: 흐름이 한 칸 오르고, 흐름만큼 빨라지고 점수가 불어난다. 쉬면 한 칸씩 식고, 부딪히면 끊긴다. 미끄러지기만 되풀이하면 점수가 준다 */
function trick(p, pts, drift) { if (p.done) return; p.drifts = drift ? p.drifts + 1 : 0; if (drift) pts /= p.drifts; p.flow = Math.min(FLOW, p.flow + 1); p.flowT = 5; const n = Math.round(pts * (1 + (p.flow - 1) * .25) / 10) * 10; p.score += n; p.ev.push({ e: "trick", n, flow: p.flow }); }
/** input: { x: -1..1, brake, tuck, jump, item } */
export function step(p, L, input, dt) {
  p.ev = []; p.t += dt;
  const s0 = p.s, wide = stretch(p.s), prog = p.s / L.len;
  p.steer = ease(p.steer, input.x, input.x ? 9 : 12, dt);
  const sliding = input.brake && !p.air;
  p.slide = ease(p.slide, sliding ? 1 : 0, sliding ? 10 : 7, dt);

  // 미끄러지며 돌면 힘이 모이고, 놓으면 튀어 나간다
  if (sliding && Math.abs(p.steer) > .35) p.charge = Math.min(1, p.charge + dt * .85);
  else if (!sliding && p.charge > 0) { if (p.charge > .3 && !p.air) { p.boost = Math.max(p.boost, .5 + p.charge * 1.3); p.ev.push({ e: "boost", k: p.charge }); if (p.charge > .6) trick(p, B.DRIFT, true); } p.charge = 0; }
  p.boost = Math.max(0, p.boost - dt); p.pad = Math.max(0, p.pad - dt); p.burst = Math.max(0, p.burst - dt); p.hurt = Math.max(0, p.hurt - dt); p.pop = Math.max(0, p.pop - dt);
  if (p.flow && (p.flowT -= dt) <= 0) { p.flow--; p.flowT = 1.4; }

  // 번개를 쓰면 잠깐 광속: 장애물도 부수고 지나간다. 이어 쓰면 이어진다
  if (input.item && p.items > 0 && !p.done) { p.items--; p.turbo = Math.min(TURBO * 2, p.turbo + TURBO); p.ev.push({ e: "turbo" }); }
  p.turbo = Math.max(0, p.turbo - dt);
  // rush: 번개의 힘 0..1. 천천히 붙었다 천천히 빠지는 이 값 하나를 속도, 몸, 눈, 빛이 함께 따른다
  p.rushV += (((p.turbo > 0 ? 1 : 0) - p.rush) * 64 - p.rushV * 16) * dt; p.rush = clamp(p.rush + p.rushV * dt, 0, 1);
  p.wind = p.done ? 0 : L.wind ? L.wind(p.s, p.t) : 0;

  const turning = sliding && Math.abs(p.steer) > .35;
  // 가만히 두면 느긋하고, 몸을 낮추거나 묘기를 해내면 빨라진다. 완만한 데서는 살짝 느려지고 가파른 데서는 살짝 빨라진다
  const want = p.done ? 0 : (sliding ? (turning ? 25 : 12) : B.SPEED + prog * B.SPEED_END + (input.tuck ? B.TUCK : 0) - 40 * grade(p.s)) + (p.boost > 0 ? B.BOOST : p.pad > 0 ? B.PAD_SPEED : 0) + (p.burst > 0 ? 7 : 0) + (p.rail ? B.RAIL_SPEED : p.wall ? B.WALL_SPEED : 0) + B.TURBO_SPEED * p.rush + (p.done || sliding ? 0 : p.flow * B.FLOW_SPEED);
  p.v = ease(p.v, want, p.v < want ? Math.max(p.boost > 0 || p.pad > 0 ? 2.6 : .75, 4.5 * p.rush) : p.done ? .9 : sliding ? 1.0 : .6, dt); if (p.done && p.v < .5) p.v = 0;

  p.slip = Math.max(0, p.slip - dt); const grip = p.air ? 1.5 : p.slip > 0 ? .8 : 7;   // 물을 밟으면 잠깐 손이 듣지 않는다
  const out = p.air ? 0 : drift(p);
  p.vu = ease(p.vu, p.steer * (8.5 + p.v * .1) * (sliding ? 1.18 : input.tuck && !p.air ? .78 : p.air && p.airT > .22 ? .4 : 1) * (p.done ? 0 : 1) + out * (p.done ? 0 : 1) + p.wind * (p.air ? 1.8 : 1), grip, dt);
  // 난간: 올라서면 그 위를 따라 미끄러진다. 뛰거나 한쪽으로 끝까지 기울이면 내려온다
  if (p.rail) {
    const q = p.rail, end = p.s > q.s + q.len, off = p.railT > .3 && Math.abs(p.steer) > .85; p.railT += dt; p.vu = 0; p.u = ease(p.u, q.u, 16, dt); p.h = ease(p.h, RAIL, 20, dt); p.gauge = Math.min(FILL, p.gauge + B.RAIL_FILL * half(p) * dt); p.light += .06 * dt; p.score += B.RIDE * dt; p.slide = ease(p.slide, .5, 9, dt);
    if (end || off || input.jump) { p.rail = null; p.air = true; p.airT = 0; p.vh = input.jump ? 7.6 : end ? 4.2 : 3; p.vu = off ? p.steer * 9 : p.steer * 4; p.ev.push({ e: input.jump ? "jump" : "launch" }); }
  }
  p.u += p.vu * dt;
  // 벽: 길가에서 바깥으로 기울이면 타고 오르고, 놓으면 흘러 내려온다. 끝까지 기울이면 꼭대기를 따라 달리고, 뛰면 길 쪽으로 높이 난다
  const side = broad(p.s), lip = top(L.walls, p.s, p.wall || p.u); let bank = 0;
  if (!p.wall && lip > .3 && !p.done && Math.abs(p.u) > side) {
    p.out = Math.abs(p.u) - side; if (p.out > lip) { p.out = lip; p.u = Math.sign(p.u) * (side + lip); p.vu *= .5; }
    if (p.air) { bank = bowl(p.out); if (p.vh > 0) p.h = Math.max(p.h, bank); } else { p.wall = Math.sign(p.u); p.climb = Math.abs(p.vu); p.wallT = 0; }
  }
  if (p.wall) {
    const tilt = p.out / BOWL, t0 = p.wallT; p.wallT += dt; p.climb += (p.steer * p.wall * 27 - GRAV * tilt - p.climb * .9) * dt; p.out += p.climb * Math.sqrt(1 - tilt * tilt) * dt;
    if (p.out >= lip) { p.out = lip; p.climb = Math.min(0, p.climb); }
    if (p.out <= 0) { p.u = p.wall * side; p.vu = p.wall * Math.min(0, p.climb); p.h = 0; p.wall = p.out = 0; }
    else {
      p.u = p.wall * (side + p.out); p.h = bowl(p.out); p.vu = p.wall * p.climb * .6; if (p.h > .5) { p.gauge = Math.min(FILL, p.gauge + B.RAIL_FILL * half(p) * dt); p.light += .06 * dt; p.score += B.RIDE * dt; } if (t0 < .35 && p.wallT >= .35) { p.ev.push({ e: "wall" }); trick(p, B.WALL); }
      if (input.jump) { p.air = true; p.lip = false; p.airT = 0; p.vh = 7.6 + drop(p.s) + Math.max(0, p.climb) * .3; p.vu = -p.wall * (3 + p.out); p.wall = 0; p.ev.push({ e: "jump" }); }
    }
  } else if (!bank && Math.abs(p.u) > side) { p.u = Math.sign(p.u) * side; if (p.h < 1) { p.v *= 1 - .35 * dt; p.ev.push({ e: "scrape", side: Math.sign(p.u) }); } p.vu *= .5; }
  p.s += (p.v * dt) / Math.sqrt(1 + slopeX(p.s) ** 2 + slopeY(p.s) ** 2);

  // 땅, 발사대, 공중
  while (p.ti < L.things.length && L.things[p.ti].s < p.s - 8) p.ti++;
  let ground = 0; p.warn = 0;
  for (let i = p.ti; i < L.things.length && L.things[i].s < p.s + p.v * .95; i++) {
    const o = L.things[i], k = KIND[o.kind], du = Math.abs(p.u - o.u), ds = (o.s - p.s) * wide;
    if (k.len) { if (Math.abs(ds) < k.len && du < k.w / 2 + .1 && p.h <= rampH(-ds, k.k) + .35) { ground = rampH(-ds, k.k); p.ramp = k; } continue; }
    if (ds > 0 && du < k.w / 2 + .5) p.warn = Math.max(p.warn, 1 - ds / (p.v * .95));
    if (o.hit || o.bt || o.s < s0 - .4 / wide || o.s > p.s + .4 / wide) continue;
    if (du < k.w / 2 + .22 && p.h < k.h) {
      o.hit = true; if (p.turbo > 0) { p.light += .06; p.ev.push({ e: "smash", o }); continue; } if (p.hurt > 0) continue;
      const away = p.u < o.u ? -1 : 1;
      if (o.kind === "bump") { const d = Math.abs(o.u + away * 3.2) > HALF - .6 ? -away : away; o.bt = p.t; p.vu = d * 8.5; p.air = true; p.airT = 0; p.vh = 6.5; p.h = Math.max(p.h, .3); p.v += 2; p.rail = null; p.ev.push({ e: "bounce", o, side: d }); continue; }   // 굴림대: 느려지지 않고 옆 칸으로 튕겨 오른다
      if (o.kind === "drum") { p.v *= B.DRUM; p.hurt = .4; p.hits++; p.flow = 0; p.charge = 0; p.vu += away * 2.5; p.ev.push({ e: "roll", o, side: -away }); continue; }   // 통: 조금 느려지고, 통이 앞으로 굴러간다
      p.v *= B.CRASH; p.hurt = 1.5; p.hits++; p.flow = 0; p.light *= .5; p.boost = p.pad = p.burst = p.charge = 0; p.vu += (p.u < o.u ? -1 : 1) * 7; p.ev.push({ e: "crash", o });
    } else if (!o.near && du < k.w / 2 + 1.3) { o.near = true; p.near++; p.light += .05; const over = p.h > .3 && du < k.w / 2; p.ev.push({ e: over ? "over" : "near", o }); if (p.hurt <= 0) trick(p, over ? B.OVER : B.NEAR); }
  }
  if (bank > ground) ground = bank;
  // 바닥의 발판과 물, 그리고 난간에 올라서기
  if (!p.done) {
    for (const o of L.spots || []) if (!o.hit && !p.air && !p.rail && !p.wall && o.s >= s0 - 2.5 && o.s <= p.s + 2.5 && Math.abs(o.u - p.u) < 1.5) { o.hit = true; if (o.kind === "pad") { p.pad = B.PAD_TIME; p.v += B.PAD_KICK; p.ev.push({ e: "boost", k: .5 }); } else if (!(p.turbo > 0)) { p.slip = 1.1; p.vu *= 1.4; p.ev.push({ e: "slip" }); } }
    if (!p.rail && !ground) for (const q of L.rails || []) { const x = p.s - q.s, du = Math.abs(p.u - q.u); if (x > -.3 && x < q.len - 5 && (p.air ? p.vh < 0 && p.h < RAIL + .15 && du < .9 : du < (x < 3 ? 1 : .5))) { p.rail = q; p.railT = 0; p.air = p.onRamp = false; p.slip = 0; p.spin = ease(p.spin, Math.round(p.spin / (Math.PI * 2)) * Math.PI * 2, 11, dt); p.ev.push({ e: "grind" }); trick(p, B.GRIND); } }
  }
  if (p.rail || p.wall) { /* 높이는 위에서 정했다 */ }
  else if (!p.air) {
    if (ground > 0) { p.h = ground; p.onRamp = true; if (input.jump) p.pop = .2; }
    else if (p.onRamp) { p.onRamp = false; p.air = true; p.airT = 0; const [m, lo, hi] = (p.ramp || KIND.ramp).up; p.vh = clamp(p.v * m, lo, hi) + drop(p.s); if (p.ramp?.push) p.boost = Math.max(p.boost, p.ramp.push); p.ev.push({ e: "launch" }); if (p.pop > 0) { p.vh += 2.6; p.pop = 0; trick(p, B.JUMP); } else p.lip = true; }
    else if (input.jump) { p.air = true; p.lip = false; p.airT = 0; p.vh = 7.6 + drop(p.s); p.ev.push({ e: "jump" }); }
    else p.h = 0;
  }
  if (p.air) {
    if (input.jump && p.lip && p.airT < .13) { p.vh += 2.6; p.lip = false; trick(p, B.JUMP); }   // 점프대 끝에서 맞춰 뛰면 더 높이 난다
    if (!p.airT) p.spun = 0;   // 회전은 한 번 뜬 동안만 센다
    p.airT += dt; p.vh -= GRAV * dt; p.h += p.vh * dt;
    if (p.airT > .22) { const w = p.steer * 8.5 * dt; p.spin += w; p.spun += w; p.gauge = Math.min(FILL, p.gauge + Math.abs(w) / (Math.PI * 2) * TWIRL * half(p)); }                       // 공중에서 기울이면 돈다
    if (p.h <= ground && p.vh < 0) {
      const x = Math.abs(p.spun) / (Math.PI * 2), turns = Math.round(x), clean = turns > 0 && Math.abs(x - turns) < .16; p.air = false; p.h = ground; p.light += turns * .12;
      p.ev.push({ e: "land", k: clamp(-p.vh / 11, 0, 1), turns, clean }); p.vh = 0;
      if (clean) { p.boost = Math.max(p.boost, .5 + .55 * Math.min(3, turns)); trick(p, B.SPIN * turns * turns); }
      if (bank && ground === bank) { p.wall = Math.sign(p.u); p.climb = p.wall * p.vu * .6; p.wallT = 0; }   // 벽에 내려앉았다. 앞을 보고 딱 내려서면 튀어 나간다
    }
  } else if (p.slip > .25) p.spin += (p.vu < 0 ? -1 : 1) * Math.PI * 2 * dt / .85;   // 물 위에서 한 바퀴 핑 돈다
  else p.spin = ease(p.spin, Math.round(p.spin / (Math.PI * 2)) * Math.PI * 2, 11, dt), Math.abs(p.spin % (Math.PI * 2)) < .02 && (p.spin = 0);

  p.whirl = p.air ? clamp(Math.abs(p.spun) / Math.PI, 0, 1) : Math.max(0, p.whirl - dt / .7);   // 공중에서 반 바퀴를 넘기면 1, 내려앉고 잠시 남는다
  const pull = Math.max(2 * p.rush, 1.3 * p.whirl) + (p.follow ? .4 : 0);   // 번개를 쓰는 동안은 너무 빨라 다 따라갈 수 없으므로, 둘레의 빛을 넓게 빨아들인다. 쉬움에서는 늘 조금 넉넉하다
  while (p.oi < L.orbs.length && L.orbs[p.oi].s < p.s - 3) p.oi++;
  for (let i = p.oi; i < L.orbs.length && L.orbs[i].s < p.s + 1.7 / wide; i++) {
    const o = L.orbs[i]; if (o.taken || o.s < s0 - 1.7 / wide) continue;
    if (Math.abs(o.u - p.u) < 1.15 + pull && Math.abs(o.h - .7 - p.h) < (o.tall ? 3.2 : 1.5) + pull * 2) { o.taken = true; p.got++; p.gauge = Math.min(FILL, p.gauge + half(p)); p.light += .022 * half(p); p.score += o.line ? B.GOLD : B.ORB; p.ev.push({ e: "orb", o });
      if (o.line && ++o.line.got === o.line.need) { p.gold++; p.boost = Math.max(p.boost, .8); p.light += .15; p.ev.push({ e: "line" }); trick(p, B.GOLD_LINE); } }   // 금빛 길을 다섯에 넷 먹으면
  }
  while (p.ii < L.items.length && L.items[p.ii].s < p.s - 3) p.ii++;
  for (let i = p.ii; i < L.items.length && L.items[i].s < p.s + 1.9 / wide; i++) { const o = L.items[i]; if (!o.taken && Math.abs(o.u - p.u) < 1.35 + pull && p.h < 2.4 + pull * 2) { o.taken = true; p.items = Math.min(POCKET, p.items + 1); p.ev.push({ e: "item", o }); } }
  if (p.gauge >= FILL && p.items < POCKET) { p.gauge = 0; p.items++; p.ev.push({ e: "item" }); }   // 주머니가 차 있으면 가득 찬 채 기다렸다가, 하나 쓰면 채워진다
  if (p.light >= 1) { p.light = 0; p.burst = 3.2; p.ev.push({ e: "burst" }); }
  if (!p.done && p.s >= L.len) { p.done = true; p.end = p.t; p.points = Math.round(p.score); p.ev.push({ e: "finish" }); }
}

/** 제목 화면에서 혼자 타는 손. 빛알 길을 따라간다. */
export function pilot(p, L) {
  const u = along(L.path, p.s + p.v * .42 / stretch(p.s)), hop = !p.air && L.hops?.some((s) => s > p.s && (s - p.s) * stretch(p.s) < p.v * .36);
  const e = u - p.u - p.vu * .12, x = clamp(e * .7 - drift(p) / (8.5 + p.v * .1), -1, 1);
  return { x, brake: Math.abs(e) > 1.1 && Math.abs(x) > .6 && !p.air, tuck: false, jump: !!hop, item: p.items > 1 && p.turbo === 0 && Math.abs(e) < .8 };
}
