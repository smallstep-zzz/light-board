// 한 판을 게임과 서버가 똑같이 돌리는 곳. 게임은 조작 기록만 보내고, 서버는 replay로 시간을 직접 잰다.
// 이 파일이나 balance.js, track.js, play.js, acts.js의 바람을 고치면 RULES를 올리고 서버도 다시 올린다.
import { HALF, KIND, actAt, along, bend, bendy, broad, doors, edge, layout, route, sin, span, stretch, tricks, ACT } from "./track.js";
import { drift, start, step } from "./play.js";
import { STAGES } from "./acts.js";
export const RULES = 13;
const FRAME = 4, MAXT = 600;

/** hard: 어려움(바깥으로 밀림, 다이아몬드), 아니면 쉬움(길을 따라감, 동그란 빛) */
export function course(seed, stage, hard = false) {
  span(hard ? STAGES[stage].act : undefined);   /* act: 어려움은 빨라서 막이 짧게 보인다. 그만큼 길게 한다 */ bendy(STAGES[stage].course ?? STAGES[stage].bendy); const acts = STAGES[stage].acts, L = layout(seed, acts.length - (STAGES[stage].trim || 0)); L.from = STAGES[stage].from || 0;
  if (L.from) { L.things = L.things.filter((o) => o.s > L.from + 70); }
  // 급커브가 있는 스테이지: 바깥으로 세게 밀리므로 크게 돌거나 미끄러져야 한다. 도는 동안에는 장애물을 두지 않는다
  if (STAGES[stage].pull) { L.pull = STAGES[stage].pull; L.things = L.things.filter((o) => Math.abs(bend(o.s)) / stretch(o.s) ** 3 < .006); }
  // 문 앞뒤를 비우고(clear), 막마다 장애물 줄을 솎는다(few: n줄에 하나, 한 줄에 하나만). 점프대는 남긴다
  const { clear, few, cuts } = STAGES[stage], seen = new Set(); if (clear) L.things = L.things.filter((o) => clear.every((c) => Math.abs(o.s - c) > 24) && !cuts?.some((c) => o.s >= c && o.s < c + 36));
  if (few) L.things = L.things.filter((o) => { const n = few[actAt(o.s)], i = L.path.findIndex((q) => Math.abs(q.s - o.s) < 4); return !n || o.kind === "ramp" || (i % n === 0 && !seen.has(i) && !!seen.add(i)); });
  // 못 타는 사람도 풍경을 즐기게 장애물을 절반으로: 한 줄 걸러 줄째로 비워 숨 돌릴 자리를 만든다. 점프대는 남긴다
  let row = -1, at = -99; L.things = L.things.filter((o) => { if (KIND[o.kind].len) return true; if (o.s - at > 8) { row++; at = o.s; } return row % 2 === 0; });
  // 장면은 점프대에서 내려앉는 순간에 바뀐다. scenes를 적지 않은 스테이지는 막이 바뀌는 자리마다
  doors(L, seed, STAGES[stage].scenes || acts.slice(1).map((_, i) => edge(i + 1)), STAGES[stage].mix);
  const sharp = (s) => !!L.pull && Math.abs(bend(s)) / stretch(s) ** 3 >= .006, door = (s) => { const l = s - edge(actAt(s)); return l < 30 || l > ACT - 25; };
  tricks(L, seed, STAGES[stage].mix, (s) => s > L.len - 80 || sharp(s) || sharp(s + 25) || sharp(s + 50) || door(s) || !!clear?.some((c) => Math.abs(s - c) < 30));
  L.hard = hard; route(L, seed, hard, STAGES[stage].mix, (s) => (hard ? 1 - Math.abs(drift({ s, v: 40 })) / 12.5 : 1));
  // 좁은 골목에서는 선도 함께 모이고, 길을 막는 것은 두지 않는다
  if (broad(2550) < HALF) { const old = L.path, thin = (s) => broad(s) < HALF; L.path = old.map((q) => ({ ...q, u: q.u * broad(q.s) / HALF })); for (const q of [...L.orbs, ...L.items]) if (thin(q.s) || thin(q.s - 60)) q.u = along(L.path, q.s); L.things = L.things.filter((o) => !thin(o.s) || o.kind === "ramp" || o.kind === "kick" || o.kind === "long"); for (const o of L.things) if (thin(o.s)) o.u = along(L.path, o.s); for (const q of L.rails) if (thin(q.s + q.len / 2)) q.u = along(L.path, q.s + q.len / 2); for (const q of L.spots) if (thin(q.s)) q.u += along(L.path, q.s) - along(old, q.s); }
  L.walls = STAGES[stage].walls;
  L.wind = (s, t) => { const i = Math.min(acts.length - 1, actAt(s)), l = s - edge(i); return (acts[i].wind || 0) * Math.min(1, l / 60, Math.max(0, ACT - l) / 50) * (sin(t * .75) * .75 + sin(t * 1.9) * .25); };
  return L;
}
/** 출발점에 선다. from이 있는 스테이지는 그만큼 내려온 자리에서 시작한다 */
export const begin = (L) => Object.assign(start(), { s: L.from, follow: !L.hard });
/** 화면 한 장만큼 나아간다. 그동안 일어난 일은 모두 p.ev에 */
export function advance(p, L, input, dt) {
  const evs = [], n = Math.max(1, Math.ceil(dt * 90)), rest = { ...input, jump: false, item: false };
  for (let i = 0; i < n; i++) { step(p, L, i ? rest : input, dt / n); evs.push(...p.ev); }
  p.ev = evs;
}
const read = (a, b, c, d) => [{ x: (c - 127) / 127, brake: !!(d & 1), tuck: !!(d & 2), jump: !!(d & 4), item: !!(d & 8) }, (a * 256 + b) / 1e6];
/** 조작을 네 바이트로 적고, 적힌 그대로의 조작을 돌려준다. 게임도 이 값으로 달려야 서버와 같다 */
export function pack(log, i, dt) {
  const us = Math.round(dt * 1e6), b = [us >> 8, us & 255, Math.round(i.x * 127) + 127, (i.brake ? 1 : 0) | (i.tuck ? 2 : 0) | (i.jump ? 4 : 0) | (i.item ? 8 : 0)];
  log.push(...b); return read(...b)[0];
}
/** 조작 기록(Uint8Array) → { sec, score }: 끝까지 내려온 시간(초)과 점수. 이상한 기록이면 null */
export function replay(seed, stage, hard, log) {
  if (!STAGES[stage] || log.length % FRAME) return null;
  const L = course(seed, stage, hard), p = begin(L);
  for (let i = 0; i < log.length; i += FRAME) {
    const [input, dt] = read(log[i], log[i + 1], log[i + 2], log[i + 3]);
    if (dt < .001 || dt > .05 || log[i + 2] > 254 || p.t > MAXT) return null;
    advance(p, L, input, dt); if (p.done) return { sec: p.end, score: p.points };
  }
  return null;
}
