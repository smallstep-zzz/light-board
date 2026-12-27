// 손가락 조작. 한 손가락: 옆으로 움직인 만큼 보드가 따라오고, 멈추면 그 자리를 지킨다. 어디를 짚었는지는 상관없다.
// 두 손가락: 미끄러지기. 끄는 쪽으로 돈다. 빠르게 위로 밀면 뛴다.
import { HALF } from "./track.js";
const REACH = 45, FLICK = 250, EDGE = HALF * .96, cl = (x, m = 1) => Math.max(-m, Math.min(m, x));
export const press = (x, y, t, u) => ({ x, y, ty: t, ax: x, u });
/** 화면 너비의 절반쯤 움직이면 길 끝에서 끝까지 간다. 위로 민 순간이면 true */
export function move(q, x, y, t, width) {
  q.u = cl(q.u + (x - q.x) * 2 * HALF / (Math.min(width, 520) * .55), EDGE); q.x = x;
  if (Math.abs(x - q.ax) > REACH) q.ax = x - Math.sign(x - q.ax) * REACH;
  if (y > q.y || t - q.ty > FLICK) { q.y = y; q.ty = t; }
  if (q.y - y > 46) { q.y = y; q.ty = t; return true; }
  return false;
}
export function steer(fingers, p) {
  if (!fingers.length) return 0;
  if (fingers.length === 1) return cl((fingers[0].u - p.u - p.vu * .1) * 1.3);
  return fingers.reduce((a, q) => { q.u = p.u; const d = cl((q.x - q.ax) / REACH); return Math.abs(d) > Math.abs(a) ? d : a; }, 0);
}
