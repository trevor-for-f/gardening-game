// Sunny Patch — the crop catalogue and growth-stage helpers.
// Every crop is an original design: price, sale value, days to grow and
// the season it loves (it grows twice as fast on a watered day in season).

export const CROPS = {
  lettuce: {
    key: 'lettuce',
    name: '生菜',
    price: 1,
    sell: 3,
    grow: 1,
    season: 'spring',
    multi: 1,
    sprout: '#7ec850',
    leaf: '#4da33a',
    fruit: '#8fd45e',
  },
  carrot: {
    key: 'carrot',
    name: '胡萝卜',
    price: 2,
    sell: 6,
    grow: 2,
    season: 'autumn',
    multi: 1,
    sprout: '#5da24a',
    leaf: '#3f8a37',
    fruit: '#e8821e',
  },
  strawberry: {
    key: 'strawberry',
    name: '草莓',
    price: 5,
    sell: 8,
    grow: 2,
    season: 'spring',
    multi: 2,
    sprout: '#6db34e',
    leaf: '#2f7d32',
    fruit: '#e23b4e',
  },
  sunflower: {
    key: 'sunflower',
    name: '向日葵',
    price: 3,
    sell: 10,
    grow: 3,
    season: 'summer',
    multi: 1,
    sprout: '#6aa84f',
    leaf: '#3e7d32',
    fruit: '#f2c230',
  },
  tomato: {
    key: 'tomato',
    name: '番茄',
    price: 4,
    sell: 12,
    grow: 3,
    season: 'summer',
    multi: 1,
    sprout: '#5da24a',
    leaf: '#2e7d32',
    fruit: '#d9382b',
  },
  pumpkin: {
    key: 'pumpkin',
    name: '南瓜',
    price: 8,
    sell: 25,
    grow: 4,
    season: 'autumn',
    multi: 1,
    sprout: '#6aa84f',
    leaf: '#2e7d32',
    fruit: '#e8862a',
  },
};

/** The seed packets in toolbar order (keys 4-9). */
export const SEED_ORDER = ['lettuce', 'carrot', 'strawberry', 'sunflower', 'tomato', 'pumpkin'];

/** The four seasons in calendar order. */
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

/** Chinese name of a season key. */
export const SEASON_NAME = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };

/** Which season a day belongs to: days 1-4 spring, 5-8 summer, 9-12 autumn, 13-16 winter. */
export function seasonOf(day) {
  if (day <= 4) return 'spring';
  if (day <= 8) return 'summer';
  if (day <= 12) return 'autumn';
  return 'winter';
}

/**
 * Growth stage of a planted plot: 0 = just sown, 1 = sprouting, 2 = growing,
 * 3 = mature (ready to harvest). A plot with no crop has no stage.
 */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  const p = crop.grow === 0 ? 1 : plot.growth / crop.grow;
  if (p >= 1) return 3;
  if (p >= 0.66) return 2;
  if (p >= 0.34) return 1;
  return 0;
}

/** Whether a plot is ready to harvest. */
export function isMature(plot) {
  return !!plot.crop && plot.growth >= CROPS[plot.crop].grow;
}

/** Days of growth a watered day gives in this season (double in the loved season). */
export function growthPerWateredDay(cropKey, season) {
  return CROPS[cropKey].season === season ? 2 : 1;
}
