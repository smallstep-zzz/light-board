// 스테이지들의 막. 색은 모두 한 팔레트(먹남·군청·얼음청·보라·자홍·주황·호박·빨강)의 선형값이다.
const INK = [.004, .007, .028], NAVY = [.010, .026, .11], BLUE = [.03, .17, .8], ICE = [.13, .78, 1], VIO = [.42, .12, 1], MAG = [1, .07, .42], ORG = [1, .2, .02], AMB = [1, .55, .06], RED = [.95, .03, .05], WHT = [.8, .93, 1];
const m = (a, k) => a.map((x) => x * k);
/** fog 짙기, heat 열 무늬, caus 물결 빛, wet 길의 비침, amb 하늘빛, city 먼 불빛, head 전조등, cut 넘어가는 모양, tear 중간에 끼어드는 하늘 */
const act = (o) => ({ ink: INK, ground: NAVY, fog: .0022, heat: 0, caus: 0, wet: .8, amb: 1, city: .5, head: 1, leak: 0, town: 0, tree: 0, tube: 0, ball: 0, show: [], set: null, dir: [-.3, .5, -.8], ...o });
const HILL = [
  act({ sky: 0, name: "별밤", ground: m(NAVY, .5), a1: WHT, a2: ICE, key: m(ICE, .25), glow: WHT, fog: .0016, wet: .9, amb: 1.3, head: 1.5, cut: 0, tear: 7, town: .35, tree: .3, tube: .1 }),
  act({ sky: 1, name: "틈새 하늘", a1: VIO, a2: AMB, key: m(ICE, 1.3), glow: ORG, dir: [-.6, .6, -.4], fog: .0018, city: .4, head: .9, cut: 1, tear: 0, town: 1, tube: .5 }),
  act({ sky: 2, name: "질주", ink: [.012, .004, .02], ground: [.05, .008, .03], a1: ORG, a2: MAG, key: m(ORG, .9), glow: ICE, dir: [.8, .25, -.4], fog: .0026, wet: 1, city: 1, head: 1, cut: 4, tear: 1, town: .8, tube: .7 }),
  act({ sky: 3, name: "열", ink: [.006, .02, .07], ground: [.02, .09, .32], a1: AMB, a2: ORG, key: m(WHT, .9), glow: MAG, fog: .0024, heat: 1, wet: .45, amb: .9, city: 0, head: .25, cut: 2, tear: 4, tree: .6, ball: .5, town: .25 }),
  act({ sky: 4, name: "큰 달", ground: [.03, .012, .07], a1: AMB, a2: VIO, key: m(AMB, 1.8), glow: VIO, dir: [.05, .35, -1], fog: .0020, wet: 1, amb: .9, city: .8, head: .7, cut: 0, tear: 6, tree: .7, town: .25 }),
  act({ sky: 5, name: "새벽 안개", ink: [.03, .02, .09], ground: [.05, .04, .17], a1: MAG, a2: ICE, key: m([1, .5, .62], .7), glow: AMB, dir: [.4, .3, -.9], fog: .0075, wet: .7, amb: .9, city: .1, head: 1.7, cut: 3, tear: 2, tree: .5, town: .45 }),
  act({ sky: 6, name: "수족관", ink: [.002, .018, .05], ground: [.005, .05, .14], a1: ICE, a2: VIO, key: m(ICE, 1), glow: ORG, dir: [.1, 1, -.2], fog: .0036, caus: 1, wet: .7, amb: 1.2, city: .15, head: 1, cut: 3, tear: 7, tree: .8, ball: .2, show: ["sea"] }),
  act({ sky: 7, name: "먼 우주", ink: [.01, .003, .035], ground: [.03, .008, .10], a1: MAG, a2: ICE, key: m(MAG, .8), glow: ICE, dir: [-.7, .5, -.6], fog: .0018, wet: 1, amb: 1.2, city: .7, head: 1.2, cut: 2, tear: 5, tube: .5, ball: .6, town: .2 }),
  act({ sky: 8, name: "섬광", ink: [.008, .02, .08], ground: [.02, .08, .36], a1: ICE, a2: ORG, key: m(WHT, 2), glow: RED, dir: [.3, .5, -1], fog: .0030, wet: 1, amb: .8, city: .1, head: .5, leak: 1, cut: 1, tear: 2, tube: .5, town: .5 }),
];
const GOLD = [1, .62, .12], TEAL = [.02, .75, .62], BRICK = [.20, .055, .035], WARM = [1, .50, .16];
/** a3 셋째 빛, wall 건물 바탕, wind 옆바람, show 막마다 켜는 볼거리(show.js), set 거리 모양 */
const vegas = (o) => act({ set: "vegas", a3: GOLD, wall: [.035, .014, .07], fog: .0016, city: 1, wet: 1, ...o });
const VEGAS = [
  vegas({ sky: 0, name: "네온 거리", a1: MAG, a2: ICE, key: m(VIO, .5), glow: AMB, cut: 0, tear: 5 }),
  vegas({ sky: 1, name: "유성우 쇼", ground: [.010, .04, .10], a1: ORG, a2: ICE, key: m(ORG, 1.1), glow: ICE, dir: [.5, .3, -.8], back: 13, cut: 0, tear: 3, show: ["meteor"] }),
  vegas({ sky: 2, name: "모래 강풍", ink: [.03, .014, .03], ground: [.09, .045, .06], wall: [.09, .035, .05], a1: AMB, a2: MAG, key: m([1, .5, .3], .8), glow: ICE, dir: [.7, .4, -.5], fog: .0050, city: .3, head: 1.6, cut: 4, tear: 0, wind: 2.6, show: ["dust", "card"] }),
  vegas({ sky: 3, name: "허리케인", ink: [.035, .012, .008], ground: [.10, .04, .02], wall: [.15, .06, .03], a1: [1, .72, .45], a2: ORG, key: m([1, .62, .38], .75), glow: ICE, dir: [.3, .35, -1], fog: .0034, wet: .7, city: 0, head: 1.4, cut: 3, tear: 1, wind: 1.7, farm: 1, show: ["dust", "plank"] }),
  vegas({ sky: 4, name: "분수 쇼", ground: [.016, .02, .10], a1: ICE, a2: GOLD, a3: MAG, key: m(GOLD, .8), glow: RED, back: 15, cut: 1, tear: 1, show: ["fountain"] }),
  vegas({ sky: 5, name: "잭팟", ground: [.03, .01, .08], a1: GOLD, a2: MAG, a3: AMB, key: m(GOLD, .9), glow: VIO, back: 9, cut: 2, tear: 4, show: ["coin"] }),
];
const seoul = (o) => act({ set: "seoul", a1: MAG, a2: ICE, a3: WARM, wall: BRICK, homes: ["villa0", "villa1", "villa0", "villa2", "hanok"], fog: .0028, city: .9, wet: .9, ...o });
const ALLEY = [
  seoul({ sky: 0, name: "해 질 녘 골목", ground: [.04, .02, .07], a1: ORG, a2: ICE, key: m([1, .36, .16], 1.3), glow: ICE, dir: [.3, .25, -1], cut: 0, tear: 4 }),
  seoul({ sky: 1, name: "졸린 해", ink: [.012, .02, .06], ground: [.05, .035, .08], a1: AMB, a2: MAG, key: m(AMB, 1.3), glow: VIO, dir: [.12, .35, -1], cut: 3, tear: 3 }),
  seoul({ sky: 2, name: "이상한 행성", ground: [.02, .02, .10], a1: [.2, .4, 1], a2: [1, .10, .22], key: m([.2, .4, 1], 1.1), glow: AMB, dir: [.6, .5, -.7], cut: 0, tear: 1 }),
  seoul({ sky: 3, name: "펭귄 수족관", ink: [.002, .03, .045], ground: [.004, .07, .09], wall: [.04, .09, .08], a1: TEAL, a2: AMB, key: m([.3, 1, .9], 1.2), glow: ORG, dir: [.1, 1, -.2], fog: .0036, caus: .8, amb: 1.2, city: .2, cut: 3, tear: 2, show: ["penguin", "bubble"] }),
  seoul({ sky: 4, name: "비 오는 이태원", ground: [.02, .012, .06], a1: MAG, a2: TEAL, a3: AMB, homes: ["villa2", "villa3"], key: m(MAG, .5), glow: ICE, fog: .0042, wet: 1.25, head: 1.5, cut: 1, tear: 0, show: ["rain"] }),
  seoul({ sky: 5, name: "달토끼와 풍등", ground: [.03, .018, .08], a1: WARM, a2: VIO, key: m(WARM, .9), glow: MAG, dir: [-.3, .5, -1], fog: .0020, cut: 2, tear: 5, show: ["lantern"] }),
];
const PCH = [1, .42, .20], AQUA = [.10, .62, .66];
/** 새벽 산길. 막이 자연스럽게 이어져야 해서 하늘은 천천히 바뀌고(cut 5) 중간에 딴 하늘이 끼어들지 않는다.
 *  land [왼쪽 벼랑, 오른쪽 벼랑, 평평함, 풀 키(m)], open 지평선 아래도 하늘 그림(바다, 구름바다)이 보임, spot 위에서 비추는 조명, grass 풀빛, plant 심는 것 */
const dawn = (o) => act({ set: "dawn", soft: 1, a1: AQUA, a2: PCH, a3: AMB, ink: [.006, .010, .012], wall: [.05, .062, .052], ground: [.018, .026, .028], grass: [.05, .055, .03], city: 0, wet: .55, land: [0, 0, 0, .45], plant: "wood", cut: 5, tear: 0, ...o });
const DAWN = [
  dawn({ sky: 0, name: "깜깜한 새벽", ink: [.002, .003, .005], wall: [.020, .026, .028], ground: [.007, .010, .015], key: [.010, .018, .024], glow: AMB, fog: .0075, head: .55, spot: 1, wet: .8 }),
  dawn({ sky: 1, name: "숲길", ink: [.003, .006, .008], wall: [.034, .048, .044], key: [.03, .06, .07], glow: AMB, fog: .0062, head: .9, spot: .85 }),
  dawn({ sky: 2, name: "짙은 안개", a1: PCH, a2: AQUA, key: [.16, .15, .12], glow: ORG, fog: .0165, head: 1.7, spot: .6 }),
  dawn({ sky: 3, name: "동틀 무렵", a1: PCH, a2: AQUA, key: [.55, .36, .22], glow: AQUA, fog: .0078, head: .8, spot: .2, grass: [.11, .10, .035], dir: [.05, .3, -1] }),
  dawn({ sky: 4, name: "바다가 열린다", a1: PCH, a2: AQUA, ground: [.026, .034, .036], key: [.85, .38, .16], glow: AQUA, dir: [-.75, .16, -.65], fog: .0019, wet: .9, head: .7, land: [1, 0, 0, .55], open: 1 }),
  dawn({ sky: 5, name: "붉은 잎 숲", a1: ORG, a2: [1, .20, .30], ink: [.035, .008, .006], wall: [.52, .135, .018], ground: [.045, .040, .040], grass: [.16, .05, .02], key: [1.25, 1.0, .62], glow: AQUA, dir: [.45, .8, -.2], fog: .0030, wet: .6, head: .3, plant: "ti" }),
  dawn({ sky: 6, name: "구름 위 언덕", a1: PCH, a2: AQUA, ground: [.050, .058, .060], wall: [.09, .085, .075], key: [1.15, .78, .50], glow: PCH, dir: [.16, .36, -1], fog: .0040, wet: 1, head: .4, land: [1, 1, 0, .30], open: 1, plant: "rock" }),
  dawn({ sky: 7, name: "갈대밭", a1: AMB, a2: AQUA, ground: [.060, .044, .036], wall: [.09, .075, .062], grass: [.56, .345, .245], key: [.62, .46, .32], glow: PCH, dir: [.6, .45, -.4], fog: .0026, wet: .6, head: .5, land: [0, 0, 1, 1.25], plant: "rock" }),
];
export const STAGES = [{ key: "hill", name: "별 언덕", to: "별 언덕으로", acts: HILL }, { key: "vegas", name: "네온 사막", to: "네온 사막으로", acts: VEGAS }, { key: "seoul", name: "골목 하늘", to: "골목 하늘로", acts: ALLEY }, { key: "dawn", name: "새벽 산길", to: "새벽 산길로", acts: DAWN }];
/** 셰이더로 넘기는 묶음 (vec3 열두 개) */
export const pack = (a) => [a.ink, a.ground, a.a1, a.a2, a.key, [a.fog, a.heat, a.caus], [a.wet, a.amb, a.city], a.dir, a.a3 || a.a1.map((x, i) => x + a.a2[i]), a.wall || a.ground, [a.open || 0, a.soft || 0, a.land?.[2] || 0], a.grass || a.ground];
