// Sunny Patch — pointer and keyboard input. Mouse coordinates arrive
// already scaled to the logical 1280x800 canvas by main.js.
import { CROPS, cropById } from './crops.js';
import {
  startGame, endDay, buySeed, plantSeed, waterPlot, harvestPlot,
  clearPlot, shooSnail, refillCan, setMessage,
} from './state.js';
import {
  bedAt, toolAt, packetAt, packetIsBuyClick, inPond,
  hitStartButton, hitEndDay, hitSound, hitHelp, TOOLS,
} from './ui.js';
import {
  playPlant, playWater, playCoin, playHarvest, playClick, playError,
  playDay, playWin, playLose, playSnail, resumeAudio,
} from './audio.js';

export function toLogical(canvas, clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((clientX - r.left) / r.width) * 1280,
    y: ((clientY - r.top) / r.height) * 800,
  };
}

function clickBed(g, idx) {
  const plot = g.plots[idx];
  if (plot.snail) {
    if (shooSnail(g, idx)) playSnail();
    return;
  }
  if (g.tool === 'seed') {
    if (plantSeed(g, idx)) playPlant();
    else playError();
  } else if (g.tool === 'can') {
    if (waterPlot(g, idx)) playWater();
    else playError();
  } else if (g.tool === 'basket') {
    if (harvestPlot(g, idx)) playCoin();
    else playError();
  } else if (g.tool === 'shovel') {
    if (clearPlot(g, idx)) playClick();
    else playError();
  }
}

function clickPacket(g, idx) {
  const crop = CROPS[idx];
  // The click position decides: price line buys, the rest selects.
  if (packetIsBuyClick(idx, g.mouse.y)) {
    if (buySeed(g, crop.id)) playCoin();
    else playError();
    return;
  }
  g.tool = 'seed';
  g.selectedSeed = crop.id;
  setMessage(g, `${crop.name}: seed ${crop.seed}, sells ${crop.sell}, ${crop.grow} day${crop.grow > 1 ? 's' : ''} — loves ${crop.season}.`);
  playClick();
}

export function handleClick(g, x, y) {
  resumeAudio();
  g.mouse.x = x;
  g.mouse.y = y;
  if (g.helpOpen) {
    g.helpOpen = false;
    return;
  }
  if (g.screen === 'title') {
    if (hitStartButton(x, y)) {
      startGame(g);
      playClick();
    }
    return;
  }
  if (g.screen === 'day') {
    if (hitStartButton(x, y)) {
      g.screen = 'play';
      playDay();
    }
    return;
  }
  if (g.screen === 'over') {
    if (hitStartButton(x, y)) {
      const won = g.won;
      startGame(g);
      if (won) playWin();
      else playClick();
    }
    return;
  }
  // Play screen.
  if (hitEndDay(x, y)) {
    const res = endDay(g);
    if (res.finished) {
      if (g.won) playWin();
      else playLose();
    } else {
      playDay();
      setMessage(g, `Day ${g.day} — ${g.weather === 'rain' ? 'rain waters everything!' : 'a fresh morning.'}`);
    }
    return;
  }
  if (hitSound(x, y)) {
    g.soundOn = !g.soundOn;
    playClick();
    return;
  }
  if (hitHelp(x, y)) {
    g.helpOpen = true;
    playClick();
    return;
  }
  if (inPond(x, y)) {
    if (refillCan(g)) playWater();
    else playClick();
    return;
  }
  const toolIdx = toolAt(x, y);
  if (toolIdx >= 0) {
    g.tool = TOOLS[toolIdx].id;
    playClick();
    return;
  }
  const packetIdx = packetAt(x, y);
  if (packetIdx >= 0) {
    clickPacket(g, packetIdx);
    return;
  }
  const bedIdx = bedAt(x, y);
  if (bedIdx >= 0) {
    clickBed(g, bedIdx);
  }
}

// ---- keyboard ----

export function handleKey(g, key) {
  resumeAudio();
  const k = key.toLowerCase();
  if (k === 'escape') {
    g.helpOpen = !g.helpOpen;
    return;
  }
  if (k === 'm') {
    g.soundOn = !g.soundOn;
    return;
  }
  if (k === 'enter' && (g.screen === 'title' || g.screen === 'over')) {
    startGame(g);
    playClick();
    return;
  }
  if (k === 'enter' && g.screen === 'day') {
    g.screen = 'play';
    playDay();
    return;
  }
  if (g.screen !== 'play' || g.helpOpen) return;
  if (k === 'n') {
    const res = endDay(g);
    if (res.finished) {
      if (g.won) playWin();
      else playLose();
    } else {
      playDay();
    }
    return;
  }
  if (k === '1' || k === '2' || k === '3') {
    g.tool = TOOLS[Number(k) - 1].id;
    playClick();
    return;
  }
  const num = Number(k);
  if (num >= 4 && num <= 9) {
    const crop = CROPS[num - 4];
    if (crop) {
      g.tool = 'seed';
      g.selectedSeed = crop.id;
      playClick();
    }
  }
}

// Wire the canvas and window to the game. Returns nothing; handlers
// close over the state object, which startGame() resets in place.
export function attachInput(canvas, g) {
  canvas.addEventListener('pointerdown', (ev) => {
    const p = toLogical(canvas, ev.clientX, ev.clientY);
    handleClick(g, p.x, p.y);
  });
  canvas.addEventListener('pointermove', (ev) => {
    const p = toLogical(canvas, ev.clientX, ev.clientY);
    g.mouse.x = p.x;
    g.mouse.y = p.y;
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    handleKey(g, ev.key);
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
}
