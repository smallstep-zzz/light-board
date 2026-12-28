// 소리: 배경음악은 site/music의 파일이고(ACE-Step 1.5로 만들었다), 바람, 미끄럼, 효과음은 파일 없이 만들어 낸다.
/** penta는 그 곡의 조에 맞춰 빛알 소리가 고르는 음 */
const D = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86], E = [64, 66, 68, 71, 73, 76, 78, 80, 83, 85, 88], Em = [64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88], Am = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81], Gm = [67, 70, 72, 74, 77, 79, 82, 84, 86, 89, 91];
export const SONGS = [{ file: "hill", penta: Em }, { file: "vegas", penta: E }, { file: "alley", penta: Am }, { file: "dawn", penta: Am }, { file: "street", penta: Gm }, { file: "storm", penta: E }, { file: "salt", penta: D }];
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
/** on: 처음에 켜 둘지 [음악, 효과음] */
export function buildAudio(on) {
  let c, out, tone0, wind, windF, skid, pour, noise, node, turn = 0, ready = {}, water = false, run = 0, runT = 0, buses = [], song = SONGS[0], ana, bins, low = 0, hit = 0;
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  const tone = (type, f, t, a, v, d, to) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, a, v, d); o.connect(g).connect(out); o.start(t); o.stop(t + a + d + .05); };
  const hiss = (t, v, d, f, q = 1, to) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; b.type = "bandpass"; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, .005, v, d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d + .1); };
  // 톡: 낮은 데서 제 음으로 재빨리 튀어 오른다
  const drop = (f, t, v, d) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * .45, t); o.frequency.exponentialRampToValueAtTime(f, t + .035); env(g, t, .004, v, d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .06); };
  // 유리 울림: 살짝 어긋난 배음 둘
  const glass = (f, t, v, d) => { tone("sine", f, t, .004, v, d); tone("sine", f * 2.76, t, .002, v * .35, d * .45); };
  const raw = {}, load = (f) => (raw[f] ??= fetch(new URL(`../music/${f}.m4a?v=2`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(() => { delete raw[f]; }));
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
    update(p, playing, rain = 0) {
      if (!c || c.state !== "running") return; const t = c.currentTime, k = p.v / 55;
      tone0.frequency.setTargetAtTime(!playing ? 1400 : water ? (p.air ? 900 : 3400) : p.air ? 1900 : 17000, t, .09);
      pour.gain.setTargetAtTime(playing ? rain * .045 : 0, t, .3); wind.gain.setTargetAtTime(k * k * .10 * (p.air ? 1.7 : 1) + Math.abs(p.wind) * .035, t, .1); windF.frequency.setTargetAtTime(300 + k * 1300, t, .1); skid.gain.setTargetAtTime(p.air ? 0 : p.rail ? .075 * (.8 + Math.random() * .4) : p.slide * .06 * (.7 + Math.random() * .6), t, .03); if ((runT -= 1 / 60) < 0) run = 0;
    },
    ev(e) { if (!c || c.state !== "running") return; const t = c.currentTime, S = song.penta;
      // 빛: 물방울처럼 톡 튀어 오르고, 얇은 숨과 유리 같은 여운이 흩어진다. 이어 먹으면 음이 한 칸씩 오른다
      if (e.e === "orb") { runT = .8; const f = hz(S[Math.min(run++, 10)]); drop(f, t, .13, .16); hiss(t, .05, .07, 5200, .7, 9000); glass(f * 2, t + .025, .026, .34); }
      // 번개: 부드럽게 부풀어 터지고, 화음이 열린 뒤 빛가루가 높은 데서 반짝이며 스러진다
      if (e.e === "item") { tone("sine", 190, t, .004, .30, .20, 62); hiss(t, .15, .34, 900, .6, 7000); [0, 2, 4, 7].forEach((i, k) => { drop(hz(S[i] + 12), t + .02 + k * .028, .075, .42); glass(hz(S[i] + 24), t + .04 + k * .028, .020, .7); }); for (let k = 0; k < 6; k++) glass(hz(S[Math.random() * 8 | 0] + 24), t + .20 + k * .07 + Math.random() * .03, .024 * (1 - k * .12), .30); }
      if (e.e === "turbo") { hiss(t, .4, 1.5, 400, .7, 7500); tone("sawtooth", 70, t, .02, .13, .9, 420); tone("sine", 110, t, .003, .6, .5, 34); [0, 5, 8].forEach((i) => tone("triangle", hz(S[i]), t, .01, .10, 1.4)); } if (e.e === "smash") { hiss(t, .35, .28, 1600, .6, 500); tone("triangle", hz(S[Math.random() * 11 | 0] + 12), t, .002, .10, .4); }
      if (e.e === "thud") { tone("sine", 74, t, .005, .85, 1.5, 26); tone("triangle", 40, t + .02, .01, .5, 1.9, 20); hiss(t, .45, 1.4, 220, .5, 50); }
      if (e.e === "roar") { tone("sawtooth", 118, t, .10, .26, .95, 52); tone("sawtooth", 125, t, .12, .20, .90, 47); tone("square", 61, t + .03, .12, .10, .9, 33); hiss(t, .30, 1.0, 620, 1.1, 190); }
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
