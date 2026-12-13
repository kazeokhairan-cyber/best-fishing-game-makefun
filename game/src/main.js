// Dawnwater Ledger — entry point. Wires keyboard and mouse to the fishing mechanics,
// runs the frame loop, turns game events into sound, and sets up the screenshot scenes
// (?shot=cover|catch|ledger|title) from real game state.

import { sfx, toggleMute, wakeAudio } from './audio.js';
import {
  beginAim, endCast, pressAction, releaseCast, startCharge, updateFishing,
} from './fishing.js';
import { drawPanels } from './panels.js';
import { splash, sparkle, updateParticles } from './particles.js';
import { drawScene } from './render.js';
import { speciesById } from './species.js';
import { claimQuest } from './quests.js';
import {
  H, W, WATER_Y, buyGear, newGame, nextDay, recordCatch, rollFish, say, sellCreel,
} from './world.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const game = newGame(seed);
window.__dawnwater = game; // playtest handle

function playEvents() {
  for (const ev of game.events || []) {
    if (ev.name === 'cast') sfx.castWhoosh();
    else if (ev.name === 'splash') sfx.splash(ev.data || 1);
    else if (ev.name === 'nibble') sfx.nibble();
    else if (ev.name === 'bite') sfx.bite();
    else if (ev.name === 'hook') { sfx.hook(); sfx.splash(1.5); }
    else if (ev.name === 'reel') sfx.reelClick();
    else if (ev.name === 'creak') sfx.creak();
    else if (ev.name === 'snap') sfx.snap();
    else if (ev.name === 'escape') sfx.escape();
    else if (ev.name === 'land') { sfx.land(); game.flash = 0.8; }
    else if (ev.name === 'perfect') sfx.coin();
  }
  game.events = [];
}

function doAction(action, data) {
  wakeAudio();
  if (action === 'start') { beginAim(game); say(game, 'Dawn on Dawnwater. Aim the ring and cast!', 3.6); sfx.dawnBird(); }
  else if (action === 'spot') {
    if (game.mode === 'aim' || game.mode === 'title') {
      game.spot = data;
      sfx.page();
      if (game.mode === 'aim') say(game, `Moved to the ${data === 'reed' ? 'Reed Shallows' : data === 'lily' ? 'Lily Cove' : 'Deep Channel'}.`, 2.4);
    }
  }
  else if (action === 'ledger') { game.overlay = 'ledger'; sfx.page(); }
  else if (action === 'close') { game.overlay = null; sfx.page(); }
  else if (action === 'keep') { endCast(game); }
  else if (action === 'sell') {
    const worth = sellCreel(game);
    if (worth > 0) { sfx.coin(); sparkle(640, 300, '#ffd166', 22); say(game, `Sold for ${worth} coins. The ledger smiles.`, 3); }
  }
  else if (action === 'buy') {
    const result = buyGear(game, data);
    if (result.ok) { sfx.buy(); say(game, `${result.item.name} is yours. Cast like you mean it.`, 3.4); }
    else sfx.denied();
  }
  else if (action === 'claim') {
    const quest = claimQuest(game, data);
    if (quest) { sfx.coin(); sparkle(880, 560, '#ffd166', 26); say(game, `Quest done: +${quest.reward} coins. The ledger approves.`, 3.2); }
  }
  else if (action === 'nextday') { game.overlay = null; nextDay(game); beginAim(game); sfx.dawnBird(); }
}

function press() {
  wakeAudio();
  if (game.overlay) return;
  if (game.mode === 'title') { doAction('start'); return; }
  if (game.mode === 'landed') { doAction('keep'); return; }
  const c = game.cast;
  if (!c) return;
  if (c.phase === 'aim') startCharge(game);
  else if (c.phase === 'waiting' || c.phase === 'bite') pressAction(game);
}

function release() {
  const c = game.cast;
  if (c && c.phase === 'charge') releaseCast(game);
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPos(event);
  game.mouse.x = p.x; game.mouse.y = p.y;
  if (game.cast && game.cast.phase === 'aim') {
    game.cast.targetX = Math.max(430, Math.min(1180, p.x));
  }
});
canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPos(event);
  game.mouse.x = p.x; game.mouse.y = p.y; game.mouse.down = true;
  const hit = [...game.buttons].reverse().find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { doAction(hit.action, hit.data); return; }
  press();
});
window.addEventListener('pointerup', () => { game.mouse.down = false; release(); });

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === ' ' || key.startsWith('Arrow')) event.preventDefault();
  if (event.repeat) return;
  game.keys.add(key);
  wakeAudio();
  if (key === 'm' || key === 'M') { toggleMute(); return; }
  if (key === 'l' || key === 'L' || key === 'Tab') {
    event.preventDefault();
    game.overlay = game.overlay === 'ledger' ? null : 'ledger';
    sfx.page();
    return;
  }
  if (key === 'Escape') { game.overlay = null; return; }
  if (['1', '2', '3'].includes(key)) {
    doAction('spot', ['reed', 'lily', 'deep'][Number(key) - 1]);
    return;
  }
  if (key === 'Enter') {
    if (game.mode === 'title') doAction('start');
    else if (game.mode === 'landed') doAction('keep');
    else if (game.mode === 'dayend') doAction('nextday');
    return;
  }
  if (key === ' ') press();
});
window.addEventListener('keyup', (event) => {
  game.keys.delete(event.key);
  if (event.key === ' ') release();
});

// ---- screenshot scenes: real states, set up deterministically ----
function seedLedger() {
  game.day = 3;
  game.coins = 386;
  game.gear = { rod: 1, line: 1, lure: 1 };
  const plan = [
    ['minnow', '06:24', 'reed'], ['darter', '06:51', 'reed'], ['copperfin', '07:38', 'reed'],
    ['glider', '08:15', 'lily'], ['mossback', '09:02', 'lily'], ['copperfin', '10:20', 'deep'],
  ];
  for (const [id, when, spot] of plan) {
    const sp = speciesById(id);
    const fish = rollFish(game, sp);
    fish.kg = Math.round((sp.kg[0] + (sp.kg[1] - sp.kg[0]) * 0.58) * 100) / 100;
    fish.cm = Math.round(sp.cm[0] + (sp.cm[1] - sp.cm[0]) * 0.62);
    fish.coins = Math.round(fish.kg * sp.coinsPerKg);
    fish.when = when; fish.spot = spot;
    recordCatch(game, fish);
  }
  game.soldToday = 214;
}

function setupShot(name) {
  if (name === 'title') {
    game.clock = 6 * 60 + 40;
    game.spot = 'lily';
    beginAim(game); game.mode = 'title'; // rod and ring ready behind the title
    game.cast.targetX = 930;
  } else if (name === 'cover') {
    seedLedger();
    game.spot = 'deep';
    game.clock = 18 * 60 + 35; // dusk, when the big ones feed
    beginAim(game);
    const c = game.cast;
    const sp = speciesById('lantern');
    c.species = sp;
    c.fish = { speciesId: 'lantern', kg: 5.84, cm: 96, coins: 3037, day: game.day, when: '18:35', spot: 'deep' };
    c.phase = 'fight';
    c.dist = 11.4; c.tension = 0.68; c.stamina = 1.05; c.maxStamina = 1.6;
    c.strength = 1.1; c.fishState = 'jump'; c.stateT = 0.5; c.jumpT = 0.42;
    c.fishX = 872; c.fishY = WATER_Y - 68;
    game.mode = 'fight';
    game.frozen = true; // hold the leap for the cover frame
    say(game, 'Old Lantern! Hold to reel — release when it runs!', 99);
    splash(872, WATER_Y + 4, 2.2);
    splash(838, WATER_Y + 8, 1.4);
  } else if (name === 'bite') {
    seedLedger();
    game.spot = 'lily';
    game.clock = 7 * 60 + 12; // first light, when the cove wakes hungry
    beginAim(game);
    const c = game.cast;
    c.phase = 'bite';
    c.targetX = 880;
    c.bobber = { x: 880, y: WATER_Y + 4, vx: 0, vy: 0 };
    game.mode = 'bite';
    game.frozen = true; // hold the plunge for the frame
    splash(880, WATER_Y + 4, 1.8);
  } else if (name === 'catch') {
    seedLedger();
    game.spot = 'lily';
    game.clock = 8 * 60 + 42;
    const fish = { speciesId: 'moonmirror', kg: 1.72, cm: 47, coins: 551, day: game.day, when: '08:42', spot: 'lily' };
    recordCatch(game, fish);
    beginAim(game);
    game.mode = 'landed';
    splash(330, WATER_Y + 6, 1.6);
  } else if (name === 'ledger') {
    seedLedger();
    game.spot = 'reed';
    game.clock = 11 * 60 + 5;
    beginAim(game);
    game.overlay = 'ledger';
  }
}

const shot = params.get('shot');
if (shot) setupShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  game.shake = Math.max(0, game.shake - dt * 2.4);
  game.flash = Math.max(0, game.flash - dt * 2.2);

  if (game.cast && game.cast.phase === 'aim' && !game.overlay) {
    if (game.keys.has('ArrowLeft')) game.cast.targetX = Math.max(430, game.cast.targetX - 340 * dt);
    if (game.keys.has('ArrowRight')) game.cast.targetX = Math.min(1180, game.cast.targetX + 340 * dt);
  }
  if (!game.frozen && !game.overlay && game.mode !== 'title' && game.mode !== 'landed' && game.mode !== 'dayend') {
    updateFishing(game, dt, { held: game.mouse.down || game.keys.has(' ') });
  }
  playEvents();
  if (game.frozen && game.cast && Math.floor(game.time * 2.4) !== Math.floor((game.time - dt) * 2.4)) {
    const sx = game.cast.phase === 'fight' ? game.cast.fishX : game.cast.bobber.x;
    splash(sx, WATER_Y + 4, 1.7); // keep the leap (or the plunge) wet for the frame
  }
  updateParticles(dt);
  drawScene(ctx, game);
  drawPanels(game, ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
