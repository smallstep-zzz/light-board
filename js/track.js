// 길의 모양과 배치. 화면을 모른다. s = 내려온 거리(m), u = 길 가운데에서 옆으로(m), 진행 방향은 -Z.
// Math.sin과 exp는 브라우저마다 끝자리가 다르다. 서버가 주행을 똑같이 다시 돌려 순위를 매기므로, 덧셈과 곱셈만으로 구한다.
const TAU = Math.PI * 2;
export function sin(x) { x -= Math.round(x / TAU) * TAU; const q = -x * x; let r = 1; for (let n = 18; n > 1; n -= 2) r = 1 + r * q / (n * (n + 1)); return x * r; }
export const cos = (x) => sin(x + Math.PI / 2);
export const ACT = 480, HALF = 6.6;
const X = [[30, .009, 0], [12, .021, 1.3], [3.5, .045, .4]], Y = [[3.2, .019, .5], [1.1, .051, 0]], DROP = .17;
const sum = (T, s, d) => T.reduce((a, [k, f, p]) => a + (d === 0 ? k * sin(s * f + p) : d === 1 ? k * f * cos(s * f + p) : -k * f * f * sin(s * f + p)), 0);
/** 큰 굽이: 켜진 스테이지에서만 막이 바뀌는 자리마다 길이 약 100도 꺾인다. TURNS는 꺾이는 쪽(+ 오른쪽)이고, 하늘 전환도 이 표를 쓴다.
 *  [어디서부터, 몇 m 동안, 기울기를 얼마나 바꾸나]를 이어 붙인다. course()가 스테이지에 맞춰 켜고 끈다 */
export const TURNS = [1, -1, -1, 1, -1], BEND = 150; let big = 0;
/** 0 큰 굽이 없음, 1 별 그리는 거리, 2 소나기 언덕, 3 거울 사막(옆으로는 완만하고 높낮이가 없다) */
export const bendy = (n) => { big = +n || 0; };
/** 막 i가 시작하는 자리 */
export const edge = (i) => i * ACT, actAt = (s) => Math.floor(s / ACT);
/** 지나온 막(소수) */
export const dayAt = (s) => s / ACT;
/** 소나기 언덕의 이야기 시계. 하늘, 비, 토끼, 달의 때는 이 값으로 잰다. 공룡이 혼자 나올 때, 토끼와 맞설 때, 토끼가 웃을 때는 멈춰 기다린다 */
/** 소나기 언덕의 길을 볼거리의 때로 바꾼다. 붉은 별의 때(2~4)는 막 하나 안에서 두 배로 빨리 흐른다 */
export const stormDay = (s) => { const d = s / ACT; return d < 2 ? d : d < 3 ? 2 * d - 2 : d + 1; };
export const tale = (d) => (d < 4.10 ? d : d < 4.54 ? 4.10 : d < 4.785 ? d - .44 : d < 5.205 ? 4.345 : d < 5.615 ? d - .86 : d < 5.755 ? 4.755 : d - 1);
const STEEP = 1.2, WAVE = .4, KEYS = [[90, 0]]; TURNS.forEach((d, i) => { const s = edge(i + 1); KEYS.push([s - 25, -d * STEEP], [s + BEND, d * STEEP]); if (TURNS[i + 1] === -d) KEYS.push([s + 285, d * .25]); }); KEYS.push([edge(TURNS.length + 1) - 90, 0]);
// 소나기 언덕: [자리, 거기서의 기울기]. 값이 바뀌는 짧은 구간이 급커브다
const STORM = [[0, .55], [60, 1.05], [165, 1.05], [262, -1.25], [385, -1.25], [480, 1.2], [625, 1.2], [718, -1.2], [860, -1.2], [985, .8], [1190, .8], [1310, -.8], [1505, -.6], [1600, .7], [1650, .7], [1750, -.6], [2355, -.6], [2460, 1.2], [2510, 1.2], [2610, -1.1], [2705, -1.1], [2810, 0]];
const partsOf = (keys, k0 = 0) => [[-1000, 1, k0], ...keys.slice(1).map(([s, k], i) => [keys[i][0], s - keys[i][0], k - keys[i][1]])].filter((q) => q[2]);
const ALL = [[], partsOf(KEYS), partsOf(STORM, STORM[0][1]), []], MOST = Math.max(...ALL.map((q) => q.length));
/** 셰이더에 넘길 굽이 표. 길이가 다른 표는 닿지 않는 자리로 채운다 */
export const partsFor = (n) => Array.from({ length: MOST }, (_, i) => ALL[n][i] ?? [1e6, 1, 0]);
const part = (s, d) => { let r = 0; for (const [a, w, k] of ALL[big]) { const x = s - a, y = x <= 0 ? 0 : x >= w ? 1 : x / w; r += k * (d === 0 ? w * y * y * y * (1 - .5 * y) + (x > w ? x - w : 0) : d === 1 ? y * y * (3 - 2 * y) : 6 * y * (1 - y) / w); } return r; }, turn = (s, d) => (big && big !== 3 ? part(s, d) : 0);
export const turnX = (s) => turn(s, 0);
/** 길이 비스듬한 만큼 s 1m가 실제로는 몇 m인가. 큰 굽이가 없으면 1 */
export const stretch = (s) => { if (!big) return 1; const k = slopeX(s); return Math.sqrt(1 + k * k); };
const wave = (s, d) => (big ? WAVE * sum(X, s, d) : sum(X, s, d));
export const roadX = (s) => wave(s, 0) + turn(s, 0), roadY = (s) => (big === 3 ? 0 : sum(Y, s, 0) - DROP * s);
export const slopeX = (s) => wave(s, 1) + turn(s, 1), slopeY = (s) => (big === 3 ? 0 : sum(Y, s, 1) - DROP), bend = (s) => wave(s, 2) + turn(s, 2);
/** 늘 내려가는 기울기에서 얼마나 벗어났나. +면 완만해서 오르막처럼 보이는 곳, -면 가파른 곳(±.12) */
export const grade = (s) => (big === 3 ? 0 : sum(Y, s, 1));
/** 길 좌표 → 세계 좌표 */
export function at(s, u, h = 0) { const k = slopeX(s), l = Math.hypot(1, k); return [roadX(s) + u / l, roadY(s) + h, -s + (u * k) / l]; }
// 셰이더도 같은 표에서 길을 만든다. 둘이 어긋날 수 없다.
const g = (T, d) => T.map(([k, f, p]) => (d ? `${(k * f).toFixed(6)}*cos(s*${f.toFixed(4)}+${p.toFixed(2)})` : `${k.toFixed(3)}*sin(s*${f.toFixed(4)}+${p.toFixed(2)})`)).join("+");
export const trackGLSL = `
uniform float uTurn;uniform vec3 TP[${MOST}];
float roadX(float s){float r=${g(X, 0)};if(uTurn>.5)r*=${WAVE};if(uTurn>.5&&uTurn<2.5){for(int i=0;i<${MOST};i++){vec3 q=TP[i];float x=s-q.x,y=clamp(x/q.y,0.,1.);r+=q.z*(q.y*y*y*y*(1.-.5*y)+max(0.,x-q.y));}}return r;}
float slopeX(float s){float r=${g(X, 1)};if(uTurn>.5)r*=${WAVE};if(uTurn>.5&&uTurn<2.5){for(int i=0;i<${MOST};i++){vec3 q=TP[i];float y=clamp((s-q.x)/q.y,0.,1.);r+=q.z*y*y*(3.-2.*y);}}return r;}
float roadY(float s){if(uTurn>2.5)return 0.;return ${g(Y, 0)}-${DROP}*s;}
float slopeY(float s){if(uTurn>2.5)return 0.;return ${g(Y, 1)}-${DROP};}`;

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const FLY = 125;   // 점프대를 떠나 다시 번개를 먹을 만큼 내려올 때까지(m)
export const LANES = [-4.8, -1.6, 1.6, 4.8];
export const KIND = { barrier: { w: 2.6, h: .8 }, drum: { w: 1.7, h: 1.7 }, bump: { w: 2.6, h: .8 },
  // 점프대 셋: k 높이의 배, up 속도가 솟는 힘으로 바뀌는 비율과 그 끝값. 보통 / 가파른 것(높이) / 낮고 넓은 것(멀리, 빨라진다)
  ramp: { w: 3.6, len: 2.6, k: 1, up: [.27, 6, 11.5] }, kick: { w: 2.9, len: 2.6, k: 1.6, up: [.32, 8, 12.5] }, long: { w: 4.6, len: 2.6, k: .62, up: [.20, 5, 9], push: 1.1 } };
/** 한 판의 배치. 줄마다 지나갈 칸을 먼저 정하고, 빛알은 그 칸들을 잇는다 — 빛알이 곧 길잡이다. */
export function layout(seed, acts = 9) {
  const LENGTH = edge(acts);
  const r = rng(seed), things = [], orbs = [], path = [{ s: 0, u: 0 }];
  let lane = r() < .5 ? 1 : 2, s = 110, tilt = 0;   // tilt: 요즘 어느 쪽에 머물렀나. 머문 만큼 반대쪽으로 돌아온다
  while (s < LENGTH - 90) {
    const i = actAt(s), into = s - edge(i), p = s / LENGTH;
    if (into < 45 || into > ACT - 35) { s += 20; continue; }          // 문 앞뒤는 비워 둔다
    const prev = path[path.length - 1];
    const go = r() < .28 ? 0 : r() < .5 + Math.max(-.45, Math.min(.45, tilt * .06)) ? -1 : 1; lane += lane + go < 0 || lane + go > 3 ? -go : go; tilt = tilt * .85 + LANES[lane];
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
  // 점프대에서 날아가는 동안(FLY)에는 먹을 수 없으므로 그 뒤에 두지 않고, 점프대 앞의 빈 줄로 당긴다
  const items = [], r2 = rng(seed + 99); let from = 60, last = 0;
  const spot = (i) => { const a = path[i - 1], b = path[i], m = (a.s + b.s) / 2, u = (a.u + b.u) / 2; if (b.s - a.s < 34 || m < last + 60 || things.some((o) => o.kind === "ramp" && o.s < m && o.s > m - FLY)) return null; const far = LANES.filter((l) => Math.abs(l - u) > 2.5 && !things.some((o) => Math.abs(o.s - m) < 12 && Math.abs(o.u - l) < 2.6)); if (things.some((o) => o.kind === "ramp" && o.s === b.s)) far.sort((x, y) => Math.abs(x - b.u) - Math.abs(y - b.u)).splice(1);   // 먹고 나서 점프대도 탈 수 있게
    return far.length ? { m, far } : null; };
  for (let i = 1; i < path.length - 1; i++) {
    if ((path[i - 1].s + path[i].s) / 2 < from) continue; let q = null; for (let j = i; j > Math.max(0, i - 4) && !q; j--) q = spot(j); if (!q) continue;
    items.push({ s: q.m, u: q.far[Math.floor(r2() * q.far.length)], h: .9 }); last = q.m; from = q.m + 170 + r2() * 120;
  }
  return { things, orbs, items, path, len: LENGTH };
}

/** 스테이지마다 다른 달릴 거리를 길에 얹는다. 배치의 뼈대(지나갈 칸)는 그대로다.
 *  mix: ramps 나올 점프대들, bump 막대가 튕기는 굴림대로 바뀌는 비율, rail 난간, pad 가속 발판, slick 미끄러운 물 */
export function tricks(L, seed, mix, calmAt) {
  const r = rng(seed + 777), P = L.rows = L.path.slice(); L.rails = []; L.spots = [];
  for (const o of L.things) {
    if (o.kind === "barrier" && r() < mix.bump) o.kind = "bump";
    if (o.kind !== "ramp") continue; o.kind = mix.ramps[Math.floor(r() * mix.ramps.length)]; if (o.kind === "ramp") continue;
    const k = KIND[o.kind], v = 36, vh = Math.max(k.up[1], Math.min(k.up[2], v * k.up[0])); let n = 0;   // 빛알도 새 포물선을 따른다
    for (const q of L.orbs) if (q.h > 1 && q.u === o.u && q.s > o.s && q.s < o.s + 30) { q.s = o.s + 7 + n++ * 5.6; const t = (q.s - o.s - 2.6) / v; q.h = Math.max(.7, 1.17 * k.k + vh * t - 10 * t * t + .7); }
  }
  for (let i = 1; i < P.length - 2; i++) {
    const a = P[i], b = P[i + 1], m = (a.s + b.s) / 2, x = r(), y = r(), z = r(); if (a.s < L.from + 150 || calmAt(a.s) || calmAt(m) || calmAt(b.s) || b.s - a.s > 90) continue;
    if (L.things.some((o) => KIND[o.kind].len && Math.abs(o.s - a.s) < 4)) continue;   // 점프대에서 날아가는 동안은 비워 둔다
    const free = (s0, s1, u, w) => ![...L.things, ...L.items].some((o) => o.s > s0 && o.s < s1 && Math.abs(o.u - u) < w), s0 = a.s + (a.u === b.u ? 9 : 15), len = Math.floor((b.s - 7 - s0) / 2) * 2;
    if (x < mix.rail && len >= 14 && free(a.s + 4, b.s - 4, b.u, 1.7)) {
      L.rails.push({ s: s0, u: b.u, len }); L.path.push({ s: s0, u: b.u });
      for (const q of L.orbs) if (q.s > a.s && q.s < b.s && q.h < 1) { const t = Math.min(1, (q.s - a.s) / (s0 - a.s)); q.u = a.u + (b.u - a.u) * t * t * (3 - 2 * t); if (q.s > s0) q.h = 1.25; }
      continue;
    }
    if (y < mix.pad) L.spots.push({ s: m, u: (a.u + b.u) / 2, kind: "pad" });
    const wet = mix.slick / 2; if (z < wet) { const f = LANES.filter((l) => Math.abs(l - (a.u + b.u) / 2) > 2.9 && free(m - 9, m + 9, l, 1.9)); if (f.length) L.spots.push({ s: m, u: f[Math.floor(z / wet * f.length)], kind: "slick" }); }
  }
  L.path.sort((a, b) => a.s - b.s); L.orbs.sort((a, b) => a.s - b.s);
}

/** 잘 타는 사람의 길. 쉬운 빛알 길과 늘 다른 칸으로 세 줄 넘게 이어지고, 막대는 뛰어넘게 한다. 다섯에 넷은 먹어야 큰 상이 있다.
 *  mix.gold 나오는 비율, mix.over 막대 위로 지나갈 비율, mix.wavy 쉬운 길의 빛알이 물결치거나 뛰어오르는 비율 */
export function lines(L, seed, mix, sharp) {
  const r = rng(seed + 1555), P = L.rows, near = (s, u, w, d) => L.things.find((o) => Math.abs(o.s - s) < d && Math.abs(o.u - u) < KIND[o.kind].w / 2 + w), LOW = 15; L.lines = [];
  // 쉬운 길: 곧은 줄만 이어지지 않게 물결과 뜀을 섞는다
  for (let i = 1; i < P.length - 2; i++) {
    const a = P[i], b = P[i + 1], x = r(), y = r(), own = L.orbs.filter((q) => q.s > a.s && q.s < b.s); if (x > mix.wavy || b.s - a.s > 75 || own.length < 5 || own.some((q) => q.h !== .7) || [...L.spots, ...L.items].some((o) => o.s > a.s && o.s < b.s)) continue;
    const s0 = own[0].s, w = own[own.length - 1].s - s0; for (const q of own) { const t = (q.s - s0) / w; if (y < .6) q.u = Math.max(1 - HALF, Math.min(HALF - 1, q.u + (y < .3 ? 1.9 : -1.9) * sin(t * TAU))); else q.h = .7 + 1.5 * Math.max(0, 1 - ((t - .5) * w / 13) ** 2); }
  }
  for (let i = 2; i < P.length - 3; i++) {
    if (P[i].s < L.from + 130 || r() > mix.gold) continue;
    const pts = [], fits = (a, b) => { const s0 = a.s + (a.over ? LOW : 3), s1 = b.s - (b.over ? LOW + 1 : 3), du = Math.abs(a.u - b.u); return du < .1 || s1 - s0 > (sharp(a.s) || sharp(b.s) ? 8.5 : 5.2) * du; };
    for (let j = i; j < Math.min(i + 4, P.length - 2); j++) {
      const q = P[j], was = pts[pts.length - 1]; if (was && q.s - was.s > 75) break;
      const can = LANES.filter((l) => Math.abs(l - q.u) > 2).map((u) => { const o = near(q.s, u, .5, 5); return { s: o ? o.s : q.s, u, over: !!o, bad: o && KIND[o.kind].h !== .8 }; }).filter((c) => !c.bad && (!c.over || !sharp(c.s)) && (!was || fits(was, c)));
      if (!can.length) break; const hop = can.filter((c) => c.over), move = can.filter((c) => !c.over && (!was || c.u !== was.u)), of = hop.length && r() < mix.over ? hop : move.length ? move : can; pts.push(of[Math.floor(r() * of.length)]);
    }
    if (pts.length < 3) continue;
    const orbs = []; for (let j = 0; j < pts.length - 1; j++) { const a = pts[j], b = pts[j + 1], s0 = a.s + (a.over ? LOW : 3), s1 = b.s - (b.over ? LOW + 1 : 3), n = Math.round((b.s - a.s) / 6.5); for (let k = j ? 1 : 0; k <= n; k++) { const s = a.s + (b.s - a.s) * k / n, t = Math.max(0, Math.min(1, (s - s0) / (s1 - s0))), up = Math.max(0, ...[a, b].map((c) => (c.over ? 1 - ((s - c.s) / LOW) ** 2 : 0))); orbs.push({ s, u: a.u + (b.u - a.u) * t * t * (3 - 2 * t), h: .7 + 1.7 * up }); } }
    if (orbs.some((q) => (q.h < 1.6 && near(q.s, q.u, .5, 3)) || L.rails.some((o) => q.s > o.s - 3 && q.s < o.s + o.len && Math.abs(q.u - o.u) < 1.5) || L.spots.some((o) => o.kind === "slick" && Math.abs(q.s - o.s) < 4 && Math.abs(q.u - o.u) < 2))) continue;
    const line = { got: 0, n: orbs.length, need: Math.ceil(orbs.length * .8), pts, s: orbs[0].s, end: orbs[orbs.length - 1].s }; for (const q of orbs) q.line = line; L.lines.push(line); L.orbs.push(...orbs); i += pts.length;
  }
  L.orbs.sort((a, b) => a.s - b.s);
}
