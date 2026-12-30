// 늘어선 것이 서로 닮지 않게 고르는 곳. 화면을 모른다. 까닭은 design.md의 "닮음 막기"에 있다
// 꼴, 빛깔, 마감, 곁들임을 따로 적어 두고(칸), 놓을 때마다 조합 여러 장을 뽑아 둘레의 것과 가장 덜 닮은 한 장을 쓴다
import { rng } from "./track.js";

/** 두 장이 얼마나 닮았나 0..1. 칸마다 눈에 띄는 만큼 무게가 다르다 */
export const alike = (a, b, slots) => { let x = 0, all = 0; for (const k in slots) { all += slots[k][1]; if (a[k] === b[k]) x += slots[k][1]; } return x / all; };
/** slots: { 칸: [후보 수, 눈에 띄는 무게] }. reach m 안의 이웃과 견준다. only: 그 자리에서 쓸 수 있는 후보만 { 칸: [..] } */
export function deck(slots, seed, reach = 48, tries = 16) {
  const r = rng(seed), past = [], used = {};
  return (s, u, only = {}) => {
    const near = past.filter((q) => Math.hypot(q.s - s, q.u - u) < reach); let best, low = 1e9;
    for (let n = 0; n < tries; n++) { const c = { s, u }; for (const k in slots) { const of = only[k]; c[k] = of ? of[Math.floor(r() * of.length)] : Math.floor(r() * slots[k][0]); }
      let cost = 0; for (const q of near) { const x = alike(c, q, slots); cost += (x * x + (x > .5 ? 3 * x : 0)) * (1.15 - Math.hypot(q.s - s, q.u - u) / reach); } for (const k in slots) cost += .02 * slots[k][1] * (used[k + c[k]] || 0) * slots[k][0] / (past.length + 1);
      if (cost < low) { low = cost; best = c; } }
    for (const k in slots) used[k + best[k]] = (used[k + best[k]] || 0) + 1; past.push(best); return best;
  };
}
/** 가까운 둘 가운데 가장 닮은 정도. 검사에 쓴다 */
export const worst = (list, slots, within) => { let m = 0; for (let i = 0; i < list.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(list[i].s - list[j].s, list[i].u - list[j].u) < within) m = Math.max(m, alike(list[i], list[j], slots)); return m; };

/** 시작 마을(모형 마을도 같은 표): 꼴 스물, 벽 빛 열둘, 마감 다섯, 지붕 빛 다섯, 키 셋, 곁들임 여섯 */
export const TOWN = { form: [20, 4], hue: [12, 3], finish: [5, 1.5], roof: [5, 1], tall: [3, 1], extra: [6, 1] };
const LOW = [0, 1, 3, 5, 6, 7, 8, 11, 12, 13, 14, 15, 16, 17, 18, 19];
export const LOTS = [[15.5, 2.5], [30, 7], [46, 9], [63, 9]];
const town = {}; { const pick = deck(TOWN, 41, 56); for (let j = 0; j < 62; j++) for (const side of [1, -1]) for (let n = 0; n < 4; n++) town[[j, side, n]] = pick(j * 13, side * (LOTS[n][0] + LOTS[n][1] / 2), n ? {} : { form: LOW }); }
export const townAt = (j, side, n) => town[[j, side, n]];

/** 야시장의 가게: 콘셉트 다섯, 파는 것 다섯, 곁들임 다섯, 빛깔 여섯. 스물두 장을 뽑아 한 번씩만 쓴다 */
export const SHOP = { idea: [5, 4], goods: [5, 2], side: [5, 2], hue: [6, 2.5] };
export const SHOPS = (() => { const pick = deck(SHOP, 7, 90, 40), all = []; for (let i = 0; i < 22; i++) all.push(pick(1986 + i * 19, i % 2 ? -14 : 14)); return all; })();
/** 야시장의 높은 집: 꼴 여덟, 창 넷, 꼭대기 다섯, 빛깔 여덟, 불빛 셋 */
export const TOWER = { form: [8, 4], win: [4, 2], top: [5, 1.5], hue: [8, 3], lit: [3, 1] };
export const TOWERS = (() => { const pick = deck(TOWER, 19, 170, 60), at = [[1992, -28, 6], [2006, 46, 10], [2026, -48, 13], [2046, 30, 6], [2070, -30, 8], [2090, 48, 13], [2112, -50, 10], [2130, 31, 7], [2154, -31, 6], [2176, 50, 12], [2200, -48, 12], [2222, 31, 8], [2246, -31, 9], [2268, 50, 10], [2292, -50, 13], [2310, 31, 6], [2334, -32, 7], [2356, 48, 11]]; return at.map(([s, u, h]) => ({ ...pick(s, u), h })); })();

/** 벽화 마을: 집의 꼴 열여덟은 몸, 지붕, 창, 곁들임을 섞어 짓는다 */
export const BUILD = { mass: [7, 4], roof: [6, 3], win: [5, 2], side: [5, 2] };
export const BUILDS = (() => { const pick = deck(BUILD, 23, 99, 60); return Array.from({ length: 18 }, (_, i) => pick(i, 0)); })();
export const ALLEY = { form: [18, 4], hue: [9, 3], finish: [5, 2], tall: [3, 1], flip: [2, 1] };
/** 길에 바짝 붙는 집: 앞으로 튀어나온 꼴은 쓰지 않는다 */
const SLIM = BUILDS.map((c, i) => (c.mass === 2 || c.mass === 4 ? -1 : i)).filter((i) => i >= 0);
/** 멀리 보이는 집은 꼴 열 가지만 쓴다 */
export const FAR = 10;
const lane = {}; { const near = deck(ALLEY, 57, 42), far = deck({ ...ALLEY, form: [FAR, 4] }, 58, 30, 10); for (let j = 0; j < 80; j++) for (const side of [1, -1]) for (let n = 0; n < 10; n++) for (let i = 0; i < 2; i++) lane[[j, side, n, i]] = n === 9 ? near(j * 13 + i * 6.5, side * 10, { form: SLIM }) : (n < 4 ? near : far)(j * 13 + i * 6.5, side * (10 + n * 8)); }
export const laneAt = (j, side, n, i) => lane[[j, side, n, i]];
