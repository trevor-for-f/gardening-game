// Sunny Patch — tiny WebAudio synth. No audio files: every sound is
// a few oscillators shaped by hand. All calls are safe before any
// user gesture (the context is created lazily) and when muted.
let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = !!m;
}

function ac() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // Audio is decoration; never let it break the game.
  }
}

export function resumeAudio() {
  const c = ac();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

export function playPlant() {
  tone(520, 0.09, 'sine', 0.16);
  tone(780, 0.12, 'sine', 0.12, 0.06);
}

export function playWater() {
  // A soft falling splash: filtered noise would need a buffer, so a
  // quick downward chirp stands in.
  tone(900, 0.22, 'sine', 0.1, 0, 240);
  tone(620, 0.18, 'triangle', 0.07, 0.05, 200);
}

export function playCoin() {
  tone(1320, 0.09, 'square', 0.07);
  tone(1760, 0.16, 'square', 0.07, 0.07);
}

export function playHarvest() {
  tone(660, 0.1, 'triangle', 0.14);
  tone(880, 0.1, 'triangle', 0.14, 0.09);
  tone(1100, 0.18, 'triangle', 0.14, 0.18);
}

export function playClick() {
  tone(440, 0.05, 'square', 0.06);
}

export function playError() {
  tone(220, 0.14, 'sawtooth', 0.08, 0, 160);
}

export function playDay() {
  tone(523, 0.12, 'triangle', 0.12);
  tone(659, 0.12, 'triangle', 0.12, 0.1);
  tone(784, 0.2, 'triangle', 0.12, 0.2);
}

export function playWin() {
  const notes = [523, 659, 784, 1047, 1319];
  notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.13));
}

export function playLose() {
  const notes = [392, 349, 311, 262];
  notes.forEach((f, i) => tone(f, 0.26, 'sine', 0.12, i * 0.16));
}

export function playSnail() {
  tone(300, 0.16, 'sawtooth', 0.06, 0, 520);
}
