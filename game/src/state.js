// Sunny Patch — game state and the rules of the garden.
// All numbers live here: prices, growth, drought, snails, weather, the goal.

import { CROPS, SEED_ORDER, seasonOf, isMature, growthPerWateredDay } from './crops.js';

export const COLS = 4;
export const ROWS = 3;
export const PLOT_COUNT = COLS * ROWS;
export const TOTAL_DAYS = 16;
export const GOAL_COINS = 150;
export const CAN_MAX = 8;
export const START_COINS = 20;

/** A tiny deterministic RNG (mulberry32) so ?shot= scenes are reproducible. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Roll one day's weather: 55% sunny, 20% cloudy, 25% rain. */
export function rollWeather(rng) {
  const r = rng();
  if (r < 0.25) return 'rain';
  if (r < 0.45) return 'cloudy';
  return 'sunny';
}

export const WEATHER_NAME = { sunny: '晴', cloudy: '阴', rain: '雨' };

/** One empty bed. */
export function emptyPlot() {
  return { crop: null, growth: 0, watered: false, dry: 0, snail: 0, cycles: 0, withered: false };
}

/** A fresh game. `rng` is the random source (Math.random in play, seeded in shots). */
export function createGame(rng = Math.random) {
  const g = {
    screen: 'title',
    day: 1,
    coins: START_COINS,
    earned: 0,
    seeds: { lettuce: 2, carrot: 2, strawberry: 0, sunflower: 0, tomato: 0, pumpkin: 0 },
    can: CAN_MAX,
    tool: 'can',
    selectedSeed: 'lettuce',
    weather: rollWeather(rng),
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    message: '欢迎来到阳光菜园！先选种子，点空土床种下，再用水壶浇水。',
    messageAt: 0,
    time: 0,
    particles: [],
    floats: [],
    stats: { planted: 0, harvested: 0, withered: 0, snails: 0, snailsChased: 0 },
    summary: null,
    won: false,
    help: false,
    muted: false,
    best: 0,
    mouse: { x: 0, y: 0, inside: false },
    rng,
  };
  return g;
}

/**
 * Restart in place: the input handlers close over this very object, so a
 * restart must mutate it instead of replacing it. best/muted survive.
 */
export function resetGame(g) {
  const keep = { best: g.best, muted: g.muted, rng: g.rng };
  const fresh = createGame(keep.rng);
  for (const k of Object.keys(g)) delete g[k];
  Object.assign(g, fresh, keep);
}

/** Show a note in the garden-notes box; it fades on the game clock. */
export function setMessage(g, text) {
  g.message = text;
  g.messageAt = g.time;
}

/** A small "+N coins" float over a bed. */
export function addFloat(g, x, y, text, color = '#ffd94a') {
  g.floats.push({ x, y, text, color, born: g.time });
}

/** A burst of leaf / sparkle / drop particles over a bed. */
export function burst(g, x, y, kind, n = 10) {
  for (let i = 0; i < n; i++) {
    const a = g.rng() * Math.PI * 2;
    const s = 30 + g.rng() * 70;
    g.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 40,
      life: 0.7 + g.rng() * 0.5,
      born: g.time,
      kind,
      size: 3 + g.rng() * 4,
    });
  }
}

/** Buy one seed packet of `key`. Returns true when the purchase went through. */
export function buySeed(g, key) {
  const crop = CROPS[key];
  if (!crop) return false;
  if (g.coins < crop.price) {
    setMessage(g, `金币不够！${crop.name}种子要 ${crop.price} 金币，你只有 ${g.coins}。`);
    return false;
  }
  g.coins -= crop.price;
  g.seeds[key] = (g.seeds[key] || 0) + 1;
  g.selectedSeed = key;
  setMessage(g, `买了 1 包${crop.name}种子（${crop.price} 金币）。点空土床种下它。`);
  return true;
}

/** Plant the selected seed on plot `i`. Returns true when planted. */
export function plantSeed(g, i) {
  const plot = g.plots[i];
  if (!plot || plot.crop) return false;
  const key = g.selectedSeed;
  if (!key || (g.seeds[key] || 0) <= 0) {
    setMessage(g, '没有这种种子了——先在下面点价格买一包。');
    return false;
  }
  const crop = CROPS[key];
  g.seeds[key] -= 1;
  plot.crop = key;
  plot.growth = 0;
  plot.watered = false;
  plot.dry = 0;
  plot.snail = 0;
  plot.cycles = crop.multi;
  plot.withered = false;
  g.stats.planted += 1;
  setMessage(g, `种下了${crop.name}。${crop.season === seasonOf(g.day) ? '正是它喜欢的季节，长得更快！' : '记得每天浇水，干旱两天会枯死。'}`);
  return true;
}

/** Water plot `i` with the can. Returns true when watered. */
export function waterPlot(g, i) {
  const plot = g.plots[i];
  if (!plot || !plot.crop || plot.withered) return false;
  if (plot.watered) {
    setMessage(g, '这块地今天已经浇过水了。');
    return false;
  }
  if (g.can <= 0) {
    setMessage(g, '水壶空了！点右边的池塘免费补水。');
    return false;
  }
  g.can -= 1;
  plot.watered = true;
  plot.dry = 0;
  return true;
}

/** Harvest plot `i` with the basket. Returns the coins earned, or 0. */
export function harvestPlot(g, i) {
  const plot = g.plots[i];
  if (!plot || !plot.crop || plot.withered || !isMature(plot)) return 0;
  const crop = CROPS[plot.crop];
  g.coins += crop.sell;
  g.earned += crop.sell;
  g.stats.harvested += 1;
  plot.cycles -= 1;
  if (plot.cycles > 0) {
    // A second fruiting: the plant stays and grows again.
    plot.growth = 0;
    plot.watered = false;
    setMessage(g, `收获了${crop.name}，卖了 ${crop.sell} 金币！它还会再结一次果。`);
  } else {
    plot.crop = null;
    plot.growth = 0;
    plot.watered = false;
    plot.dry = 0;
    plot.snail = 0;
    setMessage(g, `收获了${crop.name}，卖了 ${crop.sell} 金币！`);
  }
  return crop.sell;
}

/** Clear plot `i` with the shovel (withered plants, or any plant). */
export function clearPlot(g, i) {
  const plot = g.plots[i];
  if (!plot || !plot.crop) return false;
  const wasWithered = plot.withered;
  const name = CROPS[plot.crop].name;
  g.plots[i] = emptyPlot();
  setMessage(g, wasWithered ? `铲掉了枯死的${name}，土床又空出来了。` : `铲掉了${name}。`);
  return true;
}

/** Refill the watering can at the pond (free). */
export function refillCan(g) {
  if (g.can >= CAN_MAX) {
    setMessage(g, '水壶已经是满的了。');
    return false;
  }
  g.can = CAN_MAX;
  setMessage(g, '在池塘把水壶装满了（8 滴水）。');
  return true;
}

/** Chase the snail off plot `i`. Returns true when one was there. */
export function chaseSnail(g, i) {
  const plot = g.plots[i];
  if (!plot || plot.snail <= 0) return false;
  plot.snail = 0;
  g.stats.snailsChased += 1;
  setMessage(g, '赶走了蜗牛！再晚两天它就把作物吃光了。');
  return true;
}

/** One line of the day summary for a plot that grew. */
function growthLine(plot) {
  const crop = CROPS[plot.crop];
  return isMature(plot) ? `${crop.name}成熟了` : `${crop.name}长大了一点`;
}

/**
 * End the day: grow watered crops, advance drought and snails, maybe spawn a
 * snail, roll tomorrow's weather, and open the day-summary screen. When the
 * 16th day ends, the game ends instead (win at 150 earned coins).
 */
export function endDay(g) {
  const season = seasonOf(g.day);
  const grew = [];
  const withered = [];
  const eaten = [];

  for (let i = 0; i < g.plots.length; i++) {
    const plot = g.plots[i];
    if (!plot.crop) continue;
    if (plot.withered) continue;
    const wateredToday = plot.watered || g.weather === 'rain';
    if (wateredToday) {
      plot.growth += growthPerWateredDay(plot.crop, season);
      plot.dry = 0;
      grew.push(growthLine(plot));
    } else {
      plot.dry += 1;
      if (plot.dry >= 2) {
        plot.withered = true;
        withered.push(CROPS[plot.crop].name);
        g.stats.withered += 1;
      }
    }
    // Snails: two days to eat, then the crop is gone.
    if (plot.snail > 0) {
      plot.snail -= 1;
      if (plot.snail <= 0 && plot.crop) {
        eaten.push(CROPS[plot.crop].name);
        g.plots[i] = emptyPlot();
      }
    }
  }

  // A new snail may move in overnight (30% chance, one random cropped bed).
  const cropped = g.plots.map((p, i) => (p.crop && !p.withered && p.snail <= 0 ? i : -1)).filter((i) => i >= 0);
  if (cropped.length > 0 && g.rng() < 0.3) {
    const pick = cropped[Math.floor(g.rng() * cropped.length)];
    g.plots[pick].snail = 2;
    g.stats.snails += 1;
  }

  if (g.day >= TOTAL_DAYS) {
    g.won = g.earned >= GOAL_COINS;
    if (g.earned > g.best) g.best = g.earned;
    g.screen = 'end';
    return;
  }

  g.day += 1;
  g.weather = rollWeather(g.rng);
  if (g.weather === 'rain') {
    for (const plot of g.plots) if (plot.crop) plot.watered = true;
  } else {
    for (const plot of g.plots) plot.watered = false;
  }
  g.can = CAN_MAX;
  g.summary = { grew, withered, eaten, day: g.day, weather: g.weather };
  g.screen = 'summary';
}

/** Season the garden is in right now. */
export function currentSeason(g) {
  return seasonOf(g.day);
}
