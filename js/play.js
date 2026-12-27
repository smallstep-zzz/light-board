// 주행 규칙. 화면을 모른다. step()이 한 순간을 나아가고, 일어난 일은 p.ev에 담긴다.
import { HALF, KIND, bend, slopeX, slopeY } from "./track.js";
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
/** 작은 x에서만 쓴다(|x| < 1). 왜 직접 구하는지는 track.js의 sin */
function exp(x) { let r = 1; for (let n = 10; n > 0; n--) r = 1 + r * x / n; return r; }
const GRAV = 20;
export const start = () => ({ s: 0, u: 0, h: 0, v: 14, vu: 0, vh: 0, air: false, airT: 0, steer: 0, slide: 0, charge: 0, boost: 0, burst: 0, light: 0, got: 0, near: 0, hits: 0, hurt: 0, spin: 0, warn: 0, items: 1, gauge: 0, turbo: 0, rush: 0, rushV: 0, wind: 0, t: 0, onRamp: false, done: false, ti: 0, oi: 0, ii: 0, ev: [] });
const rampH = (x) => { const t = (x + 2.6) / 5.2; return .02 + (.9 * t * t + .1 * t) * 1.15; };

export const POCKET = 3, TURBO = 2.6, FILL = 50;   // FILL: 번개 하나가 되는 빛의 수
/** input: { x: -1..1, brake, tuck, jump, item } */
export function step(p, L, input, dt) {
  p.ev = []; p.t += dt;
  const s0 = p.s, prog = p.s / L.len;
  p.steer = ease(p.steer, input.x, input.x ? 9 : 12, dt);
  const sliding = input.brake && !p.air;
  p.slide = ease(p.slide, sliding ? 1 : 0, sliding ? 10 : 7, dt);

  // 미끄러지며 돌면 힘이 모이고, 놓으면 튀어 나간다
  if (sliding && Math.abs(p.steer) > .35) p.charge = Math.min(1, p.charge + dt * .85);
  else if (!sliding && p.charge > 0) { if (p.charge > .3 && !p.air) { p.boost = Math.max(p.boost, .5 + p.charge * 1.3); p.ev.push({ e: "boost", k: p.charge }); } p.charge = 0; }
  p.boost = Math.max(0, p.boost - dt); p.burst = Math.max(0, p.burst - dt); p.hurt = Math.max(0, p.hurt - dt);

  // 번개를 쓰면 잠깐 광속: 장애물도 부수고 지나간다. 이어 쓰면 이어진다
  if (input.item && p.items > 0 && !p.done) { p.items--; p.turbo = Math.min(TURBO * 2, p.turbo + TURBO); p.ev.push({ e: "turbo" }); }
  p.turbo = Math.max(0, p.turbo - dt);
  // rush: 번개의 힘 0..1. 천천히 붙었다 천천히 빠지는 이 값 하나를 속도, 몸, 눈, 빛이 함께 따른다
  p.rushV += (((p.turbo > 0 ? 1 : 0) - p.rush) * 64 - p.rushV * 16) * dt; p.rush = clamp(p.rush + p.rushV * dt, 0, 1);
  p.wind = p.done ? 0 : L.wind ? L.wind(p.s, p.t) : 0;

  const turning = sliding && Math.abs(p.steer) > .35;
  const want = p.done ? 0 : (sliding ? (turning ? 25 : 12) : 31 + prog * 7 + (input.tuck ? 6 : 0)) + (p.boost > 0 ? 17 : 0) + (p.burst > 0 ? 12 : 0) + 27 * p.rush;
  p.v = ease(p.v, want, p.v < want ? Math.max(p.boost > 0 ? 2.6 : .75, 4.5 * p.rush) : p.done ? .9 : sliding ? 1.0 : .6, dt); if (p.done && p.v < .5) p.v = 0;

  const grip = p.air ? 1.5 : 7;
  const out = p.air ? 0 : clamp(-bend(p.s) * p.v * p.v * .16, -3, 3);     // 굽은 길은 바깥으로 민다
  p.vu = ease(p.vu, p.steer * (8.5 + p.v * .1) * (sliding ? 1.18 : 1) * (p.done ? 0 : 1) + out * (p.done ? 0 : 1) + p.wind * (p.air ? 1.8 : 1), grip, dt);
  p.u += p.vu * dt;
  if (Math.abs(p.u) > HALF) { p.u = Math.sign(p.u) * HALF; if (p.h < 1) { p.v *= 1 - .35 * dt; p.ev.push({ e: "scrape", side: Math.sign(p.u) }); } p.vu *= .5; }
  p.s += (p.v * dt) / Math.sqrt(1 + slopeX(p.s) ** 2 + slopeY(p.s) ** 2);

  // 땅, 발사대, 공중
  while (p.ti < L.things.length && L.things[p.ti].s < p.s - 8) p.ti++;
  let ground = 0; p.warn = 0;
  for (let i = p.ti; i < L.things.length && L.things[i].s < p.s + p.v * .95; i++) {
    const o = L.things[i], k = KIND[o.kind], du = Math.abs(p.u - o.u), ds = o.s - p.s;
    if (o.kind === "ramp") { if (Math.abs(ds) < k.len && du < k.w / 2 + .1 && p.h <= rampH(-ds) + .35) ground = rampH(-ds); continue; }
    if (ds > 0 && du < k.w / 2 + .5) p.warn = Math.max(p.warn, 1 - ds / (p.v * .95));
    if (o.hit || o.s < s0 - .4 || o.s > p.s + .4) continue;
    if (du < k.w / 2 + .22 && p.h < k.h) {
      o.hit = true; if (p.turbo > 0) { p.light += .06; p.ev.push({ e: "smash", o }); continue; } if (p.hurt > 0) continue;
      p.v *= .38; p.hurt = 1.5; p.hits++; p.light *= .5; p.boost = p.burst = p.charge = 0; p.vu += (p.u < o.u ? -1 : 1) * 7; p.ev.push({ e: "crash", o });
    } else if (!o.near && du < k.w / 2 + 1.3) { o.near = true; p.near++; p.light += .05; p.ev.push({ e: p.h > .3 && du < k.w / 2 ? "over" : "near", o }); }
  }
  if (!p.air) {
    if (ground > 0) { p.h = ground; p.onRamp = true; }
    else if (p.onRamp) { p.onRamp = false; p.air = true; p.airT = 0; p.vh = clamp(p.v * .27, 6, 11.5); p.ev.push({ e: "launch" }); }
    else if (input.jump) { p.air = true; p.airT = 0; p.vh = 7.6; p.ev.push({ e: "jump" }); }
    else p.h = 0;
  }
  if (p.air) {
    p.airT += dt; p.vh -= GRAV * dt; p.h += p.vh * dt;
    if (p.airT > .22) p.spin += p.steer * 8.5 * dt;                       // 공중에서 기울이면 돈다
    if (p.h <= ground && p.vh < 0) {
      const turns = Math.round(Math.abs(p.spin) / (Math.PI * 2)); p.air = false; p.h = ground; p.light += turns * .12;
      p.ev.push({ e: "land", k: clamp(-p.vh / 11, 0, 1), turns }); p.vh = 0;
    }
  } else p.spin = ease(p.spin, Math.round(p.spin / (Math.PI * 2)) * Math.PI * 2, 11, dt), Math.abs(p.spin % (Math.PI * 2)) < .02 && (p.spin = 0);

  while (p.oi < L.orbs.length && L.orbs[p.oi].s < p.s - 3) p.oi++;
  for (let i = p.oi; i < L.orbs.length && L.orbs[i].s < p.s + 1.7; i++) {
    const o = L.orbs[i]; if (o.taken || o.s < s0 - 1.7) continue;
    if (Math.abs(o.u - p.u) < 1.15 && Math.abs(o.h - .7 - p.h) < 1.5) { o.taken = true; p.got++; p.gauge = Math.min(FILL, p.gauge + 1); p.light += .022; p.ev.push({ e: "orb", o }); }
  }
  while (p.ii < L.items.length && L.items[p.ii].s < p.s - 3) p.ii++;
  for (let i = p.ii; i < L.items.length && L.items[i].s < p.s + 1.9; i++) { const o = L.items[i]; if (!o.taken && Math.abs(o.u - p.u) < 1.35 && p.h < 2.4) { o.taken = true; p.items = Math.min(POCKET, p.items + 1); p.ev.push({ e: "item" }); } }
  if (p.gauge >= FILL && p.items < POCKET) { p.gauge = 0; p.items++; p.ev.push({ e: "item" }); }   // 주머니가 차 있으면 가득 찬 채 기다렸다가, 하나 쓰면 채워진다
  if (p.light >= 1) { p.light = 0; p.burst = 3.2; p.ev.push({ e: "burst" }); }
  if (!p.done && p.s >= L.len) { p.done = true; p.end = p.t; p.ev.push({ e: "finish" }); }
}

/** 제목 화면에서 혼자 타는 손. 빛알 길을 따라간다. */
export function pilot(p, L) {
  const ahead = p.s + p.v * .42; let i = L.path.findIndex((q) => q.s > ahead); i = Math.max(1, i);
  const a = L.path[i - 1], b = L.path[i], t = clamp((ahead - a.s) / (b.s - a.s), 0, 1), u = a.u + (b.u - a.u) * t * t * (3 - 2 * t);
  const e = u - p.u - p.vu * .12, x = clamp(e * .7, -1, 1);
  return { x, brake: Math.abs(e) > 1.1 && Math.abs(x) > .6 && !p.air, tuck: false, jump: false, item: p.items > 1 && p.turbo === 0 && Math.abs(e) < .8 };
}
