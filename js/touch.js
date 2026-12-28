// 휴대폰 조작 세 가지: 끌기(기본), 단추, 돌리기(휴대폰을 운전대처럼). 아래는 끌기이고, 단추와 돌리기는 맨 끝에 있다.
// 끌기: 한 손가락(보통 오른손)으로 끈 만큼 기울고, 떼면 기울이지 않는다. 왼손은 번개 단추를 누르고, 화면을 톡 쳐서 뛰고, 눌러서 미끄러진다.
// 엄지는 옆으로 민다고 여겨도 호를 그리며 비스듬히 간다. 그래서 가로 거리가 아니라 비스듬히 간 길이로 재고, 위로 밀기는 거의 똑바로 설 때만 뛰기로 본다. 높이 떴을 때 옆으로 세게 밀면 한 바퀴 돈다.
import { bend } from "./track.js";
const TAU = Math.PI * 2, cl = (x, m = 1) => Math.max(-m, Math.min(m, x));
const FLICK = 250, HOLD = 180, DEAD = .12;   // 밀기를 재는 시간, 두 번째 손가락을 누르기로 보는 시간(ms), 떨림으로 보고 넘기는 폭
export const pad = (on = false) => ({ on, fingers: new Map(), hop: false, spins: 0, dir: 0, rail: null });
/** side: 화면의 짧은 변. 거리는 모두 여기에 비례하므로 휴대폰과 태블릿, 세로와 가로의 감도가 같다 */
export function down(h, id, x, y, t, side) { h.on = true; h.fingers.set(id, { x, y, x0: x, y0: y, t0: t, l: 0, al: 0, wl: 0, wx: x, wy: y, wt: t, side, far: 0, used: false }); }
/** 지금 떠 있는 높이에서 한 바퀴를 더 돌 시간이 있나 */
const room = (h, p) => p.air && 8.5 * ((p.vh + Math.sqrt(p.vh * p.vh + 40 * p.h)) / 20 - Math.max(0, .22 - p.airT)) - .2 > TAU * (h.spins + 1) - Math.abs(p.spun) * (h.spins ? 1 : 0) - .6;
const pressed = (h, t) => h.fingers.size > 1 && [...h.fingers.values()].every((q) => t - q.t0 > HOLD);
/** 기준점(al)에서 끈 만큼(l) -1..1. 기준점은 손가락을 따라오므로 되돌리면 바로 듣는다 */
const lean = (q) => cl((q.l - q.al) / (q.side * .12));
export function move(h, id, x, y, t, p) {
  const q = h.fingers.get(id); if (!q) return; const dx = x - q.x, dy = y - q.y; q.x = x; q.y = y; q.l += Math.sign(dx) * Math.min(Math.hypot(dx, dy), Math.abs(dx) * 1.5);   // 비스듬히 가도 간 길이만큼(48도까지)
  q.far = Math.max(q.far, Math.hypot(x - q.x0, y - q.y0));
  if (Math.abs(q.l - q.al) > q.side * .12) q.al = q.l - Math.sign(q.l - q.al) * q.side * .12;
  if (y > q.wy || t - q.wt > FLICK) { q.wx = x - dx; q.wl = q.l; q.wy = y; q.wt = t; }
  const gx = x - q.wx, up = q.wy - y, again = () => { q.used = true; q.wx = x; q.wl = q.l; q.wy = y; q.wt = t; };
  if (pressed(h, t)) return;
  if (up > q.side * .12 && up > Math.abs(gx) * 2) { again(); h.hop = true; }
  else if (Math.abs(q.l - q.wl) > q.side * .16 && room(h, p)) { again(); h.dir = h.spins ? h.dir : Math.sign(gx); h.spins++; }
}
export function up(h, id, t) {
  const q = h.fingers.get(id); if (!q) return; h.fingers.delete(id);
  if (!q.used && t - q.t0 < HOLD && q.far < q.side * .04) h.hop = true;
}
/** 느릴 때는 순하게: 끝까지 끌었을 때 꺾이는 각(옆 빠르기 ÷ 앞 빠르기)이 .32를 넘지 않게 한다. 38m/s부터는 줄이지 않는다 */
export const gentle = (v) => Math.max(.35, Math.min(1, .32 * v / (8.5 + v * .1)));
/** 끌지 않고 미끄러질 때 도는 쪽: 굽은 쪽, 곧은 길이면 가운데 쪽 */
const inside = (p) => { const b = bend(p.s); return (Math.abs(b) > .002 ? Math.sign(b) : p.u > 0 ? -1 : 1) * .7; };
/** 지금 손짓 → 조작. 곧게 대고 있으면 몸을 낮춰 빨라지고, 손을 떼면 느긋하게 간다 */
export function read(h, p, t) {
  const jump = h.hop, fs = [...h.fingers.values()]; h.hop = false;
  if (h.spins) { if (p.air) return { x: TAU * h.spins - Math.abs(p.spun) > .62 ? h.dir : 0, brake: false, tuck: false, jump: false }; h.spins = 0; for (const q of fs) q.al = q.l; }
  if (pressed(h, t) && !p.air && !p.rail) { const d = fs.map(lean).reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a); return { x: Math.abs(d) > .3 ? d : inside(p), brake: true, tuck: false, jump }; }   // 끌지 않으면 굽은 쪽으로 돈다
  if (p.rail && h.rail !== p.rail) for (const q of fs) q.al = q.l; h.rail = p.rail;   // 턱에 올라서면 그때 손가락 자리가 새 기준. 거기서 옆으로 끌면 내려온다
  const d = fs.length ? lean(fs[0]) : 0, x = Math.abs(d) < DEAD ? 0 : (d - Math.sign(d) * DEAD) / (1 - DEAD);
  return { x: p.rail ? x : x * gentle(p.v), brake: false, tuck: fs.length > 0 && Math.abs(x) < .25, jump };
}
/** 단추와 돌리기: 기울이려는 정도 x(-1..1)와 누른 단추 → 조작 */
export function press(x, brake, tuck, p) { const slide = brake && !p.air && !p.rail; return { x: slide ? (Math.abs(x) > .3 ? x : inside(p)) : p.rail ? x : x * gentle(p.v), brake: slide, tuck: tuck && !slide }; }
/** 화면이 수평에서 오른쪽으로 돌아간 각(도). 중력으로 재므로 눕혀 들든 세워 들든 같다. angle: 화면이 돌아간 각(가로 90, 270) */
export function roll(beta, gamma, angle) {
  const r = Math.PI / 180, b = beta * r, g = gamma * r, a = angle * r;   // 기기에서 본 아래쪽 = (cos b sin g, -sin b)
  return Math.asin(cl(Math.cos(b) * Math.sin(g) * Math.cos(a) + Math.sin(b) * Math.sin(a))) / r;
}
/** 돌린 각 → -1..1. 3도까지는 손 떨림, 25도면 끝까지 */
export const wheel = (deg) => Math.sign(deg) * cl(Math.max(0, Math.abs(deg) - 3) / 22);
