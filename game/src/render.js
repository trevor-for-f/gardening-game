// Sunny Patch — all canvas drawing, part 1: background, top bar, calendar,
// garden beds and the crops themselves. Part 2 draws the toolbar, the
// screens and the cursor. Everything is procedural canvas art; no images.

import { CROPS, SEASON_NAME, seasonOf, stageOf } from './crops.js';
import { WEATHER_NAME, GOAL_COINS, TOTAL_DAYS, CAN_MAX } from './state.js';
import {
  W, H, TOPBAR, CALENDAR, GARDEN, POND, CAN_GAUGE, NOTES, TOOLBAR,
  bedRect, dayCellRect, toolRect, seedRect, END_DAY_BTN, SOUND_BTN, HELP_BTN,
  START_BTN, CONTINUE_BTN, AGAIN_BTN, HELP_CLOSE_BTN, wrapText,
} from './ui.js';

const FONT = '"Segoe UI", "Noto Sans", system-ui, sans-serif';

/** A rounded-rectangle path. */
export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 'normal', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

/** Sky and grass, tinted by season. */
function drawBackground(ctx, g) {
  const season = seasonOf(g.day);
  const skies = {
    spring: ['#a8dcf0', '#e8f7e0'],
    summer: ['#7cc4f0', '#fdf3c0'],
    autumn: ['#e8b478', '#f7e8c8'],
    winter: ['#b8c8e0', '#eef2f8'],
  };
  const [top, bottom] = skies[season];
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Grass strip behind the garden.
  ctx.fillStyle = season === 'winter' ? '#c8d8b8' : '#8fce6b';
  ctx.fillRect(0, GARDEN.y - 8, W, GARDEN.h + 16);
}

/** Top bar: title, coins, day, season, weather, goal progress. */
function drawTopbar(ctx, g) {
  ctx.fillStyle = '#2f6b3a';
  ctx.fillRect(TOPBAR.x, TOPBAR.y, TOPBAR.w, TOPBAR.h);
  text(ctx, '☀ Sunny Patch · 阳光菜园', 18, 40, 26, '#fff8dc', 'bold');
  // Coins.
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.arc(400, 31, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6d00';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('¢', 400, 36);
  text(ctx, `${g.coins}`, 422, 40, 24, '#ffffff', 'bold');
  text(ctx, '金币', 458, 40, 16, '#cfe8c8');
  // Day / season / weather.
  text(ctx, `第 ${g.day} / ${TOTAL_DAYS} 天`, 540, 40, 22, '#ffffff', 'bold');
  text(ctx, `${SEASON_NAME[seasonOf(g.day)]}季`, 690, 40, 20, '#ffe9a8', 'bold');
  const weatherIcon = g.weather === 'rain' ? '☂' : g.weather === 'cloudy' ? '☁' : '☀';
  text(ctx, `${weatherIcon} ${WEATHER_NAME[g.weather]}`, 755, 40, 20, '#ffffff');
  // Goal progress bar.
  const bx = 940;
  const bw = 240;
  text(ctx, `目标 ${g.earned}/${GOAL_COINS}`, bx, 26, 14, '#ffe9a8', 'bold');
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, bx, 32, bw, 16, 8);
  ctx.fill();
  const p = Math.min(1, g.earned / GOAL_COINS);
  ctx.fillStyle = p >= 1 ? '#ffd94a' : '#7ec850';
  if (p > 0) {
    rr(ctx, bx, 32, Math.max(16, bw * p), 16, 8);
    ctx.fill();
  }
  // A small sun at the far right of the bar.
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.arc(1232, 31, 13, 0, Math.PI * 2);
  ctx.fill();
}

/** The 16-day season calendar with the current day highlighted. */
function drawCalendar(ctx, g) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  rr(ctx, CALENDAR.x, CALENDAR.y, CALENDAR.w, CALENDAR.h, 10);
  ctx.fill();
  const seasonColors = { spring: '#7ec850', summer: '#f2c230', autumn: '#e8862a', winter: '#9fc4e8' };
  for (let d = 1; d <= 16; d++) {
    const r = dayCellRect(d);
    const s = seasonOf(d);
    ctx.fillStyle = d < g.day ? 'rgba(0,0,0,0.12)' : seasonColors[s];
    rr(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    if (d === g.day) {
      ctx.strokeStyle = '#d9382b';
      ctx.lineWidth = 3;
      rr(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 7);
      ctx.stroke();
    }
    ctx.fillStyle = d < g.day ? '#888888' : '#333333';
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(d), r.x + r.w / 2, r.y + 25);
  }
  // Season labels sit under each group of four cells (calendar is 56 high).
  const labels = ['春 1-4天', '夏 5-8天', '秋 9-12天', '冬 13-16天'];
  const cw = CALENDAR.w / 16;
  labels.forEach((label, i) => {
    const cx = CALENDAR.x + (i * 4 + 2) * cw;
    text(ctx, label, cx, CALENDAR.y + 50, 13, '#5a4632', 'bold', 'center');
  });
}

/** One crop plant, drawn by crop and stage, centred at (cx, baseY). */
function drawCrop(ctx, crop, stage, cx, baseY, scale, t) {
  const sway = Math.sin(t * 1.6 + cx * 0.05) * 2;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  ctx.scale(scale, scale);
  if (stage === 0) {
    // Two tiny sprout leaves.
    ctx.strokeStyle = crop.sprout;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, -10, -14, -12);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(8, -10, 14, -12);
    ctx.stroke();
  } else if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -18);
    ctx.moveTo(0, -8);
    ctx.quadraticCurveTo(-12, -16, -18, -14);
    ctx.moveTo(0, -8);
    ctx.quadraticCurveTo(12, -16, 18, -14);
    ctx.stroke();
  } else if (stage === 2) {
    drawLeaves(ctx, crop, 26);
  } else {
    drawLeaves(ctx, crop, 34);
    drawFruit(ctx, crop);
  }
  ctx.restore();
}

function drawLeaves(ctx, crop, size) {
  ctx.fillStyle = crop.leaf;
  for (const [dx, dy, r] of [[-12, -8, 10], [12, -8, 10], [0, -16, 12], [-6, -20, 9], [6, -20, 9]]) {
    ctx.beginPath();
    ctx.arc(dx * (size / 26), dy * (size / 26), r * (size / 26), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -size);
  ctx.stroke();
}

function drawFruit(ctx, crop) {
  ctx.fillStyle = crop.fruit;
  if (crop.key === 'sunflower') {
    ctx.beginPath();
    ctx.arc(0, -38, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a00';
    ctx.beginPath();
    ctx.arc(0, -38, 6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (crop.key === 'pumpkin') {
    ctx.beginPath();
    ctx.arc(0, -8, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85c14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.quadraticCurveTo(4, -34, 8, -32);
    ctx.stroke();
    return;
  }
  if (crop.key === 'carrot') {
    // Orange shoulders peeking out of the soil.
    ctx.beginPath();
    ctx.moveTo(-9, -2);
    ctx.lineTo(9, -2);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
    return;
  }
  const spots = crop.key === 'strawberry'
    ? [[-12, -14], [10, -18], [0, -26]]
    : crop.key === 'tomato'
      ? [[-13, -12], [11, -16], [2, -26]]
      : [[-11, -14], [12, -12], [0, -24]];
  for (const [fx, fy] of spots) {
    ctx.beginPath();
    ctx.arc(fx, fy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** One garden bed: soil, crop, snail, withered state, watered tint. */
function drawBed(ctx, g, i) {
  const r = bedRect(i);
  const plot = g.plots[i];
  ctx.fillStyle = plot.watered ? '#5d3f27' : '#7a5230';
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.fillStyle = plot.watered ? 'rgba(74,163,223,0.25)' : 'rgba(0,0,0,0.12)';
  rr(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 9);
  ctx.fill();
  // Soil rows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let k = 1; k <= 2; k++) {
    const y = r.y + (r.h / 3) * k;
    ctx.beginPath();
    ctx.moveTo(r.x + 10, y);
    ctx.lineTo(r.x + r.w - 10, y);
    ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 26;
  if (plot.crop) {
    const crop = CROPS[plot.crop];
    if (plot.withered) {
      ctx.strokeStyle = '#8a7a5a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 12, baseY);
      ctx.lineTo(cx, baseY - 26);
      ctx.lineTo(cx + 12, baseY);
      ctx.moveTo(cx, baseY);
      ctx.lineTo(cx - 4, baseY - 18);
      ctx.stroke();
      text(ctx, '枯死了', cx, r.y + 26, 15, '#e8d8b8', 'bold', 'center');
    } else {
      drawCrop(ctx, crop, stageOf(plot), cx, baseY, 1.5, g.time);
      if (stageOf(plot) === 3) {
        text(ctx, '成熟！', cx, r.y + 26, 15, '#fff3a0', 'bold', 'center');
      }
    }
  }
  // Snail: a slow pest with a shell, two days to eat the crop.
  if (plot.snail > 0) {
    const sx = r.x + r.w - 34;
    const sy = r.y + 24;
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.arc(sx, sy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#8a6d3b';
    ctx.beginPath();
    ctx.ellipse(sx - 8, sy + 10, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '蜗牛！点我赶走', cx, r.y + 46, 13, '#fff3a0', 'bold', 'center');
  }
  if (plot.watered && plot.crop && !plot.withered) {
    ctx.fillStyle = 'rgba(120,200,255,0.85)';
    for (const [dx, dy] of [[-40, 12], [40, 18], [0, 8]]) {
      ctx.beginPath();
      ctx.arc(r.x + r.w / 2 + dx, r.y + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The pond (click to refill the can) and the can gauge. */
function drawPond(ctx, g) {
  ctx.fillStyle = '#3f8ec9';
  rr(ctx, POND.x, POND.y, POND.w, POND.h, 14);
  ctx.fill();
  ctx.fillStyle = '#5db3e8';
  rr(ctx, POND.x + 8, POND.y + 8, POND.w - 16, POND.h - 16, 10);
  ctx.fill();
  // Ripples.
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  const wob = Math.sin(g.time * 2) * 3;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.ellipse(POND.x + POND.w / 2, POND.y + 50 + k * 32, 70 - k * 14 + wob, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Lily pads.
  ctx.fillStyle = '#4da33a';
  for (const [lx, ly] of [[70, 120], [170, 135]]) {
    ctx.beginPath();
    ctx.arc(POND.x + lx, POND.y + ly, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, '池塘 · 点我补水', POND.x + POND.w / 2, POND.y + 26, 16, '#ffffff', 'bold', 'center');
  // Can gauge: 8 drops.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  rr(ctx, CAN_GAUGE.x, CAN_GAUGE.y, CAN_GAUGE.w, CAN_GAUGE.h, 8);
  ctx.fill();
  text(ctx, '水壶', CAN_GAUGE.x + 8, CAN_GAUGE.y + 26, 15, '#333333', 'bold');
  for (let d = 0; d < CAN_MAX; d++) {
    const dx = CAN_GAUGE.x + 62 + d * 20;
    const dy = CAN_GAUGE.y + 20;
    ctx.fillStyle = d < g.can ? '#3f8ec9' : '#d8d8d8';
    ctx.beginPath();
    ctx.arc(dx, dy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(dx - 5, dy - 2);
    ctx.lineTo(dx, dy - 11);
    ctx.lineTo(dx + 5, dy - 2);
    ctx.closePath();
    ctx.fill();
  }
}

/** The garden-notes box: rules plus the current message, wrapped. */
function drawNotes(ctx, g) {
  ctx.fillStyle = 'rgba(255,251,230,0.95)';
  rr(ctx, NOTES.x, NOTES.y, NOTES.w, NOTES.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#c9b896';
  ctx.lineWidth = 2;
  rr(ctx, NOTES.x, NOTES.y, NOTES.w, NOTES.h, 10);
  ctx.stroke();
  text(ctx, '园艺笔记', NOTES.x + 12, NOTES.y + 26, 17, '#5a4632', 'bold');
  ctx.font = `13px ${FONT}`;
  const rules = [
    '· 浇过水的作物每天生长',
    '· 喜欢当季的作物长得加倍快',
    '· 干旱两天会枯死，蜗牛两天吃光作物',
    '· 目标：16 天内赚到 150 金币',
  ];
  rules.forEach((line, i) => {
    text(ctx, line, NOTES.x + 12, NOTES.y + 50 + i * 18, 13, '#6b5a44');
  });
  // The current message, fresh on the game clock.
  const fresh = g.time - g.messageAt < 10;
  const msg = fresh ? g.message : '选一包种子，点空土床种下，浇水，等它长大。';
  ctx.fillStyle = '#e8f3d8';
  rr(ctx, NOTES.x + 8, NOTES.y + 128, NOTES.w - 16, NOTES.h - 138, 8);
  ctx.fill();
  ctx.fillStyle = '#3a5a2a';
  ctx.font = `15px ${FONT}`;
  const lines = wrapText(ctx, msg, NOTES.w - 32);
  lines.slice(0, 5).forEach((line, i) => {
    ctx.fillText(line, NOTES.x + 16, NOTES.y + 152 + i * 20);
  });
}

// ---- part 2: toolbar, particles, cursor, screens ----

import { SEED_ORDER } from './crops.js';
import { TOOLTIP } from './ui.js';

const TOOL_NAMES = ['水壶', '收获篮', '铲子'];
const TOOL_KEYS = ['1', '2', '3'];

/** A tiny watering-can glyph drawn at (x, y). */
function drawCanIcon(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.fillRect(-10, -6, 20, 14);
  ctx.fillRect(10, -2, 12, 4);
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(30, -6);
  ctx.lineTo(30, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-14, 0, 7, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawBasketIcon(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -2, 12, 0, Math.PI);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillRect(-12, -2, 24, 10);
  ctx.fillStyle = '#e23b4e';
  ctx.beginPath();
  ctx.arc(-5, -8, 4, 0, Math.PI * 2);
  ctx.arc(5, -8, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShovelIcon(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(-0.6);
  ctx.fillStyle = color;
  ctx.fillRect(-2, -16, 4, 22);
  ctx.beginPath();
  ctx.moveTo(-7, 6);
  ctx.lineTo(7, 6);
  ctx.lineTo(0, 20);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The bottom toolbar: tools, seed packets, end-day, sound, help. */
function drawToolbar(ctx, g) {
  ctx.fillStyle = '#f7e8c8';
  ctx.fillRect(TOOLBAR.x, TOOLBAR.y, TOOLBAR.w, TOOLBAR.h);
  ctx.fillStyle = '#c9b896';
  ctx.fillRect(TOOLBAR.x, TOOLBAR.y, TOOLBAR.w, 3);
  const icons = [drawCanIcon, drawBasketIcon, drawShovelIcon];
  for (let i = 0; i < 3; i++) {
    const r = toolRect(i);
    const selected = g.tool === ['can', 'basket', 'shovel'][i];
    ctx.fillStyle = selected ? '#ffd94a' : '#ffffff';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#b8860b' : '#c9b896';
    ctx.lineWidth = 2;
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    icons[i](ctx, r.x + r.w / 2, r.y + 26, 1, '#5a4632');
    text(ctx, TOOL_NAMES[i], r.x + r.w / 2, r.y + 56, 13, '#5a4632', 'bold', 'center');
    text(ctx, `键 ${TOOL_KEYS[i]}`, r.x + r.w / 2, r.y + 78, 11, '#8a7a5a', 'normal', 'center');
  }
  // Seed packets.
  for (let i = 0; i < SEED_ORDER.length; i++) {
    const key = SEED_ORDER[i];
    const crop = CROPS[key];
    const r = seedRect(i);
    const selected = g.selectedSeed === key;
    ctx.fillStyle = selected ? '#ffe9a8' : '#ffffff';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#d9382b' : '#c9b896';
    ctx.lineWidth = selected ? 3 : 2;
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    rr(ctx, r.x + 8, r.y + 8, r.w - 16, 26, 6);
    ctx.fill();
    text(ctx, crop.name, r.x + r.w / 2, r.y + 27, 15, '#ffffff', 'bold', 'center');
    text(ctx, `已有 ${g.seeds[key] || 0} 包`, r.x + r.w / 2, r.y + 52, 13, '#5a4632', 'normal', 'center');
    text(ctx, `买 $${crop.price} · 卖 $${crop.sell}`, r.x + r.w / 2, r.y + 70, 12, '#8a5a2a', 'bold', 'center');
    text(ctx, `键 ${i + 4}`, r.x + r.w / 2, r.y + 88, 11, '#8a7a5a', 'normal', 'center');
  }
  // End day button.
  ctx.fillStyle = '#2f6b3a';
  rr(ctx, END_DAY_BTN.x, END_DAY_BTN.y, END_DAY_BTN.w, END_DAY_BTN.h, 12);
  ctx.fill();
  text(ctx, '结束一天 ▶', END_DAY_BTN.x + END_DAY_BTN.w / 2, END_DAY_BTN.y + 40, 20, '#ffffff', 'bold', 'center');
  // Sound + help buttons.
  for (const [btn, label] of [[SOUND_BTN, g.muted ? '静音' : '音效'], [HELP_BTN, '玩法']]) {
    ctx.fillStyle = '#ffffff';
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#c9b896';
    ctx.lineWidth = 2;
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 10);
    ctx.stroke();
    text(ctx, label, btn.x + btn.w / 2, btn.y + 40, 16, '#5a4632', 'bold', 'center');
  }
  // Tooltip line.
  const tips = {
    can: '水壶：点土床浇水（每块每天一次），水壶空了点池塘补水。',
    basket: '收获篮：点成熟的作物收获卖钱。草莓能结两次果。',
    shovel: '铲子：清理枯死或不要的作物，空出土床。',
  };
  const sel = CROPS[g.selectedSeed];
  text(ctx, `${tips[g.tool]} 已选种子：${sel.name}（${sel.price} 金币，${sel.grow} 天，喜${SEASON_NAME[sel.season]}季）。`, TOOLTIP.x, TOOLTIP.y + 16, 14, '#6b5a44');
}

/** Particles (leaves, drops, sparks) and floating "+N coins" text. */
function drawEffects(ctx, g) {
  const now = g.time;
  for (const p of g.particles) {
    const age = now - p.born;
    if (age < 0 || age > p.life) continue;
    const a = 1 - age / p.life;
    const x = p.x + p.vx * age;
    const y = p.y + p.vy * age + 60 * age * age;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.kind === 'drop' ? '#5db3e8' : p.kind === 'spark' ? '#ffd94a' : '#4da33a';
    ctx.beginPath();
    ctx.arc(x, y, p.size * a + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of g.floats) {
    const age = now - f.born;
    if (age < 0 || age > 1.4) continue;
    ctx.globalAlpha = 1 - age / 1.4;
    text(ctx, f.text, f.x, f.y - age * 46, 20, f.color, 'bold', 'center');
  }
  ctx.globalAlpha = 1;
  g.particles = g.particles.filter((p) => now - p.born <= p.life);
  g.floats = g.floats.filter((f) => now - f.born <= 1.4);
}

/** The watering-can cursor follows the pointer over the garden. */
function drawCursor(ctx, g) {
  if (!g.mouse.inside || g.screen !== 'play' || g.help) return;
  const m = g.mouse;
  if (m.y > GARDEN.y - 8 && m.y < GARDEN.y + GARDEN.h + 8 && m.x < GARDEN.x + GARDEN.w) {
    drawCanIcon(ctx, m.x + 14, m.y - 6, 0.9, g.tool === 'can' ? '#2f6b3a' : '#8a7a5a');
  }
}

/** A dimmed overlay panel. */
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20,40,20,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff8e1';
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#c9b896';
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 16);
  ctx.stroke();
}

function drawTitle(ctx, g) {
  panel(ctx, 290, 120, 700, 520);
  text(ctx, '☀ Sunny Patch', 640, 200, 52, '#2f6b3a', 'bold', 'center');
  text(ctx, '阳光菜园 · 16 天的种菜挑战', 640, 240, 22, '#6b5a44', 'normal', 'center');
  ctx.font = `17px ${FONT}`;
  const lines = [
    '选种子、种进土床、每天浇水，看它们一天天长大。',
    '喜欢当季的作物长得加倍快；干旱两天会枯死，',
    '蜗牛两天会吃光作物——点它赶走。',
    '16 天内赚到 150 金币就赢了！',
    '',
    '鼠标点一点就能玩：工具键 1-3，种子键 4-9，M 静音。',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 290 + i * 30, 17, '#5a4632', 'normal', 'center'));
  if (g.best > 0) text(ctx, `最佳成绩：${g.best} 金币`, 640, 490, 18, '#8a5a2a', 'bold', 'center');
  ctx.fillStyle = '#2f6b3a';
  rr(ctx, START_BTN.x, START_BTN.y, START_BTN.w, START_BTN.h, 14);
  ctx.fill();
  text(ctx, '开始种菜 ▶', START_BTN.x + START_BTN.w / 2, START_BTN.y + 46, 26, '#ffffff', 'bold', 'center');
}

function drawSummary(ctx, g) {
  const s = g.summary || { grew: [], withered: [], eaten: [], day: g.day, weather: g.weather };
  panel(ctx, 340, 130, 600, 520);
  text(ctx, `第 ${s.day - 1} 天结束 · 迎接第 ${s.day} 天`, 640, 190, 28, '#2f6b3a', 'bold', 'center');
  text(ctx, `明天天气：${WEATHER_NAME[s.weather]}${s.weather === 'rain' ? '（雨水会浇透菜地）' : ''}`, 640, 226, 18, '#6b5a44', 'normal', 'center');
  ctx.font = `17px ${FONT}`;
  const lines = [];
  if (s.grew.length > 0) lines.push(`长大了：${s.grew.slice(0, 4).join('、')}${s.grew.length > 4 ? '等' : ''}`);
  if (s.withered.length > 0) lines.push(`枯死了：${s.withered.join('、')}（用铲子清理）`);
  if (s.eaten.length > 0) lines.push(`被蜗牛吃了：${s.eaten.join('、')}`);
  if (lines.length === 0) lines.push('今天菜园里风平浪静。');
  lines.push(`已赚 ${g.earned} / ${GOAL_COINS} 金币 · 钱包 ${g.coins} 金币`);
  lines.forEach((line, i) => text(ctx, line, 640, 280 + i * 32, 17, '#5a4632', 'normal', 'center'));
  ctx.fillStyle = '#2f6b3a';
  rr(ctx, CONTINUE_BTN.x, CONTINUE_BTN.y, CONTINUE_BTN.w, CONTINUE_BTN.h, 12);
  ctx.fill();
  text(ctx, '继续种菜 ▶', CONTINUE_BTN.x + CONTINUE_BTN.w / 2, CONTINUE_BTN.y + 42, 22, '#ffffff', 'bold', 'center');
}

function drawEnd(ctx, g) {
  panel(ctx, 290, 130, 700, 540);
  if (g.won) {
    text(ctx, '🎉 大丰收！你赢了！', 640, 210, 44, '#2f6b3a', 'bold', 'center');
    text(ctx, `16 天赚到了 ${g.earned} 金币，超过了 150 的目标。`, 640, 260, 20, '#6b5a44', 'normal', 'center');
  } else {
    text(ctx, '季节结束了', 640, 210, 44, '#8a5a2a', 'bold', 'center');
    text(ctx, `16 天只赚到 ${g.earned} 金币，离 150 的目标还差 ${GOAL_COINS - g.earned}。`, 640, 260, 20, '#6b5a44', 'normal', 'center');
  }
  ctx.font = `18px ${FONT}`;
  const st = g.stats;
  const lines = [
    `种下 ${st.planted} 株 · 收获 ${st.harvested} 次 · 枯死 ${st.withered} 株`,
    `赶走蜗牛 ${st.snailsChased} 次 · 共赚 ${g.earned} 金币`,
    `最佳成绩：${g.best} 金币`,
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 320 + i * 34, 18, '#5a4632', 'normal', 'center'));
  ctx.fillStyle = g.won ? '#2f6b3a' : '#8a5a2a';
  rr(ctx, AGAIN_BTN.x, AGAIN_BTN.y, AGAIN_BTN.w, AGAIN_BTN.h, 14);
  ctx.fill();
  text(ctx, '再玩一局 ↻', AGAIN_BTN.x + AGAIN_BTN.w / 2, AGAIN_BTN.y + 42, 22, '#ffffff', 'bold', 'center');
}

function drawHelp(ctx, g) {
  panel(ctx, 340, 150, 600, 500);
  text(ctx, '玩法说明', 640, 205, 30, '#2f6b3a', 'bold', 'center');
  ctx.font = `16px ${FONT}`;
  const lines = [
    '1. 点种子包选中，再点价格买一包；点空土床种下。',
    '2. 水壶（键 1）点土床浇水，每天浇一次才长大。',
    '3. 收获篮（键 2）点成熟的作物卖钱；草莓能结两次。',
    '4. 铲子（键 3）清理枯死或不要的作物。',
    '5. 水壶空了点池塘补水；每天早上自动补满。',
    '6. 喜欢当季的作物长得加倍快：春生菜/草莓，',
    '   夏向日葵/番茄，秋胡萝卜/南瓜。',
    '7. 干旱两天枯死；蜗牛出现后两天会吃掉作物，点它赶走。',
    '8. 下雨天不用浇水；16 天内赚到 150 金币获胜。',
  ];
  lines.forEach((line, i) => text(ctx, line, 380, 250 + i * 30, 16, '#5a4632', 'normal', 'left'));
  ctx.fillStyle = '#2f6b3a';
  rr(ctx, HELP_CLOSE_BTN.x, HELP_CLOSE_BTN.y, HELP_CLOSE_BTN.w, HELP_CLOSE_BTN.h, 10);
  ctx.fill();
  text(ctx, '知道了', HELP_CLOSE_BTN.x + HELP_CLOSE_BTN.w / 2, HELP_CLOSE_BTN.y + 30, 17, '#ffffff', 'bold', 'center');
}

/** Draw one frame of the game. */
export function render(ctx, g) {
  ctx.clearRect(0, 0, W, H);
  drawBackground(ctx, g);
  drawTopbar(ctx, g);
  drawCalendar(ctx, g);
  for (let i = 0; i < 12; i++) drawBed(ctx, g, i);
  drawPond(ctx, g);
  drawNotes(ctx, g);
  drawToolbar(ctx, g);
  drawEffects(ctx, g);
  drawCursor(ctx, g);
  if (g.screen === 'title') drawTitle(ctx, g);
  else if (g.screen === 'summary') drawSummary(ctx, g);
  else if (g.screen === 'end') drawEnd(ctx, g);
  if (g.help) drawHelp(ctx, g);
}
