/* Sound effects, synthesised with Web Audio, and the buzz of the phone. Both follow the settings; a frame is silent. */
import { save, still } from "./save.js";
let ctx = null,
  bus = null;
export function audioContext() {
  const ua = navigator.userActivation; // browsers allow sound only after a touch
  if (!ctx && ua && !ua.hasBeenActive) return null;
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      return null;
    }
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function out() {
  if (!bus) {
    bus = ctx.createDynamicsCompressor();
    bus.threshold.value = -16;
    bus.connect(ctx.destination);
  }
  return bus;
}
function tone(freq, { at = 0, dur = 0.12, type = "sine", gain = 0.12, to = 0, attack = 0.004 } = {}) {
  if (!save.settings.sound || still || !audioContext()) return;
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out());
  o.start(t);
  o.stop(t + dur + 0.03);
}
let noiseBuf = null;
function noise({ at = 0, dur = 0.1, freq = 3000, to = 0, type = "bandpass", q = 1, gain = 0.12, attack = 0.003 } = {}) {
  if (!save.settings.sound || still || !audioContext()) return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource(),
    f = ctx.createBiquadFilter(),
    g = ctx.createGain(),
    t = ctx.currentTime + at;
  s.buffer = noiseBuf;
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out());
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.03);
}
const bell = (f, at = 0, gain = 0.1, dur = 0.5) => {
  tone(f, { at, dur, gain });
  tone(f * 2.01, { at, dur: dur * 0.5, gain: gain * 0.35 });
  tone(f * 3.9, { at, dur: 0.08, gain: gain * 0.2 });
};
const run = (notes, step, f) => notes.forEach((n, i) => f(440 * 2 ** ((n - 69) / 12), i * step));
const SCALE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93];
export const sound = {
  tap: () => {
    tone(620, { dur: 0.05, type: "triangle", gain: 0.09, to: 880 });
    noise({ dur: 0.02, freq: 4000, gain: 0.03 });
  },
  close: () => tone(700, { dur: 0.09, type: "triangle", gain: 0.07, to: 380 }),
  pick: () => {
    tone(430, { dur: 0.07, gain: 0.1, to: 640 });
    noise({ dur: 0.04, freq: 2400, gain: 0.04 });
  },
  drop: () => {
    tone(230, { dur: 0.09, gain: 0.2, to: 130 });
    noise({ dur: 0.05, freq: 900, gain: 0.09 });
  },
  no: () => {
    tone(200, { dur: 0.09, type: "square", gain: 0.04 });
    tone(160, { at: 0.09, dur: 0.12, type: "square", gain: 0.04 });
  },
  match(combo = 1) {
    const b = Math.min(SCALE.length - 3, combo - 1);
    [0, 1, 2].forEach((i) => {
      tone(520 + i * 160, { at: i * 0.05, dur: 0.09, gain: 0.11, to: 900 + i * 220 });
    });
    run([SCALE[b], SCALE[b + 1], SCALE[b + 2]], 0.07, (f, at) => bell(f, 0.12 + at, 0.09));
    noise({ at: 0.12, dur: 0.35, freq: 7000, type: "highpass", gain: 0.035 });
  },
  star: () => bell(1319, 0, 0.05, 0.25),
  reveal: () => noise({ dur: 0.22, freq: 500, to: 2200, gain: 0.07, q: 2, attack: 0.05 }),
  ice: () => {
    [0, 0.03, 0.07].forEach((at, i) => {
      tone(2400 + i * 500, { at, dur: 0.09, gain: 0.05, to: 1500 });
      noise({ at, dur: 0.07, freq: 5200, gain: 0.09, q: 3 });
    });
  },
  cage: () => {
    [1500, 2210, 2980].forEach((f) => tone(f, { dur: 0.25, type: "triangle", gain: 0.035 }));
    noise({ dur: 0.05, freq: 3500, gain: 0.08 });
  },
  butterfly: () => {
    for (let i = 0; i < 6; i++) noise({ at: i * 0.055, dur: 0.045, freq: 1500 + i * 180, gain: 0.05 });
    run([84, 88, 91], 0.07, (f, at) => bell(f, at, 0.05, 0.3));
  },
  gold: () => run([79, 83, 86, 91], 0.06, (f, at) => bell(f, at, 0.08, 0.5)),
  magnet: () => {
    tone(110, { dur: 0.6, type: "sawtooth", gain: 0.05, to: 520 });
    tone(116, { dur: 0.6, type: "sawtooth", gain: 0.04, to: 540 });
  },
  wand: () => {
    run([72, 76, 79, 83, 86, 88, 91, 95], 0.05, (f, at) => bell(f, at, 0.05, 0.4));
    noise({ dur: 0.6, freq: 6000, type: "highpass", gain: 0.03, attack: 0.2 });
  },
  freeze: () => {
    [0, 0.12, 0.24].forEach((at) => bell(1760 - at * 1800, at, 0.06, 0.8));
    noise({ dur: 0.7, freq: 6500, to: 2500, gain: 0.04, attack: 0.1 });
  },
  shuffle: () => {
    for (let i = 0; i < 8; i++) noise({ at: i * 0.05, dur: 0.05, freq: 900 + (i % 3) * 600, gain: 0.08 });
  },
  tick: () => tone(1050, { dur: 0.03, type: "square", gain: 0.03 }),
  spin: () => tone(1500, { dur: 0.02, type: "square", gain: 0.03 }),
  coin: (i = 0) => bell(1175 + i * 60, 0, 0.05, 0.16),
  chest: () => {
    noise({ dur: 0.3, freq: 300, to: 900, gain: 0.12, q: 4 });
    run([67, 72, 76, 79, 84], 0.07, (f, at) => bell(f, 0.22 + at, 0.09, 0.6));
  },
  card: () => {
    noise({ dur: 0.12, freq: 1800, to: 4200, gain: 0.08 });
    bell(1047, 0.06, 0.05, 0.3);
  },
  rip: () => {
    for (let i = 0; i < 5; i++) noise({ at: i * 0.03, dur: 0.05, freq: 2500 + i * 700, gain: 0.12 });
  },
  win: () => {
    run([72, 76, 79, 84], 0.11, (f, at) => {
      tone(f, { at, dur: 0.24, type: "triangle", gain: 0.12 });
      bell(f * 2, at, 0.04);
    });
    [84, 88, 91].forEach((n) => tone(440 * 2 ** ((n - 69) / 12), { at: 0.46, dur: 0.8, type: "triangle", gain: 0.06 }));
  },
  lose: () => run([67, 65, 62, 57], 0.17, (f, at) => tone(f, { at, dur: 0.3, type: "triangle", gain: 0.1 })),
  travel: () => {
    noise({ dur: 1.1, freq: 300, to: 3000, gain: 0.08, attack: 0.5 });
    run([60, 64, 67, 72, 76, 79, 84], 0.1, (f, at) => bell(f, 0.3 + at, 0.07, 0.7));
  },
};
export const buzz = (ms = 10) => {
  if (save.settings.haptics && !still && navigator.vibrate)
    try {
      navigator.vibrate(ms);
    } catch (e) {
      /* not here */
    }
};
