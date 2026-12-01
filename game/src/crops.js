// Sunny Patch — crop catalogue.
// Every crop is an original design: name, seed cost, harvest value,
// watered days to ripen, and the season it loves (grows twice as fast).
export const CROPS = [
  {
    id: 'lettuce',
    name: 'Lettuce',
    seed: 1,
    sell: 3,
    grow: 1,
    season: 'spring',
    fruits: 1,
    leaf: '#69b34c',
    dark: '#3f7d2c',
    fruit: '#a9e08a',
    blurb: 'Quick and cheap',
  },
  {
    id: 'carrot',
    name: 'Carrot',
    seed: 2,
    sell: 6,
    grow: 2,
    season: 'autumn',
    fruits: 1,
    leaf: '#4da34a',
    dark: '#2f7a33',
    fruit: '#ff8c42',
    blurb: 'Loves cool soil',
  },
  {
    id: 'strawberry',
    name: 'Strawberry',
    seed: 5,
    sell: 8,
    grow: 2,
    season: 'spring',
    fruits: 2,
    leaf: '#3e9e4d',
    dark: '#2a7038',
    fruit: '#e63956',
    blurb: 'Fruits twice!',
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    seed: 3,
    sell: 10,
    grow: 3,
    season: 'summer',
    fruits: 1,
    leaf: '#4e9e3f',
    dark: '#2f6b2a',
    fruit: '#ffc93c',
    blurb: 'Tall summer gold',
  },
  {
    id: 'tomato',
    name: 'Tomato',
    seed: 4,
    sell: 12,
    grow: 3,
    season: 'summer',
    fruits: 1,
    leaf: '#3f9142',
    dark: '#2c6b31',
    fruit: '#e23b2e',
    blurb: 'Summer favourite',
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    seed: 8,
    sell: 25,
    grow: 4,
    season: 'autumn',
    fruits: 1,
    leaf: '#4a9e3f',
    dark: '#2e6e2a',
    fruit: '#ff7f1a',
    blurb: 'Slow but rich',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Growth stage of a planted plot: 0 sprout, 1 growing, 2 ripe.
export function stageOf(plot, crop) {
  if (!crop || !plot.crop) return 0;
  if (plot.growth >= crop.grow) return 2;
  if (plot.growth > 0) return 1;
  return 0;
}

export function isRipe(plot, crop) {
  return !!crop && !!plot.crop && plot.growth >= crop.grow;
}

// How much one watered day is worth for this crop in this season.
export function growthPerDay(crop, season) {
  return crop.season === season ? 2 : 1;
}

// Season names in order; days 1-4 Spring, 5-8 Summer, 9-12 Autumn, 13-16 Winter.
export const SEASON_NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];

export function seasonOfDay(day) {
  return SEASON_NAMES[Math.min(3, Math.max(0, Math.floor((day - 1) / 4)))];
}

// Short label for a seed packet: name, price and how many the player holds.
export function packetLabel(crop, held) {
  return `${crop.name} · ${held} owned`;
}

// Coins earned per seed coin for a crop that ripens on schedule.
export function profitPerSeed(crop) {
  return crop.sell * crop.fruits - crop.seed;
}
