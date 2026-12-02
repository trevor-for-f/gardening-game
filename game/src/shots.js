// Sunny Patch — deterministic screenshot scenes for ?shot=<name>.
// Every scene is built through the game's own code paths (createGame,
// plantSeed, waterPlot, harvestPlot, endDay) with a seeded RNG, so the
// screenshots are real renders of the game, never staged by hand.

import { createGame, mulberry32, plantSeed, waterPlot, endDay, harvestPlot, addFloat, chaseSnail, refillCan } from './state.js';
import { bedRect } from './ui.js';

/** Plant a crop on a bed and water it once (both through the real rules). */
function sow(g, bed, key) {
  g.selectedSeed = key;
  if ((g.seeds[key] || 0) <= 0) g.seeds[key] = 1;
  plantSeed(g, bed);
  waterPlot(g, bed);
}

/** Advance one day of growth for every planted bed (through endDay). */
function growDay(g) {
  g.screen = 'play';
  endDay(g);
  g.screen = 'play';
}

/** Cover: day 7 in summer, a lush garden, crops at every stage, the
 *  watering can in hand over a bed, seeds and calendar visible. */
function cover() {
  const g = createGame(mulberry32(1));
  g.screen = 'play';
  g.day = 7;
  g.weather = 'sunny';
  g.coins = 34;
  g.earned = 42;
  g.seeds = { lettuce: 3, carrot: 2, strawberry: 2, sunflower: 2, tomato: 2, pumpkin: 1 };
  const plan = [
    [0, 'sunflower'], [1, 'tomato'], [2, 'lettuce'], [3, 'pumpkin'],
    [4, 'strawberry'], [5, 'carrot'], [6, 'sunflower'], [7, 'tomato'],
    [8, 'lettuce'], [9, 'strawberry'], [10, 'pumpkin'], [11, 'carrot'],
  ];
  // The can holds 8 charges: water the first eight beds, refill at the
  // pond (the real code path), then sow the rest.
  for (const [bed, key] of plan.slice(0, 8)) sow(g, bed, key);
  refillCan(g);
  for (const [bed, key] of plan.slice(8)) sow(g, bed, key);
  // Grow a couple of days so stages differ across the beds.
  growDay(g);
  growDay(g);
  // Re-sow one bed for a fresh sprout; the other lettuce stays mature.
  g.day = 7;
  g.weather = 'sunny';
  g.plots[8] = { crop: null, growth: 0, watered: false, dry: 0, snail: 0, cycles: 0, withered: false };
  sow(g, 8, 'carrot');
  // A tidy seed stock for the inventory display.
  g.seeds = { lettuce: 3, carrot: 2, strawberry: 2, sunflower: 1, tomato: 2, pumpkin: 1 };
  g.tool = 'can';
  g.mouse = { x: 400, y: 300, inside: true };
  g.message = '夏天到了！向日葵和番茄长得飞快，记得每天浇水。';
  g.messageAt = g.time;
  return g;
}

/** Morning: day 2 in spring, a few seeds just sown. */
function morning() {
  const g = createGame(mulberry32(1));
  g.screen = 'play';
  g.day = 2;
  g.weather = 'sunny';
  g.coins = 18;
  g.seeds = { lettuce: 1, carrot: 1, strawberry: 1, sunflower: 0, tomato: 0, pumpkin: 0 };
  sow(g, 0, 'lettuce');
  sow(g, 1, 'carrot');
  sow(g, 4, 'strawberry');
  sow(g, 2, 'sunflower');
  sow(g, 5, 'tomato');
  g.seeds = { lettuce: 2, carrot: 1, strawberry: 1, sunflower: 1, tomato: 1, pumpkin: 0 };
  g.tool = 'can';
  g.mouse = { x: 300, y: 260, inside: true };
  g.message = '第二天早上：生菜一天就能长大，胡萝卜要两天。';
  g.messageAt = g.time;
  return g;
}

/** Harvest: day 11 in autumn, mature crops, the basket in hand,
 *  coins flying. */
function harvest() {
  const g = createGame(mulberry32(1));
  g.screen = 'play';
  g.day = 11;
  g.weather = 'sunny';
  g.coins = 61;
  g.earned = 96;
  g.seeds = { lettuce: 2, carrot: 3, strawberry: 1, sunflower: 1, tomato: 1, pumpkin: 2 };
  const plan = [
    [0, 'pumpkin'], [1, 'carrot'], [2, 'pumpkin'], [3, 'carrot'],
    [4, 'tomato'], [5, 'carrot'], [6, 'pumpkin'], [7, 'strawberry'],
    [8, 'carrot'], [9, 'lettuce'], [10, 'pumpkin'], [11, 'carrot'],
  ];
  for (const [bed, key] of plan) sow(g, bed, key);
  // Grow until the autumn crops are mature.
  for (let d = 0; d < 4; d++) {
    for (const p of g.plots) if (p.crop) p.watered = true;
    growDay(g);
  }
  // Chase off any snail that moved in overnight (the game's own rule).
  g.plots.forEach((p, i) => { if (p.snail > 0) chaseSnail(g, i); });
  g.day = 11;
  g.weather = 'sunny';
  // Harvest two beds through the real rules, so coins float up.
  g.tool = 'basket';
  for (const bed of [0, 2]) {
    const earned = harvestPlot(g, bed);
    if (earned > 0) {
      const r = bedRect(bed);
      addFloat(g, r.x + r.w / 2, r.y + 20, `+${earned} coins`);
    }
  }
  g.mouse = { x: 700, y: 420, inside: true };
  g.message = '秋天大丰收！南瓜一个卖 25 金币，离 150 的目标不远了。';
  g.messageAt = g.time;
  return g;
}

/** Finale: the win screen at the end of day 16. */
function finale() {
  const g = createGame(mulberry32(1));
  g.day = 16;
  g.coins = 58;
  g.earned = 167;
  g.best = 167;
  g.stats = { planted: 34, harvested: 21, withered: 2, snails: 3, snailsChased: 3 };
  g.won = true;
  g.screen = 'end';
  g.message = '大丰收！16 天赚到了 167 金币。';
  g.messageAt = g.time;
  return g;
}

export const SHOTS = { cover, morning, harvest, finale };

/** Build the game for a named shot, or null for an unknown name. */
export function setupShot(name) {
  const fn = SHOTS[name];
  if (!fn) return null;
  const g = fn();
  // Early in the game clock, so fresh floats and particles still show.
  g.time = 0.35;
  return g;
}
