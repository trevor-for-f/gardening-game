// Sunny Patch — boot, game loop, screen hooks, ?shot= scenes, HiDPI scaling.

import { createGame } from './state.js';
import { render } from './render.js';
import { handleClick, handleKey, pointerPos } from './input.js';
import { setupShot } from './shots.js';
import { setMuted } from './audio.js';
import { W, H } from './ui.js';

const BEST_KEY = 'sunny-patch-best';

/** Load the saved best score (guarded: localStorage may be unavailable). */
function loadBest() {
  try {
    const v = Number(window.localStorage.getItem(BEST_KEY));
    return Number.isFinite(v) && v > 0 ? v : 0;
  } catch {
    return 0;
  }
}

/** Save the best score (guarded). */
function saveBest(best) {
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    /* storage is a nicety, never a crash */
  }
}

/** Fit the 1280x800 canvas into the window, keeping its aspect ratio. */
function fitCanvas(canvas) {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  const w = Math.floor(W * scale);
  const h = Math.floor(H * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
}

function main() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);
  fitCanvas(canvas);
  window.addEventListener('resize', () => fitCanvas(canvas));

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  let g;
  if (shot) {
    g = setupShot(shot) || createGame();
  } else {
    g = createGame();
  }
  g.best = Math.max(loadBest(), g.best || 0);
  setMuted(g.muted);

  // Expose the game for play-testing hooks (and the end-to-end test).
  window.__game = g;

  canvas.addEventListener('pointermove', (ev) => {
    const p = pointerPos(canvas, ev);
    g.mouse.x = p.x;
    g.mouse.y = p.y;
    g.mouse.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    g.mouse.inside = false;
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const p = pointerPos(canvas, ev);
    g.mouse.x = p.x;
    g.mouse.y = p.y;
    g.mouse.inside = true;
    handleClick(g, p.x, p.y);
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.key === ' ' || ev.key.startsWith('Arrow')) ev.preventDefault();
    handleKey(g, ev.key);
  });

  let last = performance.now();
  let lastBest = g.best;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    g.time += dt;
    if (g.best !== lastBest) {
      saveBest(g.best);
      lastBest = g.best;
    }
    render(ctx, g);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

main();
