// Sunny Patch — layout rectangles and hit-testing.
// Every rect the renderer draws is defined here, so input and render
// can never disagree about where a button or a bed is.
import { CROPS } from './crops.js';

export const W = 1280;
export const H = 800;
export const COLS = 4;
export const ROWS = 3;

export const TOP_BAR = { x: 0, y: 0, w: 1280, h: 62 };
export const CALENDAR = { x: 24, y: 72, w: 976, h: 56 };
export const GARDEN = { x: 24, y: 132, w: 976, h: 486 };
export const POND = { x: 1024, y: 132, w: 232, h: 150 };
export const CAN_METER = { x: 1024, y: 292, w: 232, h: 44 };
export const NOTES = { x: 1024, y: 346, w: 232, h: 272 };
export const TOOLBAR = { x: 0, y: 632, w: 1280, h: 168 };

// Bed i: 4 columns x 3 rows, 237x152 each, 6px column gaps, 15px row gaps.
export function bedRect(i) {
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  return { x: 24 + col * 243, y: 132 + row * 167, w: 237, h: 152 };
}

export function bedAt(x, y) {
  for (let i = 0; i < COLS * ROWS; i++) {
    const r = bedRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

// Three tool buttons on the left of the toolbar.
export const TOOLS = [
  { id: 'can', label: 'Watering can', key: '1' },
  { id: 'basket', label: 'Harvest basket', key: '2' },
  { id: 'shovel', label: 'Shovel', key: '3' },
];

export function toolRect(i) {
  return { x: 24 + i * 104, y: 648, w: 96, h: 68 };
}

export function toolAt(x, y) {
  for (let i = 0; i < TOOLS.length; i++) {
    const r = toolRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

// Six seed packets: centres 397..937, pitch 108, each 100 wide.
export function packetRect(i) {
  return { x: 347 + i * 108, y: 648, w: 100, h: 140 };
}

export function packetAt(x, y) {
  for (let i = 0; i < CROPS.length; i++) {
    const r = packetRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

// The lower strip of a packet is its price line: clicking it buys a seed.
export function packetIsBuyClick(i, y) {
  return y >= packetRect(i).y + 97;
}

export const END_DAY = { x: 1024, y: 648, w: 232, h: 62 };
export const SOUND_BTN = { x: 1024, y: 722, w: 112, h: 52 };
export const HELP_BTN = { x: 1144, y: 722, w: 112, h: 52 };

// Big centred button used on the title and day-summary screens.
export const START_BTN = { x: 520, y: 568, w: 240, h: 60 };

export function inside(r, x, y) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function inPond(x, y) {
  return inside(POND, x, y);
}

// One-line hint shown at the bottom of the toolbar for the active tool.
export function toolHint(g) {
  if (g.tool === 'can') return 'Watering can: click a planted bed to water it (1 splash). Refill free at the pond.';
  if (g.tool === 'basket') return 'Harvest basket: click a ripe crop to collect its coins.';
  if (g.tool === 'shovel') return 'Shovel: click a bed to clear it — withered crops and snails included.';
  const crop = CROPS.find((c) => c.id === g.selectedSeed);
  if (crop) {
    return `${crop.name} seeds: click an empty bed to plant (you own ${g.seeds[crop.id]}). Click the price line to buy more.`;
  }
  return 'Pick a seed packet, then click an empty bed to plant.';
}

export function hitStartButton(x, y) {
  return inside(START_BTN, x, y);
}

export function hitEndDay(x, y) {
  return inside(END_DAY, x, y);
}

export function hitSound(x, y) {
  return inside(SOUND_BTN, x, y);
}

export function hitHelp(x, y) {
  return inside(HELP_BTN, x, y);
}
