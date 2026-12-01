// Tiny procedural sounds for Sunny Patch: WebAudio only, no audio files, no
// network. Everything is a short oscillator blip or filtered noise burst.

let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = m;
  if (ctx && ctx.state === 'suspended' && !m) ctx.resume();
}

function ac() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + when;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol, freq, when = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + when;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = c.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  src.start(t0);
}

export const sfx = {
  click() { tone(660, 0.06, 'sine', 0.12); },
  plant() { tone(320, 0.12, 'sine', 0.16, 0, 520); noise(0.08, 0.05, 1200); },
  water() { noise(0.28, 0.14, 2400); tone(520, 0.18, 'sine', 0.05, 0.05, 300); },
  harvest() { tone(880, 0.1, 'triangle', 0.16); tone(1174, 0.14, 'triangle', 0.16, 0.09); },
  coin() { tone(1318, 0.09, 'sine', 0.14); tone(1760, 0.16, 'sine', 0.12, 0.07); },
  buy() { tone(740, 0.08, 'square', 0.06); tone(988, 0.12, 'square', 0.06, 0.07); },
  error() { tone(180, 0.16, 'sawtooth', 0.08, 0, 120); },
  wither() { tone(220, 0.3, 'sawtooth', 0.07, 0, 110); },
  snail() { tone(500, 0.1, 'sine', 0.1, 0, 900); },
  day() { tone(523, 0.12, 'triangle', 0.12); tone(659, 0.12, 'triangle', 0.12, 0.11); tone(784, 0.2, 'triangle', 0.12, 0.22); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.12, i * 0.16)); },
};
