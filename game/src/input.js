// Sunny Patch — pointer and keyboard input.
// Pointer coordinates are scaled from the canvas bounding rect into the
// 1280x800 logical space, so a letterboxed canvas still hits correctly.

import { CROPS, SEED_ORDER } from './crops.js';
import {
  plantSeed, waterPlot, harvestPlot, clearPlot, refillCan, chaseSnail,
  buySeed, endDay, resetGame, setMessage, addFloat, burst,
} from './state.js';
import {
  W, H, bedRect, bedAt, toolAt, seedAt, hit,
  POND, END_DAY_BTN, SOUND_BTN, HELP_BTN,
  START_BTN, CONTINUE_BTN, AGAIN_BTN, HELP_CLOSE_BTN,
} from './ui.js';
import { sfx, setMuted } from './audio.js';

const TOOLS = ['can', 'basket', 'shovel'];

/** Scale a pointer event into logical canvas coordinates. */
export function pointerPos(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - r.left) / r.width) * W,
    y: ((ev.clientY - r.top) / r.height) * H,
  };
}

function bedCenter(i) {
  const r = bedRect(i);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

/** Handle one click/tap on the play screen. */
function clickPlay(g, x, y) {
  // The pond refills the can.
  if (hit(POND, x, y)) {
    if (refillCan(g)) sfx.water();
    return;
  }
  // Tool buttons.
  const tool = toolAt(x, y);
  if (tool >= 0) {
    g.tool = TOOLS[tool];
    sfx.click();
    return;
  }
  // Seed packets: the packet selects, the price row buys.
  const seed = seedAt(x, y);
  if (seed >= 0) {
    const key = SEED_ORDER[seed];
    const r = { x: 268 + seed * 108, y: 648, w: 96, h: 96 };
    if (y > r.y + 62) {
      if (buySeed(g, key)) sfx.coin();
    } else {
      g.selectedSeed = key;
      setMessage(g, `${CROPS[key].name}：${CROPS[key].price} 金币一包，卖 ${CROPS[key].sell} 金币，${CROPS[key].grow} 天长大，喜欢${{ spring: '春天', summer: '夏天', autumn: '秋天', winter: '冬天' }[CROPS[key].season]}。`);
      sfx.click();
    }
    return;
  }
  // End day, sound, help.
  if (hit(END_DAY_BTN, x, y)) {
    sfx.sunrise();
    endDay(g);
    return;
  }
  if (hit(SOUND_BTN, x, y)) {
    g.muted = !g.muted;
    setMuted(g.muted);
    return;
  }
  if (hit(HELP_BTN, x, y)) {
    g.help = true;
    sfx.click();
    return;
  }
  // Beds.
  const bed = bedAt(x, y);
  if (bed >= 0) {
    const plot = g.plots[bed];
    const c = bedCenter(bed);
    // A snail is chased off first, whatever the tool.
    if (plot.snail > 0) {
      if (chaseSnail(g, bed)) {
        sfx.snail();
        burst(g, c.x, c.y, 'leaf', 8);
      }
      return;
    }
    if (!plot.crop && g.selectedSeed) {
      if (plantSeed(g, bed)) {
        sfx.plant();
        burst(g, c.x, c.y + 20, 'leaf', 8);
      }
      return;
    }
    if (g.tool === 'can') {
      if (waterPlot(g, bed)) {
        sfx.water();
        burst(g, c.x, c.y, 'drop', 12);
      }
      return;
    }
    if (g.tool === 'basket') {
      const earned = harvestPlot(g, bed);
      if (earned > 0) {
        sfx.coin();
        sfx.harvest();
        addFloat(g, c.x, c.y - 20, `+${earned} coins`);
        burst(g, c.x, c.y, 'spark', 12);
      } else if (plot.crop) {
        setMessage(g, plot.withered ? '它已经枯死了，用铲子清理掉。' : '还没成熟，再等一等。');
      }
      return;
    }
    if (g.tool === 'shovel') {
      if (clearPlot(g, bed)) sfx.click();
    }
  }
}

/** Handle one click anywhere, by screen. */
export function handleClick(g, x, y) {
  if (g.help) {
    if (hit(HELP_CLOSE_BTN, x, y)) g.help = false;
    return;
  }
  if (g.screen === 'title') {
    if (hit(START_BTN, x, y)) {
      g.screen = 'play';
      sfx.sunrise();
    }
    return;
  }
  if (g.screen === 'summary') {
    if (hit(CONTINUE_BTN, x, y)) {
      g.screen = 'play';
      sfx.click();
    }
    return;
  }
  if (g.screen === 'end') {
    if (hit(AGAIN_BTN, x, y)) {
      resetGame(g);
      g.screen = 'play';
      sfx.sunrise();
    }
    return;
  }
  clickPlay(g, x, y);
}

/** Handle one key press. */
export function handleKey(g, key) {
  if (key === 'Escape') {
    g.help = false;
    return;
  }
  if (g.help) return;
  if (key === 'm' || key === 'M') {
    g.muted = !g.muted;
    setMuted(g.muted);
    return;
  }
  if (g.screen === 'title' && (key === 'Enter' || key === ' ')) {
    g.screen = 'play';
    sfx.sunrise();
    return;
  }
  if (g.screen === 'summary' && (key === 'Enter' || key === ' ')) {
    g.screen = 'play';
    return;
  }
  if (g.screen === 'end' && (key === 'Enter' || key === ' ')) {
    resetGame(g);
    g.screen = 'play';
    return;
  }
  if (g.screen !== 'play') return;
  if (key >= '1' && key <= '3') {
    g.tool = TOOLS[Number(key) - 1];
    sfx.click();
    return;
  }
  if (key >= '4' && key <= '9') {
    const idx = Number(key) - 4;
    if (idx < SEED_ORDER.length) {
      g.selectedSeed = SEED_ORDER[idx];
      sfx.click();
    }
  }
}
