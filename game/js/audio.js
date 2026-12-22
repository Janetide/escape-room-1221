// audio.js — every sound the room makes, synthesized with WebAudio.
// No audio files, no network: a click, a clunk, a chime, a buzz, thunder
// and the cat. Sound is a garnish; the game plays fully muted.

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.08, when = 0, slideTo = null) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function noise(dur, gain = 0.05, low = 400) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = low;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination);
  src.start();
}

export const sounds = {
  click() { tone(660, 0.06, "triangle", 0.05); },
  pick() { tone(520, 0.08, "sine", 0.07); tone(780, 0.1, "sine", 0.06, 0.07); },
  clunk() { tone(120, 0.18, "square", 0.09); noise(0.12, 0.06, 300); },
  chime() { tone(523, 0.14, "sine", 0.07); tone(659, 0.14, "sine", 0.07, 0.1); tone(784, 0.22, "sine", 0.07, 0.2); },
  buzz() { tone(140, 0.22, "sawtooth", 0.06); },
  thunder() { noise(1.4, 0.09, 180); },
  meow() { tone(620, 0.16, "sine", 0.06, 0, 880); tone(880, 0.2, "sine", 0.05, 0.18, 520); },
  dial() { tone(440, 0.05, "triangle", 0.05); },
  escape() {
    tone(523, 0.16, "sine", 0.07);
    tone(659, 0.16, "sine", 0.07, 0.12);
    tone(784, 0.16, "sine", 0.07, 0.24);
    tone(1047, 0.4, "sine", 0.08, 0.36);
  },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
