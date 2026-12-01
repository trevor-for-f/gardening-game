// Sunny Patch entry point: boots the canvas, runs the loop, and wires the
// screens together. Also reads ?shot=<name>&seed=<n> for screenshot scenes.

import { createGame, endDay, seasonOf } from './state.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';
import { sfx, setMuted } from './audio.js';
import * as ui from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

let g = createGame(seed);

// Best season, kept on this machine only.
try {
  const saved = Number(window.localStorage.getItem('sunny-patch-best') || '0');
  if (Number.isFinite(saved)) g.best = saved;
} catch {
  // Private browsing or a host that blocks storage: play on without it.
}

function saveBest() {
  try {
    window.localStorage.setItem('sunny-patch-best', String(Math.max(g.best, g.earned)));
  } catch {
    // Storage unavailable: the score still shows for this session.
  }
}

function start() {
  const fresh = createGame(seed);
  fresh.best = g.best;
  fresh.muted = g.muted;
  try {
    const saved = Number(window.localStorage.getItem('sunny-patch-best') || '0');
    if (Number.isFinite(saved)) fresh.best = Math.max(fresh.best, saved);
  } catch { /* see above */ }
  // Reset in place: the input handlers and the loop close over this same
  // object, so a fresh game must keep its identity.
  Object.keys(g).forEach((k) => delete g[k]);
  Object.assign(g, fresh);
  g.screen = 'play';
  g.weatherNote = 'A bright morning over Sunny Patch.';
  setMuted(g.muted);
  sfx.day();
}

const hooks = {
  start,
  nextDay() {
    g.screen = 'play';
    sfx.day();
  },
  again() {
    saveBest();
    start();
  },
  endDay() {
    endDay(g);
    saveBest();
    if (g.screen === 'over') {
      if (g.won) sfx.win();
      else sfx.lose();
    } else {
      sfx.day();
    }
  },
};

bindInput(canvas, g, hooks);

if (shot) {
  applyShot(g, shot);
  // Screenshot scenes render one settled frame: particles and floats are
  // pre-aged in the scene, so the picture is stable shot to shot.
  g.time = 1200;
}

// HiDPI: render at device pixels, laid out in 1280x800 logical pixels.
function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = ui.W * dpr;
  canvas.height = ui.H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

let last = performance.now();
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  g.time += dt;
  // Particles drift and fade; floats rise and fade.
  for (const p of g.particles) {
    p.age += dt;
    p.x += ((p.vx || 0) * dt) / 1000;
    p.y += ((p.vy || 0) * dt) / 1000;
  }
  g.particles = g.particles.filter((p) => p.age < p.life);
  for (const f of g.floats) f.age += dt;
  g.floats = g.floats.filter((f) => f.age < f.life);
  // A message fades after a few seconds (game clock, not wall clock).
  if (g.message && g.time - g.messageAt > 6000) {
    // The tip box falls back to the weather note.
    g.message = '';
  }
  render(ctx, g, g.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// The title screen is the first thing a player sees; the game also exposes its
// state for debugging in the console, which costs nothing in the bundle.
window.sunnyPatch = { get state() { return g; }, seasonOf };
