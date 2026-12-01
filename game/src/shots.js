// Screenshot scenes for Sunny Patch: ?shot=<name>&seed=<n> arranges a fixed,
// deterministic garden so the screenshots show the game at its best. These are
// the game's own states — the same code path as playing — just set up at once.
//   cover   — a lush mid-season garden: crops at every stage, can in hand
//   morning — day 2 in spring: planting the first seeds
//   harvest — an autumn morning with ripe crops, coins flying, basket ready
//   finale  — the win screen after a bountiful season

import { CROPS } from './crops.js';
import { COLS, ROWS, CAN_CAPACITY } from './state.js';

function plant(g, i, cropId, growth, watered = true) {
  const p = g.plots[i];
  p.crop = cropId;
  p.growth = growth;
  p.watered = watered;
  p.dryDays = 0;
}

export function applyShot(g, name) {
  // A fixed layout: every bed has a crop at a different stage, so one picture
  // shows seeds, sprouts, growing plants and ripe crops side by side.
  const showcase = [
    ['lettuce', 1], ['carrot', 1], ['strawberry', 2], ['sunflower', 2],
    ['tomato', 1], ['pumpkin', 2], ['lettuce', 0], ['carrot', 2],
    ['tomato', 3], ['sunflower', 3], ['pumpkin', 4], ['strawberry', 1],
  ];
  if (name === 'cover') {
    g.screen = 'play';
    g.day = 7; // Summer, mid-season
    g.coins = 64;
    g.earned = 58;
    g.harvested = 9;
    g.planted = 18;
    g.can = 6;
    g.tool = 'can';
    g.selectedSeed = 'tomato';
    g.seeds = { lettuce: 3, carrot: 2, strawberry: 1, sunflower: 2, tomato: 2, pumpkin: 1 };
    g.weather = 'sunny';
    g.weatherNote = 'A bright morning over Sunny Patch.';
    showcase.forEach(([crop, growth], i) => plant(g, i, crop, growth, true));
    g.mouse = { x: 560, y: 330, down: false };
    g.hoverPlot = 5;
    // A few water drops mid-air over the bed the can points at.
    for (let k = 0; k < 6; k++) {
      g.particles.push({ kind: 'drop', x: 540 + k * 8, y: 300 + k * 12, vx: 0, vy: 40, rot: 0, age: k * 60, life: 900 });
    }
  } else if (name === 'morning') {
    g.screen = 'play';
    g.day = 2; // Spring, just getting started
    g.coins = 17;
    g.earned = 0;
    g.harvested = 0;
    g.planted = 4;
    g.can = CAN_CAPACITY;
    g.tool = 'seed';
    g.selectedSeed = 'carrot';
    g.seeds = { lettuce: 1, carrot: 1, strawberry: 0, sunflower: 0, tomato: 0, pumpkin: 0 };
    g.weather = 'sunny';
    g.weatherNote = 'A bright morning over Sunny Patch.';
    plant(g, 0, 'lettuce', 0, true);
    plant(g, 1, 'lettuce', 1, true);
    plant(g, 4, 'carrot', 0, false);
    plant(g, 5, 'carrot', 1, true);
    g.mouse = { x: 620, y: 300, down: false };
    g.hoverPlot = 2;
    g.message = 'Plant a carrot seed — ready in 2 watered days!';
    g.messageAt = 0;
  } else if (name === 'harvest') {
    g.screen = 'play';
    g.day = 11; // Autumn, harvest time
    g.coins = 118;
    g.earned = 132;
    g.harvested = 21;
    g.planted = 30;
    g.can = 4;
    g.tool = 'basket';
    g.selectedSeed = 'pumpkin';
    g.seeds = { lettuce: 2, carrot: 3, strawberry: 1, sunflower: 0, tomato: 1, pumpkin: 2 };
    g.weather = 'cloudy';
    g.weatherNote = 'Soft clouds drift by. The soil holds its water.';
    plant(g, 0, 'pumpkin', 4);
    plant(g, 1, 'tomato', 3);
    plant(g, 2, 'carrot', 2);
    plant(g, 3, 'lettuce', 1);
    plant(g, 4, 'sunflower', 3);
    plant(g, 5, 'strawberry', 2);
    plant(g, 6, 'tomato', 2);
    plant(g, 7, 'pumpkin', 3);
    plant(g, 8, 'carrot', 1);
    plant(g, 9, 'lettuce', 1);
    plant(g, 10, 'sunflower', 2);
    plant(g, 11, 'strawberry', 0);
    g.mouse = { x: 200, y: 250, down: false };
    g.hoverPlot = 0;
    for (let k = 0; k < 8; k++) {
      g.particles.push({ kind: 'spark', x: 180 + k * 14, y: 220 - k * 6, vx: 0, vy: -20, rot: 0, age: k * 50, life: 1000 });
    }
    g.floats.push({ x: 200, y: 210, text: '+25 coins', age: 200, life: 1100 });
    g.floats.push({ x: 420, y: 250, text: '+12 coins', age: 400, life: 1100 });
  } else if (name === 'finale') {
    g.screen = 'over';
    g.day = 17;
    g.coins = 214;
    g.earned = 187;
    g.harvested = 34;
    g.planted = 41;
    g.waterUsed = 96;
    g.won = true;
    g.best = 187;
    g.daySummary = { grown: 3, withered: 0, weather: 'sunny', note: 'A bright morning over Sunny Patch.' };
  }
  return true;
}

export const SHOT_NAMES = ['cover', 'morning', 'harvest', 'finale'];
