// Rendering for Sunny Patch: everything is drawn on one canvas, no images, no
// network. Plants are procedural canvas art, one drawing per crop per stage, so
// every growth stage is recognisable at a glance.

import { CROPS, stageOf, isReady } from './crops.js';
import { COLS, ROWS, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, GOAL_COINS, CAN_CAPACITY, seasonOf, dayInSeason, readyCount } from './state.js';
import * as ui from './ui.js';

const SEASON_COLORS = {
  Spring: { bg: '#b7e4a8', cell: '#8fd07e', text: '#2f6b2a' },
  Summer: { bg: '#ffe08a', cell: '#ffc93c', text: '#7a5b00' },
  Autumn: { bg: '#ffb37a', cell: '#ff8c42', text: '#7a3c00' },
  Winter: { bg: '#cfe8ff', cell: '#9cc8ee', text: '#2c4d6e' },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = '700', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- the plants ------------------------------------------------------------

function drawPlant(ctx, cropId, stage, cx, baseY, size, t) {
  const def = CROPS[cropId];
  const sway = Math.sin(t / 600 + cx / 90) * 2;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (stage === 0) {
    // A seed: two tiny sprouts poking out of the soil.
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.quadraticCurveTo(-7, -9, -11, -12);
    ctx.moveTo(4, 0);
    ctx.quadraticCurveTo(7, -9, 11, -12);
    ctx.stroke();
    ellipse(ctx, -11, -13, 4, 2.5, def.leaf);
    ellipse(ctx, 11, -13, 4, 2.5, def.leaf);
  } else if (stage === 1) {
    // Young leaves, low and bushy.
    leaf(ctx, -12, -4, size * 0.34, -0.7, def.leaf);
    leaf(ctx, 12, -4, size * 0.34, 0.7, def.leaf);
    leaf(ctx, 0, -8, size * 0.42, 0, def.leaf);
    ellipse(ctx, 0, -6, size * 0.16, size * 0.12, def.color);
  } else {
    // Grown plant: stem, leaves and fruit by crop.
    const h = size * (0.55 + stage * 0.16);
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -h * 0.55, 0, -h);
    ctx.stroke();
    leaf(ctx, -8, -h * 0.45, size * 0.4, -0.8, def.leaf);
    leaf(ctx, 9, -h * 0.6, size * 0.4, 0.8, def.leaf);
    leaf(ctx, -6, -h * 0.8, size * 0.36, -0.5, def.leaf);
    if (cropId === 'sunflower') {
      ellipse(ctx, 0, -h - 8, size * 0.3, size * 0.3, '#7a4a12');
      for (let p = 0; p < 10; p++) {
        const a = (p / 10) * Math.PI * 2;
        ellipse(ctx, Math.cos(a) * size * 0.3, -h - 8 + Math.sin(a) * size * 0.3, size * 0.13, size * 0.07, def.color);
      }
      ellipse(ctx, 0, -h - 8, size * 0.17, size * 0.17, '#5b3410');
    } else if (cropId === 'pumpkin') {
      ellipse(ctx, -size * 0.22, -10, size * 0.3, size * 0.24, def.color);
      ellipse(ctx, size * 0.2, -8, size * 0.26, size * 0.21, def.color);
      ctx.strokeStyle = '#2f7d32';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.quadraticCurveTo(10, -h - 12, 18, -h - 6);
      ctx.stroke();
    } else if (cropId === 'tomato') {
      for (const [dx, dy] of [[-14, -h * 0.45], [12, -h * 0.6], [0, -h * 0.85]]) {
        ellipse(ctx, dx, dy, size * 0.13, size * 0.13, def.color);
        ellipse(ctx, dx - 2, dy - 3, size * 0.04, size * 0.04, '#ff8a80');
      }
    } else if (cropId === 'strawberry') {
      for (const [dx, dy] of [[-13, -h * 0.4], [13, -h * 0.55], [-2, -h * 0.8]]) {
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.moveTo(dx, dy + size * 0.1);
        ctx.quadraticCurveTo(dx - size * 0.12, dy - size * 0.05, dx, dy - size * 0.12);
        ctx.quadraticCurveTo(dx + size * 0.12, dy - size * 0.05, dx, dy + size * 0.1);
        ctx.fill();
      }
    } else if (cropId === 'carrot') {
      leaf(ctx, -10, -h * 0.7, size * 0.42, -0.6, def.leaf);
      leaf(ctx, 10, -h * 0.7, size * 0.42, 0.6, def.leaf);
      leaf(ctx, 0, -h * 0.9, size * 0.48, 0, def.leaf);
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.moveTo(-9, -4);
      ctx.lineTo(9, -4);
      ctx.lineTo(0, size * 0.22);
      ctx.closePath();
      ctx.fill();
    } else {
      // Lettuce: a round leafy head.
      ellipse(ctx, 0, -h * 0.55, size * 0.34, size * 0.3, def.color);
      ellipse(ctx, -size * 0.2, -h * 0.4, size * 0.2, size * 0.17, '#a5d6a7');
      ellipse(ctx, size * 0.2, -h * 0.45, size * 0.2, size * 0.17, '#a5d6a7');
    }
  }
  ctx.restore();
}

function drawSnail(ctx, x, y, t) {
  const bob = Math.sin(t / 300) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  ellipse(ctx, 0, 0, 16, 7, '#c9a227');
  ctx.fillStyle = '#8d6e63';
  ctx.beginPath();
  ctx.arc(-2, -6, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-2, -6, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(12, -4);
  ctx.lineTo(16, -12);
  ctx.moveTo(14, -4);
  ctx.lineTo(18, -10);
  ctx.stroke();
  ctx.restore();
}

// ---- the garden ------------------------------------------------------------

function drawBed(ctx, g, i, t) {
  const r = ui.bedRect(i);
  const plot = g.plots[i];
  const hover = g.hoverPlot === i;
  // Soil.
  ctx.fillStyle = hover ? '#8a5a33' : '#7a4a26';
  rr(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fill();
  ctx.fillStyle = '#6b3f1d';
  rr(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 16, 10);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let f = 1; f <= 3; f++) {
    const y = r.y + (r.h / 4) * f;
    ctx.beginPath();
    ctx.moveTo(r.x + 12, y);
    ctx.lineTo(r.x + r.w - 12, y);
    ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 18;
  if (plot.withered) {
    ctx.strokeStyle = '#bcaaa4';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 12, baseY);
    ctx.lineTo(cx - 4, baseY - 30);
    ctx.moveTo(cx + 10, baseY);
    ctx.lineTo(cx + 2, baseY - 26);
    ctx.stroke();
    text(ctx, 'Withered — shovel it', cx, r.y + 22, 15, '#d7ccc8', '700', 'center');
  } else if (plot.crop) {
    const stage = stageOf(plot);
    drawPlant(ctx, plot.crop, stage, cx, baseY, 62, t);
    if (isReady(plot)) {
      // A soft glow and a "Ready!" tag on ripe crops.
      ctx.fillStyle = 'rgba(255, 215, 64, 0.9)';
      rr(ctx, cx - 34, r.y + 10, 68, 24, 12);
      ctx.fill();
      text(ctx, 'Ready!', cx, r.y + 23, 14, '#5d4037', '800', 'center');
    } else {
      const def = CROPS[plot.crop];
      const pct = Math.round((plot.growth / def.growDays) * 100);
      text(ctx, `${def.name} ${pct}%`, cx, r.y + 22, 14, '#ffe0b2', '700', 'center');
    }
    if (plot.pest) drawSnail(ctx, r.x + r.w - 34, r.y + r.h - 26, t);
  } else {
    text(ctx, 'Empty bed', cx, r.y + r.h / 2 - 6, 16, 'rgba(255,235,200,0.55)', '700', 'center');
    text(ctx, 'plant a seed', cx, r.y + r.h / 2 + 16, 13, 'rgba(255,235,200,0.4)', '600', 'center');
  }
  // Water drops show a bed was watered today.
  if (plot.watered && plot.crop && !plot.withered) {
    ctx.fillStyle = 'rgba(120, 200, 255, 0.85)';
    for (const [dx, dy] of [[-r.w / 2 + 22, 14], [r.w / 2 - 22, 20], [0, 12]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, r.y + r.h - 10 + dy * 0.1, 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (hover) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 16);
    ctx.stroke();
  }
}

function drawPond(ctx, g, t) {
  const r = ui.POND;
  ctx.fillStyle = '#5b8c5a';
  rr(ctx, r.x, r.y, r.w, r.h, 16);
  ctx.fill();
  // Water with animated ripples.
  ctx.fillStyle = '#64b5f6';
  rr(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 16, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let k = 0; k < 3; k++) {
    const ph = (t / 900 + k / 3) % 1;
    ctx.globalAlpha = 0.6 * (1 - ph);
    ctx.beginPath();
    ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, 20 + ph * 70, 10 + ph * 34, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  text(ctx, 'The Pond', r.x + r.w / 2, r.y + 26, 17, '#e3f2fd', '800', 'center');
  text(ctx, 'click to refill the can', r.x + r.w / 2, r.y + 48, 13, '#bbdefb', '600', 'center');
  // A little duck.
  const dx = r.x + r.w / 2 + Math.sin(t / 1200) * 30;
  const dy = r.y + r.h / 2 + 22;
  ellipse(ctx, dx, dy, 16, 10, '#fffde7');
  ellipse(ctx, dx + 12, dy - 8, 8, 7, '#fffde7');
  ctx.fillStyle = '#ff9800';
  ctx.beginPath();
  ctx.moveTo(dx + 18, dy - 9);
  ctx.lineTo(dx + 26, dy - 6);
  ctx.lineTo(dx + 18, dy - 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.arc(dx + 14, dy - 10, 1.8, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, g.can >= CAN_CAPACITY ? 'Can is full' : `Can: ${g.can}/${CAN_CAPACITY} — refill here`, r.x + r.w / 2, r.y + r.h - 18, 14, '#e3f2fd', '700', 'center');
}

function drawTopBar(ctx, g) {
  ctx.fillStyle = '#3e6b34';
  ctx.fillRect(ui.TOP.x, ui.TOP.y, ui.TOP.w, ui.TOP.h);
  text(ctx, '🌻 Sunny Patch', ui.TITLE.x, ui.TITLE.y + 18, 26, '#fffde7', '800');
  // Coins.
  ctx.fillStyle = '#2c4d28';
  rr(ctx, ui.COINS.x, ui.COINS.y, ui.COINS.w, ui.COINS.h, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.arc(ui.COINS.x + 22, ui.COINS.y + 19, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d6e00';
  text(ctx, '¢', ui.COINS.x + 22, ui.COINS.y + 20, 15, '#8d6e00', '800', 'center');
  text(ctx, `${g.coins} coins`, ui.COINS.x + 42, ui.COINS.y + 20, 19, '#fffde7', '800');
  // Day + season.
  ctx.fillStyle = '#2c4d28';
  rr(ctx, ui.DAY_BOX.x, ui.DAY_BOX.y, ui.DAY_BOX.w, ui.DAY_BOX.h, 10);
  ctx.fill();
  const season = seasonOf(g.day);
  text(ctx, `Day ${Math.min(g.day, TOTAL_DAYS)} / ${TOTAL_DAYS} · ${season}`, ui.DAY_BOX.x + 14, ui.DAY_BOX.y + 20, 18, '#fffde7', '800');
  // Weather.
  ctx.fillStyle = '#2c4d28';
  rr(ctx, ui.WEATHER.x, ui.WEATHER.y, ui.WEATHER.w, ui.WEATHER.h, 10);
  ctx.fill();
  const wIcon = g.weather === 'rain' ? '🌧 Rain' : g.weather === 'cloudy' ? '☁ Cloudy' : '☀ Sunny';
  text(ctx, wIcon, ui.WEATHER.x + 14, ui.WEATHER.y + 20, 18, '#fffde7', '800');
  // Goal progress.
  ctx.fillStyle = '#2c4d28';
  rr(ctx, ui.GOAL.x, ui.GOAL.y, ui.GOAL.w, ui.GOAL.h, 10);
  ctx.fill();
  const pct = Math.min(1, g.earned / GOAL_COINS);
  ctx.fillStyle = '#1b3a17';
  rr(ctx, ui.GOAL.x + 12, ui.GOAL.y + 24, ui.GOAL.w - 24, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd54f';
  rr(ctx, ui.GOAL.x + 12, ui.GOAL.y + 24, (ui.GOAL.w - 24) * pct, 8, 4);
  ctx.fill();
  text(ctx, `Goal: ${g.earned}/${GOAL_COINS} earned`, ui.GOAL.x + 12, ui.GOAL.y + 14, 14, '#fffde7', '700');
}

function drawCalendar(ctx, g) {
  ctx.fillStyle = '#f5eeda';
  rr(ctx, ui.CAL.x, ui.CAL.y, ui.CAL.w, ui.CAL.h, 10);
  ctx.fill();
  text(ctx, 'Season calendar', ui.CAL_LABEL.x + 6, ui.CAL.y + 24, 16, '#5d4037', '800');
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const s = seasonOf(d);
    const col = SEASON_COLORS[s];
    const x = ui.CAL_CELLS_X + (d - 1) * (ui.CAL_CELL_W + ui.CAL_CELL_GAP);
    const y = ui.CAL.y + 8;
    const current = d === Math.min(g.day, TOTAL_DAYS);
    const past = d < g.day;
    ctx.fillStyle = current ? '#ff7043' : col.cell;
    rr(ctx, x, y, ui.CAL_CELL_W, ui.CAL_CELL_H, 7);
    ctx.fill();
    if (past) {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      rr(ctx, x, y, ui.CAL_CELL_W, ui.CAL_CELL_H, 7);
      ctx.fill();
    }
    text(ctx, `${d}`, x + ui.CAL_CELL_W / 2, y + 16, 14, current ? '#ffffff' : col.text, '800', 'center');
    if (current) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      rr(ctx, x - 2, y - 2, ui.CAL_CELL_W + 4, ui.CAL_CELL_H + 4, 9);
      ctx.stroke();
    }
  }
  // Season names under their four days.
  SEASONS.forEach((s, si) => {
    const x0 = ui.CAL_CELLS_X + si * DAYS_PER_SEASON * (ui.CAL_CELL_W + ui.CAL_CELL_GAP);
    text(ctx, s, x0 + (DAYS_PER_SEASON * (ui.CAL_CELL_W + ui.CAL_CELL_GAP) - ui.CAL_CELL_GAP) / 2, ui.CAL.y + 48, 11, SEASON_COLORS[s].text, '800', 'center');
  });
}

function drawToolIcon(ctx, id, cx, cy, s) {
  if (id === 'can') {
    ctx.fillStyle = '#78909c';
    rr(ctx, cx - s * 0.42, cy - s * 0.2, s * 0.7, s * 0.45, 6);
    ctx.fill();
    ctx.fillStyle = '#90a4ae';
    ctx.fillRect(cx + s * 0.24, cy - s * 0.32, s * 0.3, s * 0.1);
    ctx.strokeStyle = '#78909c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.42, cy - s * 0.05);
    ctx.quadraticCurveTo(cx - s * 0.62, cy - s * 0.05, cx - s * 0.6, cy + s * 0.2);
    ctx.stroke();
    ctx.fillStyle = '#64b5f6';
    for (const [dx, dy] of [[-0.52, 0.3], [-0.44, 0.38], [-0.56, 0.44]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy + dy * s, 2.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'basket') {
    ctx.fillStyle = '#a1887f';
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.4, cy - s * 0.05);
    ctx.lineTo(cx + s * 0.4, cy - s * 0.05);
    ctx.lineTo(cx + s * 0.3, cy + s * 0.35);
    ctx.lineTo(cx - s * 0.3, cy + s * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.05, s * 0.32, Math.PI, 0);
    ctx.stroke();
    ellipse(ctx, cx - s * 0.12, cy - s * 0.16, s * 0.13, s * 0.12, '#e63946');
    ellipse(ctx, cx + s * 0.14, cy - s * 0.16, s * 0.13, s * 0.12, '#ff8c42');
    ellipse(ctx, cx, cy - s * 0.28, s * 0.13, s * 0.12, '#7ed957');
  } else {
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.25, cy + s * 0.3);
    ctx.lineTo(cx + s * 0.2, cy - s * 0.25);
    ctx.stroke();
    ctx.fillStyle = '#b0bec5';
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.2, cy - s * 0.25);
    ctx.lineTo(cx + s * 0.42, cy - s * 0.28);
    ctx.lineTo(cx + s * 0.38, cy + s * 0.02);
    ctx.lineTo(cx + s * 0.28, cy - s * 0.05);
    ctx.closePath();
    ctx.fill();
  }
}

function drawToolbar(ctx, g, t) {
  ctx.fillStyle = '#4a7c43';
  ctx.fillRect(ui.BAR.x, ui.BAR.y, ui.BAR.w, ui.BAR.h);
  text(ctx, 'Tools  (keys 1–3)', ui.TOOLS.x, ui.TOOLS.y + 16, 16, '#e8f5e9', '800');
  ui.TOOL_DEFS.forEach((tool, i) => {
    const r = ui.toolRect(i);
    const active = g.tool === tool.id;
    ctx.fillStyle = active ? '#ffd54f' : '#f5eeda';
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#ff7043';
      ctx.lineWidth = 3;
      rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14);
      ctx.stroke();
    }
    drawToolIcon(ctx, tool.id, r.x + r.w / 2, r.y + r.h / 2 - 8, 44);
    text(ctx, tool.name, r.x + r.w / 2, r.y + r.h - 14, 12, '#3e2723', '800', 'center');
    if (tool.id === 'can') {
      text(ctx, `${g.can}/${CAN_CAPACITY}`, r.x + r.w - 8, r.y + 16, 13, '#1565c0', '800', 'right');
    }
  });
  // Seed packets: click to select, then click a bed to plant. Click the price to buy.
  text(ctx, 'Seeds — click a packet to pick it, click its price to buy one', ui.SEEDS.x, ui.SEEDS.y + 16, 16, '#e8f5e9', '800');
  const season = seasonOf(g.day);
  Object.keys(CROPS).forEach((id, i) => {
    const def = CROPS[id];
    const r = ui.seedRect(i);
    const active = g.tool === 'seed' && g.selectedSeed === id;
    const owned = g.seeds[id] || 0;
    ctx.fillStyle = active ? '#ffd54f' : '#f5eeda';
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#ff7043';
      ctx.lineWidth = 3;
      rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14);
      ctx.stroke();
    }
    if (season === def.loves) {
      ctx.fillStyle = '#ff7043';
      rr(ctx, r.x + r.w - 30, r.y + 4, 26, 16, 8);
      ctx.fill();
      text(ctx, '×2', r.x + r.w - 17, r.y + 13, 11, '#fff', '800', 'center');
    }
    drawPlant(ctx, id, 2, r.x + r.w / 2, r.y + 52, 44, t);
    text(ctx, def.name, r.x + r.w / 2, r.y + r.h - 26, 13, '#3e2723', '800', 'center');
    text(ctx, `own ${owned} · ${def.seedPrice}¢`, r.x + r.w / 2, r.y + r.h - 11, 11, owned > 0 ? '#2e7d32' : '#b71c1c', '700', 'center');
  });
  // End Day.
  const e = ui.END_DAY;
  const ready = readyCount(g);
  ctx.fillStyle = '#ff7043';
  rr(ctx, e.x, e.y, e.w, e.h, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  rr(ctx, e.x, e.y + e.h - 10, e.w, 10, 5);
  ctx.fill();
  text(ctx, 'End Day  →', e.x + e.w / 2, e.y + 22, 22, '#fff', '800', 'center');
  text(ctx, ready > 0 ? `${ready} crop${ready > 1 ? 's' : ''} ready — pick first!` : 'sleep and grow', e.x + e.w / 2, e.y + 46, 13, '#ffe0b2', '700', 'center');
  // Sound + help.
  for (const [r, label] of [[ui.SOUND, g.muted ? '🔇 Muted' : '🔊 Sound'], [ui.HELP, '❓ How to play']]) {
    ctx.fillStyle = '#f5eeda';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, 15, '#3e2723', '800', 'center');
  }
  // Tip line: what the selected tool does.
  const tip = g.tool === 'seed'
    ? `${CROPS[g.selectedSeed].name}: ${CROPS[g.selectedSeed].desc} Loves ${CROPS[g.selectedSeed].loves} (grows ×2).`
    : ui.TOOL_DEFS.find((d) => d.id === g.tool).hint;
  text(ctx, tip, ui.TOOLS.x, ui.BAR.y + ui.BAR.h - 14, 14, '#c8e6c9', '600');
}

function drawCanMeter(ctx, g) {
  const r = ui.CAN_METER;
  ctx.fillStyle = '#f5eeda';
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  text(ctx, `Watering can  ${g.can}/${CAN_CAPACITY}`, r.x + 14, r.y + 18, 16, '#3e2723', '800');
  for (let i = 0; i < CAN_CAPACITY; i++) {
    ctx.fillStyle = i < g.can ? '#42a5f5' : '#cfd8dc';
    rr(ctx, r.x + 14 + i * 26, r.y + 32, 20, 18, 4);
    ctx.fill();
  }
}

function drawTipBox(ctx, g) {
  const r = ui.TIP_BOX;
  ctx.fillStyle = '#fff8e1';
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  text(ctx, 'Garden notes', r.x + 14, r.y + 20, 17, '#5d4037', '800');
  const lines = [
    '• Watered crops grow overnight.',
    '• Two dry days wither a crop.',
    '• A snail eats a crop in two days —',
    '  click it to shoo it away!',
    '• Strawberries fruit twice.',
    '• Crops love one season: they',
    '  grow twice as fast there (×2).',
    '',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, r.x + 14, r.y + 48 + i * 20, 13, '#4e342e', '600');
  });
  const note = g.message || g.weatherNote;
  // Word-wrap the note so it never runs past the box.
  const maxW = r.w - 28;
  ctx.font = '800 13px "Trebuchet MS", "Segoe UI", sans-serif';
  const words = note.split(' ');
  let line = '';
  let ny = r.y + 48 + 8 * 20;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      text(ctx, line, r.x + 14, ny, 13, '#b71c1c', '800');
      line = word;
      ny += 20;
    } else {
      line = trial;
    }
  }
  if (line) text(ctx, line, r.x + 14, ny, 13, '#b71c1c', '800');
}

function drawParticles(ctx, g) {
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    if (p.kind === 'drop') {
      ctx.fillStyle = '#64b5f6';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'leaf') {
      ctx.fillStyle = '#81c784';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 5, 3, p.rot, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const f of g.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    text(ctx, f.text, f.x, f.y - f.age * 0.4, 20, '#ffd54f', '800', 'center');
  }
  ctx.globalAlpha = 1;
}

function drawCursorCan(ctx, g) {
  if (g.tool !== 'can' || g.screen !== 'play') return;
  const { x, y } = g.mouse;
  if (x < 0 || y < 0) return;
  ctx.save();
  ctx.globalAlpha = 0.95;
  drawToolIcon(ctx, 'can', x + 14, y - 6, 40);
  ctx.restore();
}

// ---- screens ---------------------------------------------------------------

function overlay(ctx) {
  ctx.fillStyle = 'rgba(20, 40, 20, 0.72)';
  ctx.fillRect(0, 0, ui.W, ui.H);
}

function bigButton(ctx, r, label, sub, hover) {
  ctx.fillStyle = hover ? '#ff8a65' : '#ff7043';
  rr(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fill();
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 - (sub ? 10 : 0), 26, '#fff', '800', 'center');
  if (sub) text(ctx, sub, r.x + r.w / 2, r.y + r.h / 2 + 18, 14, '#ffe0b2', '700', 'center');
}

function drawTitle(ctx, g, t) {
  // A sunny sky, rolling hills and a few demo beds behind the title.
  const grad = ctx.createLinearGradient(0, 0, 0, ui.H);
  grad.addColorStop(0, '#87ceeb');
  grad.addColorStop(0.55, '#c8e6a0');
  grad.addColorStop(1, '#7ec850');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ui.W, ui.H);
  ctx.fillStyle = '#fff9c4';
  ctx.beginPath();
  ctx.arc(1080, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i++) {
    const cx = 180 + i * 320 + Math.sin(t / 3000 + i) * 20;
    ellipse(ctx, cx, 90 + i * 22, 70, 20, 'rgba(255,255,255,0.85)');
  }
  ctx.fillStyle = '#6ab04c';
  ctx.beginPath();
  ctx.ellipse(640, 860, 900, 220, 0, Math.PI, 0);
  ctx.fill();
  // Demo beds.
  for (let i = 0; i < 4; i++) {
    const x = 300 + i * 180;
    ctx.fillStyle = '#7a4a26';
    rr(ctx, x, 560, 150, 90, 12);
    ctx.fill();
    drawPlant(ctx, ['lettuce', 'carrot', 'tomato', 'pumpkin'][i], 2, x + 75, 640, 62, t);
  }
  text(ctx, '🌻 Sunny Patch', ui.W / 2, 190, 84, '#fffde7', '800', 'center');
  text(ctx, 'A little gardening game — plant, water, harvest, and beat the season.', ui.W / 2, 268, 24, '#fffde7', '700', 'center');
  text(ctx, 'Earn 150 coins in 16 days. Mind the snails. Mind the dry days.', ui.W / 2, 306, 19, '#e8f5e9', '600', 'center');
  const btn = ui.centerButton(320, 76);
  bigButton(ctx, btn, '▶  Start gardening', 'click or press Enter', g.hoverUi === 'start');
  text(ctx, 'Mouse + keyboard  ·  1–3 tools  ·  N ends the day', ui.W / 2, 700, 16, '#e8f5e9', '600', 'center');
}

function drawDayScreen(ctx, g) {
  overlay(ctx);
  const s = g.daySummary || { grown: 0, withered: 0, weather: 'sunny', note: '' };
  const d = Math.min(g.day, TOTAL_DAYS);
  text(ctx, `Night falls — Day ${d} of ${TOTAL_DAYS}`, ui.W / 2, 200, 40, '#fffde7', '800', 'center');
  text(ctx, s.note, ui.W / 2, 252, 20, '#c8e6c9', '600', 'center');
  const rows = [
    [`🌱 ${s.grown} crop${s.grown === 1 ? '' : 's'} grew overnight`, '#a5d6a7'],
    [`🥀 ${s.withered} crop${s.withered === 1 ? '' : 's'} withered`, s.withered ? '#ef9a9a' : '#a5d6a7'],
    [`🪙 ${g.earned} coins earned so far — goal ${GOAL_COINS}`, '#ffd54f'],
    [`🌻 ${g.harvested} harvests · ${g.planted} seeds planted`, '#e8f5e9'],
  ];
  rows.forEach(([line, color], i) => text(ctx, line, ui.W / 2, 330 + i * 44, 24, color, '700', 'center'));
  const btn = ui.centerButton(320, 76);
  bigButton(ctx, btn, `☀  Start Day ${d}`, 'click or press Enter', g.hoverUi === 'next-day');
}

function drawOverScreen(ctx, g) {
  overlay(ctx);
  text(ctx, g.won ? '🎉 A bountiful season!' : '🍂 The season is over', ui.W / 2, 190, 52, '#fffde7', '800', 'center');
  text(
    ctx,
    g.won
      ? `You earned ${g.earned} coins — past the ${GOAL_COINS}-coin goal. The garden sings!`
      : `You earned ${g.earned} coins of the ${GOAL_COINS}-coin goal. The frost comes — try again!`,
    ui.W / 2, 258, 22, '#e8f5e9', '600', 'center',
  );
  const rows = [
    [`🪙 ${g.earned} coins earned`, '#ffd54f'],
    [`🌻 ${g.harvested} harvests`, '#a5d6a7'],
    [`🌱 ${g.planted} seeds planted`, '#a5d6a7'],
    [`💧 ${g.waterUsed} waterings`, '#90caf9'],
    [`🏆 Best season: ${Math.max(g.best, g.earned)} coins`, '#fffde7'],
  ];
  rows.forEach(([line, color], i) => text(ctx, line, ui.W / 2, 330 + i * 42, 24, color, '700', 'center'));
  const btn = ui.centerButton(320, 76);
  bigButton(ctx, btn, '↻  Play again', 'click or press Enter', g.hoverUi === 'again');
}

function drawHelp(ctx, g) {
  overlay(ctx);
  ctx.fillStyle = '#fffde7';
  rr(ctx, 290, 120, 700, 540, 18);
  ctx.fill();
  text(ctx, 'How to play', 640, 168, 32, '#3e2723', '800', 'center');
  const lines = [
    '1. Pick a seed packet below, then click an empty bed to plant it.',
    '2. Pick the watering can (or press 1) and click a bed to water it.',
    '   Crops only grow on days they were watered.',
    '3. Pick the basket (2) and click a ripe crop to harvest and sell it.',
    '4. Withered crops need the shovel (3). Snails eat crops — click them!',
    '5. Click the pond to refill your watering can.',
    '6. Press N (or End Day) to sleep: crops grow, weather rolls in,',
    '   and the season moves on. 16 days, 4 seasons — earn 150 coins!',
    '',
    'Seeds love one season and grow twice as fast there (look for ×2).',
    'Strawberries fruit twice. Pumpkins pay the most, but take 4 days.',
  ];
  lines.forEach((line, i) => text(ctx, line, 330, 216 + i * 30, 18, '#4e342e', '600'));
  const btn = { x: 540, y: 596, w: 200, h: 48 };
  bigButton(ctx, btn, 'Got it!', null, g.hoverUi === 'help-close');
}

// ---- main entry ------------------------------------------------------------

export function render(ctx, g, t) {
  ctx.clearRect(0, 0, ui.W, ui.H);
  if (g.screen === 'title') {
    drawTitle(ctx, g, t);
    return;
  }
  // Playfield background: grass with soft patches.
  const grad = ctx.createLinearGradient(0, 0, 0, ui.H);
  grad.addColorStop(0, '#a5d6a7');
  grad.addColorStop(0.5, '#8bc98f');
  grad.addColorStop(1, '#7cb87f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ui.W, ui.H);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 24; i++) {
    const px = ((i * 173) % 1200) + 40;
    const py = 140 + ((i * 97) % 460);
    ellipse(ctx, px, py, 60, 26, 'rgba(255,255,255,0.06)');
  }
  drawTopBar(ctx, g);
  drawCalendar(ctx, g);
  for (let i = 0; i < COLS * ROWS; i++) drawBed(ctx, g, i, t);
  drawPond(ctx, g, t);
  drawCanMeter(ctx, g);
  drawTipBox(ctx, g);
  drawToolbar(ctx, g, t);
  drawParticles(ctx, g);
  drawCursorCan(ctx, g);
  if (g.screen === 'day') drawDayScreen(ctx, g);
  if (g.screen === 'over') drawOverScreen(ctx, g);
  if (g.help) drawHelp(ctx, g);
}
