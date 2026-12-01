// Crop catalogue for Sunny Patch: every crop is defined here and nowhere else.
// growDays is how many watered days a crop needs to reach harvest. A crop only
// grows on a day it was watered; two dry days in a row wither it. Each crop has
// one season it loves: it grows twice as fast there (one watered day counts as two).
// regrow: after harvest the plant stays and grows again (one more harvest).

export const CROPS = {
  lettuce: {
    id: 'lettuce',
    name: 'Lettuce',
    seedPrice: 1,
    sellPrice: 3,
    growDays: 1,
    stages: 2,
    loves: 'Spring',
    color: '#7ed957',
    leaf: '#4da34a',
    desc: 'Quick and cheap. Ready tomorrow.',
  },
  carrot: {
    id: 'carrot',
    name: 'Carrot',
    seedPrice: 2,
    sellPrice: 6,
    growDays: 2,
    stages: 3,
    loves: 'Autumn',
    color: '#ff8c42',
    leaf: '#3f9e4d',
    desc: 'Two days in the ground, worth the wait.',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Strawberry',
    seedPrice: 5,
    sellPrice: 8,
    growDays: 2,
    stages: 3,
    loves: 'Spring',
    color: '#ff4d6d',
    leaf: '#2f8f3a',
    regrow: true,
    desc: 'Fruits twice: harvest, and it grows back.',
  },
  sunflower: {
    id: 'sunflower',
    name: 'Sunflower',
    seedPrice: 3,
    sellPrice: 10,
    growDays: 3,
    stages: 3,
    loves: 'Summer',
    color: '#ffd23f',
    leaf: '#4a9e4d',
    desc: 'Tall, sunny, and loved by bees.',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    seedPrice: 4,
    sellPrice: 12,
    growDays: 3,
    stages: 4,
    loves: 'Summer',
    color: '#e63946',
    leaf: '#2f7d32',
    desc: 'Slow to ripen, heavy to sell.',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    seedPrice: 8,
    sellPrice: 25,
    growDays: 4,
    stages: 4,
    loves: 'Autumn',
    color: '#ff7b00',
    leaf: '#3d8b40',
    desc: 'Four days, one giant payday.',
  },
};

export const CROP_ORDER = ['lettuce', 'carrot', 'strawberry', 'sunflower', 'tomato', 'pumpkin'];

// Growth stage of a planted crop: 0 = seed, up to stages-1 = ready to pick.
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const def = CROPS[plot.crop];
  const ratio = Math.min(1, plot.growth / def.growDays);
  return Math.min(def.stages - 1, Math.floor(ratio * def.stages));
}

export function isReady(plot) {
  if (!plot.crop) return false;
  return plot.growth >= CROPS[plot.crop].growDays;
}

// One watered day of growth, doubled when the season is the crop's favourite.
export function growthForDay(cropId, seasonName) {
  const def = CROPS[cropId];
  return seasonName === def.loves ? 2 : 1;
}
