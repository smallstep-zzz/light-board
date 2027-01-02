// 스테이지들의 막. 색은 모두 한 팔레트(먹남·군청·얼음청·보라·자홍·주황·호박·빨강)의 선형값이다.
const INK = [.004, .007, .028], NAVY = [.010, .026, .11], BLUE = [.03, .17, .8], ICE = [.13, .78, 1], VIO = [.42, .12, 1], MAG = [1, .07, .42], ORG = [1, .2, .02], AMB = [1, .55, .06], RED = [.95, .03, .05], WHT = [.8, .93, 1];
const m = (a, k) => a.map((x) => x * k);
/** fog 짙기, heat 열 무늬, caus 물결 빛, wet 길의 비침, amb 하늘빛, city 먼 불빛, head 전조등, cut 넘어가는 모양, tear 막 중간에 잠깐 비집고 들어오는 하늘(네온 사막과 골목 하늘에서만) */
const act = (o) => ({ ink: INK, ground: NAVY, fog: .0022, heat: 0, caus: 0, wet: .8, amb: 1, city: .5, head: 1, leak: 0, town: 0, tree: 0, tube: 0, ball: 0, show: [], set: null, dir: [-.3, .5, -.8], ...o });
const HILL = [
  act({ sky: 0, name: "별밤", ground: m(NAVY, .5), a1: WHT, a2: ICE, key: m(ICE, .25), glow: WHT, fog: .0016, wet: .9, amb: 1.3, head: 1.5, cut: 0, town: .35, tree: .3, tube: .1 }),
  act({ sky: 1, name: "틈새 하늘", a1: VIO, a2: AMB, key: m(ICE, 1.3), glow: ORG, dir: [-.6, .6, -.4], fog: .0018, city: .4, head: .9, cut: 1, town: 1, tube: .5 }),
  act({ sky: 2, name: "질주", ink: [.012, .004, .02], ground: [.05, .008, .03], a1: ORG, a2: MAG, key: m(ORG, .9), glow: ICE, dir: [.8, .25, -.4], fog: .0026, wet: 1, city: 1, head: 1, cut: 4, town: .8, tube: .7 }),
  act({ sky: 3, name: "열", ink: [.006, .02, .07], ground: [.02, .09, .32], a1: AMB, a2: ORG, key: m(WHT, .9), glow: MAG, fog: .0024, heat: 1, wet: .45, amb: .9, city: 0, head: .25, cut: 2, tree: .6, ball: .5, town: .25 }),
  act({ sky: 4, name: "큰 달", ground: [.03, .012, .07], a1: AMB, a2: VIO, key: m(AMB, 1.8), glow: VIO, dir: [.05, .35, -1], fog: .0020, wet: 1, amb: .9, city: .8, head: .7, cut: 0, tree: .7, town: .25 }),
  act({ sky: 5, name: "새벽 안개", ink: [.03, .02, .09], ground: [.05, .04, .17], a1: MAG, a2: ICE, key: m([1, .5, .62], .7), glow: AMB, dir: [.4, .3, -.9], fog: .0075, wet: .7, amb: .9, city: .1, head: 1.7, cut: 3, tree: .5, town: .45 }),
  act({ sky: 6, name: "수족관", ink: [.002, .018, .05], ground: [.005, .05, .14], a1: ICE, a2: VIO, key: m(ICE, 1), glow: ORG, dir: [.1, 1, -.2], fog: .0036, caus: 1, wet: .7, amb: 1.2, city: .15, head: 1, cut: 3, tree: .8, ball: .2, show: ["sea"] }),
  act({ sky: 7, name: "먼 우주", ink: [.01, .003, .035], ground: [.03, .008, .10], a1: MAG, a2: ICE, key: m(MAG, .8), glow: ICE, dir: [-.7, .5, -.6], fog: .0018, wet: 1, amb: 1.2, city: .7, head: 1.2, cut: 2, tube: .5, ball: .6, town: .2 }),
  act({ sky: 8, name: "섬광", ink: [.008, .02, .08], ground: [.02, .08, .36], a1: ICE, a2: ORG, key: m(WHT, 2), glow: RED, dir: [.3, .5, -1], fog: .0030, wet: 1, amb: .8, city: .1, head: .5, leak: 1, cut: 1, tube: .5, town: .5 }),
];
const GOLD = [1, .62, .12], TEAL = [.02, .75, .62], BRICK = [.20, .055, .035], WARM = [1, .50, .16];
/** a3 셋째 빛, wall 건물 바탕, wind 옆바람, show 막마다 켜는 볼거리(show.js), set 거리 모양 */
const vegas = (o) => act({ set: "vegas", a3: GOLD, wall: [.035, .014, .07], fog: .0016, city: 1, wet: 1, ...o });
const VEGAS = [
  vegas({ sky: 0, tear: 5, name: "네온 거리", a1: MAG, a2: ICE, key: m(VIO, .5), glow: AMB, cut: 0, }),
  vegas({ sky: 1, tear: 3, name: "유성우 쇼", ground: [.010, .04, .10], a1: ORG, a2: ICE, key: m(ORG, 1.1), glow: ICE, dir: [.5, .3, -.8], back: 13, cut: 0, show: ["meteor"] }),
  vegas({ sky: 2, tear: 0, name: "모래 강풍", ink: [.03, .014, .03], ground: [.09, .045, .06], wall: [.09, .035, .05], a1: AMB, a2: MAG, key: m([1, .5, .3], .8), glow: ICE, dir: [.7, .4, -.5], fog: .0050, city: .3, head: 1.6, cut: 4, wind: 2.6, show: ["dust", "card"] }),
  vegas({ sky: 3, tear: 1, name: "허리케인", ink: [.035, .012, .008], ground: [.10, .04, .02], wall: [.15, .06, .03], a1: [1, .72, .45], a2: ORG, key: m([1, .62, .38], .75), glow: ICE, dir: [.3, .35, -1], fog: .0034, wet: .7, city: 0, head: 1.4, cut: 3, wind: 1.7, farm: 1, show: ["dust", "plank"] }),
  vegas({ sky: 4, tear: 1, name: "분수 쇼", ground: [.016, .02, .10], a1: ICE, a2: GOLD, a3: MAG, key: m(GOLD, .8), glow: RED, back: 15, cut: 1, show: ["fountain"] }),
  vegas({ sky: 5, tear: 4, name: "잭팟", ground: [.03, .01, .08], a1: GOLD, a2: MAG, a3: AMB, key: m(GOLD, .9), glow: VIO, back: 9, cut: 2, show: ["coin"] }),
];
const seoul = (o) => act({ set: "seoul", a1: MAG, a2: ICE, a3: WARM, wall: BRICK, homes: ["villa0", "villa1", "villa0", "villa2", "hanok"], fog: .0028, city: .9, wet: .9, ...o });
const ALLEY = [
  seoul({ sky: 0, tear: 4, name: "해 질 녘 골목", ground: [.04, .02, .07], a1: ORG, a2: ICE, key: m([1, .36, .16], 1.3), glow: ICE, dir: [.3, .25, -1], cut: 0, }),
  seoul({ sky: 1, tear: 3, name: "졸린 해", ink: [.012, .02, .06], ground: [.05, .035, .08], a1: AMB, a2: MAG, key: m(AMB, 1.3), glow: VIO, dir: [.12, .35, -1], cut: 3, }),
  seoul({ sky: 2, tear: 1, name: "이상한 행성", ground: [.02, .02, .10], a1: [.2, .4, 1], a2: [1, .10, .22], key: m([.2, .4, 1], 1.1), glow: AMB, dir: [.6, .5, -.7], cut: 0, }),
  seoul({ sky: 3, tear: 2, name: "펭귄 수족관", ink: [.002, .03, .045], ground: [.004, .07, .09], wall: [.04, .09, .08], a1: TEAL, a2: AMB, key: m([.3, 1, .9], 1.2), glow: ORG, dir: [.1, 1, -.2], fog: .0036, caus: .8, amb: 1.2, city: .2, cut: 3, show: ["penguin", "bubble", "sea"] }),
  seoul({ sky: 4, tear: 0, name: "비 오는 이태원", ground: [.02, .012, .06], a1: MAG, a2: TEAL, a3: AMB, homes: ["villa2", "villa3"], key: m(MAG, .5), glow: ICE, fog: .0042, wet: 1.25, head: 1.5, cut: 1, show: ["rain"] }),
  seoul({ sky: 5, tear: 5, name: "달토끼와 풍등", ground: [.03, .018, .08], a1: WARM, a2: VIO, key: m(WARM, .9), glow: MAG, dir: [-.3, .5, -1], fog: .0020, cut: 2, show: ["lantern"] }),
];
const PCH = [1, .42, .20], AQUA = [.10, .62, .66];
/** 새벽 산길. 막이 자연스럽게 이어져야 해서 하늘은 천천히 바뀌고(cut 5) 중간에 딴 하늘이 끼어들지 않는다.
 *  land [왼쪽 벼랑, 오른쪽 벼랑, 평평함, 풀 키(m)], open 지평선 아래도 하늘 그림(바다, 구름바다)이 보임, spot 위에서 비추는 조명, grass 풀빛, plant 심는 것 */
const dawn = (o) => act({ set: "dawn", soft: 1, a1: AQUA, a2: PCH, a3: AMB, ink: [.006, .010, .012], wall: [.05, .062, .052], ground: [.018, .026, .028], grass: [.05, .055, .03], city: 0, wet: .55, land: [0, 0, 0, .45], plant: "wood", cut: 5, ...o });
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
/** 별 그리는 거리. 마지막 막(꽃밭)은 trim만큼 짧다. sweep은 새 하늘이 다 덮기까지의 거리(m). lit 창과 가로등의 따뜻한 빛, stone 건물이 돌 조각으로 바뀐 정도, cobble 돌길, back 건물이 물러선 거리.
 *  land[0]이 1이면 왼쪽 집을 비우고 강으로 튼다, plant 집 대신 심는 나무.
 *  이 스테이지에서는 딴 하늘이 비집고 들어오지 않는다(main.js). 하늘은 막이 바뀔 때 끝까지 바뀐다 */
const canvas = (o) => act({ set: "canvas", a1: [.16, .42, 1], a2: WARM, a3: AMB, ink: [.004, .006, .018], ground: [.020, .024, .040], grass: [.05, .055, .07], city: 0, wet: .75, head: 1.1, land: [0, 0, 1, 0], cobble: 1, back: 11, lit: 0, stone: 0, ...o });
const CANVAS = [
  canvas({ sky: 0, name: "어두운 옛 거리", ground: [.010, .013, .026], key: [.026, .048, .095], glow: [.3, .55, 1], dir: [-.5, .6, -.5], fog: .0056, wet: .9, head: .9, lit: .34, cut: 5, soft: 1, show: ["spark"] }),
  canvas({ sky: 1, name: "강가의 별밤", a1: AMB, a2: ICE, ground: [.014, .028, .075], key: [.10, .19, .44], glow: AMB, dir: [-.4, .6, -.6], fog: .0020, wet: 1.1, lit: .62, back: 13, land: [1, 0, 1, 0], open: 1, cut: 9 }),
  canvas({ sky: 2, name: "사이프러스 길", a1: AMB, a2: ICE, ground: [.10, .095, .105], grass: [1.05, .50, .03], key: [.34, .38, .62], glow: AMB, dir: [-.4, .7, -.5], fog: .0022, wet: .55, lit: .30, land: [0, 0, 1, 1.05], cobble: 0, plant: "cypress", cut: 8 }),
  canvas({ sky: 3, name: "손잡고 걷는 밤", a1: AMB, a2: [.20, .36, 1], ground: [.020, .026, .110], key: [.15, .20, .66], glow: AMB, dir: [-.3, .6, -.6], fog: .0020, wet: 1.1, lit: .62, back: 19, cut: 6 }),
  canvas({ sky: 4, name: "소용돌이치는 밤", a1: AMB, a2: ICE, ground: [.014, .03, .085], key: [.16, .30, .62], glow: AMB, dir: [.3, .6, -.7], fog: .0022, wet: 1.1, lit: .72, back: 14, cut: 0 }),
  canvas({ sky: 5, name: "노란 들판의 해", a1: AMB, a2: [.10, .55, .62], ink: [.05, .06, .03], ground: [.10, .085, .055], grass: [.52, .36, .025], key: [1.25, 1.0, .62], glow: MAG, dir: [.2, .7, -.8], fog: .0022, wet: .5, head: .3, land: [0, 0, 1, .95], cobble: 0, open: 0, cut: 6, sweep: 53, show: ["petal"] }),
];
/** 소나기 언덕. 막이 바뀌면 구름이 걷히거나 몰려온다(cut 10). 비, 번개, 화성, 토끼의 때는 storm.js의 표가 uDay로 정한다. field 땅에 풀빛을 입힌 정도 */
const storm = (o) => act({ set: "storm", a1: [.80, .92, 1], a2: AMB, a3: GOLD, ink: [.02, .03, .02], wall: [.10, .10, .085], ground: [.030, .042, .056], grass: [.205, .215, .030], city: 0, wet: .45, land: [0, 0, 0, .50], field: 1, back: 0, soft: 1, cut: 5, sweep: 1, ...o });
const STORM = [
  storm({ sky: 0, name: "초록 언덕", key: [1.25, 1.12, .80], glow: WHT, dir: [-.55, .6, -.35], fog: .0014, head: .4 }),
  storm({ sky: 1, name: "소나기", key: [.16, .21, .26], glow: ICE, dir: [-.4, .8, -.3], fog: .0046, wet: 1.2, head: 1.4 }),
  storm({ sky: 2, name: "붉은 별", a1: [1, .72, .50], a2: ORG, ink: [.03, .010, .006], key: [.80, .27, .085], glow: ORG, dir: [0, .42, -1], fog: .0022, wet: .95, head: 1, cut: 10, sweep: 90 }),
  storm({ sky: 3, name: "공룡 인형", quiet: true, a1: GOLD, a2: [1, .30, .12], ink: [.020, .024, .034], key: [.11, .14, .19], glow: ICE, dir: [-.3, .8, -.5], fog: .0052, wet: 1.3, head: 1.5, cut: 10, sweep: 90 }),
  storm({ sky: 4, name: "달토끼", quiet: true, late: 206, a1: GOLD, a2: [1, .30, .12], ink: [.020, .024, .034], key: [.11, .14, .19], glow: ICE, dir: [-.3, .8, -.5], fog: .0052, wet: 1.3, head: 1.5 }),
  storm({ sky: 5, name: "무지개", quiet: true, key: [.75, .66, .50], glow: AMB, dir: [-.5, .42, -.8], fog: .0036, wet: .40, head: .5, cut: 10, sweep: 120 }),
];
/** 거울 사막. 바닥은 셋이다: lit 1 주차장, stone 1 얼음, cobble 1 밤 거리(salt.js가 읽는다). 바다, 고래, 문의 때도 salt.js가 정한다 */
/** 거울 사막의 자리(m): 고래 입술, 배 속 끝, 백화점에 들어가는 문과 나가는 문 */
export const LIPS = 904, HOLE = 1110, IN = 1260, EXIT = 2400;
const salt = (o) => act({ set: "salt", a1: WHT, a2: AMB, a3: GOLD, city: 0, land: [0, 0, 1, 0], soft: 1, cut: 5, spin: 1, sweep: 60, lit: 0, stone: 0, cobble: 0, ...o });
const SALT = [
  salt({ sky: 0, name: "지하주차장", ink: [.010, .011, .012], wall: [.12, .125, .13], ground: [.028, .030, .033], a2: [1, .72, .12], key: [.012, .014, .016], glow: WHT, dir: [.1, 1, -.2], fog: .0036, wet: 1, head: .7, lit: 1 }),
  salt({ sky: 1, name: "바다가 된 주차장", ink: [.002, .018, .028], wall: [.03, .07, .065], ground: [.006, .045, .055], a1: [.06, .62, .58], a2: AMB, key: [.15, .48, .47], glow: ORG, dir: [.1, 1, -.2], fog: .0046, caus: .55, amb: 1.2, lit: 1, sweep: 150, cut: 3, show: ["bubble"] }),
  salt({ sky: 2, name: "얼음 바다", quiet: true, late: HOLE - 960 + 12, next: IN - 960 + 14, ink: [.006, .014, .022], wall: [.05, .08, .10], ground: [.010, .026, .036], a1: [.10, .62, .56], a2: ORG, key: [.10, .19, .22], glow: ICE, dir: [-.35, .55, -.75], fog: .0016, head: .75, stone: 1, sweep: 8 }),
  salt({ sky: 3, name: "백화점", quiet: true, ink: [.05, .045, .04], wall: [.36, .33, .30], ground: [.20, .18, .16], a1: AMB, a2: ICE, key: [.36, .30, .23], glow: AMB, dir: [.1, 1, .2], fog: .0005, head: .2, stone: 1, sweep: 8 }),
  salt({ sky: 4, name: "출구로", quiet: true, ink: [.05, .045, .04], wall: [.36, .33, .30], ground: [.20, .18, .16], a1: AMB, a2: ICE, key: [.36, .29, .21], glow: AMB, dir: [.1, 1, .2], fog: .0005, head: .2, stone: 1, sweep: 8 }),
  salt({ sky: 5, name: "오로라", ink: [.006, .014, .022], wall: [.05, .08, .10], ground: [.010, .026, .036], a1: [.10, .62, .56], a2: [.62, .30, .95], key: [.10, .19, .22], glow: ICE, dir: [-.35, .55, -.75], fog: .0016, head: .75, stone: 1, sweep: 8 }),
];
/** 종이 달밤: 얇은 것에 빛이 들면 살아난다. 호이안의 비단 등에서 카파도키아의 열기구까지, 막마다 그 한 문장에 답한다. 소품과 바닥은 paper.js, 하늘은 sky.js의 PAPER. over: 하늘이 바뀌는 초 */
const paper = (o) => act({ set: "paper", soft: 1, land: [0, 0, 1, 0], cut: 11, over: 1.7, city: 0, wet: .1, amb: 1.2, fog: .0015, head: .8, ...o });
const PAPER = [
  paper({ sky: 0, name: "종이 도시", late: 150, ink: [.010, .014, .045], ground: [.045, .052, .105], grass: [.050, .078, .21], a1: [.55, .75, 1], a2: AMB, key: [.24, .30, .48], glow: WHT, dir: [0, .45, -.85] }),
  paper({ sky: 1, name: "먹물 잉어", ink: [.12, .118, .11], ground: [.040, .043, .055], a1: [.75, .72, .64], a2: [.90, .12, .06], key: [.42, .41, .38], glow: WHT, fog: .0030, dir: [0, .5, -.8] }),
  paper({ sky: 2, name: "불꽃 숲", ink: [.050, .014, .008], ground: [.030, .022, .020], a1: [1, .46, .12], a2: [1, .24, .06], key: [.72, .30, .12], glow: ORG, dir: [0, .4, -.85] }),
  paper({ sky: 3, name: "빛의 협곡", ink: [.050, .028, .062], ground: [.27, .160, .165], a1: [1, .74, .48], a2: [1, .58, .36], key: [.62, .46, .42], glow: AMB, fog: .0018, dir: [0, .8, .45] }),
  paper({ sky: 4, name: "빛이 드는 창", ink: [.016, .014, .034], ground: [.050, .050, .068], a1: [.75, .85, 1], a2: [1, .70, .30], key: [.52, .52, .66], glow: MAG, wet: .8, dir: [0, .4, -.9] }),
  paper({ sky: 5, name: "책상 위의 달", ink: [.040, .020, .012], ground: [.20, .030, .038], a1: [1, .72, .34], a2: AMB, key: [.86, .54, .28], glow: AMB, fog: .0012, dir: [0, .5, -.85] }),
];
/** 스르르 잠든 밤: 잠들수록 몸이 가벼워진다. 페로 제도의 저녁에 누워 라벤더 밭의 아침에 깬다. 길과 소품과 구멍은 clock.js, 하늘은 sky.js의 CLOCK */
const clock = (o) => act({ set: "clock", soft: 1, land: [0, 0, 1, 0], cut: 12, city: 0, wet: .4, amb: 1.2, fog: .0017, head: .8, glow: AMB, a2: AMB, ...o });
const CLOCK = [
  clock({ sky: 0, name: "이불 언덕", grass: [.040, .070, .036], land: [0, 0, 1, .55], late: 150, ink: [.016, .024, .062], ground: [.13, .15, .24], a1: [1, .80, .48], a2: [.62, .74, 1], key: [.66, .70, .88], dir: [0, .55, -.8] }),
  clock({ sky: 1, name: "털실 바다", ink: [.020, .024, .075], ground: [.115, .125, .20], a1: [.95, .72, .48], key: [.92, .70, .62], glow: AMB, dir: [.35, .6, -.6] }),
  clock({ sky: 2, name: "홍차 노을", ink: [.060, .018, .006], ground: [.40, .375, .345], a1: [1, .66, .26], key: [1.0, .62, .34], glow: ORG, dir: [0, .35, -.9] }),
  clock({ sky: 3, name: "건반 설원", ink: [.010, .018, .050], ground: [.275, .30, .37], a1: [.45, .95, .90], a2: [.75, .50, 1], key: [.42, .54, .78], glow: ICE, dir: [-.4, .6, -.5] }),
  clock({ sky: 4, name: "뒤집힌 도시", ink: [.018, .012, .040], ground: [.020, .022, .034], a1: [1, .42, .62], a2: [.45, .75, 1], key: [.40, .34, .56], glow: MAG, wet: 1, dir: [.2, .6, -.7] }),
  clock({ sky: 5, name: "민들레 들판", grass: [.20, .24, .060], land: [0, 0, 1, .95], ink: [.050, .036, .022], ground: [.27, .205, .145], a1: [1, .86, .60], key: [.98, .74, .50], glow: AMB, dir: [0, .4, -.9] }),
];
/** 파도 속으로: 모든 것은 파도다. 물 → 소리 → 향기 → 돌 → 자기 → 무게 → 빛. 소품과 바닥은 shell.js, 하늘은 sky.js의 SHELL */
const shell = (o) => act({ set: "shell", soft: 1, land: [0, 0, 1, 0], cut: 12, over: 1.7, city: 0, wet: .3, amb: 1.2, fog: .0015, head: .8, glow: AMB, ...o });
const SHELL = [
  shell({ sky: 0, name: "파도의 속", late: 150, ink: [.012, .055, .065], ground: [.040, .050, .054], a1: [.62, 1, .94], a2: [1, .92, .70], key: [.66, .78, .74], dir: [.45, .55, -.7] }),
  shell({ sky: 1, name: "메아리 심해", ink: [.002, .012, .020], ground: [.022, .036, .044], a1: [.25, .95, .85], a2: [.42, .52, 1], key: [.10, .22, .26], glow: ICE, head: 1.1, dir: [0, .8, -.5] }),
  shell({ sky: 2, name: "향기의 강", ink: [.040, .018, .030], ground: [.125, .095, .115], a1: [1, .56, .66], a2: [1, .76, .40], key: [.84, .56, .50], glow: MAG, dir: [-.3, .6, -.7] }),
  shell({ sky: 3, name: "돌이 된 파도", ink: [.30, .24, .20], ground: [.42, .23, .13], a1: [1, .80, .50], a2: [1, .94, .82], key: [1.15, .90, .64], fog: .0010, dir: [-.45, .55, -.55] }),
  shell({ sky: 4, name: "자석 들판", ink: [.016, .017, .022], ground: [.105, .108, .118], a1: [1, .28, .20], a2: [.30, .55, 1], key: [.66, .68, .74], glow: ICE, dir: [.3, .6, -.7] }),
  shell({ sky: 5, name: "떠 있는 바다", ink: [.014, .016, .046], ground: [.060, .062, .10], a1: [.58, .78, 1], a2: [1, .70, .50], key: [.55, .55, .74], glow: ICE, dir: [0, .55, -.8] }),
];
/** 씨앗 하나: 작은 것이 자라 하늘이 된다. 타프롬의 뿌리에서 시작해 바오밥 거리의 저녁으로 나온다. 소품과 바닥은 seed.js, 하늘은 seedsky.js */
const seed = (o) => act({ set: "seed", soft: 1, land: [0, 0, 1, 0], cut: 12, over: 1.7, city: 0, wet: .3, amb: 1.2, fog: .0016, head: .8, glow: AMB, ...o });
const SEEDS = [
  seed({ sky: 0, name: "뿌리의 문", late: 150, ink: [.050, .070, .050], ground: [.11, .11, .075], a1: [1, .84, .48], a2: [.72, 1, .60], key: [.98, .84, .54], fog: .0030, dir: [.10, .42, -.8] }),
  seed({ sky: 1, name: "흙 속의 대화", ink: [.012, .007, .004], ground: [.085, .050, .028], a1: [1, .66, .28], a2: [.50, 1, .72], key: [.26, .18, .11], head: 1.1, dir: [0, .8, -.5] }),
  seed({ sky: 2, name: "이슬 속의 세계", ink: [.10, .16, .050], ground: [.10, .20, .040], a1: [1, .96, .66], a2: [.70, 1, .86], key: [1.10, 1.02, .70], dir: [.34, .62, -.70] }),
  seed({ sky: 3, name: "잎맥의 도시", ink: [.085, .070, .020], ground: [.20, .24, .070], a1: [1, .80, .40], a2: [1, .94, .66], key: [1.02, .86, .48], glow: ORG, dir: [.16, .50, -.80] }),
  seed({ sky: 4, name: "나이테 음반", ink: [.055, .030, .015], ground: [.30, .18, .090], a1: [1, .78, .46], a2: [1, .90, .70], key: [.96, .74, .48], dir: [-.35, .60, -.65] }),
  seed({ sky: 5, name: "서리의 정원", ink: [.070, .105, .17], ground: [.17, .23, .31], a1: [.74, .92, 1], a2: [1, .74, .46], key: [.50, .62, .80], glow: ICE, dir: [.20, .50, -.80] }),
];
/** mix: 스테이지마다 다른 달릴 거리의 비율(track.js의 tricks) */
/** 바람의 들판: 바람은 보이지 않는 말떼다. 오르혼 계곡의 아침에서 시작해 카마르그의 새벽 물가로 나온다. 소품과 바닥은 wind.js, 하늘은 windsky.js */
const wind = (o) => act({ set: "wind", soft: 1, land: [0, 0, 1, 0], cut: 12, over: 3.6, city: 0, wet: .3, amb: 1.2, fog: .0009, head: .7, glow: AMB, ...o });
const WINDS = [
  wind({ sky: 0, name: "아침 초원", late: 150, land: [0, 0, 1, .42], ink: [.05, .08, .04], ground: [.115, .19, .045], a1: [1, .96, .80], a2: [.80, 1, .90], key: [1.12, 1.02, .82], dir: [-.45, .62, -.45] }),
  wind({ sky: 1, name: "풀의 말", land: [0, 0, 1, 1.05], ink: [.10, .070, .025], ground: [.40, .26, .070], a1: [1, .84, .46], a2: [1, .95, .72], key: [1.25, .92, .52], dir: [-.40, .38, -.80] }),
  wind({ sky: 2, name: "구름의 말", land: [0, 0, 1, .26], ink: [.06, .09, .14], ground: [.15, .19, .065], a1: [1, 1, .94], a2: [.80, .94, 1], key: [1.22, 1.12, .98], dir: [.45, .62, -.55] }),
  wind({ sky: 3, name: "눈의 말", ink: [.16, .20, .27], ground: [.62, .68, .76], a1: [.62, .86, 1], a2: [1, .90, .70], key: [.86, .78, .64], glow: ICE, dir: [.10, .33, -.95] }),
  wind({ sky: 4, name: "별의 말", land: [0, 0, 1, .60], ink: [.008, .016, .030], ground: [.040, .070, .070], a1: [.62, .84, 1], a2: [1, .84, .58], key: [.075, .11, .18], glow: ICE, head: 1.1, dir: [-.2, .7, -.6] }),
  wind({ sky: 5, name: "물의 말", ink: [.12, .075, .080], ground: [.20, .14, .12], a1: [1, .78, .50], a2: [1, .90, .74], key: [1.12, .66, .40], dir: [.05, .20, -.97] }),
];
const hide = (o) => act({ set: "hide", soft: 1, land: [1, 0, 0, 0], cut: 12, over: 3.4, city: 0, wet: .3, amb: 1.2, fog: .0008, head: .6, glow: AMB, ...o });
/** 달토끼. 세 인형이 언제 무엇을 하는지는 hide.js의 이야기 표에 있다 */
const HIDES = [
  hide({ sky: 0, name: "무지개 산", late: 120, ink: [.09, .05, .045], ground: [.42, .20, .14], a1: [1, .90, .66], a2: [.66, 1, .92], key: [1.28, 1.16, .98], dir: [-.50, .60, -.35] }),
  hide({ sky: 1, name: "붉은 골짜기", land: [0, 1, .3, 0], ink: [.09, .035, .02], ground: [.42, .13, .065], a1: [1, .84, .52], a2: [.86, 1, .74], key: [1.24, 1.04, .82], dir: [-.55, .55, -.20] }),
  hide({ sky: 2, name: "해 지는 산", land: [.6, 0, .4, .62], grass: [.34, .150, .062], ink: [.07, .035, .015], ground: [.33, .150, .065], a1: [1, .80, .44], a2: [1, .92, .70], key: [1.28, .90, .50], dir: [.62, .42, -.45] }),
  hide({ sky: 3, name: "구름 위 추격", land: [0, 0, 1, 0], ink: [.10, .13, .17], ground: [.56, .60, .66], a1: [1, .94, .72], a2: [.74, .92, 1], key: [1.12, 1.06, .96], dir: [-.42, .66, -.40] }),
  hide({ sky: 4, name: "번개 치는 눈산", land: [.7, 0, .4, 0], ink: [.012, .020, .040], ground: [.16, .20, .30], a1: [1, .78, .42], a2: [.62, .82, 1], key: [.075, .11, .20], glow: ICE, head: 1.0, dir: [-.3, .7, -.5] }),
  hide({ sky: 5, name: "달이 온다", land: [1, 1, 0, 0], ink: [.075, .060, .055], ground: [.17, .16, .12], a1: [1, .74, .44], a2: [1, .90, .74], key: [1.24, 1.06, .82], head: .95, dir: [-.20, .34, -.80] }),
];
const tiny = (o) => act({ set: "tiny", soft: 1, land: [0, 0, 1, 0], cut: 12, over: 3.6, city: 0, wet: .4, amb: 1.2, fog: .0009, head: .6, glow: AMB, ...o });
/** 점점 작게. 카코르토크에서 시작해 부산 감천의 벽화 마을로 나온다. 때는 tiny.js에 있다 */
/** 점점 작게의 막이 시작하는 자리. 바다는 다른 막보다 길다 */
export const CUTS = [0, 480, 960, 1560, 1980, 2400];
const TINYS = [
  tiny({ sky: 0, name: "색칠한 마을", late: 170, ink: [.05, .08, .10], ground: [.30, .28, .26], a1: [1, .93, .76], a2: [.70, .94, 1], key: [1.20, 1.10, .94], dir: [-.55, .50, -.35] }),
  tiny({ sky: 1, name: "작업대 위의 마을", fog: .0011, ink: [.08, .09, .07], ground: [.24, .22, .09], a1: [1, .86, .56], a2: [1, .95, .80], key: [1.30, 1.05, .74], dir: [-.66, .52, -.35] }),
  tiny({ sky: 2, name: "블록 바다", over: 2.2, fog: .0010, ink: [.03, .08, .16], ground: [.03, .24, .50], a1: [1, .93, .62], a2: [.76, .95, 1], key: [1.26, 1.14, .92], dir: [.46, .58, -.50] }),
  tiny({ sky: 3, name: "블록 우주", over: 2.6, amb: 1.5, fog: .0004, ink: [.012, .014, .040], ground: [.05, .05, .11], a1: [.35, .80, 1], a2: [.80, .92, 1], key: [1.05, 1.0, 1.10], glow: ICE, head: 1, dir: [.52, .50, -.46] }),
  tiny({ sky: 4, name: "블록 야시장", amb: 1.7, fog: .0012, ink: [.10, .040, .050], ground: [.14, .09, .07], a1: [1, .68, .32], a2: [1, .82, .56], key: [.70, .62, .80], glow: ORG, head: 1.1, dir: [-.42, .56, -.50] }),
  tiny({ sky: 5, name: "벽화 마을", fog: .0011, amb: 1.0, ink: [.13, .11, .10], ground: [.30, .27, .24], a1: [1, .90, .62], a2: [.70, .95, .94], key: [1.10, .94, .74], dir: [.46, .44, -.62] }),
];
const choco = (o) => act({ set: "choco", soft: 1, land: [0, 0, 1, 0], cut: 12, over: 3.6, city: 0, wet: .4, amb: 1.3, fog: .0014, head: .6, glow: AMB, ...o });
/** 달콤한 굴뚝. 콩을 말리는 추아오에서 시작해 초콜릿 힐로 나온다. 때는 choco.js에 있다 */
const CHOCOS = [
  choco({ sky: 0, name: "콩 말리는 광장", late: 170, ink: [.07, .10, .08], ground: [.26, .20, .12], a1: [1, .92, .70], a2: [1, .97, .88], key: [1.32, 1.12, .84], dir: [-.50, .56, -.36] }),
  choco({ sky: 1, name: "초콜릿 가게", fog: .0020, amb: 1.7, ink: [.085, .026, .036], ground: [.22, .09, .085], a1: [1, .74, .40], a2: [1, .88, .72], key: [1.24, .96, .72], glow: ORG, head: 1, dir: [.42, .60, -.50] }),
  choco({ sky: 2, name: "초콜릿 숲", fog: .0009, ink: [.090, .042, .034], ground: [.17, .080, .036], a1: [1, .88, .62], a2: [1, .94, .80], key: [1.16, 1.06, .92], dir: [.50, .42, -.62] }),
  choco({ sky: 3, name: "초콜릿 입히는 기계", fog: .0018, ink: [.085, .050, .046], ground: [.20, .15, .14], a1: [1, .46, .40], a2: [.62, 1, .86], key: [1.26, 1.02, .82], dir: [-.46, .54, -.52] }),
  choco({ sky: 4, name: "황금 포장실", fog: .0026, amb: 1.6, ink: [.09, .045, .014], ground: [.34, .24, .13], a1: [1, .80, .36], a2: [1, .92, .70], key: [1.30, 1.0, .60], dir: [.40, .62, -.50] }),
  choco({ sky: 5, name: "초콜릿 힐", fog: .0019, ink: [.13, .085, .05], ground: [.26, .15, .07], a1: [1, .84, .52], a2: [1, .92, .74], key: [1.42, .98, .60], dir: [.52, .34, -.64] }),
];
const hotel = (o) => act({ set: "hotel", soft: 1, land: [0, 0, 1, 0], cut: 12, over: 3.6, city: 0, wet: .4, amb: 1.3, fog: .0016, head: .7, glow: AMB, ...o });
/** 겨울 호텔. 바트가슈타인에서 시작해 란드바서 고가교 골짜기로 나온다. 때는 hotel.js에 있다 */
const HOTELS = [
  hotel({ sky: 0, name: "폭포 마을", late: 170, fog: .0024, amb: 1.6, ink: [.12, .13, .18], ground: [.42, .46, .54], a1: [1, .80, .50], a2: [.74, .90, 1], key: [.92, .74, .66], dir: [-.52, .40, -.56] }),
  hotel({ sky: 1, name: "분홍 앞마당", fog: .0016, ink: [.14, .085, .090], ground: [.34, .28, .24], a1: [1, .80, .62], a2: [1, .72, .74], key: [1.16, .92, .78], dir: [-.34, .62, .40] }),
  hotel({ sky: 2, name: "붉은 복도", fog: .0034, amb: 1.15, ink: [.11, .034, .030], ground: [.30, .13, .11], a1: [1, .78, .40], a2: [1, .84, .66], key: [.80, .64, .52], dir: [.10, .86, -.40] }),
  hotel({ sky: 3, name: "온천탕", fog: .0050, amb: 1.15, ink: [.13, .20, .19], ground: [.20, .36, .35], a1: [1, .84, .52], a2: [.66, 1, .94], key: [1.08, .94, .76], dir: [.12, .72, -.60] }),
  hotel({ sky: 4, name: "케이블카가 엇갈리는 산", fog: .0018, amb: 1.5, ink: [.025, .045, .10], ground: [.30, .38, .54], a1: [1, .78, .42], a2: [.62, .84, 1], key: [.46, .58, .86], glow: ICE, head: 1.1, dir: [-.40, .50, -.58] }),
  hotel({ sky: 5, name: "돌다리 골짜기", fog: .0011, ink: [.12, .13, .14], ground: [.15, .16, .09], a1: [1, .88, .60], a2: [.76, .94, 1], key: [1.36, 1.08, .80], dir: [.56, .44, -.50] }),
];
/** scenes: 둘레가 바뀌는 자리(m). 점프대에서 거기에 내려앉는다(track.js의 doors). 적지 않으면 막이 바뀌는 자리마다 */
/** lands: 시작하고 끝나는 세상의 곳이 있는 나라. 곳의 이름은 words.js의 places */
/** 보류한 스테이지(held)는 이 맥과 집 안 주소에서만 보인다. 게시본에는 그 파일도 올리지 않는다 */
const HOME = !globalThis.location || /^(localhost|\[::1\]|127\.|10\.|192\.168\.)|\.local$/.test(location.hostname);
export const STAGES = [{ key: "hill", mix: { over: 0.5, wavy: 0.35, ramps: ["ramp", "ramp", "kick"], bump: .15, rail: .34, pad: .22, slick: 0 }, name: "별 언덕", to: "별 언덕으로", acts: HILL }, { key: "vegas", act: 780, mix: { over: 0.7, wavy: 0.35, ramps: ["ramp", "long", "long"], bump: .55, rail: .12, pad: .40, slick: 0 }, name: "네온 사막", to: "네온 사막으로", acts: VEGAS }, { key: "seoul", act: 780, mix: { over: 0.5, wavy: 0.4, ramps: ["ramp", "kick", "kick"], bump: .20, rail: .50, pad: .12, slick: .15 }, name: "골목 하늘", to: "골목 하늘로", acts: ALLEY }, { key: "dawn", mix: { over: 0.4, wavy: 0.45, ramps: ["ramp", "long", "kick"], bump: .10, rail: .22, pad: .15, slick: .45 }, name: "새벽 산길", to: "새벽 산길로", acts: DAWN }, { key: "canvas", mix: { over: 0.4, wavy: 0.45, ramps: ["kick", "long", "ramp"], bump: .25, rail: .28, pad: .30, slick: .15 }, name: "별 그리는 거리", to: "별 그리는 거리로", acts: CANVAS, bendy: true, from: 300, trim: .44 }, { key: "storm", scenes: [480, 960, 1440, 2400], mix: { over: 0.5, wavy: 0.7, ramps: ["long", "kick", "ramp"], bump: .15, rail: .20, pad: .18, slick: .60 }, name: "소나기 언덕", to: "소나기 언덕으로", acts: STORM, bendy: 2, pull: 5.5, best: "storm-6" }, { key: "salt", scenes: [480, LIPS, HOLE, IN, EXIT], mix: { over: 0.4, wavy: 0.35, ramps: ["ramp", "kick", "long"], bump: .30, rail: .38, pad: .25, slick: .20 }, best: "salt-3", clear: [LIPS, HOLE, IN], few: [0, 0, 2, 0, 1, 2], name: "거울 사막", to: "거울 사막으로", acts: SALT, bendy: 3 }, { key: "paper", scenes: [130, 480, 960, 1440, 1920, 2400, 2600], mix: { over: .5, wavy: .5, ramps: ["ramp", "long", "kick"], bump: .20, rail: .30, pad: .25, slick: .10 }, lands: ["VN", "TR"], clear: PAPER.map((_, i) => i * 480 + 276), name: "종이 달밤", to: "종이 달밤으로", acts: PAPER }, { key: "clock", scenes: [130, 480, 960, 1440, 1920, 2400, 2640], mix: { over: .5, wavy: .4, ramps: ["ramp", "kick", "long"], bump: .25, rail: .36, pad: .25, slick: .05 }, lands: ["FO", "FR"], clear: CLOCK.map((_, i) => i * 480 + 270), name: "스르르 잠든 밤", to: "스르르 잠든 밤으로", acts: CLOCK }, { key: "shell", scenes: [130, 480, 960, 1440, 1920, 2400, 2620], mix: { over: .5, wavy: .55, ramps: ["long", "ramp", "kick"], bump: .25, rail: .28, pad: .28, slick: .10 }, lands: ["PT", "MV"], clear: SHELL.map((_, i) => i * 480 + 272), name: "파도 속으로", to: "파도 속으로로", acts: SHELL }, { key: "seed", scenes: [130, 480, 960, 1440, 1920, 2400, 2620], mix: { over: .5, wavy: .5, ramps: ["ramp", "long", "kick"], bump: .25, rail: .28, pad: .28, slick: .10 }, lands: ["KH", "MG"], clear: SEEDS.map((_, i) => i * 480 + 272), name: "씨앗 하나", to: "씨앗 하나로", acts: SEEDS }, { key: "wind", course: 4, scenes: [480, 960, 1440, 1920, 2400, 2620], mix: { over: .5, wavy: .6, ramps: ["long", "long", "ramp"], bump: .15, rail: .16, pad: .30, slick: .05 }, lands: ["MN", "FR"], clear: WINDS.map((_, i) => i * 480 + 272), few: [1, 1, 1, 1, 1, 1], name: "바람의 들판", to: "바람의 들판으로", acts: WINDS }, { key: "hide", course: 5, scenes: [480, 960, 1440, 1920, 2400, 2620], mix: { over: .5, wavy: .6, ramps: ["ramp", "long", "kick"], bump: .20, rail: .20, pad: .28, slick: .10 }, lands: ["PE", "CN"], clear: [660, 1250, 1908, 2556], few: [1, 1, 1, 1, 1, 1], name: "달토끼", to: "달토끼로", acts: HIDES }, { key: "tiny", course: 7, cuts: CUTS, walls: [[2478, 2566, -1], [2586, 2662, 1], [2676, 2752, 0]], scenes: [130, 480, 960, 1300, 1560, 1980, 2400], mix: { over: .5, wavy: .6, ramps: ["ramp", "kick", "long"], bump: .25, rail: .24, pad: .28, slick: .05 }, lands: ["GL", "KR"], clear: [236, 750, 1240, 1700, 2222], few: [1, 1, 1, 1, 1, 1], name: "점점 작게", to: "점점 작게로", acts: TINYS }, { key: "choco", held: true, course: 5, scenes: [130, 480, 960, 1440, 1920, 2400, 2620], mix: { over: .5, wavy: .55, ramps: ["kick", "ramp", "long"], bump: .22, rail: .24, pad: .28, slick: .10 }, lands: ["VE", "PH"], clear: [236, 740, 1140, 1290, 1700, 2330], few: [1, 1, 1, 1, 1, 1], name: "달콤한 굴뚝", to: "달콤한 굴뚝으로", acts: CHOCOS }, { key: "hotel", held: true, course: 6, scenes: [130, 480, 960, 1440, 1920, 2400, 2620], mix: { over: .5, wavy: .4, ramps: ["ramp", "long", "kick"], bump: .20, rail: .26, pad: .28, slick: .10 }, lands: ["AT", "CH"], clear: [300, 930, 1210, 1700, 2190], few: [1, 1, 1, 1, 1, 1], name: "겨울 호텔", to: "겨울 호텔로", acts: HOTELS }].filter((q) => HOME || !q.held);
/** 고르는 화면에 나오는 차례(STAGES의 번호). STAGES의 번호는 순위 서버와 저장된 기록이 쓰므로 차례를 바꿀 때는 여기만 고친다. 보류한 것은 게시본과 번호가 같도록 맨 뒤에 둔다 */
export const ORDER = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 0, 1, 14, 15].filter((k) => STAGES[k]);
/** 주소의 ?stage=3 은 화면에 나오는 세 번째. 없거나 틀린 값이면 첫 번째 */
export const byOrder = (n) => ORDER[n - 1] ?? ORDER[0];
/** 셰이더로 넘기는 묶음 (vec3 열세 개) */
export const pack = (a) => [a.ink, a.ground, a.a1, a.a2, a.key, [a.fog, a.heat, a.caus], [a.wet, a.amb, a.city], a.dir, a.a3 || a.a1.map((x, i) => x + a.a2[i]), a.wall || a.ground, [a.open || 0, a.soft || 0, a.field ?? a.land?.[2] ?? 0], a.grass || a.ground, [a.lit || 0, a.stone || 0, a.cobble || 0]];
