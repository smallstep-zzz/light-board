// 복사한 티가 나지 않게 늘어놓는 법. 까닭은 design.md의 "복사해 놓을 때의 규칙"
import { rng } from "./track.js";

/** 길을 따라 집을 한 채씩 이어 놓는다. 폭만큼 나아가므로 간격이 고르지 않고, 최근 세 채와 같은 집은 놓지 않는다.
 *  widths 종류마다의 폭, gap 골목이 날 확률, alley 골목의 폭(m), back 길에서 물러나는 정도(m), turn 비틀린 정도, leave 비워 둘 자리들 [[처음, 끝]]
 *  13m 칸마다 그 칸에 놓을 집들을 돌려준다: { v 종류, s 자리, u 물러난 거리, a 비틀림, z 크기 } */
export function row(k, widths, from, to, { gap = .15, alley = [1.2, 4], back = 1, turn = .03, leave = [] } = {}) {
  const r = rng(k * 977 + 13), out = new Map(), last = [];
  for (let s = from; s < to;) { const hole = leave.find(([a, b]) => s >= a && s < b); if (hole) { s = hole[1]; continue; }
    let v; do v = Math.floor(r() * widths.length); while (last.includes(v));
    const z = .92 + r() * .18, w = widths[v] * z, at = s + w / 2, b = Math.floor(at / 13), hit = leave.find(([a, e]) => s < e && s + w > a); if (hit) { s = hit[1]; continue; }
    last.push(v); if (last.length > Math.min(3, widths.length - 1)) last.shift(); (out.get(b) ?? out.set(b, []).get(b)).push({ v, s: at, u: r() * back, a: (r() - .5) * 2 * turn, z: [r() < .5 ? -z : z, .93 + r() * .16, 1] });
    s += w + (r() < gap ? alley[0] + r() * (alley[1] - alley[0]) : .05); }
  return (i) => out.get(i) ?? [];
}
