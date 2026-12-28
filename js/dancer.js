// 붉은 천을 든 무용수의 춤. 몸을 세 축의 뼈대로 움직여 관절 자리를 넘기면, 하늘 셰이더(sky.js의 lady)가 그 자리에 붓질한다.
// 자세는 몸 기준의 뼈 방향이다: x 왼쪽, y 위, z 앞. 도는 것은 yaw가 맡아 그림이 납작해지지 않는다. 화면에서는 x 오른쪽, z 보는 사람 쪽
const LEN = { spine: .17, neck: .105, arm: .122, fore: .118, hand: .045, thigh: .235, shin: .225, foot: .070 };
const BONES = ["spine", "neck", "armL", "foreL", "armR", "foreR", "thighL", "shinL", "thighR", "shinR"];
// 때, 도는 각도(도), 발이 뜬 높이, 뼈 방향 열 개
const KEYS = [
  /* 도약 */ [.00, -78, .46, [0, 1, .10], [0, 1, .15], [.40, .35, .85], [.15, .45, .90], [-.90, .25, -.35], [-.85, .40, -.35], [.10, .02, 1], [.05, -.12, 1], [-.10, -.12, -1], [-.05, .12, -1]],
  [.13, -78, .52, [0, 1, .02], [0, 1, .02], [.40, .55, .75], [.15, .65, .75], [-.90, .35, -.35], [-.80, .55, -.30], [.10, .06, 1], [.05, -.02, 1], [-.10, -.02, -1], [-.05, .20, -1]],
  /* 착지 */ [.25, -72, 0, [0, 1, .20], [0, 1, .10], [.80, -.10, .55], [.50, .10, .85], [-.95, .05, -.10], [-.85, .20, .25], [.05, -.86, .50], [0, -.90, -.42], [-.10, -.90, -.35], [0, -.45, -.90]],
  [.32, -62, 0, [0, 1, 0], [0, 1, -.10], [.75, .45, .30], [.45, .75, .35], [-.95, .20, -.10], [-.90, .30, 0], [.03, -.98, .16], [0, -.98, -.15], [-.12, -.75, .55], [0, -.65, -.75]],
  /* 뒤로 젖히며 무릎 들기 */ [.40, -55, 0, [0, .90, -.42], [0, .72, -.70], [.50, .80, -.30], [-.05, .95, -.30], [-.88, .30, -.38], [-.92, .32, -.12], [.02, -1, .04], [0, -1, -.05], [-.12, .34, .93], [0, -.92, -.38]],
  [.47, -50, 0, [0, .87, -.48], [0, .66, -.76], [.40, .86, -.34], [-.20, .92, -.32], [-.86, .40, -.36], [-.90, .40, -.05], [.02, -1, .05], [0, -1, -.06], [-.12, .40, .90], [0, -.90, -.42]],
  /* 돌 채비 */ [.55, -20, 0, [0, 1, .08], [0, 1, 0], [.65, -.35, .65], [-.45, -.10, .88], [-.95, -.05, .25], [-.75, .10, .65], [.10, -.90, .42], [0, -.93, -.36], [-.32, -.88, .10], [-.05, -.80, -.55]],
  /* 두 팔을 모아 돌기 */ [.62, -110, 0, [0, 1, 0], [0, 1, .03], [.62, .74, .25], [-.30, .92, .18], [-.62, .74, .25], [.30, .92, .18], [0, -1, 0], [0, -1, 0], [-.74, -.22, .60], [.74, -.60, -.28]],
  [.76, -375, 0, [0, 1, -.02], [0, 1, .03], [.55, .82, .15], [-.35, .92, .12], [-.55, .82, .15], [.35, .92, .12], [0, -1, 0], [0, -1, 0], [-.74, -.22, .60], [.74, -.60, -.28]],
  /* 다리 길게 뻗기 */ [.86, -436, 0, [0, .92, .38], [0, .97, .18], [.32, .38, .86], [.12, .45, .88], [-.90, .12, -.20], [-.82, .28, -.42], [0, -1, .06], [0, -1, 0], [-.12, .06, -1], [0, .30, -.95]],
  [1.00, -440, 0, [0, .94, .32], [0, .98, .10], [.30, .52, .80], [.10, .62, .78], [-.90, .22, -.25], [-.80, .42, -.42], [0, -1, .04], [0, -1, 0], [-.12, .16, -1], [0, .42, -.90]],
];
const TRACKS = KEYS.map(([t, yaw, up, ...d]) => [t, [yaw * Math.PI / 180, up, ...d.flatMap(([x, y, z]) => { const l = Math.sqrt(x * x + y * y + z * z); return [x / l, y / l, z / l]; })]]);
// 자세 사이를 끊기지 않게 잇는다(양옆 열쇠의 기울기를 따르는 3차 곡선)
function mixKeys(t) {
  t = Math.min(1, Math.max(0, t)); let i = 0; while (i < TRACKS.length - 2 && t > TRACKS[i + 1][0]) i++;
  const at = (k) => TRACKS[Math.min(TRACKS.length - 1, Math.max(0, k))], [ta, a] = at(i), [tb, b] = at(i + 1), [t0, z] = at(i - 1), [t3, c] = at(i + 2), h = tb - ta, x = (t - ta) / h, x2 = x * x, x3 = x2 * x;
  return a.map((v, k) => { const m0 = (b[k] - z[k]) / (tb - t0) * h, m1 = (c[k] - v) / (t3 - ta) * h; return v * (2 * x3 - 3 * x2 + 1) + m0 * (x3 - 2 * x2 + x) + b[k] * (3 * x2 - 2 * x3) + m1 * (x3 - x2); });
}
const add = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l], unit = (v) => { const l = Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2) || 1; return v.map((q) => q / l); };
/** 춤의 때 t(0~1)에 관절이 있는 자리. 발끝이 닿는 바닥이 y=0, 머리 위까지 약 .9 */
export function skeleton(t) {
  const m = mixKeys(t), yaw = m[0], c = Math.cos(yaw), s = Math.sin(yaw), turn = ([x, y, z]) => [x * c + z * s, y, z * c - x * s], d = {};
  BONES.forEach((n, i) => { d[n] = turn(unit(m.slice(2 + i * 3, 5 + i * 3))); });
  const side = turn([1, 0, 0]), front = turn([0, 0, 1]), j = { yaw, side, front, pelvis: [0, 0, 0] };
  j.waist = add(j.pelvis, unit([d.spine[0] * .5, 1, d.spine[2] * .5]), LEN.spine * .42); j.chest = add(j.waist, d.spine, LEN.spine * .58); j.head = add(j.chest, d.neck, LEN.neck); j.face = unit(add(front, d.neck, -(front[0] * d.neck[0] + front[1] * d.neck[1] + front[2] * d.neck[2])));
  for (const [k, g] of [["L", 1], ["R", -1]]) {
    j["shoulder" + k] = add(add(j.chest, side, .058 * g), [0, 1, 0], .012 * Math.max(0, d["arm" + k][1])); j["elbow" + k] = add(j["shoulder" + k], d["arm" + k], LEN.arm); j["wrist" + k] = add(j["elbow" + k], d["fore" + k], LEN.fore); j["hand" + k] = add(j["wrist" + k], d["fore" + k], LEN.hand);
    j["hip" + k] = add(j.pelvis, side, .034 * g); j["knee" + k] = add(j["hip" + k], d["thigh" + k], LEN.thigh); j["ankle" + k] = add(j["knee" + k], d["shin" + k], LEN.shin); j["toe" + k] = add(j["ankle" + k], unit(add(d["shin" + k], front, .22)), LEN.foot);
  }
  const y = m[1] - Math.min(j.toeL[1], j.toeR[1]); for (const k in j) if (Array.isArray(j[k]) && k !== "side" && k !== "front" && k !== "face") j[k][1] += y;
  return j;
}
/** 하늘을 가로지르는 자리. 가운데에서 느려진다 */
export const across = (t) => { const u = t * 2 - 1; return -.86 * (.24 * u + .76 * u * u * u * u * u); };
export const SIZE = .33, ROWS = 8, POINTS = 24 + ROWS * 2;
const ORDER = ["pelvis", "waist", "chest", "head", "shoulderL", "elbowL", "wristL", "handL", "shoulderR", "elbowR", "wristR", "handR", "hipL", "kneeL", "ankleL", "toeL", "hipR", "kneeR", "ankleR", "toeR"];
/** 셰이더에 넘길 점들: 관절 20, 치마 끝, 치마 폭·도는 각도, 얼굴 방향, 네모 자리, 그 뒤로 천 */
export function fill(out, t, time) {
  const j = skeleton(t), put = (i, v) => out.set(v, i * 3); ORDER.forEach((n, i) => put(i, j[n]));
  const was = skeleton(t - .02), spin = Math.min(1, Math.abs(j.yaw - was.yaw) / .55), lean = [0, 2].map((k) => (j.kneeL[k] + j.kneeR[k]) * .5 - j.pelvis[k]), gone = (across(t - .03) - across(t)) / SIZE, rise = was.pelvis[1] - j.pelvis[1];
  put(20, [j.pelvis[0] + lean[0] * .30 + gone * .35, j.pelvis[1] - .185 + spin * .035 + rise * .5, j.pelvis[2] + lean[1] * .30]); put(21, [.088 + .060 * spin, j.yaw, spin]); put(22, j.face);
  // 천: 두 손이 조금 전에 지나온 자리를 따라 늘어지고, 바람에 뒤로 날린다
  let x0 = 9, x1 = -9, y1 = 0; const see = (v, r) => { x0 = Math.min(x0, v[0] - r); x1 = Math.max(x1, v[0] + r); y1 = Math.max(y1, v[1] + r); };
  for (let i = 0; i < ROWS; i++) {
    const back = i * .017, b = skeleton(t - back), slip = (across(t - back) - across(t)) / SIZE, w = i / (ROWS - 1), L = b.handL, R = b.handR, sx = R[0] - L[0], sg = Math.max(-1, Math.min(1, sx / .10));
    const row = (h, g) => [h[0] + slip + w * .26 + g * sg * w * .06 + .020 * w * Math.sin(time * 5.1 - i * 1.1 + g), h[1] - .16 * w * w + g * .02 * w + .042 * w * Math.sin(time * 6.3 - i * 1.25 + g * .8), h[2]];
    const l = row(L, -1), r = row(R, 1); put(24 + i * 2, l); put(25 + i * 2, r); see(l, .05); see(r, .05);
  }
  for (const n of ORDER) see(j[n], .06); see([out[60], out[61], 0], .17); put(23, [x0, x1, y1]);
  return out;
}
