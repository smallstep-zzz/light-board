// 화면 해상도 고르기: 꾸준히 느린 기기에서만 낮춘다. 새 장면을 처음 그릴 때의 멈칫은 느린 것으로 세지 않는다
const SPAN = 1.6, SLOW = .0195, STEP = .82, LEAST = .8;
/** full: 가장 고운 배율. step(dt)는 배율이 바뀔 때만 새 배율을 돌려준다 */
export function buildPace(full) {
  let scale = full, dts = [], sum = 0, first = 0, before = 0, miss = 0, settled = false;
  return {
    /** 새 스테이지는 다시 고운 화면에서 시작한다 */
    reset() { scale = full; dts = []; sum = first = before = miss = 0; settled = false; return scale; },
    step(dt) {
      if (settled || dt > .2) return 0; dts.push(dt); sum += dt; if (sum < SPAN) return 0;
      const calm = dts.sort((a, b) => a - b).slice(0, Math.ceil(dts.length * .85)), avg = calm.reduce((a, b) => a + b) / calm.length, more = scale * STEP > LEAST; dts = []; sum = 0;
      if (avg <= SLOW) { before = miss = 0; return 0; }
      if (before) miss = avg > before * .95 ? miss + 1 : 0;
      if (first && (miss > 1 || !more) && avg > first * .85) { settled = true; return scale = full; }   // 줄여도 빨라지지 않으면 화면 주사율이나 창 상태 탓이므로 되돌리고 더 건드리지 않는다
      if (!more) return 0;
      first ||= avg; before = avg; return scale *= STEP;
    },
  };
}
