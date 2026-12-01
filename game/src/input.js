// Input for Sunny Patch: mouse clicks and keyboard, translated into game
// actions. Hit-testing uses the same rectangles ui.js defines for render.js.

import { CROPS, CROP_ORDER } from './crops.js';
import { COLS, ROWS, buySeed, plantSeed, waterPlot, harvestPlot, clearPlot } from './state.js';
import * as ui from './ui.js';
import { sfx, setMuted } from './audio.js';

function canvasPos(canvas, e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * ui.W,
    y: ((e.clientY - rect.top) / rect.height) * ui.H,
  };
}

function burst(g, x, y, kind, n = 8) {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      kind,
      x: x + (Math.random() - 0.5) * 40,
      y: y + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * 40,
      vy: -30 - Math.random() * 50,
      rot: Math.random() * Math.PI,
      age: 0,
      life: 500 + Math.random() * 400,
    });
  }
}

function floatText(g, x, y, text) {
  g.floats.push({ x, y, text, age: 0, life: 1100 });
}

function plotAt(x, y) {
  for (let i = 0; i < COLS * ROWS; i++) {
    if (ui.inside(ui.bedRect(i), x, y)) return i;
  }
  return -1;
}

function useToolOnBed(g, i, canvas) {
  const plot = g.plots[i];
  const r = ui.bedRect(i);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  if (g.tool === 'can') {
    if (plot.pest) {
      plot.pest = false;
      plot.pestDays = 0;
      sfx.snail();
      burst(g, cx, cy, 'leaf', 6);
      g.message = 'Shooed the snail away!';
      g.messageAt = g.time;
      return;
    }
    if (waterPlot(g, i)) {
      sfx.water();
      burst(g, cx, cy + 20, 'drop', 12);
    } else {
      sfx.error();
    }
  } else if (g.tool === 'basket') {
    const price = harvestPlot(g, i);
    if (price > 0) {
      sfx.harvest();
      sfx.coin();
      burst(g, cx, cy, 'spark', 12);
      burst(g, cx, cy, 'leaf', 6);
      floatText(g, cx, r.y + 30, `+${price} coins`);
    } else {
      sfx.error();
      g.message = plot.crop ? 'Not ripe yet — water it and wait a day.' : 'Nothing to harvest here.';
      g.messageAt = g.time;
    }
  } else if (g.tool === 'shovel') {
    if (clearPlot(g, i)) {
      sfx.click();
      burst(g, cx, cy, 'leaf', 8);
    } else {
      sfx.error();
      g.message = 'Nothing to clear — only withered beds need the shovel.';
      g.messageAt = g.time;
    }
  } else if (g.tool === 'seed') {
    if (plot.pest) {
      plot.pest = false;
      plot.pestDays = 0;
      sfx.snail();
      g.message = 'Shooed the snail away!';
      g.messageAt = g.time;
      return;
    }
    if (plantSeed(g, i)) {
      sfx.plant();
      burst(g, cx, cy + 20, 'leaf', 8);
    } else {
      sfx.error();
    }
  }
}

function clickSeedPacket(g, i, y) {
  const id = CROP_ORDER[i];
  const r = ui.seedRect(i);
  const def = CROPS[id];
  // Clicking the lower price line buys one seed; the rest of the packet selects it.
  if (y > r.y + r.h - 24) {
    if (buySeed(g, id)) {
      sfx.buy();
      g.selectedSeed = id;
      g.tool = 'seed';
    } else {
      sfx.error();
    }
    return;
  }
  if ((g.seeds[id] || 0) > 0) {
    g.selectedSeed = id;
    g.tool = 'seed';
    sfx.click();
  } else {
    // No seeds: select anyway and offer to buy with the same click.
    g.selectedSeed = id;
    g.tool = 'seed';
    if (buySeed(g, id)) sfx.buy();
    else sfx.error();
  }
}

export function bindInput(canvas, g, hooks) {
  canvas.addEventListener('pointermove', (e) => {
    const p = canvasPos(canvas, e);
    g.mouse.x = p.x;
    g.mouse.y = p.y;
    g.hoverPlot = g.screen === 'play' && !g.help ? plotAt(p.x, p.y) : -1;
    g.hoverUi = hoverName(g, p.x, p.y);
    canvas.style.cursor = g.hoverPlot >= 0 || g.hoverUi ? 'pointer' : 'default';
  });

  canvas.addEventListener('pointerdown', (e) => {
    const p = canvasPos(canvas, e);
    g.mouse.x = p.x;
    g.mouse.y = p.y;
    g.mouse.down = true;
    handleClick(g, p.x, p.y, hooks);
  });

  window.addEventListener('pointerup', () => {
    g.mouse.down = false;
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'm') {
      g.muted = !g.muted;
      setMuted(g.muted);
      return;
    }
    if (g.screen === 'title' && (k === 'enter' || k === ' ')) { hooks.start(); return; }
    if (g.screen === 'day' && (k === 'enter' || k === ' ')) { hooks.nextDay(); return; }
    if (g.screen === 'over' && (k === 'enter' || k === ' ')) { hooks.again(); return; }
    if (g.help) {
      if (k === 'escape' || k === 'enter' || k === ' ') { g.help = false; }
      return;
    }
    if (g.screen !== 'play') return;
    if (k === '1') { g.tool = 'can'; sfx.click(); }
    else if (k === '2') { g.tool = 'basket'; sfx.click(); }
    else if (k === '3') { g.tool = 'shovel'; sfx.click(); }
    else if (k === 'n' || k === 'enter') { hooks.endDay(); }
    else if (k === 'escape') { g.help = true; }
    else if (k >= '4' && k <= '9') {
      const idx = Number(k) - 4;
      if (idx < CROP_ORDER.length) {
        const id = CROP_ORDER[idx];
        if ((g.seeds[id] || 0) > 0) { g.selectedSeed = id; g.tool = 'seed'; sfx.click(); }
      }
    }
  });
}

function hoverName(g, x, y) {
  if (g.screen === 'title') {
    if (ui.inside(ui.centerButton(320, 76), x, y)) return 'start';
    return null;
  }
  if (g.screen === 'day') {
    if (ui.inside(ui.centerButton(320, 76), x, y)) return 'next-day';
    return null;
  }
  if (g.screen === 'over') {
    if (ui.inside(ui.centerButton(320, 76), x, y)) return 'again';
    return null;
  }
  if (g.help) {
    if (ui.inside({ x: 540, y: 596, w: 200, h: 48 }, x, y)) return 'help-close';
    return null;
  }
  if (ui.inside(ui.END_DAY, x, y)) return 'end-day';
  if (ui.inside(ui.SOUND, x, y)) return 'sound';
  if (ui.inside(ui.HELP, x, y)) return 'help';
  if (ui.inside(ui.POND, x, y)) return 'pond';
  for (let i = 0; i < ui.TOOL_DEFS.length; i++) {
    if (ui.inside(ui.toolRect(i), x, y)) return `tool-${i}`;
  }
  for (let i = 0; i < CROP_ORDER.length; i++) {
    if (ui.inside(ui.seedRect(i), x, y)) return `seed-${i}`;
  }
  return null;
}

function handleClick(g, x, y, hooks) {
  if (g.screen === 'title') {
    if (ui.inside(ui.centerButton(320, 76), x, y)) { sfx.click(); hooks.start(); }
    return;
  }
  if (g.screen === 'day') {
    if (ui.inside(ui.centerButton(320, 76), x, y)) { sfx.click(); hooks.nextDay(); }
    return;
  }
  if (g.screen === 'over') {
    if (ui.inside(ui.centerButton(320, 76), x, y)) { sfx.click(); hooks.again(); }
    return;
  }
  if (g.help) {
    if (ui.inside({ x: 540, y: 596, w: 200, h: 48 }, x, y)) { g.help = false; sfx.click(); }
    return;
  }
  if (g.screen !== 'play') return;

  if (ui.inside(ui.END_DAY, x, y)) { hooks.endDay(); return; }
  if (ui.inside(ui.SOUND, x, y)) {
    g.muted = !g.muted;
    setMuted(g.muted);
    sfx.click();
    return;
  }
  if (ui.inside(ui.HELP, x, y)) { g.help = true; sfx.click(); return; }
  if (ui.inside(ui.POND, x, y)) {
    if (g.can < 8) {
      g.can = 8;
      sfx.water();
      g.message = 'Can refilled at the pond.';
      g.messageAt = g.time;
    } else {
      g.message = 'The can is already full.';
      g.messageAt = g.time;
    }
    return;
  }
  for (let i = 0; i < ui.TOOL_DEFS.length; i++) {
    if (ui.inside(ui.toolRect(i), x, y)) {
      g.tool = ui.TOOL_DEFS[i].id;
      sfx.click();
      return;
    }
  }
  for (let i = 0; i < CROP_ORDER.length; i++) {
    if (ui.inside(ui.seedRect(i), x, y)) {
      clickSeedPacket(g, i, y);
      return;
    }
  }
  const plot = plotAt(x, y);
  if (plot >= 0) useToolOnBed(g, plot);
}
