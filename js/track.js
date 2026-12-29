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

export const LANES = [-4.8, -1.6, 1.6, 4.8];
export const KIND = { barrier: { w: 2.6, h: .8 }, drum: { w: 1.7, h: 1.7 }, bump: { w: 2.6, h: .8 },
  // 점프대 셋: k 높이의 배, up 속도가 솟는 힘으로 바뀌는 비율과 그 끝값. 보통 / 가파른 것(높이) / 낮고 넓은 것(멀리, 빨라진다)
  ramp: { w: 3.6, len: 2.6, k: 1, up: [.27, 6, 11.5] }, kick: { w: 2.9, len: 2.6, k: 1.6, up: [.32, 8, 12.5] }, long: { w: 4.6, len: 2.6, k: .62, up: [.20, 5, 9], push: 1.1 } };
/** 한 판의 뼈대. 줄마다 지나갈 칸을 먼저 정하고 나머지 칸에 장애물을 둔다. 아이템은 route가 놓는다 */
export function layout(seed, acts = 9) {
  const LENGTH = edge(acts);
  const r = rng(seed), things = [], path = [{ s: 0, u: 0 }];
  let lane = r() < .5 ? 1 : 2, s = 110, tilt = 0;   // tilt: 요즘 어느 쪽에 머물렀나. 머문 만큼 반대쪽으로 돌아온다
  while (s < LENGTH - 90) {
    const i = actAt(s), into = s - edge(i), p = s / LENGTH;
    if (into < 45 || into > ACT - 35) { s += 20; continue; }          // 문 앞뒤는 비워 둔다
    const go = r() < .28 ? 0 : r() < .5 + Math.max(-.45, Math.min(.45, tilt * .06)) ? -1 : 1; lane += lane + go < 0 || lane + go > 3 ? -go : go; tilt = tilt * .85 + LANES[lane];
    const ramp = r() < .24, u = LANES[lane];
    path.push({ s, u });
    if (ramp) things.push({ s, u, kind: "ramp" });
    const others = [0, 1, 2, 3].filter((l) => l !== lane && (!ramp || Math.abs(l - lane) > 1));
    for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
    for (const l of others.slice(0, r() < .25 + p * .6 ? 2 : 1)) things.push({ s: s + (r() - .5) * 3, u: LANES[l], kind: r() < .62 ? "barrier" : "drum" });
    s += 50 - p * 12 + r() * 8 + (ramp ? 16 : 0);
  }
  path.push({ s: LENGTH + 200, u: 0 });
  things.sort((a, b) => a.s - b.s);
  return { things, path, len: LENGTH };
}

/** 스테이지마다 다른 달릴 거리를 길에 얹는다. 배치의 뼈대(지나갈 칸)는 그대로다.
 *  mix: ramps 나올 점프대들, bump 막대가 튕기는 굴림대로 바뀌는 비율, rail 난간, pad 가속 발판, slick 미끄러운 물 */
export function tricks(L, seed, mix, calmAt) {
  const r = rng(seed + 777), P = L.path; L.rails = []; L.spots = [];
  for (const o of L.things) {
    if (o.kind === "barrier" && r() < mix.bump) o.kind = "bump";
    if (o.kind !== "ramp" || o.scene) continue; o.kind = mix.ramps[Math.floor(r() * mix.ramps.length)];
  }
  for (let i = 1; i < P.length - 2; i++) {
    const a = P[i], b = P[i + 1], m = (a.s + b.s) / 2, x = r(), y = r(), z = r(); if (a.s < L.from + 150 || calmAt(a.s) || calmAt(m) || calmAt(b.s) || b.s - a.s > 90) continue;
    if (L.things.some((o) => KIND[o.kind].len && Math.abs(o.s - a.s) < 4)) continue;   // 점프대에서 날아가는 동안은 비워 둔다
    const free = (s0, s1, u, w) => !L.things.some((o) => o.s > s0 && o.s < s1 && Math.abs(o.u - u) < w), s0 = a.s + (a.u === b.u ? 9 : 15), len = Math.floor((b.s - 7 - s0) / 2) * 2;
    if (x < mix.rail && len >= 14 && free(a.s + 4, b.s - 4, b.u, 1.7)) {
      L.rails.push({ s: s0, u: b.u, len }); continue;
    }
    if (y < mix.pad) L.spots.push({ s: m, u: (a.u + b.u) / 2, kind: "pad" });
    const wet = mix.slick / 2; if (z < wet) { const f = LANES.filter((l) => Math.abs(l - (a.u + b.u) / 2) > 2.9 && free(m - 9, m + 9, l, 1.9)); if (f.length) L.spots.push({ s: m, u: f[Math.floor(z / wet * f.length)], kind: "slick" }); }
  }
}

/** 길잡이 선: 마디 사이를 부드럽게 잇는다 */
export function along(path, s) { const i = Math.max(1, path.findIndex((q) => q.s > s)), a = path[i - 1], b = path[i], t = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))); return a.u + (b.u - a.u) * t * t * (3 - 2 * t); }

const SLOPE = [.16, .21], FAST = [47, 56], SLOW = 28, LOW = 15, GAP = 6.2;   // [쉬움, 어려움]: 1m 가는 동안 옆으로 옮길 만한 폭, 넉넉히 잡은 빠르기. LOW 뛰어넘는 앞뒤, GAP 아이템 사이(m)
/** 점프대를 떠나 x(m) 갔을 때의 높이, 땅에 닿을 때까지의 거리 */
const lift = (k, v) => Math.max(k.up[1], Math.min(k.up[2], v * k.up[0])), high = (k, v, x) => Math.max(0, 1.17 * k.k + lift(k, v) * (x / v) - 10 * (x / v) ** 2), land = (k, v) => v * (lift(k, v) + Math.sqrt(lift(k, v) ** 2 + 47 * k.k)) / 20;
/** 장면이 바뀌는 자리(scenes)마다, 화면의 100km/h로 뛰면 바로 거기에 내려앉는 점프대를 놓는다. 앞뒤의 다른 것은 치운다. 출발 직후에는 아직 그 빠르기가 나지 않아 그때의 빠르기로 잰다 */
const JUMP = 100 / 2.1, EARLY = 28;
export function doors(L, seed, scenes, mix) {
  const r = rng(seed + 333), kinds = mix.ramps.filter((k) => k !== "long");
  for (const S of scenes) {
    const kind = kinds[Math.floor(r() * kinds.length)] || "ramp"; let s = S; for (let d = land(KIND[kind], S < 200 ? EARLY : JUMP) + KIND[kind].len; d > 0; d--) s -= Math.min(1, d) / Math.sqrt(1 + slopeX(s) ** 2 + slopeY(s) ** 2);
    const now = along(L.path, s), side = L.path.reduce((a, q) => (q.s < s ? a * .85 + q.u : a), 0), u = [...LANES].sort((a, b) => Math.abs(a - now) - Math.abs(b - now)).slice(0, 2).sort((a, b) => a * side - b * side)[0];   // 가까운 두 칸 가운데 요즘 덜 머문 쪽
    L.things = L.things.filter((o) => o.s < s - (KIND[o.kind].len ? 90 : 26) || o.s > S + 22); L.path = L.path.filter((q) => q.s < s - 26 || q.s > S + 12);
    L.things.push({ s, u, kind, scene: S }); L.path.push({ s, u }); L.things.sort((a, b) => a.s - b.s); L.path.sort((a, b) => a.s - b.s);
  }
}
/** 다 먹을 수 있는 한 줄기 동선. 지나갈 선을 먼저 긋고 아이템은 모두 그 선 위에 놓는다. 그래서 하나를 먹으려고 다른 것을 포기할 일이 없다.
 *  쉬움: 완만한 선에 동그란 빛. 어려움: 칸을 크게 넘나들고 막대를 뛰어넘는 선에 다이아몬드. 번개는 둘 다 선 위의 빛 하나와 바꿔 놓는다.
 *  room(s): 굽은 길이 밀어내고도 남는 옆 힘 0..1 */
export function route(L, seed, hard, mix, room) {
  const r = rng(seed + 1555), slope = SLOPE[+hard], fast = FAST[+hard], path = [{ s: L.from, u: 0 }], used = new Set(), air = [], hops = [];
  let u = 0, tilt = 0, free = L.from + 12;   // free: 여기부터 다시 옆으로 옮길 수 있다, tilt: 요즘 머문 쪽. 한쪽에 오래 있으면 돌아온다
  const rows = [...L.path.slice(1, -1).filter((q) => q.s > L.from + 30), ...L.rails.map((q) => ({ s: q.s, u: q.u, rail: q }))].sort((a, b) => a.s - b.s);
  for (const q of rows) {
    const way = (lane) => {   // 그 칸으로 갈 수 있나, 거기에 무엇이 있나
      const o = q.rail || L.things.find((o) => Math.abs(o.s - q.s) < 5 && Math.abs(o.u - lane) < KIND[o.kind].w / 2 + 1), k = KIND[o?.kind], kind = q.rail ? "rail" : !o ? "flat" : k.len ? (Math.abs(o.u - lane) < .1 ? "ramp" : "bad") : hard && o.kind === "barrier" && room(q.s) > .7 ? "hop" : "bad";
      const end = kind === "ramp" ? o.s - 7 : kind === "hop" ? o.s - LOW - 1 : q.s - 4, need = 1.5 * Math.abs(lane - u) / (slope * Math.min(room(free), room((free + end) / 2), room(end)));
      return { u: lane, o, kind, end, ok: kind !== "bad" && end - free >= need };
    };
    // 점프대와 난간은 늘 선 위에 있다. 옆으로 옮겨 갈 틈이 없거나 한쪽에 너무 머물렀으면, 갈 수 있는 칸으로 그것을 데려온다
    const lean = (c) => Math.abs(tilt) > 3 && c * tilt > 0, bring = (o) => { const was = o.u, rest = L.things; for (const c of [u, u * .67, u * .33, ...LANES].sort((a, b) => a * tilt - b * tilt || Math.abs(a - u) - Math.abs(b - u))) { o.u = c; L.things = rest.filter((t) => t === o || Math.abs(t.s - q.s) > 5 || Math.abs(t.u - c) > KIND[t.kind].w / 2 + 1.8); const w = way(c); if (w.ok) return w; } o.u = was; L.things = rest; return way(was); }, jump = !q.rail && L.things.find((o) => KIND[o.kind].len && Math.abs(o.s - q.s) < 5);
    let to; if (jump) { to = way(jump.u); if (!to.ok || lean(to.u)) to = bring(jump); if (!to.ok) continue; }
    else if (q.rail) { to = way(q.u); if (!to.ok || lean(to.u)) { to = bring(q.rail); q.u = q.rail.u; } if (!to.ok || (hard && r() > .7) || L.things.some((o) => KIND[o.kind].len && o.s > q.s && o.s < q.s + q.rail.len + 24)) continue; }   // 난간에서 튀어 내리는 자리에 점프대가 있으면 넘어가 버린다
    else if (!hard) { to = way(q.u); if (!to.ok || lean(to.u)) to = LANES.map(way).filter((c) => c.ok && c.kind === "flat" && c.u * tilt < 0)[0] || (to.ok ? to : way(u)); if (!to.ok) continue; }
    else {
      const all = LANES.map(way).filter((c) => c.ok), of = (k) => all.filter((c) => c.kind === k), hop = of("hop"), side = of("flat").filter((c) => Math.abs(c.u - u) > .1), back = side.filter((c) => c.u * tilt < 0), move = Math.abs(tilt) > 3 && back.length ? back : side; if (!all.length) continue;
      const some = hop.length && !(back.length && lean(hop[0].u)) && r() < mix.over ? hop : move.length ? move : all; to = some[Math.floor(r() * some.length)];
    }
    const w = to.end - free, still = Math.abs(to.u - u) < .1, x = r();
    if (w > 0) {
      path.push({ s: free, u });
      if (still && w > 34 && room(free + w / 2) > .8) {   // 곧은 줄만 이어지지 않게: 물결, 어려움에서는 뛰어오르는 줄도
        if (x < mix.wavy) { const a = Math.min(hard ? 2.2 : 1.2, w * slope / 6) * (x < mix.wavy / 2 ? 1 : -1), wide = (d) => Math.max(1 - HALF, Math.min(HALF - 1, u + d)); path.push({ s: free + w / 4, u: wide(a) }, { s: free + w * 3 / 4, u: wide(-a) }); }
        else if (hard && x > .6) hops.push(free + w / 2);
      }
      path.push({ s: to.end, u: to.u });
    }
    u = to.u; tilt = tilt * .85 + u; used.add(to.o);
    if (to.kind === "ramp") { free = to.o.s + 2.6 + land(KIND[to.o.kind], fast) + 6; air.push({ o: to.o, end: free }); }
    else if (to.kind === "hop") { hops.push(to.o.s); free = to.o.s + LOW; }
    else free = to.kind === "rail" ? q.s + q.rail.len + 14 : q.s + 3;
  }
  path.push({ s: free, u }, { s: free + 60, u: 0 }, { s: L.len + 200, u: 0 });
  L.path = path; L.hops = hops;
  // 선을 막는 것은 치운다
  const at = (s) => along(path, s), flying = (s) => air.some((a) => s > a.o.s - 3 && s < a.end), rail = (s) => L.rails.find((q) => used.has(q) && s > q.s - 2 && s < q.s + q.len + 2), hop = (s) => hops.find((h) => Math.abs(s - h) < LOW);
  L.things = L.things.filter((o) => used.has(o) || !KIND[o.kind].len && Math.abs(at(o.s) - o.u) > KIND[o.kind].w / 2 + 1);
  L.rails = L.rails.filter((q) => used.has(q));
  let pads = 0; L.spots = L.spots.filter((o) => { if (o.kind === "slick") return Math.abs(at(o.s) - o.u) > 2.9; o.u = at(o.s); return !flying(o.s) && !rail(o.s) && !hop(o.s) && (hard || pads++ % 2 === 0); });   // 쉬움에서는 발판도, 길의 번개도 절반만
  L.orbs = []; L.items = []; L.lines = [];
  let next = L.from + 70 + r() * 60;
  for (let s = L.from + 25; s < L.len - 12; s += GAP / stretch(s)) {
    if (flying(s)) continue; const h = hop(s), on = rail(s);
    if (s > next && h === undefined && !on) { L.items.push({ s, u: at(s), h: .9 }); next = s + (290 + r() * 110) * (hard ? 1 : 2); continue; }
    L.orbs.push({ s, u: at(s), h: h !== undefined ? .7 + 1.7 * (1 - ((s - h) / LOW) ** 2) : on ? 1.25 : .7 });
  }
  // 점프대를 타고 올라 날다가 내려앉을 때까지 흐름이 끊기지 않는다. 느릴 때와 빠를 때 나는 높이의 가운데에 놓고, 위아래로 넉넉히 먹힌다(tall)
  for (const { o, end } of air) for (let x = -2.6, s = o.s; s < end - 1; x += 5.2, s += 5.2 / stretch(s)) L.orbs.push({ s, u: o.u, h: .7 + (x < 0 ? .5 * KIND[o.kind].k : (high(KIND[o.kind], SLOW, x) + high(KIND[o.kind], fast, x)) / 2), tall: true });
  L.orbs.sort((a, b) => a.s - b.s);
  // 어려움: 다이아몬드 서른 개쯤이 금빛 길 하나. 다섯에 넷을 먹으면 큰 상이 있다
  if (hard) for (let i = 0, n = Math.round(L.orbs.length / 30); i < n; i++) { const own = L.orbs.slice(Math.round(i * L.orbs.length / n), Math.round((i + 1) * L.orbs.length / n)), line = { got: 0, n: own.length, need: Math.ceil(own.length * .8) }; for (const q of own) q.line = line; L.lines.push(line); }
}
