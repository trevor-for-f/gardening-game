// Sunny Patch — every rectangle on screen, shared by render and input.
// The canvas is 1280x800 logical pixels; input scales pointer coordinates
// into this space, so these rects are the single source of truth.

import { COLS, ROWS } from './state.js';
import { SEED_ORDER } from './crops.js';

export const W = 1280;
export const H = 800;

/** Top bar: title, coins, day, season, weather, goal progress. */
export const TOPBAR = { x: 0, y: 0, w: W, h: 62 };

/** Season calendar: 16 day cells, one per day of the season. */
export const CALENDAR = { x: 16, y: 72, w: 1248, h: 56 };

/** The garden beds: 4 columns x 3 rows. */
export const GARDEN = { x: 16, y: 132, w: 984, h: 486 };
export const BED_GAP = 12;

/** Right column: pond, watering-can gauge, garden-notes box. */
export const POND = { x: 1024, y: 132, w: 232, h: 168 };
export const CAN_GAUGE = { x: 1024, y: 312, w: 232, h: 40 };
export const NOTES = { x: 1024, y: 364, w: 232, h: 254 };

/** Bottom toolbar: tools, seed packets, day button, sound, help. */
export const TOOLBAR = { x: 0, y: 632, w: W, h: 168 };

/** The rect of one bed, by index (row-major: 0-3 top row). */
export function bedRect(i) {
  const bw = (GARDEN.w - BED_GAP * (COLS - 1)) / COLS;
  const bh = (GARDEN.h - BED_GAP * (ROWS - 1)) / ROWS;
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  return {
    x: GARDEN.x + col * (bw + BED_GAP),
    y: GARDEN.y + row * (bh + BED_GAP),
    w: bw,
    h: bh,
  };
}

/** The rect of a calendar day cell, by day number (1-16). */
export function dayCellRect(day) {
  const cw = CALENDAR.w / 16;
  return { x: CALENDAR.x + (day - 1) * cw, y: CALENDAR.y + 2, w: cw - 3, h: 38 };
}

/** The three tool buttons (watering can, harvest basket, shovel). */
export function toolRect(i) {
  return { x: 16 + i * 76, y: 648, w: 64, h: 64 };
}

/** The six seed packets, in SEED_ORDER. */
export function seedRect(i) {
  return { x: 268 + i * 108, y: 648, w: 96, h: 96 };
}

/** The "End day" button. */
export const END_DAY_BTN = { x: 940, y: 648, w: 150, h: 64 };

/** The sound on/off button. */
export const SOUND_BTN = { x: 1104, y: 648, w: 64, h: 64 };

/** The help button. */
export const HELP_BTN = { x: 1180, y: 648, w: 64, h: 64 };

/** The tooltip / hint line at the bottom of the toolbar. */
export const TOOLTIP = { x: 16, y: 764, w: 1248, h: 24 };

/** Title screen: the big Start button. */
export const START_BTN = { x: 490, y: 560, w: 300, h: 72 };

/** Day-summary screen: the Continue button. */
export const CONTINUE_BTN = { x: 490, y: 600, w: 300, h: 64 };

/** End screen: the Play again button. */
export const AGAIN_BTN = { x: 490, y: 620, w: 300, h: 64 };

/** Help overlay: the Close button. */
export const HELP_CLOSE_BTN = { x: 830, y: 170, w: 120, h: 44 };

/** Whether a point is inside a rect. */
export function hit(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Which bed (0-11) a point is on, or -1. */
export function bedAt(x, y) {
  for (let i = 0; i < COLS * ROWS; i++) {
    if (hit(bedRect(i), x, y)) return i;
  }
  return -1;
}

/** Which tool (0-2) a point is on, or -1. */
export function toolAt(x, y) {
  for (let i = 0; i < 3; i++) {
    if (hit(toolRect(i), x, y)) return i;
  }
  return -1;
}

/** Which seed packet (0-5) a point is on, or -1. */
export function seedAt(x, y) {
  for (let i = 0; i < SEED_ORDER.length; i++) {
    if (hit(seedRect(i), x, y)) return i;
  }
  return -1;
}

/**
 * Wrap text into lines that fit `maxWidth` (measured with the context).
 * CJK characters are wrapped one by one; Latin words stay whole where they
 * fit, so a spaceless Chinese sentence wraps instead of overflowing.
 */
export function wrapText(ctx, text, maxWidth) {
  const str = String(text);
  // Tokenize: runs of Latin/digits/punctuation stay together, each CJK
  // character (and each space) is its own token.
  const tokens = [];
  let buf = '';
  const flush = () => {
    if (buf !== '') {
      tokens.push(buf);
      buf = '';
    }
  };
  for (const ch of str) {
    const code = ch.codePointAt(0);
    const isCjk = (code >= 0x2e80 && code <= 0x9fff) || (code >= 0xf900 && code <= 0xfaff) || (code >= 0x20000 && code <= 0x2a6df);
    if (ch === ' ') {
      flush();
      tokens.push(' ');
    } else if (isCjk) {
      flush();
      tokens.push(ch);
    } else {
      buf += ch;
    }
  }
  flush();
  const lines = [];
  let line = '';
  for (const tok of tokens) {
    if (tok === ' ') {
      if (line !== '' && ctx.measureText(line + ' ').width <= maxWidth) line += ' ';
      continue;
    }
    const test = line + tok;
    if (ctx.measureText(test).width <= maxWidth || line === '') {
      line = test;
    } else {
      lines.push(line);
      line = tok;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}
