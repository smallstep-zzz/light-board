// 길의 모양과 배치. 화면을 모른다. s = 내려온 거리(m), u = 길 가운데에서 옆으로(m), 진행 방향은 -Z.
// Math.sin과 exp는 브라우저마다 끝자리가 다르다. 서버가 주행을 똑같이 다시 돌려 순위를 매기므로, 덧셈과 곱셈만으로 구한다.
const TAU = Math.PI * 2;
export function sin(x) { x -= Math.round(x / TAU) * TAU; const q = -x * x; let r = 1; for (let n = 18; n > 1; n -= 2) r = 1 + r * q / (n * (n + 1)); return x * r; }
export const cos = (x) => sin(x + Math.PI / 2);
export const ACT = 480, HALF = 6.6;
const X = [[30, .009, 0], [12, .021, 1.3], [3.5, .045, .4]], Y = [[3.2, .019, .5], [1.1, .051, 0]], DROP = .17;
const sum = (T, s, d) => T.reduce((a, [k, f, p]) => a + (d === 0 ? k * sin(s * f + p) : d === 1 ? k * f * cos(s * f + p) : -k * f * f * sin(s * f + p)), 0);
export const roadX = (s) => sum(X, s, 0), roadY = (s) => sum(Y, s, 0) - DROP * s;
export const slopeX = (s) => sum(X, s, 1), slopeY = (s) => sum(Y, s, 1) - DROP, bend = (s) => sum(X, s, 2);
/** 길 좌표 → 세계 좌표 */
export function at(s, u, h = 0) { const k = slopeX(s), l = Math.hypot(1, k); return [roadX(s) + u / l, roadY(s) + h, -s + (u * k) / l]; }
// 셰이더도 같은 표에서 길을 만든다. 둘이 어긋날 수 없다.
const g = (T, d) => T.map(([k, f, p]) => (d ? `${(k * f).toFixed(6)}*cos(s*${f.toFixed(4)}+${p.toFixed(2)})` : `${k.toFixed(3)}*sin(s*${f.toFixed(4)}+${p.toFixed(2)})`)).join("+");
export const trackGLSL = `
float roadX(float s){return ${g(X, 0)};} float slopeX(float s){return ${g(X, 1)};}
float roadY(float s){return ${g(Y, 0)}-${DROP}*s;} float slopeY(float s){return ${g(Y, 1)}-${DROP};}`;

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const LANES = [-4.8, -1.6, 1.6, 4.8];
export const KIND = { barrier: { w: 2.6, h: .8 }, drum: { w: 1.7, h: 1.7 }, ramp: { w: 3.6, len: 2.6 } };
/** 한 판의 배치. 줄마다 지나갈 칸을 먼저 정하고, 빛알은 그 칸들을 잇는다 — 빛알이 곧 길잡이다. */
export function layout(seed, acts = 9) {
  const LENGTH = ACT * acts;
  const r = rng(seed), things = [], orbs = [], path = [{ s: 0, u: 0 }];
  let lane = r() < .5 ? 1 : 2, s = 110;
  while (s < LENGTH - 90) {
    const into = s % ACT, p = s / LENGTH;
    if (into < 45 || into > ACT - 35) { s += 20; continue; }          // 문 앞뒤는 비워 둔다
    const prev = path[path.length - 1];
    lane = Math.max(0, Math.min(3, lane + (r() < .28 ? 0 : r() < .5 ? -1 : 1)));
    const ramp = r() < .24, u = LANES[lane];
    path.push({ s, u });
    if (ramp) things.push({ s, u, kind: "ramp" });
    const others = [0, 1, 2, 3].filter((l) => l !== lane && (!ramp || Math.abs(l - lane) > 1));
    for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
    for (const l of others.slice(0, r() < .25 + p * .6 ? 2 : 1)) things.push({ s: s + (r() - .5) * 3, u: LANES[l], kind: r() < .62 ? "barrier" : "drum" });
    const n = Math.floor((s - prev.s) / 5);
    if (r() < .8) for (let i = 2; i < n; i++) { const t = i / n, k = t * t * (3 - 2 * t); orbs.push({ s: prev.s + (s - prev.s) * t, u: prev.u + (u - prev.u) * k, h: .7 }); }
    if (ramp) for (let i = 0; i < 6; i++) orbs.push({ s: s + 7 + i * 4.2, u, h: 1.9 + sin(((i + .8) / 6.5) * Math.PI) * 1.9 });
    s += 50 - p * 12 + r() * 8 + (ramp ? 16 : 0);
  }
  path.push({ s: LENGTH + 200, u: 0 });
  things.sort((a, b) => a.s - b.s); orbs.sort((a, b) => a.s - b.s);
  // 번개: 빛알 길에서 먼 칸에 둔다. 빛을 따라갈지 번개를 집을지 고르게 한다
  const items = [], r2 = rng(seed + 99); let from = 60;
  for (let i = 1; i < path.length - 1; i++) {
    const a = path[i - 1], b = path[i], m = (a.s + b.s) / 2, u = (a.u + b.u) / 2; if (b.s - a.s < 34 || m < from) continue;
    const far = LANES.filter((l) => Math.abs(l - u) > 2.5 && !things.some((o) => Math.abs(o.s - m) < 12 && Math.abs(o.u - l) < 2.6)); if (!far.length) continue;
    items.push({ s: m, u: far[Math.floor(r2() * far.length)], h: .9 }); from = m + 170 + r2() * 120;
  }
  return { things, orbs, items, path, len: LENGTH };
}
