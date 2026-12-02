// Sunny Patch — synthesized sound effects, WebAudio only, no audio files.
// The context is created lazily on the first user gesture; every call is
// guarded so a headless screenshot run (no gesture, no audio) never throws.

let ctx = null;
let muted = false;

/** Create (or reuse) the AudioContext; null when audio is unavailable. */
function ac() {
  if (muted) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Set the mute flag (also used by the M key and the sound button). */
export function setMuted(m) {
  muted = !!m;
}

export function isMuted() {
  return muted;
}

/** One short oscillator blip. */
function blip(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = null) {
  const c = ac();
  if (!c) return;
  try {
    const t = c.currentTime + when;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo !== null) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch {
    /* audio is decoration, never a crash */
  }
}

/** A soft filtered-noise splash for watering. */
function splash() {
  const c = ac();
  if (!c) return;
  try {
    const t = c.currentTime;
    const len = Math.floor(c.sampleRate * 0.25);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1200;
    const g = c.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    src.connect(f);
    f.connect(g);
    g.connect(c.destination);
    src.start(t);
  } catch {
    /* ignore */
  }
}

export const sfx = {
  plant() {
    blip(320, 0.12, 'triangle', 0.1, 0, 520);
  },
  water() {
    splash();
    blip(700, 0.15, 'sine', 0.06, 0.02, 420);
  },
  coin() {
    blip(880, 0.1, 'square', 0.06);
    blip(1320, 0.16, 'square', 0.06, 0.08);
  },
  harvest() {
    blip(523, 0.1, 'triangle', 0.1);
    blip(659, 0.1, 'triangle', 0.1, 0.08);
    blip(784, 0.18, 'triangle', 0.1, 0.16);
  },
  snail() {
    blip(220, 0.2, 'sawtooth', 0.05, 0, 140);
  },
  sunrise() {
    blip(392, 0.14, 'triangle', 0.09);
    blip(523, 0.14, 'triangle', 0.09, 0.12);
    blip(659, 0.22, 'triangle', 0.09, 0.24);
  },
  click() {
    blip(600, 0.05, 'square', 0.04);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.3, 'triangle', 0.11, i * 0.16));
  },
  lose() {
    [392, 330, 262].forEach((f, i) => blip(f, 0.35, 'triangle', 0.09, i * 0.2));
  },
};
