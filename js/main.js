import * as T from "three";
import { GLTFLoader } from "../vendor/loaders/GLTFLoader.js";
import { ACT, at, roadY, slopeX, slopeY } from "./track.js";
import { FILL, pilot, start } from "./play.js";
import { advance, course, pack } from "./run.js";
import { board, finished, ticket } from "./rank.js";
import { STAGES } from "./acts.js";
import { U, buildWorld, setAct } from "./world.js";
import { buildRider } from "./rider.js?v=8";
import { buildFx } from "./fx.js?v=7";
import { buildPost } from "./post.js";
import { buildAudio } from "./audio.js";
import { buildShow } from "./show.js";
import { move, press, steer } from "./touch.js?v=10";

const $ = (q) => document.querySelector(q), cl = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let stage = 0, acts = STAGES[0].acts; const bestKey = (k) => "light-board-best" + (k ? "-" + STAGES[k].key : "");  // 첫 스테이지는 예전 기록을 그대로 잇는다
const store = { get: (k = stage) => { try { return +localStorage.getItem(bestKey(k)) || 0; } catch { return 0; } }, set: (v) => { try { localStorage.setItem(bestKey(stage), v); } catch { /* 저장이 막혀도 놀 수 있다 */ } } };
const r = new T.WebGLRenderer({ canvas: $("canvas"), antialias: false, powerPreference: "high-performance" }); r.autoClear = false; r.setClearColor(0, 1);
const load = (f) => new GLTFLoader().loadAsync(`./models/${f}.glb?v=7`), [gr, gb, ...gp] = await Promise.all(["rider-fit", "board", "props", "vegas", "alley", "dawn"].map(load));
const world = buildWorld(gp.map((g) => g.scene)), show = buildShow(world, calm), rider = buildRider(gr, gb), fx = buildFx(calm), post = buildPost(r, world.tri), audio = buildAudio(), cam = new T.PerspectiveCamera(66, 1, .1, 1200); fx.scene.add(rider.root);

let scale = Math.min(devicePixelRatio, 1.5);
const size = () => { const w = innerWidth, h = innerHeight; r.setPixelRatio(1); r.setSize(Math.round(w * scale), Math.round(h * scale), false); post.size(Math.round(w * scale), Math.round(h * scale)); cam.aspect = w / h; }; addEventListener("resize", size); size();

let mode = "title", seed = 7, L = course(seed, 0), p = start(), t = 0, cur = 0, front = null, cutP = 1, flash = 0, kick = 0, punch = 0, shake = 0, tear = 0, camX = new T.Vector3(), camL = new T.Vector3(), camRoll = 0, pitch = 0, first = true, seen = 1, headI = 1, blink = 0, stroll = 0;
const dev = {};  // ?dev 로 열 때만 바깥에 보인다: 시험할 때 손과 시간을 대신한다
const glow = new T.Vector3(), tmp = new T.Vector3(), tmp2 = new T.Vector3();
function jump(i) { cur = i; front = null; cutP = 1; setAct("uA", acts[i]); setAct("uB", acts[i]); U.uFront.value = -1e4; U.uSky.value.set(i, i, i); U.uP.value = 0; }
function pick(k) { stage = k; acts = STAGES[k].acts; world.stage(k); audio.stage(k); document.querySelectorAll("#stages button").forEach((b, i) => { b.setAttribute("aria-pressed", i === k); const t = store.get(i); b.querySelector("small").textContent = t ? `${t.toFixed(1)}초` : ""; }); }
function fresh(s = 0) { L = course(seed, stage); p = start(); log = null; p.s = s; if (s) { p.v = 34; while (p.ti < L.things.length && L.things[p.ti].s < s) p.ti++; while (p.oi < L.orbs.length && L.orbs[p.oi].s < s) p.oi++; while (p.ii < L.items.length && L.items[p.ii].s < s) p.ii++; } jump(Math.min(acts.length - 1, Math.floor(s / ACT))); first = true; seen = 1; tear = 0; flash = shake = kick = punch = finish = 0; world.reset(); fx.reset(); }
const caption = (i) => { const c = $("#cap"); c.innerHTML = `<b>${acts[i].name}</b><i>${i + 1} / ${acts.length}</i>`; c.classList.remove("on"); void c.offsetWidth; c.classList.add("on"); };

// 조작
const K = new Set(), LEFT = ["ArrowLeft", "KeyA"], RIGHT = ["ArrowRight", "KeyD"], DOWN = ["ArrowDown", "KeyS"], USE = ["ShiftLeft", "ShiftRight", "KeyE"], UP = ["ArrowUp", "KeyW"], any = (a) => a.some((k) => K.has(k)); let hop = false, zap = false; const touch = new Map();
const go = () => { if (mode === "title" || mode === "end") { audio.start(); run = ticket(); seed = run?.seed ?? (Math.random() * 1e9) | 0; audio.stage(stage); fresh(); log = []; mode = "play"; document.body.dataset.mode = "play"; caption(0); } else if (mode === "pause") pause(false); };
const pause = (on) => { if (on && mode !== "play") return; mode = on ? "pause" : "play"; document.body.dataset.mode = mode; audio.pause(on); K.clear(); touch.clear(); };
addEventListener("keydown", (e) => { if (e.metaKey || e.ctrlKey || e.target.closest?.("dialog")) return; if (e.code === "KeyM") { $("#mute").textContent = audio.mute() ? "소리 켜기" : "소리 끄기"; return; } if (["Escape", "KeyP"].includes(e.code)) { mode === "pause" ? pause(false) : pause(true); return; }
  if (mode === "title" && ["Digit1", "Digit2", "Digit3", "Digit4"].includes(e.code)) return void choose(+e.code[5] - 1);
  if (e.target.closest?.("button") && ["Space", "Enter"].includes(e.code)) return; if ([...LEFT, ...RIGHT, ...DOWN, ...UP, "Space"].includes(e.code)) e.preventDefault(); if (e.repeat) return; if (mode !== "play") { if (["Space", "Enter"].includes(e.code) && !(mode === "end" && stroll < 1)) go(); return; } K.add(e.code); if (e.code === "Space") hop = true; if (USE.includes(e.code)) zap = true; });
addEventListener("keyup", (e) => K.delete(e.code)); addEventListener("blur", () => { K.clear(); pause(true); }); document.addEventListener("visibilitychange", () => document.hidden && pause(true));
const choose = (k) => { pick(k); fresh(60); }; $("#stages").append(...STAGES.map((q, k) => { const b = document.createElement("button"); b.innerHTML = `<b>${q.name}</b><small></small>`; b.onclick = () => choose(k); return b; }));
$("#next").onclick = () => { pick((stage + 1) % STAGES.length); go(); }; $("#ranks").onclick = $("#save").onclick = () => board.open(stage); $("#home").onclick = () => { mode = "title"; document.body.dataset.mode = "title"; pick(stage); fresh(60); }; $("#pocket").onpointerdown = (e) => { e.preventDefault(); zap = true; };
$("#go").onclick = go; $("#again").onclick = go; $("#resume").onclick = () => pause(false); $("#mute").onclick = (e) => { e.target.textContent = audio.mute() ? "소리 켜기" : "소리 끄기"; e.target.blur(); };
const cv = r.domElement; cv.addEventListener("pointerdown", (e) => { if (mode === "play") touch.set(e.pointerId, press(e.clientX, e.clientY, performance.now(), p.u, Math.min(innerWidth, innerHeight))); }); cv.addEventListener("pointermove", (e) => { const q = touch.get(e.pointerId); if (q && move(q, e.clientX, e.clientY, performance.now())) hop = true; }); for (const n of ["pointerup", "pointercancel"]) addEventListener(n, (e) => touch.delete(e.pointerId));
function hands() { const l = any(LEFT), g = any(RIGHT); const ts = [...touch.values()]; const j = hop, z = zap; hop = zap = false; return { x: l || g ? g - l : steer(ts, p), brake: any(DOWN) || ts.length > 1, tuck: any(UP), jump: j, item: z }; }

let finish = 0, run = null, log = null, sent = null;   // run: 서버가 준 표, log: 순위를 매길 조작 기록
function results() {
  const time = p.end, best = store.get(), top = best ? Math.min(best, time) : time; store.set(top); mode = "end"; stroll = 0; document.body.dataset.mode = "end";
  $("#res").innerHTML = `<dt>내려온 시간</dt><dd>${time.toFixed(1)}초</dd><dt>모은 빛</dt><dd>${p.got} / ${L.orbs.length}</dd><dt>부딪힘</dt><dd>${p.hits}</dd><dt>가장 빠른 기록</dt><dd>${top.toFixed(1)}초</dd>`; $("#next span").textContent = STAGES[(stage + 1) % STAGES.length].to; $("#next").focus();
  board.result(stage, sent);
}

function frame(dt) {
  dt = Math.round(dt * 1e6) / 1e6; t += dt; stroll += dt; const playing = mode === "play", auto = !playing || dev.auto; let input = dev.input ? dev.input : p.done ? { x: 0, brake: p.v > 9, tuck: false, jump: false, item: false } : auto ? pilot(p, L) : hands();
  if (playing && log && !p.done) input = pack(log, input, dt);
  advance(p, L, input, dt);
  if (mode === "title" && p.s > L.len - 40) fresh(60);
  for (const e of p.ev) { if (playing) audio.ev(e);
    if (e.e === "crash") { shake = 1; flash = calm ? 0 : .22; post.fin.tint.value.set(1, .12, .10); } if (e.e === "land") shake = Math.max(shake, .15 + e.k * .45); if (e.e === "boost") kick = Math.max(kick, .55 + e.k * .5);
    if (e.e === "turbo") { kick = Math.max(kick, .5); flash = calm ? 0 : .07; post.fin.tint.value.set(1, .75, .25); } if (e.e === "smash") { shake = Math.max(shake, .4); flash = calm ? 0 : .12; }
    if (e.e === "burst") { kick = 1.3; flash = calm ? .05 : .30; post.fin.tint.value.copy(U.uB.value[2]); }
    if (e.e === "finish" && playing) { finish = 2.2; sent = finished(run, stage, log); sent.catch(() => {}); } }
  if (playing && finish > 0 && (finish -= dt) <= 0) results();

  // 막 넘기기: 색은 길을 따라 지평선으로 달려가고, 하늘은 cut 모양으로 바뀐다
  const act = Math.min(acts.length - 1, Math.floor(p.s / ACT)), local = p.s - act * ACT;
  if (act !== cur && front === null) { setAct("uB", acts[act]); front = p.s + 6; cutP = 0; const soft = acts[act].soft; kick = soft ? .5 : 1.5; flash = soft ? 0 : calm ? .04 : .16; post.fin.tint.value.copy(U.uB.value[2]); U.uSky.value.set(cur, act, act); U.uCut.value.x = acts[act].cut; seen++; if (playing) { caption(act); audio.act(act, acts[act]); } }
  if (front !== null) { const soft = acts[act].soft; front += (p.v + (soft ? 170 : 330)) * dt; cutP = Math.min(1, cutP + dt / (soft ? 4.5 : 1.7)); U.uFront.value = front; U.uP.value = cutP; if (cutP >= 1 && front > p.s + 780) jump(act); }
  // 어긋난 하늘: 막 중간에 한 번, 그리고 빛을 터뜨릴 때
  const mid = front === null && !acts[act].soft && ((!acts[act].show.includes("sea") && local > 190 && local < 300) || (local > 375 && local < 425)), want = p.burst > 0 ? 1 : mid ? 1 : 0; tear = want ? Math.min(1, tear + dt / .55) : Math.max(0, tear - dt / .4);
  if (tear < .02 || p.ev.some((e) => e.e === "burst")) { U.uSky.value.z = p.burst > 0 ? (act + 4) % acts.length : local > 340 ? (act + 1) % acts.length : acts[act].tear; U.uCut.value.y = p.burst > 0 ? 9 : 0; } U.uTear.value = tear * tear * (3 - 2 * tear);

  U.uT.value = t; if (show.update(p, acts[act], local, dt, t) && playing) audio.ev({ e: "thunder" }); U.uBeat.value = playing ? audio.pulse() : .3 + .3 * Math.sin(t * 4);
  const a = acts[act], sp = p.v / 60; U.uPS.value.set(p.s, p.u, sp, cl(1 - p.h * .6, 0, 1));
  // 보드 불빛: 실용(앞길·브레이크·방향)과 멋(반대색·힘·빛 방출)
  blink = p.warn > .15 ? .5 + .5 * Math.sign(Math.sin(t * (14 + p.warn * 16))) : 0; headI = ease(headI, a.head * (1 + .5 * (p.burst > 0)), 3, dt); U.uHead.value.set(headI * (p.hurt > 0 ? .4 + .6 * (Math.sin(t * 50) > 0) : 1), blink * .9);
  U.uTail.value = ease(U.uTail.value, input.brake ? 1.5 : .22, 14, dt);
  const ch = p.charge, l = rider.lit, power = .5 + p.light * 1.5 + (p.boost > 0 ? 1.2 : 0) + 3 * p.rush + (p.burst > 0 ? 2.2 : 0) + ch * .8; tmp.fromArray(a.glow); if (ch > .3) tmp.lerp(tmp2.set(1, .07, .42), cl((ch - .3) * 2, 0, .9)); if (p.turbo > 0) tmp.set(1, .66, .12); else if (p.burst > 0) tmp.set(.5 + .5 * Math.sin(t * 7), .35 + .3 * Math.sin(t * 7 + 2), .6 + .4 * Math.sin(t * 7 + 4)); glow.lerp(tmp.multiplyScalar(power * (1 + .08 * Math.sin(t * 9))), 1 - Math.exp(-9 * dt)); U.uGlow.value.copy(glow); U.uTrail.value = .18 + .55 * (p.boost > 0 || p.burst > 0) + .6 * p.rush + ch * .4;
  l.underglow.copy(glow).multiplyScalar(3); l.headlamp.set(.8, .95, 1).lerp(tmp2.set(1, .25, .02), blink).multiplyScalar(2 + headI * 5); l.taillamp.set(1, .03, .03).multiplyScalar(U.uTail.value * 6);
  const sig = (d) => Math.max(0, d) * (.7 + .3 * Math.sin(t * 20)); l.sideL.copy(glow).multiplyScalar(.5).add(tmp2.set(1, .5, .05).multiplyScalar(sig(-p.steer) * 3)); l.sideR.copy(glow).multiplyScalar(.5).add(tmp2.set(1, .5, .05).multiplyScalar(sig(p.steer) * 3));
  l.wheelglow.set(.13, .78, 1).lerp(tmp2.set(1, .5, .05), cl(ch * 2.4, 0, 1)).lerp(tmp2.set(1, .07, .42), cl(ch * 2.2 - 1.1, 0, 1)).multiplyScalar(1.6 + sp * 2 + ch * 4);
  rider.update(p, input, dt, t); fx.update(p, rider, dt);

  // 뒤에서 따라가는 눈
  kick = ease(kick, 0, 2.2, dt); punch = ease(punch, kick, 13, dt); shake = ease(shake, 0, 6, dt); flash = ease(flash, 0, 5, dt); const fast = cl((p.v - 20) / 40, 0, 1.45), surge = calm ? 0 : cl(p.rushV / 2.9, -1, 1), back = 3.35 + fast * .5 - p.slide * .3 + surge * .75, hgt = 1.55 - .35 * p.slide + p.h * .55 - .2 * (p.boost > 0);
  tmp.set(...at(p.s - back, p.u * .90, hgt)); tmp.y = Math.max(tmp.y, roadY(p.s - back) + .5); tmp2.set(...at(p.s + 13, p.u * .86 + p.vu * .06, 2.55 + p.h * .42 + 13 * -slopeY(p.s) * .42)); const q = first ? 1 : 1 - Math.exp(-16 * dt); camX.x = first ? tmp.x : ease(camX.x, tmp.x, 22, dt); camX.y = first ? tmp.y : tmp.y + (camX.y - tmp.y) * Math.exp(-10 * dt); camX.z = tmp.z; camL.lerp(tmp2, q); camL.z = tmp2.z; if (first) camL.copy(tmp2); const first0 = first; first = false;
  const sh = calm ? 0 : shake * .16 + fast * .010 + p.rush * .022; cam.position.copy(camX).add(tmp.set((Math.sin(t * 71) + Math.sin(t * 43)) * .5 * sh, (Math.sin(t * 83) + Math.sin(t * 37)) * .5 * sh, 0)); cam.up.set(0, 1, 0); cam.lookAt(camL); cam.updateMatrixWorld(); const low = tmp.copy(rider.pos).applyMatrix4(cam.matrixWorldInverse.copy(cam.matrixWorld).invert()), dip = Math.atan2(-low.y, -low.z) - cam.fov * .5 * Math.PI / 180 * .80; pitch = ease(pitch, Math.max(0, dip), first0 ? 99 : 14, dt); cam.rotateX(-pitch); camRoll = ease(camRoll, -p.vu * .012 - p.steer * .05 * p.slide, 6, dt); cam.rotateZ(camRoll);
  const portrait = cam.aspect < 1 ? 14 : 0; cam.fov = 60 + fast * 15 + (calm ? 0 : punch * 11 + p.rush * 9) + portrait; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  U.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); const kx = slopeX(p.s + 40); tmp.set(kx, .03, -1).normalize(); U.uVP.value.copy(tmp); tmp.multiplyScalar(500).add(cam.position).project(cam);
  post.blur.vp.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5); post.blur.k.value = calm ? .01 : .012 + Math.min(1.6, fast * fast) * .075 + punch * .05 + p.rush * .06; post.blur.z.value = calm ? 0 : (front !== null ? Math.sin(cutP * Math.PI) * (acts[act].soft ? .012 : .05) : 0); post.blur.t.value = t % 10;
  const f = post.fin; f.t.value = t; f.ca.value = .012 + fast * .018 + punch * .05 + p.rush * .03 + shake * .05; f.flash.value = flash; f.leak.value = ease(f.leak.value, a.leak + (p.burst > 0 ? .8 : 0) + .03, 2, dt); f.fade.value = mode === "pause" ? .35 : 1;
  world.update(p, L, act, local, cam);
  audio.update(p, playing);
}
const draw = () => post.draw(world.envMat, world.scene, fx.scene, cam);
let hud = 0; const spd = $("#spd"), got = $("#got"), alt = $("#alt i"), fill = $("#fill i");
function ui() { if (++hud % 4) return; spd.textContent = Math.round(p.v * 2.1); got.textContent = p.got; const pk = $("#pocket"); if (pk.dataset.n != p.items) pk.dataset.n = p.items; pk.classList.toggle("hot", p.turbo > 0); fill.style.transform = `scaleX(${p.gauge / FILL})`; fill.classList.toggle("full", p.gauge >= FILL); alt.style.transform = `translateY(${cl(p.s / L.len, 0, 1) * 100}%)`; }

// 줄여도 빨라지지 않으면 화면 주사율이나 창 상태 탓이므로 되돌리고 더 건드리지 않는다
let avg = 1 / 60, held = 0, before = 0, settled = false;
function quality(dt) {
  if (settled || dt > .2) return; avg = ease(avg, dt, 2, dt); held += dt; if (held < 1.6) return; held = 0;
  if (before && avg > before * .92) { scale /= .82; settled = true; size(); return; }
  if (avg > .0195 && scale > .7) { before = avg; scale *= .82; size(); } else before = 0;
}
let lastT = 0; r.setAnimationLoop((now) => {
  const dt = (now - lastT) / 1000; lastT = now; if (dev.hold) return; if (mode !== "pause") frame(cl(dt, .001, .05)); draw(); ui();
  quality(dt);
});
if (new URLSearchParams(location.search).has("dev")) window.__board = Object.assign(dev, { pick, audioParts: () => import("./music.js"), state: () => ({ p, rider, scale, settled, avg, mode, cur, tear, calls: r.info.render }), fresh, canvas: cv, setScale(v) { scale = v; settled = true; size(); }, sim(sec, dt = 1 / 60) { for (let i = 0; i < sec / dt; i++) frame(dt); draw(); } });
pick(0); fresh(60); document.body.dataset.mode = "title";
