// 손가락 조작. 한 손가락으로 끌면 보드가 움직인 만큼 따라오고, 손을 떼면 그 자리를 지킨다(굽은 길도 스스로 버틴다).
// 톡 치거나 위로 빠르게 밀면 뛴다. 두 손가락을 누르고 있으면 미끄러지고, 끄는 쪽으로 돈다. 높이 떴을 때 옆으로 세게 밀면 한 바퀴 돈다.
import { HALF, bend, stretch } from "./track.js";
const EDGE = HALF * .96, TAU = Math.PI * 2, cl = (x, m = 1) => Math.max(-m, Math.min(m, x));
const FLICK = 250, HOLD = 180, LEAD = 1.6;   // 밀기를 재는 시간, 두 번째 손가락을 누르기로 보는 시간(ms), 손가락이 보드보다 앞설 수 있는 거리(m). 앞선 만큼만 남으니 되돌리면 바로 듣는다
export const pad = (u = null) => ({ aim: u, fingers: new Map(), hop: false, spins: 0, dir: 0, slid: false, rail: null });
/** side: 화면의 짧은 변. 거리는 모두 여기에 비례하므로 휴대폰과 태블릿, 세로와 가로의 감도가 같다 */
export function down(h, id, x, y, t, side, p) { h.aim ??= p.u; h.fingers.set(id, { x, y, x0: x, y0: y, t0: t, wx: x, wy: y, wt: t, ax: x, side, far: 0, used: false }); }
/** 빠를수록 손가락을 순하게 듣는다. 피하는 힘은 줄이지 않는다 */
export const calm = (v) => 1 - .5 * Math.max(0, Math.min(1, (v - 30) / 40));
/** 지금 떠 있는 높이에서 한 바퀴를 더 돌 시간이 있나 */
const room = (h, p) => p.air && 8.5 * ((p.vh + Math.sqrt(p.vh * p.vh + 40 * p.h)) / 20 - Math.max(0, .22 - p.airT)) - .2 > TAU * (h.spins + 1) - Math.abs(p.spin) * (h.spins ? 1 : 0) - .6;
const pressed = (h, t) => h.fingers.size > 1 && [...h.fingers.values()].every((q) => t - q.t0 > HOLD);
const leash = (h, p) => { h.aim = cl(p.u + cl(h.aim - p.u, LEAD), EDGE); };
export function move(h, id, x, y, t, p) {
  const q = h.fingers.get(id); if (!q) return; const dx = x - q.x; q.x = x; q.y = y; q.far = Math.max(q.far, Math.hypot(x - q.x0, y - q.y0));
  if (Math.abs(x - q.ax) > q.side * .12) q.ax = x - Math.sign(x - q.ax) * q.side * .12;
  if (y > q.wy || t - q.wt > FLICK) { q.wx = x - dx; q.wy = y; q.wt = t; }
  const gx = x - q.wx, up = q.wy - y, again = () => { q.used = true; q.wx = x; q.wy = y; q.wt = t; };
  if (pressed(h, t)) return;
  if (up > q.side * .12 && up > Math.abs(gx)) { again(); h.hop = true; return; }
  if (Math.abs(gx) > q.side * .16 && room(h, p)) { again(); h.dir = h.spins ? h.dir : Math.sign(gx); h.spins++; return; }
  h.aim += dx * 2 * HALF / (q.side * .55) * calm(p.v); leash(h, p);
}
export function up(h, id, t, p) {
  const q = h.fingers.get(id); if (!q) return; h.fingers.delete(id);
  if (!q.used && t - q.t0 < HOLD && q.far < q.side * .04) h.hop = true;
}
/** 지금 손짓 → 조작 */
export function read(h, p, t) {
  const jump = h.hop; h.hop = false;
  if (h.spins) { if (p.air) return { x: TAU * h.spins - Math.abs(p.spin) > .62 ? h.dir : 0, brake: false, tuck: false, jump: false }; h.spins = 0; h.aim = p.u; }
  if (pressed(h, t) && !p.air && !p.rail) { const d = [...h.fingers.values()].map((q) => cl((q.x - q.ax) / (q.side * .12))).reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a), b = bend(p.s); h.slid = true; return { x: Math.abs(d) > .3 ? d : (Math.abs(b) > .002 ? Math.sign(b) : p.u > 0 ? -1 : 1) * .7, brake: true, tuck: false, jump }; }   // 끌지 않으면 굽은 쪽으로 돈다
  if (h.slid) { h.slid = false; h.aim = p.u; }
  if (p.rail) { if (h.rail !== p.rail) { h.rail = p.rail; h.aim = p.rail.u; } const off = h.aim - p.rail.u; return { x: Math.abs(off) > 1.2 ? Math.sign(off) : 0, brake: false, tuck: true, jump }; }   // 턱 위에서는 가만히 있고, 옆으로 끌면 내려온다
  h.rail = null; if (h.aim === null) return { x: 0, brake: false, tuck: true, jump }; leash(h, p);
  const w = stretch(p.s), hold = p.air ? 0 : cl(bend(p.s) / (w * w * w) * p.v * p.v * .16 / (8.5 + p.v * .1), .6), x = cl((h.aim - p.u - p.vu * .1) * 1.6 + hold * .8);   // hold: 굽은 길이 바깥으로 미는 만큼 미리 버틴다
  return { x, brake: false, tuck: Math.abs(x) < .25, jump };
}
