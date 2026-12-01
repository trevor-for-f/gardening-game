// Sunny Patch — all canvas drawing. One 1280x800 canvas, no DOM UI,
// procedural art only: every plant, the pond and the icons are drawn
// with canvas shapes.
import { CROPS, cropById, stageOf } from './crops.js';
import {
  W, H, TOP_BAR, CALENDAR, POND, CAN_METER, NOTES, TOOLBAR,
  bedRect, toolRect, packetRect, END_DAY, SOUND_BTN, HELP_BTN, START_BTN,
  TOOLS, toolHint,
} from './ui.js';
import { TOTAL_DAYS, GOAL_COINS, CAN_MAX, seasonOfDay } from './state.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'normal') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

// Word-wrap a message into lines that fit maxW (never overflows the box).
export function wrapLines(ctx, msg, maxW, size) {
  ctx.font = `${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  const words = String(msg).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxW || !line) line = test;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function leaf(ctx, x, y, len, ang, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Draw one crop at its growth stage, centred on (cx, baseY).
export function drawPlant(ctx, crop, stage, cx, baseY, scale = 1) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);
  if (stage === 0) {
    // Sprout: two tiny leaves poking out of the soil.
    leaf(ctx, -3, -6, 12, -0.6, crop.leaf);
    leaf(ctx, 3, -6, 12, 0.6, crop.leaf);
    ctx.fillStyle = crop.dark;
    ctx.fillRect(-1, -8, 2, 8);
  } else if (stage === 1) {
    // Growing: a stem with leaves, no fruit yet.
    ctx.strokeStyle = crop.dark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(3, -18, 0, -34);
    ctx.stroke();
    leaf(ctx, -4, -14, 18, -0.9, crop.leaf);
    leaf(ctx, 5, -22, 18, 0.9, crop.leaf);
    leaf(ctx, 0, -34, 14, -0.2, crop.leaf);
  } else if (crop.id === 'lettuce') {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(-10, -12, 13, 0, Math.PI * 2);
    ctx.arc(10, -12, 13, 0, Math.PI * 2);
    ctx.arc(0, -20, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(0, -16, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'carrot') {
    leaf(ctx, -6, -22, 20, -0.7, crop.leaf);
    leaf(ctx, 6, -22, 20, 0.7, crop.leaf);
    leaf(ctx, 0, -26, 20, 0, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(-9, -14);
    ctx.lineTo(9, -14);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'strawberry') {
    leaf(ctx, -10, -8, 16, -0.8, crop.leaf);
    leaf(ctx, 10, -8, 16, 0.8, crop.leaf);
    leaf(ctx, 0, -14, 16, 0, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-8, -18], [8, -20], [0, -26]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'sunflower') {
    ctx.strokeStyle = crop.dark;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -46);
    ctx.stroke();
    leaf(ctx, -4, -20, 18, -1.0, crop.leaf);
    leaf(ctx, 5, -30, 18, 1.0, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(0, -54, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.arc(0, -54, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'tomato') {
    ctx.strokeStyle = crop.dark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, -20, -4, -38);
    ctx.stroke();
    leaf(ctx, -8, -18, 16, -0.9, crop.leaf);
    leaf(ctx, 6, -28, 16, 0.9, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-10, -30], [8, -36], [0, -44]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'pumpkin') {
    leaf(ctx, -16, -8, 18, -0.8, crop.leaf);
    leaf(ctx, 16, -8, 18, 0.8, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(0, -16, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d95f00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -16, 12, 15, 0, -1.2, 1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -16, 12, 15, 0, Math.PI - 1.2, Math.PI + 1.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSnail(ctx, x, y) {
  ctx.fillStyle = '#9b7ede';
  ctx.beginPath();
  ctx.arc(x, y - 6, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5fc0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y - 6, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#b9a5e8';
  ctx.beginPath();
  ctx.ellipse(x + 8, y, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2d5e';
  ctx.beginPath();
  ctx.arc(x + 18, y - 3, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

// ---- top bar, calendar, garden ----

function drawTopBar(ctx, g) {
  ctx.fillStyle = '#2f6b3a';
  ctx.fillRect(TOP_BAR.x, TOP_BAR.y, TOP_BAR.w, TOP_BAR.h);
  text(ctx, '☀ Sunny Patch', 24, 40, 26, '#fff7d6', 'left', 'bold');
  text(ctx, `🪙 ${g.coins} coins`, 300, 40, 20, '#ffe98a', 'left', 'bold');
  const season = seasonOfDay(g.day);
  text(ctx, `Day ${g.day} / ${TOTAL_DAYS} · ${season}`, 520, 40, 20, '#ffffff');
  const wIcon = g.weather === 'rain' ? '🌧 Rain' : g.weather === 'cloudy' ? '☁ Cloudy' : '☀ Sunny';
  text(ctx, wIcon, 780, 40, 20, '#ffffff');
  // Goal progress bar, with its label underneath so it stays readable
  // whether the bar is empty or full.
  const bx = 940, by = 16, bw = 220, bh = 16;
  ctx.fillStyle = '#1d4a26';
  roundRect(ctx, bx, by, bw, bh, 8);
  ctx.fill();
  const frac = Math.min(1, g.earned / GOAL_COINS);
  ctx.fillStyle = '#ffd94d';
  if (frac > 0) {
    roundRect(ctx, bx, by, bw * frac, bh, 8);
    ctx.fill();
  }
  text(ctx, `Goal: ${g.earned}/${GOAL_COINS}`, bx + bw / 2, by + 36, 13, '#ffffff', 'center', 'bold');
  text(ctx, `Best: ${g.best}`, 1180, 40, 14, '#cfe8c9', 'center');
}

function drawCalendar(ctx, g) {
  text(ctx, 'Season calendar', CALENDAR.x, CALENDAR.y + 14, 13, '#5a4632', 'left', 'bold');
  const cellW = 58, cellH = 30, gap = 3;
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const x = CALENDAR.x + 130 + (d - 1) * (cellW + gap);
    const y = CALENDAR.y + 2;
    const season = seasonOfDay(d);
    const seasonColor = { Spring: '#bfe3a8', Summer: '#ffe08a', Autumn: '#f5b06a', Winter: '#bcd8f0' }[season];
    ctx.fillStyle = d < g.day ? '#d8cdb8' : seasonColor;
    if (d === g.day) ctx.fillStyle = '#ff5a4e';
    roundRect(ctx, x, y, cellW, cellH, 6);
    ctx.fill();
    ctx.strokeStyle = '#8a7a5e';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, String(d), x + cellW / 2, y + 21, 15, d === g.day ? '#ffffff' : '#4a3a28', 'center', 'bold');
  }
  // Season names under each group of four cells.
  const seasons = ['Spring', 'Summer', 'Autumn', 'Winter'];
  for (let s = 0; s < 4; s++) {
    const x = CALENDAR.x + 130 + s * 4 * (cellW + gap) + 2 * (cellW + gap) - cellW / 2;
    text(ctx, seasons[s], x, CALENDAR.y + 52, 12, '#5a4632', 'center');
  }
}

function drawBeds(ctx, g) {
  for (let i = 0; i < 12; i++) {
    const r = bedRect(i);
    const plot = g.plots[i];
    ctx.fillStyle = plot.watered ? '#6b4a2b' : '#8a6238';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#5d4023';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Soil furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 3;
    for (let f = 1; f <= 3; f++) {
      const fy = r.y + (f * r.h) / 4;
      ctx.beginPath();
      ctx.moveTo(r.x + 12, fy);
      ctx.lineTo(r.x + r.w - 12, fy);
      ctx.stroke();
    }
    if (!plot.crop) {
      text(ctx, 'Empty bed', r.x + r.w / 2, r.y + r.h / 2 + 5, 15, 'rgba(255,255,255,0.55)', 'center');
      continue;
    }
    const crop = cropById(plot.crop);
    const stage = stageOf(plot, crop);
    drawPlant(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 28, stage === 2 ? 1.15 : 1);
    // Ripe glow + label.
    if (stage === 2) {
      ctx.fillStyle = '#fff3b0';
      roundRect(ctx, r.x + r.w / 2 - 34, r.y + 10, 68, 22, 11);
      ctx.fill();
      text(ctx, 'RIPE!', r.x + r.w / 2, r.y + 26, 13, '#8a5a00', 'center', 'bold');
    } else {
      text(ctx, `${crop.name} · ${plot.growth}/${crop.grow}`, r.x + r.w / 2, r.y + 24, 12, 'rgba(255,255,255,0.85)', 'center');
    }
    if (plot.watered) {
      text(ctx, '💧', r.x + r.w - 22, r.y + 26, 14, '#ffffff', 'center');
    }
    if (plot.snail) {
      drawSnail(ctx, r.x + r.w - 30, r.y + r.h - 16);
      text(ctx, 'Snail! Click it!', r.x + r.w / 2, r.y + r.h - 8, 12, '#ffd6ff', 'center', 'bold');
    }
  }
}

// ---- pond, can meter, notes ----

function drawPond(ctx, g) {
  ctx.fillStyle = '#7ec8e8';
  roundRect(ctx, POND.x, POND.y, POND.w, POND.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#3f8fb5';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(POND.x + 60 + i * 55, POND.y + 55 + i * 28, 26, 7, 0, 0.3, Math.PI - 0.3);
    ctx.stroke();
  }
  text(ctx, '🐸 Pond', POND.x + POND.w / 2, POND.y + 30, 16, '#123f55', 'center', 'bold');
  text(ctx, 'Click to refill can', POND.x + POND.w / 2, POND.y + POND.h - 14, 12, '#123f55', 'center');
  // A lily pad and a flower for charm.
  ctx.fillStyle = '#4da34a';
  ctx.beginPath();
  ctx.ellipse(POND.x + 52, POND.y + 108, 24, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff8fb3';
  ctx.beginPath();
  ctx.arc(POND.x + 52, POND.y + 100, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawCanMeter(ctx, g) {
  text(ctx, 'Watering can', CAN_METER.x, CAN_METER.y + 14, 13, '#5a4632', 'left', 'bold');
  for (let i = 0; i < CAN_MAX; i++) {
    const x = CAN_METER.x + 6 + i * 27;
    const y = CAN_METER.y + 22;
    ctx.fillStyle = i < g.can ? '#3f9fd8' : '#d8cfc0';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    if (i < g.can) {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.arc(x - 2, y - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  text(ctx, `${g.can}/${CAN_MAX}`, CAN_METER.x + CAN_METER.w - 4, CAN_METER.y + 30, 13, '#5a4632', 'right', 'bold');
}

function drawNotes(ctx, g) {
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, NOTES.x, NOTES.y, NOTES.w, NOTES.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#d8c08a';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🌻 Garden notes', NOTES.x + 12, NOTES.y + 24, 15, '#6b4a1f', 'left', 'bold');
  const rules = [
    'Water a crop the day you plant it.',
    'A loved season grows it twice as fast.',
    'Two dry days in a row withers it.',
    'Snails eat a crop in two days — click them!',
    'Rain waters everything for free.',
  ];
  ctx.fillStyle = '#5a4632';
  ctx.font = '12px "Trebuchet MS", "Segoe UI", sans-serif';
  let y = NOTES.y + 48;
  for (const rule of rules) {
    for (const line of wrapLines(ctx, '• ' + rule, NOTES.w - 24, 12)) {
      text(ctx, line, NOTES.x + 12, y, 12, '#5a4632');
      y += 16;
    }
  }
  y += 8;
  ctx.strokeStyle = '#e0c890';
  ctx.beginPath();
  ctx.moveTo(NOTES.x + 12, y);
  ctx.lineTo(NOTES.x + NOTES.w - 12, y);
  ctx.stroke();
  y += 20;
  const shown = g.time - g.messageAt > 8 ? 'Tip: plant what the season loves!' : g.message;
  for (const line of wrapLines(ctx, shown, NOTES.w - 24, 13)) {
    text(ctx, line, NOTES.x + 12, y, 13, '#2f6b3a');
    y += 18;
    if (y > NOTES.y + NOTES.h - 8) break;
  }
}

// ---- toolbar ----

function drawToolIcon(ctx, id, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  if (id === 'can') {
    ctx.fillStyle = '#3f9fd8';
    roundRect(ctx, -14, -8, 26, 14, 5);
    ctx.fill();
    ctx.fillStyle = '#2f7fb5';
    ctx.fillRect(10, -4, 12, 4);
    ctx.fillStyle = '#7ec8e8';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(24 + i * 2, 2 + i * 4, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'basket') {
    ctx.fillStyle = '#b07a3f';
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.lineTo(14, -2);
    ctx.lineTo(10, 12);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -2, 10, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#e63956';
    ctx.beginPath();
    ctx.arc(-4, -6, 4, 0, Math.PI * 2);
    ctx.arc(5, -6, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, 12);
    ctx.lineTo(6, -8);
    ctx.stroke();
    ctx.fillStyle = '#9aa5ad';
    ctx.beginPath();
    ctx.moveTo(6, -14);
    ctx.lineTo(14, -2);
    ctx.lineTo(2, -2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawToolbar(ctx, g) {
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(TOOLBAR.x, TOOLBAR.y, TOOLBAR.w, TOOLBAR.h);
  ctx.fillStyle = '#c9b48a';
  ctx.fillRect(TOOLBAR.x, TOOLBAR.y, TOOLBAR.w, 3);
  // Tools.
  for (let i = 0; i < TOOLS.length; i++) {
    const r = toolRect(i);
    const active = g.tool === TOOLS[i].id;
    ctx.fillStyle = active ? '#ffd94d' : '#fff8e1';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = active ? '#b8860b' : '#c9b48a';
    ctx.lineWidth = active ? 3 : 2;
    ctx.stroke();
    drawToolIcon(ctx, TOOLS[i].id, r.x + r.w / 2, r.y + 26);
    text(ctx, TOOLS[i].label, r.x + r.w / 2, r.y + 58, 11, '#5a4632', 'center');
    text(ctx, `[${TOOLS[i].key}]`, r.x + r.w - 6, r.y + 14, 10, '#8a7a5e', 'right');
  }
  // Seed packets.
  for (let i = 0; i < CROPS.length; i++) {
    const crop = CROPS[i];
    const r = packetRect(i);
    const selected = g.tool === 'seed' && g.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fff8e1';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#b8860b' : '#c9b48a';
    ctx.lineWidth = selected ? 3 : 2;
    ctx.stroke();
    drawPlant(ctx, crop, 2, r.x + r.w / 2, r.y + 52, 0.85);
    text(ctx, crop.name, r.x + r.w / 2, r.y + 78, 13, '#4a3a28', 'center', 'bold');
    text(ctx, `Own: ${g.seeds[crop.id]}`, r.x + r.w / 2, r.y + 96, 11, '#5a4632', 'center');
    const afford = g.coins >= crop.seed;
    ctx.fillStyle = afford ? '#2f7a33' : '#b03030';
    roundRect(ctx, r.x + 6, r.y + 104, r.w - 12, 26, 7);
    ctx.fill();
    text(ctx, `Buy ${crop.seed} 🪙`, r.x + r.w / 2, r.y + 122, 12, '#ffffff', 'center', 'bold');
    text(ctx, `[${i + 4}]`, r.x + r.w - 6, r.y + 14, 10, '#8a7a5e', 'right');
  }
  // End Day + sound + help.
  ctx.fillStyle = '#2f6b3a';
  roundRect(ctx, END_DAY.x, END_DAY.y, END_DAY.w, END_DAY.h, 12);
  ctx.fill();
  text(ctx, '🌙 End Day  [N]', END_DAY.x + END_DAY.w / 2, END_DAY.y + 39, 18, '#ffffff', 'center', 'bold');
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, SOUND_BTN.x, SOUND_BTN.y, SOUND_BTN.w, SOUND_BTN.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#c9b48a';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, g.soundOn ? '🔊 Sound' : '🔇 Muted', SOUND_BTN.x + SOUND_BTN.w / 2, SOUND_BTN.y + 33, 14, '#5a4632', 'center', 'bold');
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, HELP_BTN.x, HELP_BTN.y, HELP_BTN.w, HELP_BTN.h, 10);
  ctx.fill();
  ctx.stroke();
  text(ctx, '❓ How to play', HELP_BTN.x + HELP_BTN.w / 2, HELP_BTN.y + 33, 14, '#5a4632', 'center', 'bold');
  text(ctx, toolHint(g), 24, 792, 13, '#5a4632');
}

// ---- particles, floats, cursor ----

function drawFx(ctx, g, dt) {
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 17px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  for (const f of g.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    ctx.fillStyle = '#b8860b';
    ctx.fillText(f.text, f.x, f.y - f.age * 34);
  }
  ctx.globalAlpha = 1;
}

function drawCursor(ctx, g) {
  if (g.screen !== 'play' || g.tool !== 'can') return;
  const { x, y } = g.mouse;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.25);
  ctx.fillStyle = '#3f9fd8';
  roundRect(ctx, -12, -8, 24, 13, 5);
  ctx.fill();
  ctx.fillStyle = '#2f7fb5';
  ctx.fillRect(10, -4, 11, 4);
  ctx.fillStyle = '#7ec8e8';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(22 + i * 2, 4 + i * 5, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---- screens ----

function dim(ctx) {
  ctx.fillStyle = 'rgba(30, 50, 30, 0.55)';
  ctx.fillRect(0, 0, W, H);
}

function drawTitle(ctx, g) {
  // Sunny garden backdrop.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#a8d8f0');
  sky.addColorStop(0.55, '#cfeec0');
  sky.addColorStop(1, '#8fbf6f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffdf5e';
  ctx.beginPath();
  ctx.arc(1080, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [x, y] of [[240, 120], [520, 90], [760, 140]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, 70, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // A row of smiling plants along the bottom.
  for (let i = 0; i < 6; i++) {
    drawPlant(ctx, CROPS[i], 2, 130 + i * 205, 700, 1.6);
  }
  dim(ctx);
  text(ctx, '☀ Sunny Patch', W / 2, 250, 64, '#fff7d6', 'center', 'bold');
  text(ctx, 'A cozy little gardening game', W / 2, 310, 24, '#ffffff', 'center');
  text(ctx, 'Plant seeds · water them · harvest 150 coins in 16 days', W / 2, 350, 19, '#e8f5d8', 'center');
  text(ctx, 'Four seasons, six crops, one very hungry snail.', W / 2, 382, 17, '#e8f5d8', 'center');
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, START_BTN.x, START_BTN.y, START_BTN.w, START_BTN.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '▶  Start Gardening', W / 2, START_BTN.y + 39, 22, '#5a3a00', 'center', 'bold');
  text(ctx, 'Mouse + keys 1-9 · N ends the day · M mutes', W / 2, 690, 15, '#ffffff', 'center');
}

function drawDaySummary(ctx, g) {
  dim(ctx);
  const s = g.summary || { grew: 0, withered: 0, eaten: 0, earned: 0, weather: g.weather };
  const box = { x: 390, y: 170, w: 500, h: 340 };
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, box.x, box.y, box.w, box.h, 18);
  ctx.fill();
  ctx.strokeStyle = '#c9b48a';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, `Day ${g.day} — ${seasonOfDay(g.day)}`, W / 2, box.y + 52, 28, '#2f6b3a', 'center', 'bold');
  const wText = s.weather === 'rain' ? '🌧 Rain — everything watered free!' : s.weather === 'cloudy' ? '☁ Cloudy day ahead.' : '☀ Sunny day ahead.';
  text(ctx, wText, W / 2, box.y + 92, 17, '#5a4632', 'center');
  text(ctx, `🌱 ${s.grew} crop${s.grew === 1 ? '' : 's'} grew`, W / 2, box.y + 138, 18, '#2f6b3a', 'center');
  if (s.withered > 0) text(ctx, `🥀 ${s.withered} withered from thirst`, W / 2, box.y + 170, 18, '#a05a2c', 'center');
  if (s.eaten > 0) text(ctx, `🐌 A snail ate ${s.eaten} crop${s.eaten === 1 ? '' : 's'}!`, W / 2, box.y + 202, 18, '#7a5fc0', 'center');
  text(ctx, `🪙 Earned so far: ${g.earned} / ${GOAL_COINS}`, W / 2, box.y + 242, 18, '#b8860b', 'center', 'bold');
  ctx.fillStyle = '#2f6b3a';
  roundRect(ctx, START_BTN.x, START_BTN.y, START_BTN.w, START_BTN.h, 14);
  ctx.fill();
  text(ctx, `▶  Start Day ${g.day}`, W / 2, START_BTN.y + 39, 22, '#ffffff', 'center', 'bold');
}

function drawGameOver(ctx, g) {
  dim(ctx);
  const box = { x: 340, y: 150, w: 600, h: 400 };
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, box.x, box.y, box.w, box.h, 18);
  ctx.fill();
  ctx.strokeStyle = '#c9b48a';
  ctx.lineWidth = 3;
  ctx.stroke();
  if (g.won) {
    text(ctx, '🎉 Harvest Complete!', W / 2, box.y + 70, 36, '#2f6b3a', 'center', 'bold');
    text(ctx, `You earned ${g.earned} coins in 16 days — the garden thrives!`, W / 2, box.y + 116, 18, '#5a4632', 'center');
  } else {
    text(ctx, '🥀 Season Over', W / 2, box.y + 70, 36, '#8a5a2c', 'center', 'bold');
    text(ctx, `You earned ${g.earned} of ${GOAL_COINS} coins — the frost came too soon.`, W / 2, box.y + 116, 18, '#5a4632', 'center');
  }
  text(ctx, `🌱 Planted: ${g.stats.planted}   🌾 Harvested: ${g.stats.harvested}`, W / 2, box.y + 170, 18, '#5a4632', 'center');
  text(ctx, `💧 Watered: ${g.stats.watered}   🐌 Snails shooed: ${g.stats.snailsShooed}`, W / 2, box.y + 202, 18, '#5a4632', 'center');
  text(ctx, `Best season: ${Math.max(g.best, g.earned)} coins`, W / 2, box.y + 234, 18, '#b8860b', 'center', 'bold');
  text(ctx, g.won ? 'Sunny Patch will remember this harvest.' : 'Tip: plant what the season loves, and water every day.', W / 2, box.y + 272, 15, '#5a4632', 'center');
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, START_BTN.x, START_BTN.y, START_BTN.w, START_BTN.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '↻  Play Again', W / 2, START_BTN.y + 39, 22, '#5a3a00', 'center', 'bold');
}

function drawHelp(ctx, g) {
  dim(ctx);
  const box = { x: 300, y: 120, w: 680, h: 520 };
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, box.x, box.y, box.w, box.h, 18);
  ctx.fill();
  ctx.strokeStyle = '#c9b48a';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '❓ How to play Sunny Patch', W / 2, box.y + 52, 28, '#2f6b3a', 'center', 'bold');
  const lines = [
    'You have 16 days and four seasons to earn 150 coins.',
    '',
    '1. Pick a seed packet (keys 4-9) and click an empty bed to plant.',
    '   Click the price line under a packet to buy more seeds.',
    '2. Water with the can (key 1). A crop only grows on days it is watered.',
    '   Refill the can free at the pond, or wait for morning.',
    '3. Harvest ripe crops with the basket (key 2) to earn coins.',
    '4. A crop its season loves grows twice as fast.',
    '5. Two dry days in a row withers a crop — clear it with the shovel (key 3).',
    '6. Snails appear overnight and eat a crop in two days — click them!',
    '7. Rain waters everything for free. Press N (or End Day) to sleep.',
    '',
    'Strawberries fruit twice. Pumpkins pay best but take 4 days.',
    'Press Esc to close this help.',
  ];
  ctx.font = '16px "Trebuchet MS", "Segoe UI", sans-serif';
  let y = box.y + 96;
  for (const line of lines) {
    text(ctx, line, box.x + 36, y, 16, '#5a4632');
    y += 27;
  }
}

// ---- main entry ----

export function render(ctx, g, dt) {
  // Sky-to-grass backdrop for the play field.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#f4ead0');
  bg.addColorStop(0.2, '#dcecb8');
  bg.addColorStop(1, '#a9cf7e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  drawTopBar(ctx, g);
  drawCalendar(ctx, g);
  drawBeds(ctx, g);
  drawPond(ctx, g);
  drawCanMeter(ctx, g);
  drawNotes(ctx, g);
  drawToolbar(ctx, g);
  drawFx(ctx, g, dt);
  drawCursor(ctx, g);
  if (g.screen === 'title') drawTitle(ctx, g);
  else if (g.screen === 'day') drawDaySummary(ctx, g);
  else if (g.screen === 'over') drawGameOver(ctx, g);
  if (g.helpOpen) drawHelp(ctx, g);
}
