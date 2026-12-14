// Dawnwater Ledger interface: HUD, spot cards, power and tension meters, the landed
// catch card, and the ledger panel where the day's catch is counted, sold and spent
// on better tackle. Panels sit at the edges so the water stays the picture.

import { GEAR, RARITY_COLORS, SPECIES, SPOTS, speciesById, spotById } from './species.js';
import { collectionProgress, dailyQuests, isNewSpecies, questProgress, questState, rarityStars } from './quests.js';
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

function hudPill(ctx, x, y, label, { color = INK, fill = 'rgba(8,26,38,0.82)' } = {}) {
  ctx.font = 'bold 23px Georgia, serif';
  const w = ctx.measureText(label).width + 34;
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, 42, 21); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 42, 21); ctx.stroke();
  text(ctx, label, x + w / 2, y + 22, { size: 23, align: 'center', color });
  return w;
}

export function drawHud(game, ctx) {
  ctx.fillStyle = 'rgba(8,26,38,0.78)';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = 'rgba(255,209,102,0.65)';
  ctx.fillRect(0, 64, W, 2.5);
  text(ctx, 'DAWNWATER LEDGER', 20, 33, { size: 26, color: GOLD });
  const band = hourBand(game.clock);
  let px = 322;
  px += hudPill(ctx, px, 11, `Day ${game.day} · ${clockText(game.clock)} ${band}`) + 10;
  px += hudPill(ctx, px, 11, `● ${game.coins} coins`, { color: GOLD }) + 10;
  hudPill(ctx, px, 11, `🐟 Creel ${game.creel.length} · ${creelWorth(game)}c`, { color: '#a7e8c0' });
  button(game, ctx, 1136, 10, 128, 44, 'Ledger [L]', 'ledger', null, { size: 20 });
  drawSpotPills(game, ctx);
  drawQuestTicker(game, ctx);
  drawGearChip(game, ctx);
}

// The tackle in hand, always readable: gear that changes the cast, named on screen.
function drawGearChip(game, ctx) {
  if (game.mode === 'title' || game.mode === 'aim' || game.overlay) return;
  const stats = gearStats(game);
  const label = `🎣 ${stats.rod.name} · ${stats.lure.name}`;
  ctx.font = 'bold 16.5px Georgia, serif';
  const w = ctx.measureText(label).width + 30;
  ctx.fillStyle = 'rgba(8,26,38,0.72)';
  roundRect(ctx, 16, 122, w, 34, 17); ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,180,0.4)'; ctx.lineWidth = 1.6;
  roundRect(ctx, 16, 122, w, 34, 17); ctx.stroke();
  text(ctx, label, 16 + w / 2, 140, { size: 16.5, align: 'center', color: '#e8ddc2' });
}

// The three spots, always visible top-right: where you are, and where else the
// lake can be fished (keys 1/2/3). Depth on each pill sells the choice.
function drawSpotPills(game, ctx) {
  if (game.mode === 'title' || game.overlay) return;
  let x = W - 20;
  for (let i = SPOTS.length - 1; i >= 0; i--) {
    const spot = SPOTS[i];
    const label = `${spot.key} ${spot.name} ${spot.depth}`;
    ctx.font = 'bold 17px Georgia, serif';
    const w = ctx.measureText(label).width + 46;
    x -= w;
    const active = game.spot === spot.id;
    ctx.fillStyle = active ? 'rgba(38,110,80,0.95)' : 'rgba(8,26,38,0.78)';
    roundRect(ctx, x, 76, w, 36, 18); ctx.fill();
    ctx.strokeStyle = active ? GOLD : 'rgba(255,230,180,0.4)';
    ctx.lineWidth = active ? 2.6 : 1.6;
    roundRect(ctx, x, 76, w, 36, 18); ctx.stroke();
    ctx.fillStyle = spot.tint;
    ctx.beginPath(); ctx.arc(x + 17, 94, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, label, x + 30, 95, { size: 17, color: active ? GOLD : INK });
    if (game.mode === 'aim') game.buttons.push({ x, y: 76, w, h: 36, action: 'spot', data: spot.id });
    x -= 8;
  }
}

// Today's nearest quest, top-left under the HUD: a reason to cast one more time.
function drawQuestTicker(game, ctx) {
  if (game.mode === 'title' || game.overlay) return;
  const quests = dailyQuests(game);
  const quest = quests.find(q => questState(game, q) === 'ready') || quests.find(q => questState(game, q) === 'open');
  if (!quest) return;
  const done = questState(game, quest) === 'ready';
  const label = done
    ? `★ QUEST DONE — claim +${quest.reward}c in ledger [L]`
    : `★ Quest: ${quest.label} (${Math.min(questProgress(game, quest), quest.goal)}/${quest.goal}) +${quest.reward}c`;
  ctx.font = 'bold 18px Georgia, serif';
  const w = ctx.measureText(label).width + 32;
  ctx.fillStyle = done ? 'rgba(122,84,16,0.94)' : 'rgba(8,26,38,0.78)';
  roundRect(ctx, 16, 76, w, 38, 19); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
  roundRect(ctx, 16, 76, w, 38, 19); ctx.stroke();
  text(ctx, label, 16 + w / 2, 96, { size: 18, align: 'center', color: done ? '#fff3cf' : GOLD });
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
  const x = 404, y = 156, w = 492, h = 34;
  panel(ctx, x - 18, y - 46, w + 36, 172, 16);
  const stateLabel = { run: '▶ IT RUNS', jump: '↑ IT JUMPS!', rest: '● it rests', cruise: '● it cruises' }[c.fishState] || '';
  const fishLabel = c.species ? `${c.species.name} · ${c.fish.kg.toFixed(2)} kg` : 'LINE TENSION';
  text(ctx, fishLabel, x, y - 22, { size: 23, color: GOLD });
  text(ctx, stateLabel, x + w * 0.62, y - 22, { size: 19, align: 'center', color: c.fishState === 'run' ? '#ffb37a' : '#a7e8c0' });
  text(ctx, `${c.dist.toFixed(1)} m out`, x + w, y - 22, { size: 23, align: 'right', color: '#a7e8c0' });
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
  text(ctx, 'SLACK', x + 66, y + h + 18, { size: 17, align: 'center', color: '#9fc6e8' });
  text(ctx, 'KEEP IT IN THE GREEN', x + w * 0.5, y + h + 18, { size: 18, align: 'center', color: '#a7e8c0' });
  text(ctx, 'SNAP!', x + w - 52, y + h + 18, { size: 17, align: 'center', color: '#ff9a86' });
  // Fish stamina, labelled inside the panel where it belongs.
  const stam = Math.max(0, Math.min(1, c.stamina / c.maxStamina));
  text(ctx, 'fish stamina', x, y + h + 46, { size: 16, color: '#f3e2bb', weight: 'normal' });
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x + 118, y + h + 39, w - 118, 14, 7); ctx.fill();
  ctx.fillStyle = '#f2c94c';
  if (stam > 0) { roundRect(ctx, x + 118, y + h + 39, (w - 118) * stam, 14, 7); ctx.fill(); }
  // Distance to the dock: reel the fish marker home to the net.
  const dy = y + h + 78;
  text(ctx, '⚓ dock', x, dy, { size: 16, color: '#bcd6de', weight: 'normal' });
  ctx.strokeStyle = 'rgba(160,210,230,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 74, dy); ctx.lineTo(x + w - 8, dy); ctx.stroke();
  const fx = x + 74 + Math.min(1, c.dist / 15) * (w - 82);
  if (c.species) drawFish(ctx, c.species, fx, dy, 40, { flip: true, wiggle: game.time * 9 });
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

// The species collection as a row of fish: landed species in colour, the rest as
// dark silhouettes still waiting in the lake. Progress you can see at a glance.
export function drawCollectionGrid(game, ctx, x, y, w) {
  const { caught, count, total } = collectionProgress(game);
  text(ctx, `Species collection ${count}/${total}`, x, y + 2, { size: 18, color: '#bcd6de' });
  const cell = w / SPECIES.length;
  SPECIES.forEach((sp, i) => {
    const cx = x + cell * i + cell / 2;
    ctx.fillStyle = caught.has(sp.id) ? 'rgba(255,209,102,0.16)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, x + cell * i + 2, y + 14, cell - 4, 40, 8); ctx.fill();
    if (caught.has(sp.id)) {
      ctx.save();
      roundRect(ctx, x + cell * i + 2, y + 14, cell - 4, 40, 8); ctx.clip();
      drawFish(ctx, sp, cx, y + 34, 34, { wiggle: i * 1.7 });
      ctx.restore();
    }
    else {
      ctx.fillStyle = 'rgba(10,30,44,0.85)';
      ctx.beginPath(); ctx.ellipse(cx, y + 34, 17, 6.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 15, y + 34); ctx.lineTo(cx - 25, y + 27); ctx.lineTo(cx - 25, y + 41); ctx.closePath(); ctx.fill();
      text(ctx, '?', cx, y + 35, { size: 17, align: 'center', color: '#7d97a8' });
    }
  });
}

export function drawLandedCard(game, ctx) {
  const fish = game.lastCatch;
  if (!fish) return;
  const sp = speciesById(fish.speciesId);
  const x = 742, y = 104, w = 478, h = 568;
  panel(ctx, x, y, w, h, 20);
  if (isNewSpecies(game, fish.speciesId)) {
    ctx.fillStyle = '#e83a26';
    roundRect(ctx, x + w - 196, y + 18, 178, 40, 20); ctx.fill();
    ctx.strokeStyle = '#fff7e6'; ctx.lineWidth = 2.4;
    roundRect(ctx, x + w - 196, y + 18, 178, 40, 20); ctx.stroke();
    text(ctx, '★ NEW SPECIES!', x + w - 107, y + 39, { size: 19, align: 'center', color: '#ffffff' });
  }
  text(ctx, `CATCH #${game.log.length} — LOGGED`, x + 30, y + 40, { size: 21, color: GOLD });
  // The fish, presented big: sunburst rays and sparkles behind it, clear of the title.
  ctx.save();
  roundRect(ctx, x + 12, y + 64, w - 24, 212, 14); ctx.clip();
  const burst = ctx.createRadialGradient(x + w / 2, y + 176, 8, x + w / 2, y + 176, 230);
  burst.addColorStop(0, 'rgba(255,224,160,0.5)'); burst.addColorStop(1, 'rgba(255,224,160,0.04)');
  ctx.fillStyle = burst; ctx.fillRect(x + 12, y + 64, w - 24, 212);
  ctx.fillStyle = 'rgba(255,220,150,0.13)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + game.time * 0.12;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 176);
    ctx.lineTo(x + w / 2 + Math.cos(a) * 250, y + 176 + Math.sin(a) * 250);
    ctx.lineTo(x + w / 2 + Math.cos(a + 0.16) * 250, y + 176 + Math.sin(a + 0.16) * 250);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,240,200,0.9)';
  for (let i = 0; i < 18; i++) {
    const sx = x + 36 + ((i * 83) % (w - 72));
    const sy = y + 84 + ((i * 47) % 176);
    const r = 2 + (i % 3) * 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy - r * 2.2); ctx.lineTo(sx + r * 0.7, sy - r * 0.7);
    ctx.lineTo(sx + r * 2.2, sy); ctx.lineTo(sx + r * 0.7, sy + r * 0.7);
    ctx.lineTo(sx, sy + r * 2.2); ctx.lineTo(sx - r * 0.7, sy + r * 0.7);
    ctx.lineTo(sx - r * 2.2, sy); ctx.lineTo(sx - r * 0.7, sy - r * 0.7);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  drawFish(ctx, sp, x + w / 2, y + 172, Math.min(272, 140 + fish.cm * 2.4), { wiggle: game.time * 7 });
  text(ctx, sp.name, x + w / 2, y + 292, { size: 44, align: 'center' });
  text(ctx, `${rarityStars(sp.rarity)} ${sp.rarity.toUpperCase()}`, x + w / 2, y + 330, { size: 23, align: 'center', color: RARITY_COLORS[sp.rarity] });
  text(ctx, `${fish.kg.toFixed(2)} kg · ${fish.cm} cm · worth ${fish.coins} coins`, x + w / 2, y + 366, { size: 27, align: 'center', color: GOLD });
  text(ctx, `Today: ${todayCount(game)} fish · day worth ${dayWorth(game)} coins`, x + w / 2, y + 400, { size: 22, align: 'center', color: '#a7e8c0' });
  drawCollectionGrid(game, ctx, x + 36, y + 424, w - 72);
  text(ctx, sp.note, x + w / 2, y + 492, { size: 16.5, align: 'center', color: '#d8e4e2', weight: 'normal' });
  button(game, ctx, x + 36, y + h - 60, 196, 48, 'Keep fishing', 'keep', null, { size: 21 });
  button(game, ctx, x + w - 232, y + h - 60, 196, 48, 'Ledger [L]', 'ledger', null, { size: 21, fill: '#2e6f7e' });
}

function drawLedger(game, ctx) {
  ctx.fillStyle = 'rgba(6,20,30,0.55)';
  ctx.fillRect(0, 60, W, H - 102);
  const x = 140, y = 76, w = 1000, h = 650;
  panel(ctx, x, y, w, h, 20);
  text(ctx, 'THE LEDGER', x + 36, y + 42, { size: 38, color: GOLD });
  text(ctx, `Day ${game.day} · ${clockText(game.clock)}`, x + w - 150, y + 42, { size: 22, align: 'right', color: '#bcd6de' });
  button(game, ctx, x + w - 118, y + 20, 88, 44, 'Close ✕', 'close', null, { size: 19, fill: '#5d6a72' });

  // Left: today's catch, counted.
  const lx = x + 36;
  text(ctx, `Today’s catch — ${todayCount(game)} fish`, lx, y + 92, { size: 26, color: '#a7e8c0' });
  const todays = game.log.filter(c => c.day === game.day).slice(-6);
  if (!todays.length) text(ctx, 'Nothing yet. The lake is waiting.', lx, y + 140, { size: 21, color: '#bcd6de', weight: 'normal' });
  todays.forEach((fish, i) => {
    const sp = speciesById(fish.speciesId);
    const ry = y + 132 + i * 47;
    drawFish(ctx, sp, lx + 44, ry, 82, { wiggle: i * 2 });
    text(ctx, `${rarityStars(sp.rarity)} ${sp.name}`, lx + 100, ry - 10, { size: 21.5 });
    text(ctx, `${fish.kg.toFixed(2)} kg · ${fish.when} · ${spotById(fish.spot).name}`, lx + 100, ry + 14, { size: 16.5, color: '#bcd6de', weight: 'normal' });
    text(ctx, `${fish.coins}c`, lx + 404, ry, { size: 24, align: 'right', color: GOLD });
  });
  const ly = y + 440;
  ctx.strokeStyle = 'rgba(255,209,102,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(lx, ly - 20); ctx.lineTo(lx + 404, ly - 20); ctx.stroke();
  text(ctx, `In creel: ${game.creel.length} fish · ${creelWorth(game)} coins`, lx, ly + 4, { size: 22 });
  text(ctx, `Sold today: ${game.soldToday}c · Day worth: ${dayWorth(game)}c`, lx, ly + 36, { size: 22, color: '#a7e8c0' });
  button(game, ctx, lx, ly + 58, 404, 52, game.creel.length ? `Sell creel for ${creelWorth(game)} coins` : 'Creel is empty', 'sell', null,
    { size: 23, disabled: !game.creel.length });
  drawCollectionGrid(game, ctx, lx, ly + 132, 404);

  // Right: tackle shop.
  const rx = x + 488;
  text(ctx, 'TACKLE SHOP', rx, y + 92, { size: 26, color: '#a7e8c0' });
  text(ctx, `● ${game.coins} coins`, rx + 476, y + 92, { size: 25, align: 'right', color: GOLD });
  const stats = gearStats(game);
  const rows = [
    ['rod', 'Rod', `${stats.rod.name} — cast ×${stats.rod.cast.toFixed(2)}`],
    ['line', 'Line', `${stats.line.name} — strain ×${stats.line.strain.toFixed(2)}`],
    ['lure', 'Lure', `${stats.lure.name} — bite ×${stats.lure.bite.toFixed(2)}`],
  ];
  rows.forEach(([kind, label, current], i) => {
    const ry = y + 122 + i * 118;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, rx, ry, 476, 106, 13); ctx.fill();
    text(ctx, label, rx + 18, ry + 25, { size: 23, color: GOLD });
    text(ctx, current, rx + 18, ry + 54, { size: 18.5, color: '#e8ddc2', weight: 'normal' });
    const next = GEAR[kind][game.gear[kind] + 1];
    if (next) {
      text(ctx, `Next: ${next.name} — ${next.blurb}`, rx + 18, ry + 83, { size: 16.5, color: '#bcd6de', weight: 'normal' });
      button(game, ctx, rx + 330, ry + 12, 132, 46, `Buy ${next.price}c`, 'buy', kind,
        { size: 20, disabled: game.coins < next.price });
    } else {
      text(ctx, 'Best in the shop. The lake salutes you.', rx + 18, ry + 83, { size: 17, color: '#a7e8c0', weight: 'normal' });
    }
  });
  // Daily quests: three reasons to fish, bonuses claimed right here.
  const qy = y + 492;
  text(ctx, '★ DAILY QUESTS', rx, qy, { size: 24, color: GOLD });
  dailyQuests(game).forEach((quest, i) => {
    const ry = qy + 34 + i * 42;
    const state = questState(game, quest);
    const prog = Math.min(questProgress(game, quest), quest.goal);
    ctx.fillStyle = state === 'ready' ? 'rgba(255,209,102,0.18)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, rx, ry - 17, 476, 38, 10); ctx.fill();
    text(ctx, `${state === 'claimed' ? '✓' : '★'} ${quest.label} (${prog}/${quest.goal})`, rx + 14, ry + 2,
      { size: 18.5, color: state === 'claimed' ? '#8fb8a0' : INK });
    if (state === 'ready') button(game, ctx, rx + 346, ry - 15, 118, 34, `Claim +${quest.reward}c`, 'claim', quest.id, { size: 17 });
    else text(ctx, `+${quest.reward}c`, rx + 462, ry + 2, { size: 19, align: 'right', color: GOLD });
  });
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
