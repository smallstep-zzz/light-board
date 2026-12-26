// 손가락 조작. 끌면 끄는 쪽으로, 가만히 누르고 있으면 누른 쪽으로 기운다. 빠르게 위로 밀면 뛴다.
const REACH = 45, SLOP = 10, HOLD = 90, FLICK = 250, cl = (x) => Math.max(-1, Math.min(1, x));
export const press = (x, y, t, width) => ({ x, y, sx: x, sy: y, t, ty: t, side: x < width / 2 ? -1 : 1, drag: false, dir: 0 });
/** 위로 민 순간이면 true */
export function move(q, x, y, t) {
  if (Math.hypot(x - q.sx, y - q.sy) > SLOP) q.drag = true;
  if (Math.abs(x - q.x) > REACH) q.x = x - Math.sign(x - q.x) * REACH;   // 기준점이 따라오므로 방향을 바꾸면 바로 듣는다
  q.dir = cl((x - q.x) / REACH);
  if (y > q.y || t - q.ty > FLICK) { q.y = y; q.ty = t; }
  if (q.y - y > 46) { q.y = y; q.ty = t; return true; }
  return false;
}
export function steer(fingers, t) {
  const drag = fingers.filter((q) => q.drag); if (drag.length) return drag.reduce((a, q) => (Math.abs(q.dir) > Math.abs(a) ? q.dir : a), 0);
  const q = fingers.at(-1); return q && t - q.t > HOLD ? q.side : 0;
}
