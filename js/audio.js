// 소리: 배경음악은 site/music의 파일이고(ACE-Step 1.5로 만들었다), 바람, 미끄럼, 효과음은 파일 없이 만들어 낸다.
import { U } from "./world.js";
import { BREATH } from "./tales.js";
/** penta는 그 곡의 조에 맞춰 빛알 소리가 고르는 음 */
const Fm = [66, 69, 71, 73, 76, 78, 81, 83, 85, 88, 90], D = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86], E = [64, 66, 68, 71, 73, 76, 78, 80, 83, 85, 88], Em = [64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88], Am = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81], Gm = [67, 70, 72, 74, 77, 79, 82, 84, 86, 89, 91];
export const SONGS = [{ file: "hill", penta: Em }, { file: "vegas", penta: E }, { file: "alley", penta: Am }, { file: "dawn", penta: Am }, { file: "street", penta: Gm }, { file: "storm", penta: E }, { file: "salt", penta: D }, { file: "paper", penta: Em }, { file: "clock", penta: Am }, { file: "shell", penta: Fm }];
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
/** on: 처음에 켜 둘지 [음악, 효과음] */
export function buildAudio(on) {
  let c, out, tone0, wind, windF, skid, pour, noise, node, turn = 0, ready = {}, water = false, run = 0, runT = 0, buses = [], song = SONGS[0], ana, bins, low = 0, hit = 0, felt = -1, felt0 = false, beat = 0, breath = 0;
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  const tone = (type, f, t, a, v, d, to) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, a, v, d); o.connect(g).connect(out); o.start(t); o.stop(t + a + d + .05); };
  const hiss = (t, v, d, f, q = 1, to) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; b.type = "bandpass"; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, .005, v, d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d + .1); };
  // 톡: 낮은 데서 제 음으로 재빨리 튀어 오른다
  const drop = (f, t, v, d) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * .45, t); o.frequency.exponentialRampToValueAtTime(f, t + .035); env(g, t, .004, v, d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .06); };
  // 유리 울림: 살짝 어긋난 배음 둘
  const glass = (f, t, v, d) => { tone("sine", f, t, .004, v, d); tone("sine", f * 2.76, t, .002, v * .35, d * .45); };
  const raw = {}, load = (f) => (raw[f] ??= fetch(new URL(`../music/${f}.m4a?v=3`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(() => { delete raw[f]; }));
  // 곡은 달리기를 시작할 때마다 처음부터 튼다. 늦게 받은 곡이 다른 스테이지에서 울리지 않게 차례표를 본다
  const play = async () => {
    const my = ++turn, s = song; if (node) { const [n, g] = node; g.gain.setTargetAtTime(0, c.currentTime, .08); n.stop(c.currentTime + .5); node = null; }
    if (ready.file !== s.file) { const b = await load(s.file); if (!b || my !== turn) return; const d = await c.decodeAudioData(b.slice(0)); if (my !== turn) return; ready = { file: s.file, d }; }
    const n = c.createBufferSource(), g = c.createGain(); n.buffer = ready.d; n.loop = true; g.gain.value = .5; n.connect(g).connect(tone0); n.start(); node = [n, g];
  };
  return {
    start() {
      if (c) return void c.resume(); c = new (window.AudioContext || window.webkitAudioContext)(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; buses = on.map((v) => { const g = c.createGain(); g.gain.value = v ? .85 : 0; g.connect(comp); return g; }); out = buses[1]; comp.connect(c.destination); tone0 = c.createBiquadFilter(); tone0.type = "lowpass"; tone0.frequency.value = 17000; tone0.connect(buses[0]); ana = c.createAnalyser(); ana.fftSize = 2048; ana.smoothingTimeConstant = .2; bins = new Uint8Array(ana.frequencyBinCount); tone0.connect(ana); noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      const loop = (type, f) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); return [g, b]; };
      [wind, windF] = loop("bandpass", 500);[skid] = loop("highpass", 3200); [pour] = loop("highpass", 1400);
    },
    stage(k) { song = SONGS[k]; water = false; if (c) play(); else load(song.file); },
    /** i: 0 음악, 1 효과음 */
    turn(i, v) { on[i] = v; if (c) buses[i].gain.setTargetAtTime(v ? .85 : 0, c.currentTime, .03); },
    pause(on) { if (c) on ? c.suspend() : c.resume(); },
    act(i, a) { water = a.show.includes("penguin") || a.show.includes("sea"); if (c) { hiss(c.currentTime, .16, 1.3, 300, .8, 5000); tone("sine", hz(song.penta[0] - 24), c.currentTime, .01, .3, 1.4); } },
    /** 북이 칠 때마다 1로 튀었다가 스러지는 맥박. 한 화면에 한 번 부른다 */
    pulse() { if (!c || c.state !== "running") return 0; ana.getByteFrequencyData(bins); const v = (bins[2] + bins[3] + bins[4]) / 765; hit = hit < .22 && v - low > .015 ? 1 : hit * .91; low += (v - low) * .2; return hit; },
    /** rain: 비가 내리는 정도. 1을 넘으면 억수(2.7까지) */
    update(p, playing, rain = 0, sense = -1) {
      if (!c || c.state !== "running") return; const t = c.currentTime, k = p.v / 55;
      tone0.frequency.setTargetAtTime(!playing ? 1400 : water ? (p.air ? 900 : 3400) : p.air ? 1900 : 17000, t, .09);
      pour.gain.setTargetAtTime(playing ? rain * .045 : 0, t, .3); wind.gain.setTargetAtTime(k * k * .10 * (p.air ? 1.7 : 1) + Math.abs(p.wind) * .035, t, .1); windF.frequency.setTargetAtTime(300 + k * 1300, t, .1); skid.gain.setTargetAtTime(p.air ? 0 : p.rail ? .075 * (.8 + Math.random() * .4) : p.slide * .06 * (.7 + Math.random() * .6), t, .03); if ((runT -= 1 / 60) < 0) run = 0;
      // 스르르 잠든 밤: 세계마다 음악이 다르게 들린다. 이불 언덕은 오르골과 숨소리로, 털실은 이불 속처럼, 홍차는 따뜻하게, 설원은 멀리, 뒤집힌 도시는 출렁이며, 민들레는 활짝
      // 종이 달밤은 6부터: 종이는 바스락, 먹은 물속처럼, 불은 탁탁, 협곡은 좁은 틈의 바람, 유리는 쨍그랑, 책상은 옆방에서 들리듯
      if (!playing || sense < 0) { if (felt >= 0 && node) node[1].gain.setTargetAtTime(.5, t, .3); felt = -1; return; }
      if (sense !== felt) { if (felt >= 0 && felt < 12 && sense < 6) { hiss(t, .5, 1.1, 5200, .7, 160); tone("sine", 420, t, .01, .30, 1.0, 40); } if (felt >= 0 && sense === 7) { drop(130, t, .5, .5); hiss(t + .05, .3, 1.4, 900, .7, 200); } if (felt >= 0 && sense === 8) { hiss(t, .5, .25, 5200, .8, 2600); hiss(t + .2, .42, 1.8, 300, .5, 1500); } if (felt >= 0 && sense === 10) for (let i = 0; i < 9; i++) glass(1400 + Math.random() * 3200, t + i * .035, .05, .5); if (felt >= 0 && sense === 11) hiss(t, .34, .8, 1800, .7, 5200); if (felt >= 14 && sense >= 15 && sense <= 21) { hiss(t, .42, 1.9, 260, .6, 2600); hiss(t + .5, .26, 1.6, 2400, .8, 320); tone("sine", 92, t, .2, .30, 1.7, 46); } felt = sense; if (node) node[1].gain.setTargetAtTime([.40, .55, .50, .17, .46, .58, .48, .46, .50, .42, .44, .34, .42, .50, .44, .50, .40, .50, .54, .50, .56, .50][sense], t, .5); }
      if (!p.air) tone0.frequency.setTargetAtTime([17000, 1100, 4200, 1500, 2600 + 2200 * Math.sin(t * 1.9), 17000, 17000, 1700, 17000, 8000, 17000, 1500, 17000, 17000, 17000, 3400 + 2600 * Math.sin(t * 1.2), 900, 17000, 17000, 3600, 17000, 17000][sense], t, .25); if (sense === 4) pour.gain.setTargetAtTime(.035, t, .3); if (sense === 3) wind.gain.setTargetAtTime(k * k * .05, t, .2);
      // 이불 언덕의 숨: 언덕이 부풀 때 들이쉬고 가라앉을 때 내쉰다(clock.js의 바닥과 같은 박자)
      if (sense === 0) { const b = Math.floor(U.uT.value * BREATH / Math.PI + .5); if (b !== breath) { breath = b; b % 2 ? hiss(t, .16, 2.3, 700, .7, 260) : hiss(t, .10, 2.1, 340, .7, 980); } }
      if (t > beat) { beat = t + [.62, .9, .11 + Math.random() * .28, 9, 9, 3.4, .35 + Math.random() * .7, .5 + Math.random() * .9, .04 + Math.random() * .16, 1.6, .22 + Math.random() * .5, 2.2, .55 + Math.random() * .5, .5 + Math.random() * 1.3, 2.6 + Math.random() * 1.4, 1.7, 2.4, .7 + Math.random() * .8, 1.9 + Math.random(), .85, .30 + Math.random() * .6, 2.8 + Math.random() * 1.6][sense]; if (sense === 0) { felt0 = !felt0; if (Math.random() < .7) glass(hz(song.penta[Math.random() * 11 | 0] + 24), t, .026, 1.1);  } if (sense === 1) tone("sine", 64, t, .30, .16, .5, 52); if (sense === 2) drop(280 + Math.random() * 620, t, .035, .09); if (sense === 5) { hiss(t, .05, 1.6, 700, .6, 2400); glass(hz(song.penta[5 + Math.random() * 5 | 0] + 12), t + .4, .022, 1.2); }
        if (sense === 6) hiss(t, .06 + Math.random() * .06, .05 + Math.random() * .08, 3800 + Math.random() * 3000, 1.2, 2400); if (sense === 7) drop(170 + Math.random() * 260, t, .10, .28); if (sense === 8) { hiss(t, .10 + Math.random() * .16, .018, 1800 + Math.random() * 4200, 4); pour.gain.setTargetAtTime(.022, t, .2); } if (sense === 9) { hiss(t, .13, 2.2, 300, 3.2, 560); hiss(t + .5, .035, 1.5, 5200, .8, 7200); } if (sense === 10) glass(hz(song.penta[Math.random() * 11 | 0] + 24), t, .020, .8); if (sense === 11) { tone("triangle", 1250, t, .001, .018, .05); tone("triangle", 980, t + 1.1, .001, .018, .05); }
        // 파도 속으로(14부터): 바닷가 파도, 파도 속 울림, 음파와 되울림, 숨, 돌 위의 마른 바람, 당기는 웅, 물방울, 다시 파도
        if (sense === 14 || sense === 21) { hiss(t, .16, 2.4, 380, .5, 1500); hiss(t + 1.2, .07, 1.6, 3200, .6, 1200); if (Math.random() < .35) for (let i = 0; i < 3; i++) tone("triangle", 1500, t + .4 + i * .24, .02, .022, .16, 980); } if (sense === 15) { hiss(t, .15, 1.5, 420, 1.6, 900); tone("sine", hz(song.penta[0]) / 2, t, .3, .07, 1.2); }
        if (sense === 16) for (let i = 0; i < 4; i++) tone("sine", 1180, t + i * .42, .004, .085 * .45 ** i, .9, 1130); if (sense === 17) hiss(t, .045, 1.1, 900, .7, 3000); if (sense === 18) { hiss(t, .12, 2.6, 520, 1.4, 1300); hiss(t + .9, .03, 1.2, 4200, .8, 6000); } if (sense === 19) { tone("sawtooth", 46, t, .10, .10, .62, 64); if (Math.random() < .4) glass(2300 + Math.random() * 900, t, .02, .16); } if (sense === 20) { const f = 420 + Math.random() * 900; tone("sine", f, t, .003, .045, .10, f * 1.9); }
        // 익숙한 풍경: 밤의 풀벌레, 아침의 새
        if (sense === 12) for (let i = 0; i < 4; i++) tone("sine", 4300, t + i * .045, .006, .012, .035); if (sense === 13) { const f = 2300 + Math.random() * 1500; for (let i = 0; i < 1 + Math.random() * 3; i++) tone("sine", f, t + i * .13, .012, .020, .10, f * (Math.random() < .5 ? 1.35 : .75)); } }
    },
    ev(e) { if (!c || c.state !== "running") return; const t = c.currentTime, S = song.penta;
      // 빛: 물방울처럼 톡 튀어 오르고, 얇은 숨과 유리 같은 여운이 흩어진다. 이어 먹으면 음이 한 칸씩 오른다
      if (e.e === "orb") { runT = .8; const f = hz(S[Math.min(run++, 10)]); drop(f, t, .13, .16); hiss(t, .05, .07, 5200, .7, 9000); glass(f * 2, t + .025, .026, .34); }
      // 번개: 부드럽게 부풀어 터지고, 화음이 열린 뒤 빛가루가 높은 데서 반짝이며 스러진다
      if (e.e === "item") { tone("sine", 190, t, .004, .30, .20, 62); hiss(t, .15, .34, 900, .6, 7000); [0, 2, 4, 7].forEach((i, k) => { drop(hz(S[i] + 12), t + .02 + k * .028, .075, .42); glass(hz(S[i] + 24), t + .04 + k * .028, .020, .7); }); for (let k = 0; k < 6; k++) glass(hz(S[Math.random() * 8 | 0] + 24), t + .20 + k * .07 + Math.random() * .03, .024 * (1 - k * .12), .30); }
      if (e.e === "turbo") { hiss(t, .4, 1.5, 400, .7, 7500); tone("sawtooth", 70, t, .02, .13, .9, 420); tone("sine", 110, t, .003, .6, .5, 34); [0, 5, 8].forEach((i) => tone("triangle", hz(S[i]), t, .01, .10, 1.4)); } if (e.e === "smash") { hiss(t, .35, .28, 1600, .6, 500); tone("triangle", hz(S[Math.random() * 11 | 0] + 12), t, .002, .10, .4); }
      // 건반: 왼쪽은 낮고 오른쪽은 높다. 어디로 달리느냐가 곧 가락이다
      if (e.e === "key") { const f = hz(S[Math.max(0, Math.min(10, Math.round(5 + e.u * .62 + [0, 1, 0, -1][e.k % 4])))]); tone("triangle", f, t, .003, .13, .75); tone("sine", f * 2, t, .002, .05, .45); hiss(t, .02, .02, 2600, 2); }
      if (e.e === "thud") { tone("sine", 74, t, .005, .85, 1.5, 26); tone("triangle", 40, t + .02, .01, .5, 1.9, 20); hiss(t, .45, 1.4, 220, .5, 50); }
      if (e.e === "roar") { tone("sawtooth", 118, t, .10, .26, .95, 52); tone("sawtooth", 125, t, .12, .20, .90, 47); tone("square", 61, t + .03, .12, .10, .9, 33); hiss(t, .30, 1.0, 620, 1.1, 190); }
      if (e.e === "flap") for (let i = 0; i < 4; i++) hiss(t + i * .13, .22, .09, 900 + i * 260, 1.1, 2600);
      if (e.e === "howl") { for (const [f, v] of [[74, .30], [79, .22], [148, .16], [223, .08]]) { tone("sawtooth", f * .7, t, .10, v, .35, f * 1.5); tone("sawtooth", f * 1.45, t + .32, .08, v, 2.6, f * .5); } hiss(t, .34, 3.0, 900, .9, 260); tone("sine", 52, t, .2, .5, 2.8, 30); }
      if (e.e === "laugh") for (let i = 0; i < 9; i++) { const a = t + i * .30 * (1 - i * .012), f = 176 - i * 7; tone("sawtooth", f, a, .02, .20, .15, f * .62); tone("square", f * .5, a, .02, .12, .15, f * .3); hiss(a, .16, .13, 820, 2.2, 480); }
      if (e.e === "smack") { hiss(t, .85, .13, 1500, .6, 260); tone("sine", 128, t, .002, .95, .42, 34); hiss(t + .05, .35, .8, 420, .5, 1100); }
      if (e.e === "strike") { hiss(t, .5, .16, 3800, .5, 900); hiss(t + .05, .6, 1.7, 260, .5, 50); tone("sine", 96, t, .003, .7, 1.1, 26); tone("sawtooth", 58, t + .04, .09, .15, 1.2, 34); tone("sawtooth", 83, t + .06, .12, .08, 1.0, 41); }
      if (e.e === "thunder") { hiss(t + .15, .5, 1.8, 160, .5, 60); tone("sine", 70, t + .15, .02, .4, 1.3, 28); }
      if (e.e === "blast") { hiss(t, .6, 3.2, 120, .4, 40); hiss(t, .3, 1.2, 1400, .5, 200); tone("sine", 82, t, .01, .75, 2.6, 24); tone("triangle", 48, t + .1, .05, .4, 2.8, 22); }
      if (e.e === "boost") { hiss(t, .26, .6, 700, .8, 4200); tone("sawtooth", 90, t, .01, .08, .5, 330); } if (e.e === "burst") { hiss(t, .34, 1.2, 300, .6, 7000); [0, 3, 5, 8].forEach((n, i) => tone("triangle", hz(S[n]), t + i * .05, .01, .12, 1.2)); }
      if (e.e === "roll") { tone("triangle", 196, t, .002, .5, .32, 92); tone("sine", 118, t, .002, .5, .3, 48); for (let i = 1; i < 4; i++) tone("triangle", 170 - i * 14, t + i * .15, .002, .16 / i, .16, 90); hiss(t, .22, .14, 1300, .8, 500); }   // 빈 통이 텅 하고 굴러간다
      if (e.e === "bounce") { tone("sine", 130, t, .004, .55, .42, 520); tone("triangle", 262, t + .03, .004, .14, .35, 780); }   // 고무처럼 통
      if (e.e === "slip") { hiss(t, .26, .55, 2400, 1.2, 700); tone("sine", 900, t, .02, .07, .6, 260); }
      if (e.e === "trick") { const n = Math.min(10, e.flow + 1); glass(hz(S[n] + 12), t, .05, .5); glass(hz(S[Math.min(10, n + 2)] + 12), t + .07, .04, .6); }   // 흐름이 이어질수록 음이 오른다
      if (e.e === "line") [0, 2, 4, 7, 9].forEach((i, k) => glass(hz(S[i] + 12), t + k * .06, .07, .9));
      if (e.e === "grind") { tone("square", 640, t, .002, .05, .22, 520); tone("triangle", 1280, t, .002, .10, .30, 1180); hiss(t, .22, .2, 4200, 1.6, 2600); }
      if (e.e === "crash") { tone("sine", 150, t, .002, .7, .5, 32); hiss(t, .45, .4, 900, .5); } if (e.e === "land") { tone("sine", 95, t, .002, .25 + e.k * .35, .2, 40); hiss(t, .10 + e.k * .1, .14, 1500); } if (e.e === "jump" || e.e === "launch") hiss(t, .14, .18, 1200, 1, 2600); if (e.e === "near" || e.e === "over") hiss(t, .12, .22, 2600, 2, 600); if (e.e === "scrape" && Math.random() < .3) hiss(t, .10, .07, 4200, 2); },
  };
}
