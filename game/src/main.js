// Sunny Patch — boot, main loop, HiDPI scaling, ?shot= scenes.
import { createGame, setMessage } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const LOGICAL_W = 1280;
const LOGICAL_H = 800;

// Letterbox the 1280x800 canvas into the window, keeping its aspect.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / LOGICAL_W, window.innerHeight / LOGICAL_H);
  const w = Math.floor(LOGICAL_W * scale);
  const h = Math.floor(LOGICAL_H * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - w) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - h) / 2)}px`;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(LOGICAL_W * dpr);
  canvas.height = Math.floor(LOGICAL_H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const g = createGame();

// Best season, kept across sessions (guarded: storage may be unavailable).
try {
  const saved = Number(window.localStorage.getItem('sunnyPatchBest') || 0);
  if (Number.isFinite(saved) && saved > 0) g.best = saved;
} catch {
  // No storage: best simply starts at 0.
}

// Debug / test handle: the state object itself, never replaced.
window.sunnyPatch = { state: g, version: '1.0.0' };

// Screenshot scenes (?shot=cover&seed=1): arrange the state, then render.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShot(g, shot);

attachInput(canvas, g);
window.addEventListener('resize', fitCanvas);
fitCanvas();

let last = performance.now();

function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  g.time += dt;
  // Particles and floating texts age on the game clock.
  for (const p of g.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt;
  }
  g.particles = g.particles.filter((p) => p.age < p.life);
  for (const f of g.floats) f.age += dt;
  g.floats = g.floats.filter((f) => f.age < f.life);
  // Best season persists when a run ends.
  if (g.screen === 'over' && g.earned > g.best) {
    g.best = g.earned;
    try {
      window.localStorage.setItem('sunnyPatchBest', String(g.best));
    } catch {
      // Storage unavailable: keep the best in memory only.
    }
  }
  setMuted(!g.soundOn);
  render(ctx, g, dt);
  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);

// Screen-reader status line: a one-line summary of the game, refreshed
// once a second so it never spams announcements.
const statusEl = document.getElementById('status');
if (statusEl) {
  setInterval(() => {
    const screen = g.helpOpen ? 'help' : g.screen;
    statusEl.textContent =
      `Sunny Patch — ${screen}, day ${g.day} of 16, ${g.coins} coins, ` +
      `${g.earned} of 150 earned, watering can ${g.can} of 8.`;
  }, 1000);
}
