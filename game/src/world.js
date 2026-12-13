// Dawnwater Ledger world state: the day clock, the ledger of catches, coins and gear.
// One plain object holds the whole game so render.js and fishing.js can read it freely.

import { GEAR, SPECIES, spotById, speciesById } from './species.js';

export const W = 1280;
export const H = 800;
export const WATER_Y = 452;          // the waterline across the scene
export const DAY_START = 6 * 60;     // minutes: 06:00
export const DAY_END = 20 * 60;      // minutes: 20:00, last light

// Small seeded RNG so screenshot setups and playtests are reproducible.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newGame(seed = 7) {
  return {
    rng: makeRng(seed),
    seed,
    mode: 'title',            // title | aim | flying | waiting | fight | landed | dayend
    overlay: null,            // null | 'ledger' (log + shop)
    day: 1,
    clock: DAY_START + 25,    // minutes into the day
    coins: 40,
    spot: 'reed',
    gear: { rod: 0, line: 0, lure: 0 },
    creel: [],                // today's unsold catch: {speciesId, kg, cm, coins, when}
    log: [],                  // every catch ever, newest last
    soldToday: 0,
    questsClaimed: {},        // "day:questId" -> true, daily quest bonuses paid
    bestKg: 0,
    message: '',
    messageUntil: 0,
    time: 0,                  // seconds since boot, drives animation
    cast: null,               // live cast/fight object from fishing.js
    lastCatch: null,
    buttons: [],              // clickable rects rebuilt every frame by panels.js
    mouse: { x: 900, y: 300, down: false },
    keys: new Set(),
    shake: 0,
    flash: 0,
  };
}

export function gearStats(game) {
  return {
    rod: GEAR.rod[game.gear.rod],
    line: GEAR.line[game.gear.line],
    lure: GEAR.lure[game.gear.lure],
  };
}

export function hourBand(clock) {
  if (clock < 9 * 60) return 'dawn';
  if (clock >= 17 * 60) return 'dusk';
  return 'day';
}

export function clockText(clock) {
  const h = Math.floor(clock / 60);
  const m = Math.floor(clock % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// 0 at dawn, 0.5 at midday, 1 at last light — drives sky and water colours.
export function dayPhase(game) {
  return Math.min(1, Math.max(0, (game.clock - DAY_START) / (DAY_END - DAY_START)));
}

export function creelWorth(game) { return game.creel.reduce((sum, c) => sum + c.coins, 0); }
export function dayWorth(game) { return game.soldToday + creelWorth(game); }
export function todayCount(game) { return game.log.filter(c => c.day === game.day).length; }

// Which fish can bite here, now, with this lure — weighted by spot, hour and rarity luck.
export function biteTable(game) {
  const band = hourBand(game.clock);
  const luck = gearStats(game).lure.luck;
  const rows = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(game.spot)) continue;
    let w = sp.weight;
    if (sp.hours.includes(band)) w *= 1.9; else w *= 0.22;
    if (sp.rarity === 'Rare') w *= luck;
    if (sp.rarity === 'Legendary') w *= luck * luck;
    rows.push({ sp, w });
  }
  return rows;
}

export function pickSpecies(game) {
  const rows = biteTable(game);
  const total = rows.reduce((s, r) => s + r.w, 0);
  let roll = game.rng() * total;
  for (const row of rows) { roll -= row.w; if (roll <= 0) return row.sp; }
  return rows[rows.length - 1].sp;
}

// Roll one fish: size skews small, a rare few run to the top of the range.
export function rollFish(game, sp) {
  const t = Math.pow(game.rng(), 1.6);
  const kg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * t;
  const cm = Math.round(sp.cm[0] + (sp.cm[1] - sp.cm[0]) * Math.sqrt(t));
  const coins = Math.max(2, Math.round(kg * sp.coinsPerKg * (0.9 + game.rng() * 0.25)));
  return { speciesId: sp.id, kg: Math.round(kg * 100) / 100, cm, coins, day: game.day, when: clockText(game.clock), spot: game.spot };
}

export function recordCatch(game, fish) {
  game.creel.push(fish);
  game.log.push(fish);
  game.lastCatch = fish;
  if (fish.kg > game.bestKg) game.bestKg = fish.kg;
}

export function sellCreel(game) {
  const worth = creelWorth(game);
  if (worth <= 0) return 0;
  game.coins += worth;
  game.soldToday += worth;
  game.creel = [];
  return worth;
}

export function buyGear(game, kind) {
  const tier = game.gear[kind] + 1;
  const item = GEAR[kind][tier];
  if (!item) return { ok: false, reason: 'maxed' };
  if (game.coins < item.price) return { ok: false, reason: 'coins', item };
  game.coins -= item.price;
  game.gear[kind] = tier;
  return { ok: true, item };
}

export function say(game, text, seconds = 3.2) {
  game.message = text;
  game.messageUntil = game.time + seconds;
}

export function advanceClock(game, minutes) {
  game.clock += minutes;
  if (game.clock >= DAY_END && game.mode !== 'dayend') {
    game.clock = DAY_END;
    return true; // last light: the day is over
  }
  return false;
}

export function nextDay(game) {
  game.day += 1;
  game.clock = DAY_START + 10;
  game.soldToday = 0;
  game.cast = null;
  game.mode = 'aim';
  say(game, `Day ${game.day}. First light on the water.`, 4);
}

export function spotName(game) { return spotById(game.spot).name; }
export function fishName(fish) { return speciesById(fish.speciesId).name; }
