import * as T from "three";
import { GLTFLoader } from "../vendor/loaders/GLTFLoader.js";
import { ACT, BEND, TURNS, actAt, at, edge, roadY, slopeX, slopeY, stretch, turnX } from "./track.js";
import { BALANCE } from "./balance.js";
import { pilot, start } from "./play.js";
import { advance, begin, course, pack } from "./run.js";
import { board, finished, intro, ticket } from "./rank.js";
import { ORDER, STAGES, byOrder } from "./acts.js";
import { MPH, place, secs, t as say } from "./lang.js";
import { U, buildWorld, setAct } from "./world.js";
import { buildRider } from "./rider.js";
import { buildFx } from "./fx.js";
import { buildPace } from "./pace.js";
import { buildPost } from "./post.js";
import { buildAudio } from "./audio.js";
import { buildShow } from "./show.js";
import { buildStorm } from "./storm.js";
import { buildClock } from "./clock.js";
import { buildShell } from "./shell.js";
import { buildSeed } from "./seed.js";
import { buildWind } from "./wind.js";
import { buildHide } from "./hide.js";
import { buildTiny } from "./tiny.js";
import { buildPaper } from "./paper.js";
import { buildHome, cue } from "./home.js";
import { buildTricks } from "./tricks.js";
import { down, move, pad, press, read, roll, up, wheel } from "./touch.js";

const $ = (q) => document.querySelector(q), cl = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let stage = byOrder(new URLSearchParams(location.search).get("stage")), acts = STAGES[stage].acts; let hard = (() => { try { return localStorage.getItem("light-board-level") === "hard"; } catch { return false; } })();   // 고른 난이도. 타고 있는 판의 난이도는 L.hard다
const beside = (d) => ORDER[(ORDER.indexOf(stage) + d + ORDER.length) % ORDER.length];
const bestKey = (k, h) => "light-board-best" + (k ? "-" + (STAGES[k].best || STAGES[k].key) : "") + (h ? (STAGES[k].act ? "-" + STAGES[k].act : "") : "-easy");  // 예전 기록은 조작이 같은 어려움이 잇는다
const num = (n) => Math.round(n).toLocaleString("en-US"), store = { high: (h, v) => { const k = bestKey(stage, h) + "-score"; try { if (v !== undefined) localStorage.setItem(k, v); return +localStorage.getItem(k) || 0; } catch { return v || 0; } }, get: (h, k = stage) => { try { return +localStorage.getItem(bestKey(k, h)) || 0; } catch { return 0; } }, set: (h, v) => { try { localStorage.setItem(bestKey(stage, h), v); } catch { /* 저장이 막혀도 놀 수 있다 */ } } };
const r = new T.WebGLRenderer({ canvas: $("canvas"), antialias: false, powerPreference: "high-performance" }); r.autoClear = false; r.setClearColor(0, 1);
const load = (f) => new GLTFLoader().loadAsync(`./models/${f}.glb?v=11`), [gr, gb, ...gp] = await Promise.all(["rider-fit", "board", "props", "vegas", "alley", "dawn", "canvas"].map(load));
const { buildSalt } = STAGES.some((q) => q.key === "salt") ? await import("./salt.js") : { buildSalt: () => ({ size() {}, mirror() {}, update: () => ({}) }) };   // 보류한 스테이지는 있을 때만 부른다
/** 막의 길이가 고르지 않은 스테이지는 cuts에 막이 시작하는 자리를 적는다 */
const actOf = (s) => (STAGES[stage].cuts ? Math.max(0, STAGES[stage].cuts.findLastIndex((c) => s >= c)) : actAt(s)), from = (i) => STAGES[stage].cuts?.[i] ?? edge(i);
const world = buildWorld(gp.map((g) => g.scene)), show = buildShow(world, calm), storm = buildStorm(world, calm), _ = buildTricks(world), salt = buildSalt(world, calm), home = buildHome(world, calm), paper = buildPaper(world, calm, home), rider = buildRider(gr, gb), fx = buildFx(calm), post = buildPost(r, world.tri), sound = (() => { try { return [0, 1].map((i) => (localStorage.getItem("light-board-sound") ?? "11")[i] !== "0"); } catch { return [true, true]; } })(), audio = buildAudio([...sound]), cam = new T.PerspectiveCamera(66, 1, .1, 1200); fx.scene.add(rider.root, storm.front); world.floor = salt.floorM; let clock, shell, sprout, plain, seek, small; world.floors = { hide: (seek = buildHide(world, calm)).floorM, wind: (plain = buildWind(world, calm)).floorM, seed: (sprout = buildSeed(world, calm)).floorM, shell: (shell = buildShell(world, calm, home)).floorM, paper: paper.floorM, clock: (clock = buildClock(world, calm, home)).floorM, tiny: (small = buildTiny(world, calm)).floorM };   // 바닥까지 제 것을 쓰는 스테이지
/** 혼자 다 갖춘 스테이지: 이름과 짓는 것 */
const has = (k) => STAGES.some((q) => q.key === k), guests = [];   // 보류한 스테이지는 있을 때만 부른다
if (has("choco")) guests.push(["choco", (await import("./choco.js")).buildChoco(world, calm)]); if (has("hotel")) guests.push(["hotel", (await import("./hotel.js")).buildHotel(world, calm)]);

const PHONE = matchMedia("(pointer: coarse)").matches && Math.min(innerWidth, innerHeight) < 600, FULL = Math.min(devicePixelRatio, PHONE ? 2 : 1.5); let scale = FULL; const pace = buildPace(FULL);   // 느린 기기에서는 scale만 줄인다. 마지막 그림은 늘 FULL로 펴서, 필름 알갱이가 굵어지지 않는다
const size = () => { const w = innerWidth, h = innerHeight; r.setPixelRatio(1); const out = Math.max(FULL, scale); r.setSize(Math.round(w * out), Math.round(h * out), false); post.size(Math.round(w * scale), Math.round(h * scale)); salt.size(Math.round(w * scale), Math.round(h * scale)); cam.aspect = w / h; }; addEventListener("resize", size); size();

let mode = "title", seed = 7, L = course(seed, 0), p = start(), t = 0, cur = 0, front = null, cutP = 1, flash = 0, kick = 0, punch = 0, shake = 0, tear = 0, camX = new T.Vector3(), camL = new T.Vector3(), camRoll = 0, bye = 0, pitch = 0, first = true, seen = 1, headI = 1, blink = 0, stroll = 0, bent = [0, 0], landed = 0, reached = 0;
const { FILL, FLOW, EASY, TURBO_LIGHT: SHINE, SPEED_BLUR: SMEAR } = BALANCE, dev = {};  // ?dev 로 열 때만 바깥에 보인다: 시험할 때 손과 시간을 대신한다
const glow = new T.Vector3(), tmp = new T.Vector3(), tmp2 = new T.Vector3();
let told = -1;
function jump(i) { cur = i; front = null; cutP = 1; setAct("uA", acts[i]); setAct("uB", acts[i]); U.uFront.value = -1e4; U.uSky.value.set(i, i, U.uSky.value.z); U.uP.value = 0; }
function pick(k) { if (k !== stage) { scale = pace.reset(); size(); } stage = k; acts = STAGES[k].acts; world.stage(k); audio.stage(k); const t = store.get(hard, k); $("#stages b").textContent = STAGES[k].name; $("#stages small").textContent = t ? secs(t, 1) : ""; document.querySelectorAll("#ticks button").forEach((b, i) => b.setAttribute("aria-pressed", ORDER[i] === k)); document.querySelectorAll("#stages nav>button").forEach((b, i) => { b.ariaLabel = STAGES[beside(i ? 1 : -1)].name; }); }
function fresh(s = 0) { L = course(seed, stage, hard); p = begin(L); document.body.dataset.level = hard ? "hard" : "easy"; $("#later").hidden = true; document.querySelectorAll("[data-t=light]").forEach((e) => { e.textContent = say("light").replace("50", Math.round(FILL / (hard ? 1 : EASY))); }); log = null; told = -1; been = s > 100 ? 1 : 0; if (s) { p.s = s; p.v = 34; while (p.ti < L.things.length && L.things[p.ti].s < s) p.ti++; while (p.oi < L.orbs.length && L.orbs[p.oi].s < s) p.oi++; while (p.ii < L.items.length && L.items[p.ii].s < s) p.ii++; } jump(Math.min(acts.length - 1, actOf(s))); first = true; seen = 1; landed = cue.lead = 0; reached = actOf(p.s); tear = U.uTear.value = 0; flash = shake = kick = punch = finish = 0; world.reset(); fx.reset(); }
const title = (a, b, high) => { const c = $("#cap"); c.innerHTML = `<b>${a}</b><i>${b}</i>`; c.classList.toggle("high", high); c.classList.remove("on"); void c.offsetWidth; c.classList.add("on"); }, caption = (i) => title(acts[i].name, `${i + 1} / ${acts.length}`, !!acts[i].late);
let been = 0;   // 세상의 곳을 알린 횟수: 떠난 곳, 돌아온 곳

// 조작
const K = new Set(), LEFT = ["ArrowLeft", "KeyA"], RIGHT = ["ArrowRight", "KeyD"], DOWN = ["ArrowDown", "KeyS"], USE = ["ShiftLeft", "ShiftRight", "KeyE"], UP = ["ArrowUp", "KeyW"], any = (a) => a.some((k) => K.has(k)); let hop = false, zap = false, hand = pad(); const COARSE = matchMedia("(pointer: coarse)");
const go = () => { if (control === "tilt" && COARSE.matches && !asked && mode !== "pause") { audio.start(); return void allow().then(go); } if (mode === "title" || mode === "end") { audio.start(); run = ticket(); seed = run?.seed ?? (Math.random() * 1e9) | 0; audio.stage(stage); fresh(); hand = pad(COARSE.matches); log = []; mode = "play"; window.gtag?.("event", "play_start", { stage: STAGES[stage].key, level: hard ? "hard" : "easy" }); document.body.dataset.mode = "play"; if (!acts[0].late) caption(0); $("#coach").classList.remove("on"); document.querySelectorAll(".hint").forEach((e) => e.classList.remove("hint")); coach = teach(); } else if (mode === "pause") pause(false); };
const pause = (on) => { if (on && mode !== "play") return; mode = on ? "pause" : "play"; document.body.dataset.mode = mode; audio.pause(on); K.clear(); hand.fingers.clear(); thumbs.clear(); };

// 휴대폰 조작 고르기: drag 끌기, button 단추, tilt 돌리기
let control = "drag", asked = false, tilt = null; const thumbs = new Map(), keys = $("#keys"), CONTROLS = ["drag", "button", "tilt"];   // thumbs: 단추판에 댄 손가락 → { key, x }, tilt: 지금 돌린 각(도), 읽지 못하면 null
/** 기울기를 읽기 시작한다. 아이폰은 누른 순간에 허락을 물어야 한다 */
async function allow() {
  if (asked) return; asked = true; const D = window.DeviceOrientationEvent;
  try { if (D?.requestPermission && (await D.requestPermission()) !== "granted") throw 0; addEventListener("deviceorientation", (e) => { if (e.beta !== null) tilt = roll(e.beta, e.gamma, screen.orientation?.angle ?? (window.orientation + 360) % 360); }); await new Promise((f) => setTimeout(f, 600)); } catch { /* 허락하지 않으면 끌기로 탄다 */ }
  $("#notilt").hidden = tilt !== null; document.body.dataset.tilt = tilt === null ? "no" : "yes"; $("#rotate").textContent = say(tilt === null ? "notilt" : "rotate");
}
function steerBy(c) { control = CONTROLS.includes(c) ? c : "drag"; document.body.dataset.control = control; $(`#setup [value=${control}]`).checked = true; $("#notilt").hidden = true; thumbs.clear(); }
steerBy((() => { try { return localStorage.getItem("light-board-control"); } catch { return null; } })());
const leveled = () => { $(`#setup [value=${hard ? "hard" : "easy"}]`).checked = true; }; leveled();
/** 난이도: 제목 화면에서는 바로, 타던 판에서는 다음 판부터 바뀐다 */
$("#levels").addEventListener("change", (e) => { e.stopPropagation(); hard = e.target.value === "hard"; try { localStorage.setItem("light-board-level", e.target.value); } catch { /* 저장이 막혀도 이번에는 바뀐다 */ } if (mode === "title") { pick(stage); look(); } else $("#later").hidden = hard === L.hard; });
$("#setup").addEventListener("change", (e) => { steerBy(e.target.value); if (control === "tilt") { asked = asked && tilt !== null; allow(); } try { localStorage.setItem("light-board-control", control); } catch { /* 저장이 막혀도 이번에는 바뀐다 */ } });
/** 단추 방식: 화면 왼쪽 반을 누르면 왼쪽, 오른쪽 반을 누르면 오른쪽. 떼지 않고 넘어가도 된다. 숙이기나 미끄러지기에서 시작한 손가락은 옆으로 밀면 그쪽으로 돈다 */
const thumb = (e) => { const q = thumbs.get(e.pointerId); if (!q) return; const dx = e.clientX - q.from; q.x = control !== "button" ? 0 : q.key ? (Math.abs(dx) > 24 ? Math.sign(dx) : 0) : e.clientX < innerWidth / 2 ? -1 : 1; lit(); };
const lit = () => { const q = [...thumbs.values()]; for (const b of keys.children) b.classList.toggle("on", q.some((f) => f.key === b.dataset.k)); };
keys.addEventListener("pointerdown", (e) => { const k = e.target.closest("[data-k]")?.dataset.k; if (!k) return; e.preventDefault(); keys.setPointerCapture?.(e.pointerId); hand.on = true; thumbs.set(e.pointerId, { key: k, x: 0, from: e.clientX }); thumb(e); });
keys.addEventListener("pointermove", thumb); for (const n of ["pointerup", "pointercancel"]) addEventListener(n, (e) => { if (thumbs.delete(e.pointerId)) lit(); }); keys.addEventListener("contextmenu", (e) => e.preventDefault());
const knobs = ["#music", "#effects"].map($), dial = () => { knobs.forEach((b, i) => { b.checked = sound[i]; }); $("#mute").classList.toggle("shut", !sound[0] && !sound[1]); };
const turn = (i, v) => { sound[i] = v; audio.turn(i, v); dial(); try { localStorage.setItem("light-board-sound", sound.map(Number).join("")); } catch { /* 저장이 막혀도 이번에는 바뀐다 */ } };
const hush = () => { const v = !sound[0] && !sound[1]; turn(0, v); turn(1, v); }; dial(); knobs.forEach((b, i) => { b.onchange = () => turn(i, b.checked); });
for (const q of ["#sound", "#setup"]) $(q).addEventListener("beforetoggle", (e) => { if (e.newState === "open") pause(true); });
addEventListener("keydown", (e) => { if (e.metaKey || e.ctrlKey || e.target.closest?.("dialog")) return; if (e.code === "KeyM") return void hush(); if (document.querySelector(":popover-open")) return; if (["Escape", "KeyP"].includes(e.code)) { mode === "pause" ? pause(false) : pause(true); return; }
  if (mode === "title" && ["ArrowLeft", "ArrowRight"].includes(e.code)) { e.preventDefault(); return void flip(e.code === "ArrowLeft" ? -1 : 1); }
  if (e.target.closest?.("button") && ["Space", "Enter"].includes(e.code)) return; if ([...LEFT, ...RIGHT, ...DOWN, ...UP, "Space"].includes(e.code)) e.preventDefault(); if (e.repeat) return; if (mode !== "play") { if (["Space", "Enter"].includes(e.code) && !(mode === "end" && stroll < 1)) go(); return; } K.add(e.code); if (e.code === "Space") hop = true; if (USE.includes(e.code)) zap = true; });
addEventListener("keyup", (e) => K.delete(e.code)); addEventListener("blur", () => { K.clear(); pause(true); }); document.addEventListener("visibilitychange", () => document.hidden && pause(true));
// 스테이지 고르기: 화면 전체가 미리보기다. 화살표, 눈금, 방향키, 옆으로 쓸기로 넘긴다. LOOK는 그 스테이지다운 데(m)
const LOOK = { paper: 560, clock: 1000, shell: 150, seed: 640, wind: 640, hide: 690, tiny: 60, choco: 170, hotel: 640 }, SHOW = 340, demoAt = () => LOOK[STAGES[stage].key] ?? 60;   // 미리 보기는 SHOW(m, 약 10초)만 보여 주고 처음으로 돌아간다. 나머지는 타야 본다
const look = () => { const q = STAGES[stage]; fresh(demoAt()); intro(stage, hard, q.lands ? `${place(q, 0)[0]} → ${place(q, 1)[0]}` : "", () => mode === "title"); };
const choose = (k, way = Math.sign(ORDER.indexOf(k) - ORDER.indexOf(stage))) => { if (k === stage) return; pick(k); look(); for (const e of [cv, $("#stages p")]) e.animate([{ opacity: 0, transform: calm ? "none" : `translateX(${way * (e === cv ? 5 : 1.5)}%)` }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" }); };
const flip = (d) => choose(beside(d), d); document.querySelectorAll("#stages nav>button").forEach((b, i) => { b.onclick = () => flip(i ? 1 : -1); });
$("#ticks").append(...ORDER.map((k) => { const b = document.createElement("button"); b.ariaLabel = b.title = STAGES[k].name; b.onclick = () => choose(k); return b; }));
{ let from = null; addEventListener("pointerdown", (e) => { from = mode === "title" && !e.target.closest("dialog,[popover]") ? [e.clientX, e.clientY] : null; }); addEventListener("pointerup", (e) => { const x = from && e.clientX - from[0]; if (x && mode === "title" && Math.abs(x) > 48 && Math.abs(x) > 1.5 * Math.abs(e.clientY - from[1])) flip(x < 0 ? 1 : -1); from = null; }); }
$("#next").onclick = () => { pick(beside(1)); go(); }; $("#ranks").onclick = () => board.open(stage, hard); $("#save").onclick = () => board.open(stage, L.hard, "save"); $("#home").onclick = $("#quit").onclick = () => { if (mode === "pause") audio.pause(false); mode = "title"; document.body.dataset.mode = "title"; pick(stage); look(); }; $("#pocket").onpointerdown = (e) => { e.preventDefault(); zap = true; }; $("#hop").onpointerdown = (e) => { e.preventDefault(); hop = hand.hop = true; };
$("#go").onclick = go; $("#again").onclick = go; $("#resume").onclick = () => pause(false); $("#stop").onclick = (e) => { e.currentTarget.blur(); pause(true); };
const cv = r.domElement; cv.addEventListener("pointerdown", (e) => { if (mode === "play" && control === "button") { hand.on = true; thumbs.set(e.pointerId, { key: "", x: 0, from: 0 }); thumb(e); } else if (mode === "play") down(hand, e.pointerId, e.clientX, e.clientY, performance.now(), Math.min(innerWidth, innerHeight)); }); cv.addEventListener("pointermove", thumb); cv.addEventListener("pointermove", (e) => move(hand, e.pointerId, e.clientX, e.clientY, performance.now(), p)); addEventListener("pointerup", (e) => up(hand, e.pointerId, performance.now())); addEventListener("pointercancel", (e) => hand.fingers.delete(e.pointerId)); cv.addEventListener("contextmenu", (e) => e.preventDefault());
function hands() { const l = any(LEFT), g = any(RIGHT), j = hop, z = zap; hop = zap = false; if (K.size) hand.on = false; if (hand.on) {
    const h = read(hand, p, performance.now()), q = [...thumbs.values()], held = (k) => q.some((f) => f.key === k), x = cl(q.reduce((a, f) => a + f.x, 0), -1, 1), w = wheel(tilt ?? 0);
    if (control === "button") return { ...press(x, held("slide") || h.brake, held("tuck"), p), jump: h.jump, item: z };
    if (control === "tilt" && tilt !== null) return { ...press(w, held("slide") || h.brake, hand.fingers.size > 0 && Math.abs(w) < .25, p), jump: h.jump, item: z };
    return held("slide") ? { ...press(h.x, true, false, p), jump: h.jump, item: z } : { ...h, item: z };
  } return { x: g - l, brake: any(DOWN), tuck: any(UP), jump: j, item: z }; }

// 처음 타는 사람에게: 기울이기, 뛰기, 번개를 하나씩. 해내면 넘어가고, 안 해도 잠시 뒤 넘어간다. 끝까지 한 번 보면 다시 나오지 않는다
let coach = null;
function teach() {
  try { if (localStorage.getItem("light-board-taught")) return null; } catch { /* 저장이 막히면 판마다 나온다 */ }
  const touch = COARSE.matches, way = control === "tilt" && tilt === null ? "drag" : control;
  return { i: 0, t: -3.4, ok: false, steps: [
    { say: touch ? { drag: ["drag", "follow"], button: ["arrows", "lean"], tilt: ["tilts", "lean"] }[way] : ["← →", "lean"], did: (q) => Math.abs(q.x) > .3, at: "" },
    { say: [touch ? "up" : "space", "jump"], did: (q) => q.jump, at: touch ? "#hop" : "" },
    { say: [touch ? "bolt" : "Shift", "flash"], did: (q) => q.item, at: "#pocket" }] };
}
function guide(dt, input) {
  const c = coach, box = $("#coach"), q = c?.steps[c.i], off = () => { box.classList.remove("on"); document.querySelectorAll(".hint").forEach((e) => e.classList.remove("hint")); }; if (!c) return;
  if (p.done) { off(); coach = null; return; }
  c.t += dt; if (c.t < 0) return; c.ok ||= q.did(input);
  if (!box.classList.contains("on") && !c.shut) { const word = (k) => (/^[a-z]/.test(k) ? say(k) : k); box.children[0].textContent = word(q.say[0]); box.children[1].textContent = word(q.say[1]); box.classList.add("on"); if (q.at) document.querySelectorAll(q.at).forEach((e) => e.classList.add("hint")); }
  if (!c.shut && (c.t > 7 || (c.ok && c.t > 1.6))) { off(); c.shut = true; c.t = 6.2; }
  if (c.shut && c.t > 6.7) { c.i++; c.t = 0; c.ok = c.shut = false; if (c.i === c.steps.length) { coach = null; try { localStorage.setItem("light-board-taught", "1"); } catch { /* 저장이 막히면 다음에도 나온다 */ } } }
}

let finish = 0, run = null, log = null, sent = null;   // run: 서버가 준 표, log: 순위를 매길 조작 기록
function results() {
  const time = p.end, best = store.get(L.hard), top = best ? Math.min(best, time) : time, high = Math.max(store.high(L.hard), p.points); store.set(L.hard, top); store.high(L.hard, high); mode = "end"; stroll = 0; document.body.dataset.mode = "end";
  $("#res").innerHTML = `<dt>${say("time")}</dt><dd>${secs(time, 1)}</dd><dt>${say("got")}</dt><dd>${p.got} / ${L.orbs.length}</dd>${L.hard ? `<dt>${say("gold")}</dt><dd>${p.gold} / ${L.lines.length}</dd>` : ""}<dt>${say("score")}</dt><dd>${num(p.points)}</dd><dt>${say("high")}</dt><dd>${num(high)}</dd><dt>${say("hits")}</dt><dd>${p.hits}</dd><dt>${say("best")}</dt><dd>${secs(top, 1)}</dd>`; $("#next span").textContent = STAGES[beside(1)].to; $("#next").focus();
  board.result(stage, L.hard, sent);
}

function frame(dt) {
  dt = Math.round(dt * 1e6) / 1e6; t += dt; stroll += dt; const playing = mode === "play", auto = !playing || dev.auto; let input = dev.input ? dev.input : p.done ? { x: 0, brake: p.v > 9, tuck: false, jump: false, item: false } : auto ? pilot(p, L) : hands();
  if (playing && log && !p.done) input = pack(log, input, dt);
  advance(p, L, input, dt); if (playing) guide(dt, input);
  if (mode === "title" && p.s > demoAt() + SHOW) { look(); cv.animate([{ opacity: 0 }, { opacity: 1 }], 600); }
  for (const e of p.ev) { if (playing) audio.ev(e);
    if (e.e === "trick" && playing) praise(e); if (e.e === "line") { kick = Math.max(kick, .9); flash = calm ? 0 : .10; post.fin.tint.value.set(1, .78, .30); }
    if (e.e === "crash") { shake = 1; flash = calm ? 0 : .22; post.fin.tint.value.set(1, .12, .10); } if (e.e === "roll") shake = Math.max(shake, .55); if (e.e === "bounce") { kick = Math.max(kick, .45); shake = Math.max(shake, .2); } if (e.e === "land") shake = Math.max(shake, .15 + e.k * .45); if (e.e === "boost") kick = Math.max(kick, .55 + e.k * .5);
    if (e.e === "turbo") { kick = Math.max(kick, .5); flash = calm ? 0 : .07 * SHINE; post.fin.tint.value.set(1, .75, .25); } if (e.e === "smash") { shake = Math.max(shake, .4); flash = calm ? 0 : .12; }
    if (e.e === "burst") { kick = 1.3; }
    if (e.e === "finish" && playing) { finish = 2.2; sent = finished(run, stage, L.hard, log); sent.catch(() => {}); } }
  if (playing && finish > 0 && (finish -= dt) <= 0) results();

  // 막 넘기기: 색은 길을 따라 지평선으로 달려가고, 하늘은 cut 모양으로 바뀐다
  // 막은 점프대에서 내려앉는 순간에 바뀐다. 100km/h면 딱 막의 경계이고, 더 느리거나 빠르면 앞뒤로 조금 옮긴다. 큰 굽이가 있는 스테이지는 도는 거리로 바뀌므로 그대로 둔다
  if (p.ev.some((e) => e.e === "land")) { landed = p.s; const o = L.things.find((o) => o.scene && p.s > o.s && p.s < o.scene); if (o) cue.lead = o.scene - p.s; }
  const leap = !STAGES[stage].bendy && L.things.find((o) => (STAGES[stage].cuts ? STAGES[stage].cuts.includes(o.scene) : o.scene % ACT === 0) && p.s > o.s && p.s < o.scene + 30); reached = Math.max(reached, leap ? actOf(leap.scene) - (landed > leap.s ? 0 : p.air || p.onRamp || p.s < leap.scene ? 1 : 0) : actOf(p.s));
  const act = Math.min(acts.length - 1, reached), local = Math.max(0, p.s - from(act));
  if (act !== cur && front === null) { setAct("uB", acts[act]); front = p.s + 6; cutP = 0; const soft = acts[act].soft; kick = soft ? .5 : 1.5; flash = soft ? 0 : calm ? .04 : .16; post.fin.tint.value.copy(U.uB.value[2]); U.uSky.value.set(cur, act, U.uSky.value.z); U.uCut.value.x = acts[act].cut; if (STAGES[stage].bendy) { const s = edge(act); U.uSweep.value.set((Math.atan(slopeX(s - 25)) + Math.atan(slopeX(s + BEND))) / 2, acts[act].spin || TURNS[act - 1]); } seen++; if (playing) { if (!acts[act].quiet) caption(act); audio.act(act, acts[act]); } }
  if (playing && STAGES[stage].lands && been < 2 && p.s > [4, 2690][been]) title(...place(STAGES[stage], been++), true);   // 정말 있는 곳임을 알아야 가 보고 싶어진다
  if (playing && acts[act].late < local && told < act) { told = act; caption(act); }
  if (playing && acts[act].next < local && told < act + .5) { told = act + .5; caption(act + 1); }   // 다음 막의 볼거리가 먼저 시작될 때   // 볼거리가 나올 때(late m) 맞춰 이름을 띄운다
  if (front !== null) { const soft = acts[act].soft; front += (p.v + (soft && !(acts[act].over < 2) ? 170 : 330)) * dt; cutP = STAGES[stage].bendy ? cl(local / (acts[act].sweep || 120), 0, 1) : Math.min(1, cutP + dt / (acts[act].over || (soft ? 4.5 : 1.7)));   // 큰 굽이가 있으면 도는 만큼 하늘이 바뀐다
    U.uFront.value = front; U.uP.value = cutP; if (cutP >= 1 && front > p.s + 780) jump(act); }
  // 비집고 들어오는 하늘: 막 중간에 한 번은 딴 하늘이, 끝나기 전에는 다음 하늘이 살짝 보였다가 닫힌다. 보이는 동안에는 바꿔치지 않는다
  { const q = local / ACT * 480, next = q > 340, on = front === null && acts[act].tear >= 0 && ((q > 190 && q < 300) || (q > 375 && q < 425)); tear = on ? Math.min(1, tear + dt / .55) : Math.max(0, tear - dt / .4); if (tear < .05) U.uSky.value.z = next ? (act + 1) % acts.length : acts[act].tear ?? 0; U.uTear.value = tear * tear * (3 - 2 * tear); }

  U.uT.value = t; if (show.update(p, acts[act], local, dt, t) && playing) audio.ev({ e: "thunder" }); U.uBeat.value = playing ? audio.pulse() : .3 + .3 * Math.sin(t * 4);
  const wx = storm.update(p, acts, cur, act, cam, dt, t, STAGES[stage].key === "storm"); if (wx.boom && playing) audio.ev({ e: wx.boom }); if (wx.boom === "blast") { flash = calm ? .05 : .5; post.fin.tint.value.set(1, .62, .25); kick = calm ? 0 : 1; } if (["thud", "strike", "smack"].includes(wx.boom) && !calm) kick = wx.boom === "strike" ? .5 : .9; shake = Math.max(shake, wx.shake);
  const sheet = paper.update(p, STAGES[stage].key === "paper"), game = seek.update(p, cam, STAGES[stage].key === "hide"); if (game >= 0) wx.look = seek.look; shake = Math.max(shake, seek.shake);
  const sea = salt.update(p, dt, STAGES[stage].key === "salt"); if (sea.boom && playing) audio.ev({ e: sea.boom }); shake = Math.max(shake, sea.shake || 0);
  const a = acts[act], sp = p.v / 60; U.uPS.value.set(p.s, p.u, sp, cl(1 - p.h * .6, 0, 1));
  // 보드 불빛: 실용(앞길·브레이크·방향)과 멋(반대색·힘·빛 방출)
  blink = p.warn > .15 ? .5 + .5 * Math.sign(Math.sin(t * (14 + p.warn * 16))) : 0; headI = ease(headI, (sea.head ?? a.head) * (1 + .5 * (p.burst > 0)), 3, dt); U.uHead.value.set(headI * (p.hurt > 0 ? .4 + .6 * (Math.sin(t * 50) > 0) : 1), blink * .9);
  U.uTail.value = ease(U.uTail.value, input.brake ? 1.5 : .22, 14, dt);
  const ch = p.charge, l = rider.lit, power = .5 + p.light * 1.5 + (p.boost > 0 ? 1.2 : 0) + 3 * SHINE * p.rush + (p.burst > 0 ? 2.2 : 0) + ch * .8; tmp.fromArray(a.glow); if (ch > .3) tmp.lerp(tmp2.set(1, .07, .42), cl((ch - .3) * 2, 0, .9)); if (p.turbo > 0) tmp.set(1, .66, .12); else if (p.burst > 0) tmp.set(.5 + .5 * Math.sin(t * 7), .35 + .3 * Math.sin(t * 7 + 2), .6 + .4 * Math.sin(t * 7 + 4)); glow.lerp(tmp.multiplyScalar(power * (1 + .08 * Math.sin(t * 9))), 1 - Math.exp(-9 * dt)); U.uGlow.value.copy(glow); U.uTrail.value = .18 + .55 * (p.boost > 0 || p.burst > 0) + .6 * SHINE * p.rush + ch * .4;
  l.underglow.copy(glow).multiplyScalar(3); l.headlamp.set(.8, .95, 1).lerp(tmp2.set(1, .25, .02), blink).multiplyScalar(2 + headI * 5); l.taillamp.set(1, .03, .03).multiplyScalar(U.uTail.value * 6);
  const sig = (d) => Math.max(0, d) * (.7 + .3 * Math.sin(t * 20)); l.sideL.copy(glow).multiplyScalar(.5).add(tmp2.set(1, .5, .05).multiplyScalar(sig(-p.steer) * 3)); l.sideR.copy(glow).multiplyScalar(.5).add(tmp2.set(1, .5, .05).multiplyScalar(sig(p.steer) * 3));
  l.wheelglow.set(.13, .78, 1).lerp(tmp2.set(1, .5, .05), cl(ch * 2.4, 0, 1)).lerp(tmp2.set(1, .07, .42), cl(ch * 2.2 - 1.1, 0, 1)).multiplyScalar(1.6 + sp * 2 + ch * 4);
  rider.update(p, input, dt, t); fx.update(p, rider, dt);

  // 뒤에서 따라가는 눈
  kick = ease(kick, 0, 2.2, dt); punch = ease(punch, kick, 13, dt); shake = ease(shake, 0, 6, dt); flash = ease(flash, 0, 5, dt); const fast = cl((p.v - 20) / 40, 0, 1.45), surge = calm ? 0 : cl(p.rushV / 2.9, -1, 1), back = 3.35 + fast * .5 - p.slide * .3 + surge * .375 + p.rush * .45 /* 번개를 쓰는 동안 몸이 반 발짝 앞으로 나간다 */, hgt = 1.55 - .35 * p.slide + p.h * .55 - .2 * (p.boost > 0) - .25 * (wx.look || 0); bye = p.done && STAGES[stage].key === "tiny" ? Math.min(1, bye + dt / 3.4) : 0; const up = bye * bye * (3 - 2 * bye);   // 점점 작게: 도착하면 눈이 떠올라 바다를 건너는 다리를 내려다본다
  // 소나기 언덕, 달토끼, 점점 작게는 하늘 높은 데서 굽이치는 길을 내려다보다가 등 뒤로 내려앉으며 시작한다
  const x0 = cl((p.s - 12) / 140, 0, 1), high = ["storm", "hide", "tiny", "choco", "hotel"].includes(STAGES[stage].key) && !calm ? 1 - x0 * x0 * (3 - 2 * x0) : 0;
  const wide = stretch(p.s), rear = p.s - (back + 20 * high + 24 * up) / wide, fore = p.s + (13 + 16 * high + 50 * up) / wide; if (!first) { camX.x += turnX(rear) - bent[0]; camL.x += turnX(fore) - bent[1]; } bent = [turnX(rear), turnX(fore)];   // 큰 굽이는 늦지 않게 따라 돈다
  tmp.set(...at(rear, p.u * .90, hgt + 21 * high + 17 * up)); tmp.y = Math.max(tmp.y, roadY(rear) + .5); tmp2.set(...at(fore, p.u * .86 + p.vu * .06, 2.55 * (1 - high) * (1 - up) + p.h * .42 + 13 * -slopeY(p.s) * .42)); const q = first ? 1 : 1 - Math.exp(-16 * dt); camX.x = first ? tmp.x : ease(camX.x, tmp.x, 22, dt); camX.y = first ? tmp.y : tmp.y + (camX.y - tmp.y) * Math.exp(-10 * dt); camX.z = tmp.z; camL.lerp(tmp2, q); camL.z = tmp2.z; if (first) camL.copy(tmp2); const first0 = first; first = false;
  const sh = calm ? 0 : shake * .16 + fast * .010 + p.rush * .022; cam.position.copy(camX).add(tmp.set((Math.sin(t * 71) + Math.sin(t * 43)) * .5 * sh, (Math.sin(t * 83) + Math.sin(t * 37)) * .5 * sh, 0)); cam.up.set(0, 1, 0); cam.lookAt(camL); cam.updateMatrixWorld(); const low = tmp.copy(rider.pos).applyMatrix4(cam.matrixWorldInverse.copy(cam.matrixWorld).invert()), dip = Math.atan2(-low.y, -low.z) - cam.fov * .5 * Math.PI / 180 * .80; const off = Math.atan2(low.x, -low.z), room = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) * .55; if (STAGES[stage].bendy && Math.abs(off) > room) cam.rotateY(Math.sign(off) * room - off);   // 좁은 화면에서도 큰 굽이에서 몸이 화면 안에 남게
  pitch = ease(pitch, Math.max(0, dip), first0 ? 99 : 14, dt); cam.rotateX(-pitch + .075 * (wx.look || 0)); camRoll = ease(camRoll, -p.vu * .012 - p.steer * .05 * p.slide - (calm ? 0 : rider.st.bank * .13), 6, dt); cam.rotateZ(camRoll);
  const portrait = cam.aspect < 1 ? 14 : 0; const senses = clock.update(p, cam, STAGES[stage].key === "clock"); cam.fov = 60 + fast * 15 + (calm ? 0 : punch * 11 + p.rush * 9) + portrait + senses.pull * 16;   // 구멍 앞에서는 시야가 벌어지며 끌려간다
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  U.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); const kx = slopeX(p.s + 40); tmp.set(kx, .03, -1).normalize(); U.uVP.value.copy(tmp); tmp.multiplyScalar(500).add(cam.position).project(cam);
  post.blur.vp.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5); const crisp = STAGES[stage].key === "tiny" ? .2 : 1; post.blur.k.value = calm ? .01 : (.012 + (Math.min(1.6, fast * fast) * .075 + punch * .05 + p.rush * .06 * SHINE) * SMEAR) * crisp; /* 점점 작게는 길가를 또렷하게 본다 */ post.blur.z.value = calm ? 0 : (front !== null ? Math.sin(cutP * Math.PI) * (acts[act].soft ? .012 * crisp : .05) : 0) + senses.pull * .035; post.blur.t.value = t % 10;
  const f = post.fin; f.soft.value = STAGES[stage].key === "salt" ? 1 : 0; f.t.value = t; f.ca.value = (.012 + (fast * .018 + punch * .05 + p.rush * .03 * SHINE) * SMEAR + shake * .05) * crisp; f.flash.value = flash; f.leak.value = ease(f.leak.value, (a.leak + (p.burst > 0 ? .8 : 0) + .03) * (1 - (wx.look || 0)), 2, dt); f.fade.value = (mode === "pause" ? .35 : 1);
  world.update(p, L, act, local, cam, dt);
  const tide = shell.update(p, cam, STAGES[stage].key === "shell"); const grown = sprout.update(p, cam, STAGES[stage].key === "seed"); const gale = plain.update(p, cam, STAGES[stage].key === "wind"), scale0 = small.update(p, cam, STAGES[stage].key === "tiny"); let guest = -1; guests.forEach(([key, g], i) => { const w = g.update(p, cam, STAGES[stage].key === key); if (w >= 0) guest = 50 + i * 6 + w; shake = Math.max(shake, g.shake); }); post.fin.toy.value = small.toy; shake = Math.max(shake, small.shake); audio.update(p, playing, wx.rain, guest >= 0 ? guest : scale0 >= 0 ? 44 + scale0 : game >= 0 ? 38 + game : gale >= 0 ? 30 + gale : grown >= 0 ? 22 + grown : tide >= 0 ? 14 + tide : sheet.world < 0 ? senses.world : 6 + sheet.world); for (const c of [sheet.cue, senses.cue, shell.cue, sprout.cue, plain.cue, seek.cue, small.cue, ...guests.map((g) => g[1].cue)]) if (c && playing) audio.ev({ e: c }); if (senses.key >= 0 && playing) audio.ev({ e: "key", k: senses.key, u: p.u });
}
const HEAVY = ["storm", "salt", "paper", "clock", "shell", "seed", "wind", "hide", "tiny", "choco", "hotel"];
const draw = () => { const lite = COARSE.matches && (HEAVY.includes(STAGES[stage].key) || scale < FULL); post.fin.aa.value = lite ? 1 : 0; post.fin.grain.value = lite ? .012 : .032; salt.mirror(r, cam, fx.scene, rider.root); if (STAGES[stage].key === "tiny") small.shadow(r, p.s, front !== null); post.draw(world.envMat, world.scene, fx.scene, cam); };
if (MPH) $("#unit").textContent = "mph"; let hud = 0; const spd = $("#spd"), got = $("#got"), alt = $("#alt i"), fill = $("#fill i"), pts = $("#pts"), flow = $("#flow"); flow.innerHTML = "<i></i>".repeat(FLOW);
function praise(e) { const b = $("#trick"); b.textContent = "+" + num(e.n); b.classList.toggle("big", e.n >= 400); b.classList.remove("on"); void b.offsetWidth; b.classList.add("on"); }
function ui() { if (++hud % 4) return; spd.textContent = Math.round(p.v * (MPH ? 1.305 : 2.1)); got.textContent = p.got; pts.textContent = num(p.score); flow.dataset.n = p.flow; const pk = $("#pocket"); if (pk.dataset.n != p.items) pk.dataset.n = p.items; pk.classList.toggle("hot", p.turbo > 0); fill.style.transform = `scaleX(${p.gauge / FILL})`; fill.classList.toggle("full", p.gauge >= FILL); alt.style.transform = `translateY(${cl(p.s / L.len, 0, 1) * 100}%)`; }

let lastT = 0; r.setAnimationLoop((now) => {
  const dt = (now - lastT) / 1000; lastT = now; if (dev.hold) return; if (mode !== "pause") frame(cl(dt, .001, .05)); draw(); ui();
  const s = pace.step(dt); if (s) { scale = s; size(); }
});
if (new URLSearchParams(location.search).has("dev")) window.__board = Object.assign(dev, { pick, post, draw, state: () => ({ p, L, rider, scale, mode, cur, calls: r.info.render }), fresh, canvas: cv, scene: world.scene, gl: r.getContext(), r, setScale(v) { scale = v; size(); }, sim(sec, dt = 1 / 60) { for (let i = 0; i < sec / dt; i++) frame(dt); draw(); } });
pick(stage); look(); document.body.dataset.mode = "title";
// 달리다 처음 보이는 물건에서 멈칫하지 않게, 제목 화면에 있는 동안 셰이더를 하나씩 미리 만든다. 휴대폰은 메모리를 아끼려고 하지 않는다
if (!COARSE.matches) {
  const seen = new Set(), rest = [world.scene, fx.scene].flatMap((scene) => { const a = []; scene.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material)) a.push([o, scene]); }); return a; });
  const warm = () => { if (mode === "play") return void setTimeout(warm, 1000); let q; do q = rest.shift(); while (q && seen.has(q[0].material)); if (!q) return; seen.add(q[0].material); r.setRenderTarget(post.target); r.compile(q[0], cam, q[1]); r.setRenderTarget(null); setTimeout(warm, 60); };
  setTimeout(warm, 1500);
}
