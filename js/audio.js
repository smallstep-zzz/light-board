// 소리: 배경음악(music.js)과 바람, 미끄럼, 효과음. 파일 없이 만들어 낸다.
import { SONGS, buildBand } from "./music.js";
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
export function buildAudio() {
  let c, out, band, wind, windF, skid, noise, next = 0, beat = 0, act = 0, water = false, run = 0, runT = 0, muted = false, song = SONGS[0], barAt = 0;
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  const tone = (type, f, t, a, v, d, to) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, a, v, d); o.connect(g).connect(out); o.start(t); o.stop(t + a + d + .05); };
  const hiss = (t, v, d, f, q = 1, to) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; b.type = "bandpass"; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, .005, v, d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d + .1); };
  return {
    start() {
      if (c) return void c.resume(); c = new (window.AudioContext || window.webkitAudioContext)(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; out = c.createGain(); out.gain.value = muted ? 0 : .85; out.connect(comp).connect(c.destination); band = buildBand(c, out); noise = band.noise;
      const loop = (type, f) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); return [g, b]; };
      [wind, windF] = loop("bandpass", 500);[skid] = loop("highpass", 3200); next = c.currentTime + .1;
    },
    stage(k) { song = SONGS[k]; act = 0; water = false; beat = 0; if (c) next = c.currentTime + .15; },
    mute() { muted = !muted; if (c) out.gain.setTargetAtTime(muted ? 0 : .85, c.currentTime, .03); return muted; },
    pause(on) { if (c) on ? c.suspend() : c.resume(); },
    act(i, a) { act = i; water = a.show.includes("penguin") || a.show.includes("sea"); if (c) { hiss(c.currentTime, .16, 1.3, 300, .8, 5000); tone("sine", hz(song.chords[0][0]), c.currentTime, .01, .3, 1.4); } },
    /** 박자에 맞춘 0..1 맥박 */
    pulse: () => (c && c.state === "running" ? Math.exp(-(((c.currentTime - barAt) / (60 / song.bpm)) % 1) * 4) : 0),
    update(p, playing) {
      if (!c || c.state !== "running") return; const t = c.currentTime, k = p.v / 55, hot = p.burst > 0 || p.turbo > 0, drive = Math.min(1, k + (p.boost > 0 || hot ? .4 : 0));
      band.master.frequency.setTargetAtTime(!playing ? 1400 : water ? (p.air ? 900 : 3400) : p.air ? 1900 : 17000, t, .09); band.keys.frequency.setTargetAtTime(1500 + drive * 2600, t, .2);
      wind.gain.setTargetAtTime(k * k * .10 * (p.air ? 1.7 : 1) + Math.abs(p.wind) * .035, t, .1); windF.frequency.setTargetAtTime(300 + k * 1300, t, .1); skid.gain.setTargetAtTime(p.air ? 0 : p.slide * .06 * (.7 + Math.random() * .6), t, .03); if ((runT -= 1 / 60) < 0) run = 0;
      if (next < t - .3) next = t + .05; while (next < t + .15) { if (beat % 4 === 0) barAt = next; next += band.play(song, beat++, next, playing ? act : 0, drive, hot); }
    },
    ev(e) { if (!c || c.state !== "running") return; const t = c.currentTime, S = song.penta;
      if (e.e === "orb") { runT = .8; tone("sine", hz(S[Math.min(run++, 10)]), t, .003, .11, .32); tone("sine", hz(S[Math.min(run, 10)] + 12), t + .03, .003, .035, .3); }
      if (e.e === "item") [0, 4, 7].forEach((i, k) => tone("triangle", hz(S[i] + 12), t + k * .06, .003, .12, .25)); if (e.e === "turbo") { hiss(t, .4, 1.5, 400, .7, 7500); tone("sawtooth", 70, t, .02, .13, .9, 420); tone("sine", 110, t, .003, .6, .5, 34); [0, 5, 8].forEach((i) => tone("triangle", hz(S[i]), t, .01, .10, 1.4)); } if (e.e === "smash") { hiss(t, .35, .28, 1600, .6, 500); tone("triangle", hz(S[Math.random() * 11 | 0] + 12), t, .002, .10, .4); }
      if (e.e === "thunder") { hiss(t + .15, .5, 1.8, 160, .5, 60); tone("sine", 70, t + .15, .02, .4, 1.3, 28); }
      if (e.e === "boost") { hiss(t, .26, .6, 700, .8, 4200); tone("sawtooth", 90, t, .01, .08, .5, 330); } if (e.e === "burst") { hiss(t, .34, 1.2, 300, .6, 7000); [0, 3, 5, 8].forEach((n, i) => tone("triangle", hz(S[n]), t + i * .05, .01, .12, 1.2)); }
      if (e.e === "crash") { tone("sine", 150, t, .002, .7, .5, 32); hiss(t, .45, .4, 900, .5); } if (e.e === "land") { tone("sine", 95, t, .002, .25 + e.k * .35, .2, 40); hiss(t, .10 + e.k * .1, .14, 1500); } if (e.e === "jump" || e.e === "launch") hiss(t, .14, .18, 1200, 1, 2600); if (e.e === "near" || e.e === "over") hiss(t, .12, .22, 2600, 2, 600); if (e.e === "scrape" && Math.random() < .3) hiss(t, .10, .07, 4200, 2); },
  };
}
