// Game state for Sunny Patch: one plain object, created fresh by createGame().
// Nothing here touches the DOM or the canvas; render.js draws it, input.js acts on it.

import { CROPS, CROP_ORDER, growthForDay, isReady } from './crops.js';

export const COLS = 4;
export const ROWS = 3;
export const DAYS_PER_SEASON = 4;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length; // 16 days, then the season ends
export const GOAL_COINS = 150; // earn this much by the end of day 16 to win
export const CAN_CAPACITY = 8; // watering-can splashes before a refill at the pond
export const START_COINS = 20;

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function emptyPlot() {
  return { crop: null, growth: 0, watered: false, dryDays: 0, withered: false, regrown: false, pest: false, pestDays: 0 };
}

export function createGame(seed = 1) {
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i++) plots.push(emptyPlot());
  return {
    rand,
    screen: 'title', // title | play | day | over
    day: 1,
    coins: START_COINS,
    earned: 0, // coins earned from harvests (the score that matters)
    harvested: 0,
    planted: 0,
    waterUsed: 0,
    seeds: { lettuce: 2, carrot: 2, strawberry: 0, sunflower: 0, tomato: 0, pumpkin: 0 },
    plots,
    can: CAN_CAPACITY,
    tool: 'can', // can | basket | shovel | seed:<cropId>
    selectedSeed: 'lettuce',
    weather: 'sunny', // sunny | rain | cloudy
    weatherNote: 'A bright morning over Sunny Patch.',
    message: '',
    messageAt: 0,
    daySummary: null, // { grown, harvested, withered, weather } shown on the day screen
    won: false,
    best: 0,
    muted: false,
    particles: [],
    floats: [], // floating "+6" texts
    hoverPlot: -1,
    hoverUi: null,
    mouse: { x: -100, y: -100, down: false },
    time: 0,
    snail: null,
  };
}

// ---- economy ---------------------------------------------------------------

export function buySeed(g, cropId) {
  const def = CROPS[cropId];
  if (g.coins < def.seedPrice) {
    g.message = `Not enough coins for ${def.name} seeds (${def.seedPrice}).`;
    g.messageAt = g.time;
    return false;
  }
  g.coins -= def.seedPrice;
  g.seeds[cropId] = (g.seeds[cropId] || 0) + 1;
  return true;
}

export function plantSeed(g, i) {
  const plot = g.plots[i];
  const cropId = g.selectedSeed;
  if (plot.crop || plot.withered) return false;
  if ((g.seeds[cropId] || 0) <= 0) {
    g.message = `No ${CROPS[cropId].name} seeds left — buy more below.`;
    g.messageAt = g.time;
    return false;
  }
  g.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.watered = false;
  plot.dryDays = 0;
  plot.regrown = false;
  g.planted += 1;
  return true;
}

export function waterPlot(g, i) {
  const plot = g.plots[i];
  if (!plot.crop || plot.withered) return false;
  if (g.can <= 0) {
    g.message = 'The can is empty — click the pond to refill it.';
    g.messageAt = g.time;
    return false;
  }
  if (plot.watered) return false; // already watered today
  g.can -= 1;
  g.waterUsed += 1;
  plot.watered = true;
  plot.dryDays = 0;
  return true;
}

export function harvestPlot(g, i) {
  const plot = g.plots[i];
  if (!plot.crop || !isReady(plot)) return 0;
  const def = CROPS[plot.crop];
  const price = def.sellPrice;
  g.coins += price;
  g.earned += price;
  g.harvested += 1;
  if (def.regrow && !plot.regrown) {
    // Strawberries fruit twice: the plant stays and grows again.
    plot.growth = 0;
    plot.regrown = true;
    plot.watered = false;
  } else {
    g.plots[i] = emptyPlot();
  }
  return price;
}

export function clearPlot(g, i) {
  const plot = g.plots[i];
  if (!plot.withered && !plot.pest) return false;
  g.plots[i] = emptyPlot();
  return true;
}

// ---- the day cycle ---------------------------------------------------------

const WEATHERS = [
  { id: 'sunny', weight: 0.55, note: 'A bright morning over Sunny Patch.' },
  { id: 'cloudy', weight: 0.2, note: 'Soft clouds drift by. The soil holds its water.' },
  { id: 'rain', weight: 0.25, note: 'Rain overnight! Every bed is watered for free.' },
];

function rollWeather(g) {
  const r = g.rand();
  let acc = 0;
  for (const w of WEATHERS) {
    acc += w.weight;
    if (r <= acc) return w;
  }
  return WEATHERS[0];
}

export function endDay(g) {
  const season = seasonOf(g.day);
  const weather = rollWeather(g);
  g.weather = weather.id;
  g.weatherNote = weather.note;
  let grown = 0;
  let withered = 0;

  for (const plot of g.plots) {
    if (!plot.crop) continue;
    if (plot.withered) continue;
    // A pest left alone for two days eats the crop.
    if (plot.pest) {
      plot.pestDays += 1;
      if (plot.pestDays >= 2) {
        plot.crop = null;
        plot.withered = true;
        plot.pest = false;
        withered += 1;
        continue;
      }
    }
    const watered = plot.watered || weather.id === 'rain';
    if (watered) {
      plot.growth += growthForDay(plot.crop, season);
      grown += 1;
      plot.dryDays = 0;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) {
        plot.withered = true;
        withered += 1;
      }
    }
    plot.watered = false;
  }

  // A snail may wander in overnight and settle on a random living crop.
  g.snail = null;
  if (g.rand() < 0.3) {
    const living = g.plots.map((p, i) => (p.crop && !p.withered ? i : -1)).filter((i) => i >= 0);
    if (living.length > 0) {
      const pick = living[Math.floor(g.rand() * living.length)];
      g.plots[pick].pest = true;
      g.plots[pick].pestDays = 0;
    }
  }

  g.daySummary = { grown, withered, weather: weather.id, note: weather.note };
  g.day += 1;
  g.can = CAN_CAPACITY; // the can is refilled every morning
  if (g.day > TOTAL_DAYS) {
    g.won = g.earned >= GOAL_COINS;
    g.screen = 'over';
  } else {
    g.screen = 'day';
  }
}

export function readyCount(g) {
  return g.plots.filter((p) => p.crop && isReady(p)).length;
}

export function seedsTotal(g) {
  return CROP_ORDER.reduce((n, id) => n + (g.seeds[id] || 0), 0);
}
