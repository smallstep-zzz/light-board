// 세 스테이지의 막. 색은 모두 한 팔레트(먹남·군청·얼음청·보라·자홍·주황·호박·빨강)의 선형값이다.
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
export const STAGES = [{ key: "hill", name: "별 언덕", to: "별 언덕으로", acts: HILL }, { key: "vegas", name: "네온 사막", to: "네온 사막으로", acts: VEGAS }, { key: "seoul", name: "골목 하늘", to: "골목 하늘로", acts: ALLEY }];
/** 셰이더로 넘기는 묶음 (vec3 열 개) */
export const pack = (a) => [a.ink, a.ground, a.a1, a.a2, a.key, [a.fog, a.heat, a.caus], [a.wet, a.amb, a.city], a.dir, a.a3 || a.a1.map((x, i) => x + a.a2[i]), a.wall || a.ground];
