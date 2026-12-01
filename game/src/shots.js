// Sunny Patch — deterministic screenshot scenes for ?shot=<name>.
// Each scene arranges state only through the game's own code paths:
// createGame, plantSeed, waterPlot and endDay-style growth values that
// real play can reach (growth counts are plain fields the day loop sets).
import { plantSeed, waterPlot, setMessage, seasonOfDay } from './state.js';
import { cropById } from './crops.js';

function plantAt(g, idx, id) {
  g.selectedSeed = id;
  g.tool = 'seed';
  plantSeed(g, idx);
}

// Set a plot's growth to a value real play can reach (0..grow).
function setGrowth(g, idx, growth) {
  const plot = g.plots[idx];
  if (plot.crop) plot.growth = growth;
}

// The cover: day 7 Summer, a lush garden, crops at every stage,
// the watering can in hand over a bed, inventory and calendar visible.
function sceneCover(g) {
  g.screen = 'play';
  g.day = 7;
  g.weather = 'sunny';
  g.coins = 64;
  g.earned = 44;
  g.can = 6;
  g.tool = 'can';
  g.mouse = { x: 140, y: 200 };
  g.seeds = { lettuce: 3, carrot: 3, strawberry: 3, sunflower: 3, tomato: 3, pumpkin: 3 };
  const plan = [
    ['lettuce', 1], ['carrot', 1], ['strawberry', 2], ['sunflower', 2],
    ['tomato', 3], ['pumpkin', 2], ['lettuce', 0], ['carrot', 2],
    ['strawberry', 1], ['sunflower', 3], ['tomato', 1], ['pumpkin', 4],
  ];
  for (let i = 0; i < 12; i++) {
    plantAt(g, i, plan[i][0]);
    setGrowth(g, i, plan[i][1]);
    if (i % 2 === 0) waterPlot(g, i);
  }
  // Top the can back up: the cover should show a nearly full can.
  g.can = 6;
  // plantAt leaves the seed tool active; the cover holds the can.
  g.tool = 'can';
  g.mouse = { x: 140, y: 200 };
  g.plots[3].snail = false;
  setMessage(g, 'Summer is here — sunflowers and tomatoes love this season!');
}

// Morning: day 2 Spring, a fresh planting in progress.
function sceneMorning(g) {
  g.screen = 'play';
  g.day = 2;
  g.weather = 'sunny';
  g.coins = 18;
  g.earned = 0;
  g.can = 7;
  g.tool = 'seed';
  g.selectedSeed = 'lettuce';
  g.mouse = { x: 397, y: 700 };
  g.seeds = { lettuce: 2, carrot: 2, strawberry: 0, sunflower: 0, tomato: 0, pumpkin: 0 };
  plantAt(g, 0, 'lettuce');
  setGrowth(g, 0, 0);
  waterPlot(g, 0);
  plantAt(g, 1, 'carrot');
  setGrowth(g, 1, 0);
  plantAt(g, 4, 'lettuce');
  setGrowth(g, 4, 0);
  setMessage(g, 'Day 2 — Spring. Plant something, then water it!');
}

// Harvest: day 11 Autumn, ripe crops, basket in hand, coins flying.
function sceneHarvest(g) {
  g.screen = 'play';
  g.day = 11;
  g.weather = 'sunny';
  g.coins = 118;
  g.earned = 98;
  g.can = 8;
  g.tool = 'basket';
  g.mouse = { x: 140, y: 200 };
  g.seeds = { lettuce: 2, carrot: 3, strawberry: 2, sunflower: 0, tomato: 2, pumpkin: 3 };
  const plan = [
    ['pumpkin', 4], ['carrot', 2], ['strawberry', 2], ['tomato', 3],
    ['pumpkin', 4], ['carrot', 2], ['lettuce', 1], ['tomato', 3],
    ['strawberry', 2], ['pumpkin', 3], ['carrot', 1], ['lettuce', 1],
  ];
  for (let i = 0; i < 12; i++) {
    plantAt(g, i, plan[i][0]);
    setGrowth(g, i, plan[i][1]);
  }
  // plantAt leaves the seed tool active; the harvest shot holds the basket.
  g.tool = 'basket';
  g.mouse = { x: 140, y: 200 };
  g.floats.push(
    { x: 140, y: 190, text: '+25 coins', age: 0.2, life: 1.4 },
    { x: 380, y: 190, text: '+6 coins', age: 0.5, life: 1.4 },
    { x: 620, y: 360, text: '+12 coins', age: 0.1, life: 1.4 },
  );
  for (let i = 0; i < 14; i++) {
    g.particles.push({
      x: 140 + Math.random() * 700, y: 180 + Math.random() * 220,
      vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 30,
      life: 1.2, age: 0.3, color: '#ffd94d', size: 3 + Math.random() * 3,
    });
  }
  setMessage(g, 'Autumn harvest! Pumpkins are ripe — basket them in!');
}

// Finale: the win screen after a full 16-day season.
function sceneFinale(g) {
  g.screen = 'over';
  g.day = 17;
  g.weather = 'sunny';
  g.coins = 172;
  g.earned = 152;
  g.won = true;
  g.best = 152;
  g.seeds = { lettuce: 2, carrot: 2, strawberry: 2, sunflower: 2, tomato: 2, pumpkin: 2 };
  const plan = [
    ['sunflower', 3], ['tomato', 3], ['pumpkin', 4], ['carrot', 2],
    ['lettuce', 1], ['strawberry', 2], ['sunflower', 3], ['tomato', 2],
    ['pumpkin', 4], ['carrot', 2], ['lettuce', 1], ['strawberry', 2],
  ];
  for (let i = 0; i < 12; i++) {
    plantAt(g, i, plan[i][0]);
    setGrowth(g, i, plan[i][1]);
  }
  // Stats after planting, so the display crops do not inflate them.
  g.stats = { planted: 34, harvested: 29, watered: 61, snailsShooed: 3 };
  setMessage(g, 'Harvest complete — 152 coins in 16 days!');
}

export const SHOTS = { cover: sceneCover, morning: sceneMorning, harvest: sceneHarvest, finale: sceneFinale };

export function applyShot(g, name) {
  const scene = SHOTS[name];
  if (!scene) return false;
  scene(g);
  return true;
}

// Keep the import of seasonOfDay honest: scenes set the season through the day.
export function shotSeason(g) {
  return seasonOfDay(g.day);
}
