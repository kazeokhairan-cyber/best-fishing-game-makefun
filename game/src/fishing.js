// Dawnwater Ledger fishing mechanics: the cast, the wait, the bite, and the fight.
// The catch must be read, not mashed: nibbles fake you out, the real bite plunges the
// bobber, and once hooked the fish runs, rests and jumps — reel in the green tension
// zone, give line on the run, and never let it go slack or strain past the line.

import { WATER_Y, advanceClock, gearStats, pickSpecies, recordCatch, rollFish, say } from './world.js';
import { ripple, splash } from './particles.js';

export const ROD_TIP = { x: 338, y: 288 };
export const DOCK_X = 268;

function emit(game, name, data) { (game.events ||= []).push({ name, data }); }

export function newCast(game) {
  return {
    phase: 'aim',            // aim | charge | flying | waiting | bite | fight | done
    targetX: 880,
    power: 0, powerDir: 1,
    bobber: { x: ROD_TIP.x, y: ROD_TIP.y + 26, vx: 0, vy: 0 },
    landX: 0, perfect: false,
    waitT: 0, nibbleAt: 0, biteAt: 0, biteWindow: 0, nibblesLeft: 0, dipped: 0,
    species: null, fish: null,
    dist: 0, tension: 0, stamina: 1,
    fishState: 'cruise', stateT: 0, fishX: 0, fishY: WATER_Y + 90, jumpT: -1,
    overT: 0, slackT: 0, reelClickT: 0, creakT: 0, splashT: 0,
  };
}

export function beginAim(game) {
  game.cast = newCast(game);
  game.mode = 'aim';
}

export function maxCastX(game) {
  return ROD_TIP.x + 760 * gearStats(game).rod.cast;
}

// Power needed to land exactly on the target ring with the current rod.
export function sweetPower(game) {
  const c = game.cast;
  return Math.min(1, Math.max(0.08, (c.targetX - ROD_TIP.x) / (760 * gearStats(game).rod.cast)));
}

export function startCharge(game) {
  const c = game.cast;
  if (!c || c.phase !== 'aim') return;
  c.phase = 'charge'; c.power = 0; c.powerDir = 1;
}

export function releaseCast(game) {
  const c = game.cast;
  if (!c || c.phase !== 'charge') return;
  const range = 760 * gearStats(game).rod.cast;
  c.landX = Math.min(1210, ROD_TIP.x + 90 + c.power * range);
  c.perfect = Math.abs(c.landX - c.targetX) < 46;
  const flight = 0.85 + c.power * 0.35;
  c.bobber = { x: ROD_TIP.x, y: ROD_TIP.y, vx: (c.landX - ROD_TIP.x) / flight, vy: -330 - c.power * 130 };
  c.flightT = flight;
  c.phase = 'flying';
  game.mode = 'flying';
  emit(game, 'cast');
}

function landBobber(game) {
  const c = game.cast;
  c.bobber.x = c.landX; c.bobber.y = WATER_Y + 4;
  c.phase = 'waiting';
  game.mode = 'waiting';
  splash(c.landX, WATER_Y + 4, 0.8);
  emit(game, 'splash', 0.8);
  const lure = gearStats(game).lure;
  const base = (2.6 + game.rng() * 4.2) / lure.bite;
  c.biteAt = c.perfect ? base * 0.55 : base;
  c.nibblesLeft = Math.floor(game.rng() * 3);
  c.nibbleAt = c.biteAt * (0.3 + game.rng() * 0.35);
  c.waitT = 0;
  if (c.perfect) { say(game, 'Perfect cast — right on the ring!', 2.4); emit(game, 'perfect'); }
  else say(game, 'Bobber down. Watch it… nibbles are liars.', 2.6);
}

export function pressAction(game) {
  const c = game.cast;
  if (!c) return;
  if (c.phase === 'waiting') {
    // Struck at a nibble: usually you just reel in air, sometimes you scare the fish off.
    if (game.rng() < 0.45) {
      say(game, 'Too eager — that was only a nibble. The fish is gone.', 3);
      emit(game, 'escape');
      endCast(game);
    } else {
      say(game, 'A nibble! Wait for the bobber to plunge.', 2.2);
      c.nibblesLeft = Math.max(0, c.nibblesLeft - 1);
      c.biteAt += 1.2;
    }
    return;
  }
  if (c.phase === 'bite') hookFish(game);
}

function hookFish(game) {
  const c = game.cast;
  c.species = pickSpecies(game);
  c.fish = rollFish(game, c.species);
  const sizeT = (c.fish.kg - c.species.kg[0]) / Math.max(0.01, c.species.kg[1] - c.species.kg[0]);
  c.dist = 5.5 + (c.landX - ROD_TIP.x) / 88;             // metres of line out
  c.tension = 0.45;
  c.stamina = c.species.stamina * (0.75 + sizeT * 0.7);
  c.maxStamina = c.stamina;
  c.strength = c.species.strength * (0.8 + sizeT * 0.55);
  c.fishState = 'run';
  c.stateT = 1.1;
  c.phase = 'fight';
  game.mode = 'fight';
  game.shake = Math.min(1, 0.35 + c.strength * 0.5);
  splash(c.bobber.x, WATER_Y + 2, 1.6);
  emit(game, 'hook');
  say(game, c.strength > 0.85 ? 'IT’S ON — and it is BIG. Give line when it runs!' : 'It’s on! Hold to reel, keep tension in the green.', 3.4);
}

export function endCast(game) {
  game.cast = null;
  if (advanceClock(game, 6)) { game.mode = 'dayend'; return; }
  beginAim(game);
}

function landFish(game) {
  const c = game.cast;
  recordCatch(game, c.fish);
  game.mode = 'landed';
  game.shake = 0.5;
  splash(DOCK_X + 60, WATER_Y + 6, 2.0);
  emit(game, 'land', c.fish);
  advanceClock(game, 14);
}

function loseFish(game, why) {
  const c = game.cast;
  splash(c.fishX || c.bobber.x, WATER_Y + 4, 1.4);
  if (why === 'snap') { say(game, 'The line snapped! Ease off when it runs — or buy stronger line.', 4); emit(game, 'snap'); }
  else { say(game, 'Slack line — it shook the hook and is gone.', 4); emit(game, 'escape'); }
  game.shake = 0.4;
  endCast(game);
}

// input: { held } — mouse button or Space currently down.
export function updateFishing(game, dt, input) {
  const c = game.cast;
  if (!c) return;
  const stats = gearStats(game);

  if (c.phase === 'charge') {
    c.power += c.powerDir * dt * 1.15;
    if (c.power >= 1) { c.power = 1; c.powerDir = -1; }
    if (c.power <= 0) { c.power = 0; c.powerDir = 1; }
    return;
  }

  if (c.phase === 'flying') {
    const b = c.bobber;
    b.vy += 780 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y >= WATER_Y + 4 && b.vy > 0) landBobber(game);
    return;
  }

  if (c.phase === 'waiting' || c.phase === 'bite') {
    c.waitT += dt;
    advanceClock(game, dt * 1.1);
    if (c.phase === 'waiting') {
      if (c.nibblesLeft > 0 && c.waitT >= c.nibbleAt) {
        c.nibblesLeft -= 1;
        c.dipped = 0.32;
        ripple(c.bobber.x, WATER_Y + 6, 30);
        emit(game, 'nibble');
        c.nibbleAt = c.waitT + 0.8 + game.rng() * 1.6;
        if (c.nibbleAt > c.biteAt - 0.5) c.nibbleAt = c.biteAt + 99;
      }
      if (c.waitT >= c.biteAt) {
        c.phase = 'bite';
        c.biteWindow = 0.95;
        c.dipped = 1;
        splash(c.bobber.x, WATER_Y + 4, 0.9);
        emit(game, 'bite');
        say(game, 'NOW! Strike — Space or click!', 1.4);
      }
    } else {
      c.biteWindow -= dt;
      if (c.biteWindow <= 0) {
        say(game, 'Too slow — it took the bait and left.', 3);
        emit(game, 'escape');
        endCast(game);
        return;
      }
    }
    if (c.dipped > 0) c.dipped = Math.max(0, c.dipped - dt * 2.2);
    return;
  }

  if (c.phase !== 'fight') return;

  // --- the fight ---
  advanceClock(game, dt * 0.8);
  c.stateT -= dt;
  const tired = 1 - Math.min(1, c.stamina / c.maxStamina);
  if (c.stateT <= 0) {
    const roll = game.rng();
    const runChance = c.species.runs * (1 - tired * 0.65);
    if (roll < runChance) { c.fishState = 'run'; c.stateT = 0.9 + game.rng() * 1.3; }
    else if (roll < runChance + 0.22 && c.dist < 12) {
      c.fishState = 'jump'; c.stateT = 0.85; c.jumpT = 0;
      splash(c.fishX, WATER_Y + 4, 1.5);
      emit(game, 'splash', 1.3);
    } else if (roll < runChance + 0.55) { c.fishState = 'rest'; c.stateT = 0.8 + game.rng() * 1.1; }
    else { c.fishState = 'cruise'; c.stateT = 0.9 + game.rng() * 1.2; }
  }
  if (c.fishState === 'jump') c.jumpT = Math.min(1, (c.jumpT || 0) + dt / 0.85);

  const reeling = input.held;
  const pull = c.strength * (c.fishState === 'run' ? 1.55 : c.fishState === 'jump' ? 1.15 : c.fishState === 'rest' ? 0.35 : 0.8);
  const control = stats.rod.control;

  if (reeling) {
    const gain = (c.fishState === 'rest' ? 2.6 : c.fishState === 'run' ? 0.25 : 1.5) * control;
    c.dist -= gain * dt;
    c.tension += (0.34 * pull + 0.16) * dt / control;
    c.reelClickT -= dt;
    if (c.reelClickT <= 0) { c.reelClickT = 0.09; emit(game, 'reel'); }
    if (c.tension > 0.32 && c.tension < 0.82) c.stamina -= dt * (0.16 + pull * 0.1);
  } else {
    // Giving line: tension eases, but a running fish still drags against the reel.
    c.tension -= dt * 0.34 * control;
    if (c.fishState === 'run') { c.dist += pull * 1.7 * dt; c.tension += pull * 0.13 * dt; }
    else if (c.fishState === 'cruise') c.dist += pull * 0.3 * dt;
  }
  c.tension = Math.max(0, Math.min(1.25, c.tension));
  c.dist = Math.max(0, Math.min(26, c.dist));

  if (c.tension > 0.86) {
    c.creakT -= dt;
    if (c.creakT <= 0) { c.creakT = 0.22; emit(game, 'creak'); }
    game.shake = Math.max(game.shake, 0.25);
  }
  const strainLimit = 0.98 * stats.line.strain;
  if (c.tension > strainLimit) { c.overT += dt; if (c.overT > 0.55) return loseFish(game, 'snap'); }
  else c.overT = Math.max(0, c.overT - dt * 2);

  if (c.tension < 0.08 && c.fishState !== 'rest') {
    c.slackT += dt;
    if (c.slackT > 1.6) return loseFish(game, 'slack');
  } else c.slackT = Math.max(0, c.slackT - dt * 2);

  // Fish position on screen follows the line out; it thrashes near the surface.
  const targetX = DOCK_X + 70 + c.dist * 46;
  c.fishX += (targetX - c.fishX) * Math.min(1, dt * 3.2);
  const depth = c.fishState === 'jump' ? -Math.sin(c.jumpT * Math.PI) * 120
    : 34 + Math.sin(game.time * 2.1) * 16 + (c.fishState === 'run' ? 26 : 0);
  c.fishY += ((WATER_Y + depth) - c.fishY) * Math.min(1, dt * 5);
  c.splashT -= dt;
  if (c.fishY < WATER_Y + 26 && c.splashT <= 0) {
    c.splashT = 0.28;
    splash(c.fishX, WATER_Y + 4, 0.7 + c.strength * 0.6);
    if (c.fishState === 'run') emit(game, 'splash', 0.7);
  }

  if (c.dist <= 1.6) landFish(game);
}
