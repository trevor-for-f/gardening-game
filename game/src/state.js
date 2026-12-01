// Sunny Patch — game state and rules. All economy numbers live here.
import { CROPS, cropById, growthPerDay, isRipe } from './crops.js';

export const TOTAL_DAYS = 16;
export const GOAL_COINS = 150;
export const CAN_MAX = 8;
export const PLOT_COUNT = 12;
export const START_COINS = 20;
export const SNAIL_NIGHT_CHANCE = 0.3;
export const RAIN_CHANCE = 0.25;
export const CLOUDY_CHANCE = 0.2;

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

export function seasonOfDay(day) {
  return SEASONS[Math.min(3, Math.max(0, Math.floor((day - 1) / 4)))];
}

export function emptyPlot() {
  return {
    crop: null,
    growth: 0,
    watered: false,
    dry: 0,
    snail: false,
    snailDays: 0,
    harvestsLeft: 0,
  };
}

// A fresh game. Input handlers close over this object, so start() below
// resets it IN PLACE instead of replacing it.
export function createGame() {
  const seeds = {};
  for (const c of CROPS) seeds[c.id] = 0;
  seeds.lettuce = 2;
  seeds.carrot = 2;
  return {
    screen: 'title', // title | play | day | over | help is an overlay flag
    helpOpen: false,
    day: 1,
    coins: START_COINS,
    earned: 0,
    can: CAN_MAX,
    tool: 'can', // can | basket | shovel | seed
    selectedSeed: 'lettuce',
    seeds,
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    weather: 'sunny', // sunny | cloudy | rain
    message: 'Welcome to Sunny Patch! Plant seeds, water them, harvest by Day 16.',
    messageAt: 0,
    time: 0,
    mouse: { x: 640, y: 400 },
    particles: [],
    floats: [],
    summary: null,
    won: false,
    soundOn: true,
    best: 0,
    stats: { planted: 0, harvested: 0, watered: 0, snailsShooed: 0 },
  };
}

// Reset to a fresh game without replacing the object itself.
export function startGame(g) {
  const keep = { best: g.best, soundOn: g.soundOn };
  const fresh = createGame();
  for (const key of Object.keys(g)) delete g[key];
  Object.assign(g, fresh, keep);
  g.screen = 'play';
  setMessage(g, 'Day 1 — Spring. Plant something!');
}

export function setMessage(g, text) {
  g.message = text;
  g.messageAt = g.time;
}

export function rollWeather() {
  const r = Math.random();
  if (r < RAIN_CHANCE) return 'rain';
  if (r < RAIN_CHANCE + CLOUDY_CHANCE) return 'cloudy';
  return 'sunny';
}

// ---- player actions (each returns true when it did something) ----

export function buySeed(g, id) {
  const crop = cropById(id);
  if (!crop) return false;
  if (g.coins < crop.seed) {
    setMessage(g, `Not enough coins for ${crop.name} seeds (${crop.seed} coins).`);
    return false;
  }
  g.coins -= crop.seed;
  g.seeds[id] += 1;
  setMessage(g, `Bought a ${crop.name} seed for ${crop.seed} coins.`);
  return true;
}

export function plantSeed(g, idx) {
  const plot = g.plots[idx];
  if (!plot || plot.crop) return false;
  const id = g.selectedSeed;
  const crop = cropById(id);
  if (!crop || g.seeds[id] <= 0) {
    setMessage(g, `No ${crop ? crop.name : ''} seeds left — buy more below.`);
    return false;
  }
  g.seeds[id] -= 1;
  plot.crop = id;
  plot.growth = 0;
  plot.watered = false;
  plot.dry = 0;
  plot.snail = false;
  plot.snailDays = 0;
  plot.harvestsLeft = crop.fruits;
  g.stats.planted += 1;
  burst(g, idx, '#8fd06a', 8);
  setMessage(g, `Planted ${crop.name}. Water it today so it grows!`);
  return true;
}

export function waterPlot(g, idx) {
  const plot = g.plots[idx];
  if (!plot || !plot.crop) return false;
  if (plot.watered) {
    setMessage(g, 'Already watered today.');
    return false;
  }
  if (g.can <= 0) {
    setMessage(g, 'The can is empty — refill it at the pond!');
    return false;
  }
  g.can -= 1;
  plot.watered = true;
  plot.dry = 0;
  g.stats.watered += 1;
  burst(g, idx, '#5db9e8', 10);
  return true;
}

export function harvestPlot(g, idx) {
  const plot = g.plots[idx];
  if (!plot || !plot.crop) return false;
  const crop = cropById(plot.crop);
  if (!isRipe(plot, crop)) {
    setMessage(g, `${crop.name} is not ripe yet — keep watering it.`);
    return false;
  }
  g.coins += crop.sell;
  g.earned += crop.sell;
  g.stats.harvested += 1;
  plot.harvestsLeft -= 1;
  floatText(g, idx, `+${crop.sell} coins`);
  burst(g, idx, '#ffd94d', 12);
  if (plot.harvestsLeft > 0) {
    // Strawberry fruits twice: it grows back and needs one more watered day.
    plot.growth = Math.max(0, crop.grow - 1);
    plot.watered = false;
    setMessage(g, `${crop.name} will fruit again — water it once more!`);
  } else {
    Object.assign(plot, emptyPlot());
    setMessage(g, `Harvested ${crop.name} for ${crop.sell} coins!`);
  }
  return true;
}

export function clearPlot(g, idx) {
  const plot = g.plots[idx];
  if (!plot || !plot.crop) return false;
  const crop = cropById(plot.crop);
  Object.assign(plot, emptyPlot());
  setMessage(g, `Cleared the ${crop ? crop.name : 'bed'}.`);
  return true;
}

export function shooSnail(g, idx) {
  const plot = g.plots[idx];
  if (!plot || !plot.snail) return false;
  plot.snail = false;
  plot.snailDays = 0;
  g.stats.snailsShooed += 1;
  burst(g, idx, '#c9a2ff', 8);
  setMessage(g, 'Shooed the snail away!');
  return true;
}

export function refillCan(g) {
  if (g.can >= CAN_MAX) {
    setMessage(g, 'The watering can is already full.');
    return false;
  }
  g.can = CAN_MAX;
  setMessage(g, 'Refilled the watering can at the pond.');
  return true;
}

// ---- particles and floating texts (visual feedback) ----

export function burst(g, idx, color, n) {
  const cx = 24 + (idx % 4) * 243 + 118;
  const cy = 132 + Math.floor(idx / 4) * 167 + 76;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 20 + Math.random() * 55;
    g.particles.push({
      x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 25,
      life: 0.7 + Math.random() * 0.4, age: 0, color, size: 2.5 + Math.random() * 3.5,
    });
  }
}

export function floatText(g, idx, text) {
  const cx = 24 + (idx % 4) * 243 + 118;
  const cy = 132 + Math.floor(idx / 4) * 167 + 40;
  g.floats.push({ x: cx, y: cy, text, age: 0, life: 1.4 });
}

// ---- end of day ----

export function endDay(g) {
  const season = seasonOfDay(g.day);
  const raining = g.weather === 'rain';
  let grew = 0;
  let withered = 0;
  let eaten = 0;
  let earnedToday = 0;
  const coinsBefore = g.coins;

  for (const plot of g.plots) {
    if (!plot.crop) continue;
    const crop = cropById(plot.crop);
    if (plot.snail) {
      plot.snailDays += 1;
      if (plot.snailDays >= 2) {
        Object.assign(plot, emptyPlot());
        eaten += 1;
        continue;
      }
    }
    if (plot.watered || raining) {
      plot.growth += growthPerDay(crop, season);
      plot.dry = 0;
      grew += 1;
    } else {
      plot.dry += 1;
      if (plot.dry >= 2) {
        Object.assign(plot, emptyPlot());
        withered += 1;
        continue;
      }
    }
    plot.watered = false;
  }
  earnedToday = g.coins - coinsBefore;

  // A snail may crawl onto a random planted bed overnight.
  const planted = g.plots.map((p, i) => (p.crop && !p.snail ? i : -1)).filter((i) => i >= 0);
  if (planted.length > 0 && Math.random() < SNAIL_NIGHT_CHANCE) {
    const pick = planted[Math.floor(Math.random() * planted.length)];
    g.plots[pick].snail = true;
    g.plots[pick].snailDays = 0;
  }

  g.day += 1;
  g.can = CAN_MAX;
  if (g.day > TOTAL_DAYS) {
    g.won = g.earned >= GOAL_COINS;
    g.screen = 'over';
    if (g.won && g.earned > g.best) g.best = g.earned;
    return { grew, withered, eaten, earned: earnedToday, finished: true };
  }
  g.weather = rollWeather();
  g.summary = { grew, withered, eaten, earned: earnedToday, weather: g.weather };
  g.screen = 'day';
  return { grew, withered, eaten, earned: earnedToday, finished: false };
}
