// 한 판을 게임과 서버가 똑같이 돌리는 곳. 게임은 조작 기록만 보내고, 서버는 replay로 시간을 직접 잰다.
// 이 파일이나 track.js, play.js, acts.js의 바람을 고치면 RULES를 올리고 서버도 다시 올린다.
import { ACT, layout, sin } from "./track.js";
import { start, step } from "./play.js";
import { STAGES } from "./acts.js";
export const RULES = 1;
const FRAME = 4, MAXT = 600;

export function course(seed, stage) {
  const acts = STAGES[stage].acts, L = layout(seed, acts.length);
  L.wind = (s, t) => { const i = Math.min(acts.length - 1, Math.floor(s / ACT)), l = s - i * ACT; return (acts[i].wind || 0) * Math.min(1, l / 60, Math.max(0, ACT - l) / 50) * (sin(t * .75) * .75 + sin(t * 1.9) * .25); };
  return L;
}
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
/** 조작 기록(Uint8Array) → 끝까지 내려온 시간(초). 이상한 기록이면 null */
export function replay(seed, stage, log) {
  if (!STAGES[stage] || log.length % FRAME) return null;
  const L = course(seed, stage), p = start();
  for (let i = 0; i < log.length; i += FRAME) {
    const [input, dt] = read(log[i], log[i + 1], log[i + 2], log[i + 3]);
    if (dt < .001 || dt > .05 || log[i + 2] > 254 || p.t > MAXT) return null;
    advance(p, L, input, dt); if (p.done) return p.end;
  }
  return null;
}
