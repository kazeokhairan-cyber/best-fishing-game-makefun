// Dawnwater Ledger interface: HUD, spot cards, power and tension meters, the landed
// catch card, and the ledger panel where the day's catch is counted, sold and spent
// on better tackle. Panels sit at the edges so the water stays the picture.

import { GEAR, RARITY_COLORS, SPOTS, speciesById, spotById } from './species.js';
import {
  H, W, clockText, creelWorth, dayPhase, dayWorth, gearStats, hourBand, todayCount,
} from './world.js';
import { sweetPower } from './fishing.js';
import { drawFish, roundRect, text } from './render.js';
import { isMuted } from './audio.js';

const INK = '#fff7e6';
const PAPER = 'rgba(16,38,52,0.88)';
const PAPER_EDGE = 'rgba(255,209,102,0.55)';
const GOLD = '#ffd166';

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = PAPER_EDGE; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, r); ctx.stroke();
}

function button(game, ctx, x, y, w, h, label, action, data, { fill = '#a8542f', size = 21, disabled = false } = {}) {
  const hover = !disabled && game.mouse.x >= x && game.mouse.x <= x + w && game.mouse.y >= y && game.mouse.y <= y + h;
  ctx.fillStyle = disabled ? 'rgba(90,100,108,0.75)' : hover ? '#c96a3a' : fill;
  roundRect(ctx, x, y, w, h, 11); ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,180,0.65)'; ctx.lineWidth = 1.8;
  roundRect(ctx, x, y, w, h, 11); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, { size, align: 'center', color: disabled ? '#c9d2d8' : INK });
  if (!disabled) game.buttons.push({ x, y, w, h, action, data });
}

export function drawHud(game, ctx) {
  ctx.fillStyle = 'rgba(8,26,38,0.72)';
  ctx.fillRect(0, 0, W, 60);
  ctx.fillStyle = 'rgba(255,209,102,0.5)';
  ctx.fillRect(0, 60, W, 2);
  text(ctx, 'DAWNWATER LEDGER', 22, 31, { size: 24, color: GOLD });
  const band = hourBand(game.clock);
  text(ctx, `Day ${game.day} · ${clockText(game.clock)} ${band}`, 330, 31, { size: 23 });
  // Sun-arc showing the day's progress.
  const arcX = 566, arcY = 44;
  ctx.strokeStyle = 'rgba(255,230,180,0.45)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(arcX, arcY, 30, Math.PI, Math.PI * 2); ctx.stroke();
  const a = Math.PI + dayPhase(game) * Math.PI;
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(arcX + Math.cos(a) * 30, arcY + Math.sin(a) * 30, 6, 0, Math.PI * 2); ctx.fill();
  text(ctx, spotById(game.spot).name, 622, 31, { size: 23, color: '#a7e8c0' });
  text(ctx, `● ${game.coins} coins`, 848, 31, { size: 24, color: GOLD });
  text(ctx, `Creel ${game.creel.length} · ${creelWorth(game)}c`, 986, 31, { size: 22 });
  button(game, ctx, 1146, 10, 118, 40, 'Ledger [L]', 'ledger', null, { size: 19 });
}

export function drawMessage(game, ctx) {
  if (!game.message || game.time > game.messageUntil) return;
  ctx.font = 'bold 25px Georgia, serif';
  const w = Math.min(920, ctx.measureText(game.message).width + 56);
  const y = game.mode === 'fight' ? H - 104 : 74; // clear of the tension meter
  panel(ctx, (W - w) / 2, y, w, 48, 24);
  text(ctx, game.message, W / 2, y + 25, { size: 25, align: 'center' });
}

export function drawHint(game, ctx) {
  const hints = {
    title: 'Click or press Enter to start · 1/2/3 choose a spot · L ledger & tackle shop',
    aim: 'Mouse or ←/→ aim the ring · HOLD Space/click to charge, release to cast · 1/2/3 spots · L ledger',
    flying: 'Away it goes…',
    waiting: 'Watch the bobber — nibbles are liars. Strike only when it plunges!',
    bite: 'STRIKE! Space or click, now!',
    fight: 'HOLD Space/click to reel · RELEASE when it runs · keep tension in the green',
    landed: 'Enter / click Keep fishing · L opens the ledger',
    dayend: 'Last light. Sell the creel, then sleep.',
  };
  const label = game.overlay ? 'Esc / L closes the ledger · click Sell or Buy' : hints[game.mode] || '';
  ctx.fillStyle = 'rgba(8,26,38,0.66)';
  ctx.fillRect(0, H - 42, W, 42);
  text(ctx, label, W / 2, H - 20, { size: 20, align: 'center', color: '#f3e2bb' });
}

export function drawSpotCards(game, ctx) {
  const y = H - 148;
  SPOTS.forEach((spot, i) => {
    const x = 372 + i * 292;
    const active = game.spot === spot.id;
    ctx.fillStyle = active ? 'rgba(38,74,66,0.94)' : 'rgba(16,38,52,0.82)';
    roundRect(ctx, x, y, 276, 94, 14); ctx.fill();
    ctx.strokeStyle = active ? GOLD : 'rgba(255,230,180,0.35)';
    ctx.lineWidth = active ? 3 : 1.8;
    roundRect(ctx, x, y, 276, 94, 14); ctx.stroke();
    ctx.fillStyle = spot.tint;
    ctx.beginPath(); ctx.arc(x + 26, y + 28, 11, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${spot.key} · ${spot.name}`, x + 46, y + 28, { size: 23, color: active ? GOLD : INK });
    text(ctx, `depth ${spot.depth}`, x + 18, y + 56, { size: 17, color: '#bcd6de', weight: 'normal' });
    text(ctx, spot.blurb, x + 18, y + 78, { size: 15.5, color: '#e8ddc2', weight: 'normal' });
    game.buttons.push({ x, y, w: 276, h: 94, action: 'spot', data: spot.id });
  });
}

export function drawPowerMeter(game, ctx) {
  const c = game.cast;
  if (!c || (c.phase !== 'charge' && c.phase !== 'aim')) return;
  const x = 96, y = 128, w = 430, h = 30;
  panel(ctx, x - 16, y - 40, w + 32, 104, 14);
  text(ctx, c.phase === 'charge' ? 'CAST POWER — release in the gold!' : 'Hold Space / click to charge the cast', x, y - 18, { size: 20, color: GOLD });
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y, w, h, 9); ctx.fill();
  const sweet = sweetPower(game);
  ctx.fillStyle = 'rgba(255,209,102,0.75)';
  ctx.fillRect(x + (sweet - 0.06) * w, y, w * 0.12, h);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#6fd3a7'); grad.addColorStop(0.7, '#ffd166'); grad.addColorStop(1, '#ff7a59');
  ctx.fillStyle = grad;
  if (c.power > 0) { roundRect(ctx, x, y, w * c.power, h, 9); ctx.fill(); }
  text(ctx, 'gold = lands on the ring', x, y + h + 18, { size: 16, color: '#bcd6de', weight: 'normal' });
}

export function drawTensionMeter(game, ctx) {
  const c = game.cast;
  if (!c || c.phase !== 'fight') return;
  const x = 380, y = 124, w = 560, h = 34;
  panel(ctx, x - 18, y - 42, w + 36, 132, 16);
  text(ctx, 'LINE TENSION', x, y - 20, { size: 21, color: GOLD });
  text(ctx, `${c.dist.toFixed(1)} m out`, x + w, y - 20, { size: 21, align: 'right', color: '#a7e8c0' });
  // Zones: slack (blue), green (safe), strain (red). Needle = tension.
  const zones = [[0, 0.32, '#4d7fa8'], [0.32, 0.82, '#3fae6a'], [0.82, 1.15, '#d94f3d']];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(x + (a / 1.15) * w, y, ((b - a) / 1.15) * w, h);
  }
  ctx.strokeStyle = 'rgba(255,240,210,0.7)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 8); ctx.stroke();
  const nx = x + Math.min(1, c.tension / 1.15) * w;
  ctx.fillStyle = '#fff7e6';
  ctx.beginPath();
  ctx.moveTo(nx - 9, y - 8); ctx.lineTo(nx + 9, y - 8); ctx.lineTo(nx, y + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2.5, y, 5, h);
  text(ctx, 'SLACK', x + 66, y + h + 17, { size: 16, align: 'center', color: '#9fc6e8' });
  text(ctx, 'KEEP IT HERE', x + w * 0.5, y + h + 17, { size: 17, align: 'center', color: '#a7e8c0' });
  text(ctx, 'SNAP!', x + w - 52, y + h + 17, { size: 16, align: 'center', color: '#ff9a86' });
  // Fish stamina.
  const stam = Math.max(0, Math.min(1, c.stamina / c.maxStamina));
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y + h + 30, w, 12, 6); ctx.fill();
  ctx.fillStyle = '#f2c94c';
  if (stam > 0) { roundRect(ctx, x, y + h + 30, w * stam, 12, 6); ctx.fill(); }
  text(ctx, 'fish stamina', x + w + 2, y + h + 37, { size: 15, color: '#f3e2bb', weight: 'normal' });
}

export function drawTitle(game, ctx) {
  ctx.fillStyle = 'rgba(8,26,38,0.34)';
  ctx.fillRect(0, 60, W, H - 102);
  text(ctx, 'DAWNWATER', W / 2, 150, { size: 92, align: 'center', color: '#fff3cf' });
  text(ctx, 'L E D G E R', W / 2, 228, { size: 64, align: 'center', color: GOLD });
  text(ctx, 'One lake, three spots, and a book that remembers every fish.', W / 2, 282, { size: 26, align: 'center', color: INK, weight: 'normal' });
  const lines = [
    'Aim the gold ring, charge the cast, and land on it for a perfect cast.',
    'Nibbles lie — strike only when the bobber plunges.',
    'Reel in the green, give line on the run. Sell the creel, buy better tackle,',
    'and chase Old Lantern in the deep channel at dusk.',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 330 + i * 32, { size: 22, align: 'center', color: '#e8f2f2', weight: 'normal' }));
  button(game, ctx, W / 2 - 170, 472, 340, 62, 'Start fishing  ▶', 'start', null, { size: 28 });
  drawSpotCards(game, ctx);
}

export function drawLandedCard(game, ctx) {
  const fish = game.lastCatch;
  if (!fish) return;
  const sp = speciesById(fish.speciesId);
  const x = 742, y = 118, w = 478, h = 512;
  panel(ctx, x, y, w, h, 20);
  // The fish, presented big with a soft pool of light.
  const glow = ctx.createRadialGradient(x + w / 2, y + 178, 10, x + w / 2, y + 178, 210);
  glow.addColorStop(0, 'rgba(255,220,150,0.4)'); glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = glow; ctx.fillRect(x + 10, y + 56, w - 20, 240);
  drawFish(ctx, sp, x + w / 2, y + 188, Math.min(332, 150 + fish.cm * 2.6), { wiggle: game.time * 7 });
  text(ctx, `CATCH #${game.log.length} — LOGGED`, x + w / 2, y + 40, { size: 24, align: 'center', color: GOLD });
  text(ctx, sp.name, x + w / 2, y + 292, { size: 42, align: 'center' });
  text(ctx, sp.rarity.toUpperCase(), x + w / 2, y + 330, { size: 21, align: 'center', color: RARITY_COLORS[sp.rarity] });
  text(ctx, `${fish.kg.toFixed(2)} kg · ${fish.cm} cm · worth ${fish.coins} coins`, x + w / 2, y + 368, { size: 26, align: 'center', color: GOLD });
  text(ctx, `Today: ${todayCount(game)} fish · day worth ${dayWorth(game)} coins`, x + w / 2, y + 404, { size: 21, align: 'center', color: '#a7e8c0' });
  text(ctx, sp.note, x + w / 2, y + 436, { size: 17, align: 'center', color: '#d8e4e2', weight: 'normal' });
  button(game, ctx, x + 36, y + h - 66, 196, 50, 'Keep fishing', 'keep', null, { size: 21 });
  button(game, ctx, x + w - 232, y + h - 66, 196, 50, 'Ledger [L]', 'ledger', null, { size: 21, fill: '#2e6f7e' });
}

function drawLedger(game, ctx) {
  ctx.fillStyle = 'rgba(6,20,30,0.55)';
  ctx.fillRect(0, 60, W, H - 102);
  const x = 196, y = 84, w = 888, h = 632;
  panel(ctx, x, y, w, h, 20);
  text(ctx, 'THE LEDGER', x + 36, y + 42, { size: 36, color: GOLD });
  text(ctx, `Day ${game.day} · ${clockText(game.clock)}`, x + w - 150, y + 42, { size: 22, align: 'right', color: '#bcd6de' });
  button(game, ctx, x + w - 118, y + 20, 88, 44, 'Close ✕', 'close', null, { size: 19, fill: '#5d6a72' });

  // Left: today's catch, counted.
  const lx = x + 36;
  text(ctx, `Today’s catch — ${todayCount(game)} fish`, lx, y + 92, { size: 24, color: '#a7e8c0' });
  const todays = game.log.filter(c => c.day === game.day).slice(-9);
  if (!todays.length) text(ctx, 'Nothing yet. The lake is waiting.', lx, y + 132, { size: 20, color: '#bcd6de', weight: 'normal' });
  todays.forEach((fish, i) => {
    const sp = speciesById(fish.speciesId);
    const ry = y + 130 + i * 40;
    drawFish(ctx, sp, lx + 34, ry, 62, { wiggle: i * 2 });
    text(ctx, sp.name, lx + 78, ry - 8, { size: 20 });
    text(ctx, `${fish.kg.toFixed(2)} kg · ${fish.when} · ${spotById(fish.spot).name}`, lx + 78, ry + 13, { size: 15.5, color: '#bcd6de', weight: 'normal' });
    text(ctx, `${fish.coins}c`, lx + 352, ry, { size: 21, align: 'right', color: GOLD });
  });
  const ly = y + h - 150;
  ctx.strokeStyle = 'rgba(255,209,102,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(lx, ly - 22); ctx.lineTo(lx + 368, ly - 22); ctx.stroke();
  text(ctx, `In creel: ${game.creel.length} fish · ${creelWorth(game)} coins`, lx, ly + 4, { size: 21 });
  text(ctx, `Sold today: ${game.soldToday}c · Day worth: ${dayWorth(game)}c`, lx, ly + 34, { size: 21, color: '#a7e8c0' });
  text(ctx, `All-time: ${game.log.length} fish · best ${game.bestKg.toFixed(2)} kg`, lx, ly + 64, { size: 18, color: '#bcd6de', weight: 'normal' });
  button(game, ctx, lx, ly + 86, 368, 50, game.creel.length ? `Sell creel for ${creelWorth(game)} coins` : 'Creel is empty', 'sell', null,
    { size: 22, disabled: !game.creel.length });

  // Right: tackle shop.
  const rx = x + 452;
  text(ctx, 'TACKLE SHOP', rx, y + 92, { size: 24, color: '#a7e8c0' });
  text(ctx, `● ${game.coins} coins`, rx + 400, y + 92, { size: 23, align: 'right', color: GOLD });
  const stats = gearStats(game);
  const rows = [
    ['rod', 'Rod', `${stats.rod.name} — cast ×${stats.rod.cast.toFixed(2)}`],
    ['line', 'Line', `${stats.line.name} — strain ×${stats.line.strain.toFixed(2)}`],
    ['lure', 'Lure', `${stats.lure.name} — bite ×${stats.lure.bite.toFixed(2)}`],
  ];
  rows.forEach(([kind, label, current], i) => {
    const ry = y + 126 + i * 128;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, rx, ry, 400, 114, 13); ctx.fill();
    text(ctx, label, rx + 18, ry + 26, { size: 22, color: GOLD });
    text(ctx, current, rx + 18, ry + 54, { size: 17.5, color: '#e8ddc2', weight: 'normal' });
    const next = GEAR[kind][game.gear[kind] + 1];
    if (next) {
      text(ctx, `Next: ${next.name} — ${next.blurb}`, rx + 18, ry + 82, { size: 15.5, color: '#bcd6de', weight: 'normal' });
      button(game, ctx, rx + 252, ry + 12, 132, 44, `Buy ${next.price}c`, 'buy', kind,
        { size: 19, disabled: game.coins < next.price });
    } else {
      text(ctx, 'Best in the shop. The lake salutes you.', rx + 18, ry + 82, { size: 16, color: '#a7e8c0', weight: 'normal' });
    }
  });
  text(ctx, 'Better rods cast farther, stronger line holds the run,', rx, y + h - 64, { size: 17, color: '#bcd6de', weight: 'normal' });
  text(ctx, 'brighter lures call rarer fish. Dawn & dusk bite best.', rx, y + h - 38, { size: 17, color: '#bcd6de', weight: 'normal' });
}

export function drawDayEnd(game, ctx) {
  const x = 390, y = 150, w = 500, h = 440;
  panel(ctx, x, y, w, h, 20);
  text(ctx, 'LAST LIGHT', x + w / 2, y + 56, { size: 46, align: 'center', color: GOLD });
  text(ctx, `Day ${game.day} on Dawnwater`, x + w / 2, y + 104, { size: 24, align: 'center', color: '#bcd6de' });
  const rows = [
    ['Fish caught today', `${todayCount(game)}`],
    ['Sold', `${game.soldToday} coins`],
    ['Still in creel', `${game.creel.length} fish · ${creelWorth(game)} coins`],
    ['Day worth', `${dayWorth(game)} coins`],
    ['Best fish ever', `${game.bestKg.toFixed(2)} kg`],
    ['Coins in purse', `${game.coins}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, x + 52, y + 162 + i * 42, { size: 22, color: '#e8ddc2', weight: 'normal' });
    text(ctx, v, x + w - 52, y + 162 + i * 42, { size: 22, align: 'right', color: GOLD });
  });
  if (game.creel.length) button(game, ctx, x + 52, y + h - 128, w - 104, 50, `Sell creel for ${creelWorth(game)} coins`, 'sell', null, { size: 22 });
  button(game, ctx, x + 52, y + h - 66, w - 104, 52, `Sleep — start day ${game.day + 1}`, 'nextday', null, { size: 23 });
}

export function drawPanels(game, ctx) {
  game.buttons = [];
  drawHud(game, ctx);
  if (game.overlay === 'ledger') { drawLedger(game, ctx); drawMessage(game, ctx); drawHint(game, ctx); return; }
  if (game.mode === 'title') drawTitle(game, ctx);
  else if (game.mode === 'aim') { drawSpotCards(game, ctx); drawPowerMeter(game, ctx); }
  else if (game.mode === 'flying' || game.mode === 'waiting' || game.mode === 'bite') { /* water speaks */ }
  else if (game.mode === 'fight') drawTensionMeter(game, ctx);
  else if (game.mode === 'landed') drawLandedCard(game, ctx);
  else if (game.mode === 'dayend') drawDayEnd(game, ctx);
  drawMessage(game, ctx);
  drawHint(game, ctx);
  if (isMuted()) text(ctx, 'muted [M]', W - 24, 84, { size: 17, align: 'right', color: '#bcd6de' });
}
