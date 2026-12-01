// Layout for Sunny Patch: every rectangle the game draws and clicks, in one place
// so render.js and input.js always agree. The canvas is 1280 x 800 logical pixels.

export const W = 1280;
export const H = 800;

// Top bar: title, coins, day + season, weather, goal.
export const TOP = { x: 0, y: 0, w: 1280, h: 62 };
export const TITLE = { x: 24, y: 14, w: 300, h: 36 };
export const COINS = { x: 350, y: 12, w: 190, h: 38 };
export const DAY_BOX = { x: 560, y: 12, w: 250, h: 38 };
export const WEATHER = { x: 830, y: 12, w: 170, h: 38 };
export const GOAL = { x: 1020, y: 12, w: 236, h: 38 };

// Season calendar: one cell per day, four seasons of four days.
export const CAL = { x: 24, y: 72, w: 1232, h: 56 };
export const CAL_LABEL = { x: 24, y: 72, w: 150, h: 46 };
export const CAL_CELLS_X = 190;
export const CAL_CELL_W = 62;
export const CAL_CELL_H = 30;
export const CAL_CELL_GAP = 3;

// Garden beds: 4 columns x 3 rows, with a pond on the right for refills.
export const GARDEN = { x: 24, y: 132, w: 980, h: 486 };
export const BED_GAP = 14;
export const BED_W = (GARDEN.w - BED_GAP * 3) / 4;
export const BED_H = (GARDEN.h - BED_GAP * 2) / 3;

export function bedRect(i) {
  const col = i % 4;
  const row = Math.floor(i / 4);
  return {
    x: GARDEN.x + col * (BED_W + BED_GAP),
    y: GARDEN.y + row * (BED_H + BED_GAP),
    w: BED_W,
    h: BED_H,
  };
}

// The pond sits right of the beds: click it to refill the watering can.
export const POND = { x: 1024, y: 132, w: 232, h: 190 };
export const CAN_METER = { x: 1024, y: 336, w: 232, h: 64 };
export const TIP_BOX = { x: 1024, y: 414, w: 232, h: 204 };

// Bottom toolbar: tools on the left, seed packets in the middle, End Day on the right.
export const BAR = { x: 0, y: 632, w: 1280, h: 168 };
export const TOOLS = { x: 24, y: 648, w: 300, h: 136 };
export const TOOL_SIZE = 88;
export const TOOL_GAP = 10;
export const SEEDS = { x: 348, y: 648, w: 640, h: 136 };
export const SEED_W = 98;
export const SEED_GAP = 8;
export const END_DAY = { x: 1012, y: 648, w: 244, h: 64 };
export const SOUND = { x: 1012, y: 722, w: 118, h: 54 };
export const HELP = { x: 1140, y: 722, w: 116, h: 54 };

// Big centred buttons on the title / day / game-over screens.
export function centerButton(w, h) {
  return { x: (W - w) / 2, y: 560, w, h };
}

export function inside(r, x, y) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function toolRect(index) {
  return {
    x: TOOLS.x + index * (TOOL_SIZE + TOOL_GAP),
    y: TOOLS.y + 30,
    w: TOOL_SIZE,
    h: TOOL_SIZE,
  };
}

export function seedRect(index) {
  return {
    x: SEEDS.x + index * (SEED_W + SEED_GAP),
    y: SEEDS.y + 30,
    w: SEED_W,
    h: TOOL_SIZE,
  };
}

export const TOOL_DEFS = [
  { id: 'can', key: '1', name: 'Watering can', hint: 'Click a bed to water it. Refill at the pond.' },
  { id: 'basket', key: '2', name: 'Harvest basket', hint: 'Click a ripe crop to pick it and sell it.' },
  { id: 'shovel', key: '3', name: 'Shovel', hint: 'Click a withered bed to clear it.' },
];
