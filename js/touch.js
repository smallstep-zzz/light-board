// 손가락 조작. 모바일 러너처럼 한 엄지로 다 한다.
// 옆으로 밀면 옆 칸으로, 누른 채 끌면 손가락을 따라. 손을 떼도 그 자리를 지킨다(굽은 길도 스스로 돈다).
// 톡 치거나 위로 밀면 뛴다. 아래로 밀고 버티면(또는 두 손가락) 미끄러지고, 떼면 튀어 나간다. 높이 떴을 때 옆으로 밀면 한 바퀴 돈다.
import { HALF, LANES, bend } from "./track.js";
const EDGE = HALF * .96, TAU = Math.PI * 2, cl = (x, m = 1) => Math.max(-m, Math.min(m, x));
const FLICK = 220, WINDOW = 260, HOLD = 180;   // 밀기로 보는 시간, 손짓을 재는 창, 두 번째 손가락을 누르기로 보는 시간(ms)
export const pad = (u = null) => ({ aim: u, fingers: new Map(), hop: false, spins: 0, dir: 0, slid: false });
/** side: 화면의 짧은 변. 거리는 모두 여기에 비례하므로 휴대폰과 태블릿, 세로와 가로의 감도가 같다 */
export function down(h, id, x, y, t, side, p) { h.aim ??= p.u; h.fingers.set(id, { x, y, x0: x, y0: y, t0: t, wx: x, wy: y, wt: t, ax: x, base: h.aim, from: h.aim, side, far: 0, used: false, slide: false }); }
/** 지금 떠 있는 높이에서 한 바퀴를 더 돌 시간이 있나 */
const room = (h, p) => p.air && 8.5 * ((p.vh + Math.sqrt(p.vh * p.vh + 40 * p.h)) / 20 - Math.max(0, .22 - p.airT)) - .2 > TAU * (h.spins + 1) - Math.abs(p.spin) * (h.spins ? 1 : 0) - .6;
export function move(h, id, x, y, t, p) {
  const q = h.fingers.get(id); if (!q) return; const dx = x - q.x; q.x = x; q.y = y; q.far = Math.max(q.far, Math.hypot(x - q.x0, y - q.y0));
  if (Math.abs(x - q.ax) > q.side * .12) q.ax = x - Math.sign(x - q.ax) * q.side * .12;
  if (q.slide) return;
  if (t - q.wt > WINDOW) { q.wx = x - dx; q.wy = y; q.wt = t; q.from = h.aim; }
  const gx = x - q.wx, gy = y - q.wy, again = () => { h.aim = q.from; q.used = true; q.wx = x; q.wy = y; q.wt = t; q.base = h.aim; q.x0 = x; q.t0 = t; };
  if (Math.abs(gy) > q.side * .075 && Math.abs(gy) > Math.abs(gx) * 1.3) { again(); if (gy < 0) h.hop = true; else { q.slide = true; q.ax = x; } return; }
  if (Math.abs(gx) > q.side * .08 && Math.abs(gx) > Math.abs(gy) && room(h, p)) { again(); h.dir = h.spins ? h.dir : Math.sign(gx); h.spins++; return; }
  if (h.fingers.size > 1 && t - q.t0 > HOLD) return;
  // 막 밀기 시작한 동안에는 한 칸까지만. 길게 끌면 손가락을 끝까지 따라간다
  const k = 2 * HALF / (q.side * .55), quick = t - q.t0 < FLICK; let to = q.base + (x - q.x0) * k; if (!quick && Math.abs(to) > EDGE) { q.x0 += (to - cl(to, EDGE)) / k; to = cl(to, EDGE); }   // 길 끝을 넘겨 끌었어도 되돌리면 바로 듣는다
  h.aim = cl(quick ? q.base + cl(to - q.base, 3.2) : to, EDGE);
}
export function up(h, id, t, p) {
  const q = h.fingers.get(id); if (!q) return; h.fingers.delete(id); if (q.slide) { h.aim = cl(p.u + p.vu * .12, EDGE); return; }
  const dx = q.x - q.x0, quick = t - q.t0 < FLICK; if (quick && !q.used && q.far < q.side * .04) { h.aim = q.base; h.hop = true; return; }
  if (quick && Math.abs(dx) > q.side * .04) { const d = Math.sign(dx), next = LANES.filter((l) => (l - q.base) * d > 1); h.aim = next.length ? next[d > 0 ? 0 : next.length - 1] : LANES[d > 0 ? 3 : 0]; }
}
/** 지금 손짓 → 조작 */
export function read(h, p, t) {
  const jump = h.hop, fs = [...h.fingers.values()], q = fs.find((f) => f.slide) || (fs.length > 1 && fs.every((f) => t - f.t0 > HOLD) ? fs[fs.length - 1] : null); h.hop = false;
  if (h.spins) { if (p.air) { const turn = TAU * h.spins - Math.abs(p.spin); return { x: turn > .62 ? h.dir : 0, brake: false, tuck: false, jump: false }; } h.spins = 0; h.aim = cl(p.u, EDGE); }
  if (q && !p.air && !p.rail) { const d = cl((q.x - q.ax) / (q.side * .12)), b = bend(p.s); h.slid = true; return { x: Math.abs(d) > .3 ? d : (Math.abs(b) > .002 ? Math.sign(b) : p.u > 0 ? -1 : 1) * .7, brake: true, tuck: false, jump }; }   // 끌지 않으면 굽은 쪽으로 돈다
  if (h.slid) { h.slid = false; h.aim = cl(p.u, EDGE); }
  if (p.rail) { const off = h.aim - p.rail.u; if (h.rail !== p.rail) { h.rail = p.rail; h.aim = p.rail.u; return { x: 0, brake: false, tuck: true, jump }; } return { x: Math.abs(off) > 2 ? Math.sign(off) : 0, brake: false, tuck: true, jump }; }   // 턱 위에서는 가만히 있고, 옆으로 밀면 내려온다
  h.rail = null; const x = h.aim === null ? 0 : cl((h.aim - p.u - p.vu * .13) * 1.6); return { x, brake: false, tuck: Math.abs(x) < .25, jump };
}
