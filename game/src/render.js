// Dawnwater Ledger rendering: the lake itself — sky that turns with the day, layered
// mountains and pines, shimmering water with fish shadows below, the dock and angler,
// and every species drawn from its shape numbers so it looks like itself.

import { H, W, WATER_Y, dayPhase, gearStats } from './world.js';
import { ROD_TIP } from './fishing.js';
import { drawDroplets, drawRipples } from './particles.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, { size = 20, color = '#fff7e6', align = 'left', weight = 'bold', font = 'Georgia, serif', shadow = true } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (shadow) { ctx.fillStyle = 'rgba(6,20,28,0.55)'; ctx.fillText(str, x + 2, y + 2); }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function rgbOf(color) {
  if (color.startsWith('#')) return [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  return color.match(/\d+/g).slice(0, 3).map(Number);
}

function mix(a, b, t) {
  const pa = rgbOf(a), pb = rgbOf(b);
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

// Sky/water keyframes: dawn, midday, dusk.
const SKY = [
  { top: '#1d5f9e', mid: '#e88ca0', horizon: '#ffb347', sun: '#ffe9b0', waterTop: '#1f9db4', waterBot: '#0d4a63', hill: '#2e6b7a', hill2: '#1e4f5e' },
  { top: '#1e9be0', mid: '#aee6f5', horizon: '#fff3d6', sun: '#fffbe8', waterTop: '#17b8c4', waterBot: '#0b6b82', hill: '#4fae7d', hill2: '#2f7d5c' },
  { top: '#3b2a6e', mid: '#c94f7c', horizon: '#ff8c42', sun: '#ffd166', waterTop: '#2a7fa8', waterBot: '#123a5e', hill: '#4a3a6e', hill2: '#33254f' },
];

export function palette(game) {
  const p = dayPhase(game);
  const [a, b, t] = p < 0.5 ? [SKY[0], SKY[1], p * 2] : [SKY[1], SKY[2], (p - 0.5) * 2];
  const out = {};
  for (const k of Object.keys(a)) out[k] = mix(a[k], b[k], t);
  out.sunX = 240 + p * 800;
  out.sunY = WATER_Y - 46 - Math.sin(p * Math.PI) * 300;
  out.phase = p;
  return out;
}

function drawSky(ctx, game, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.top); g.addColorStop(0.62, pal.mid); g.addColorStop(1, pal.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Fading stars at the day's edges.
  const starAlpha = Math.max(0, 0.75 - Math.sin(pal.phase * Math.PI) * 1.1);
  if (starAlpha > 0.03) {
    ctx.fillStyle = `rgba(255,250,230,${starAlpha.toFixed(2)})`;
    for (let i = 0; i < 70; i++) {
      const x = (i * 173.3) % W, y = (i * 97.7) % 210;
      ctx.globalAlpha = starAlpha * (0.4 + ((i * 37) % 10) / 14);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun with a warm halo.
  const halo = ctx.createRadialGradient(pal.sunX, pal.sunY, 8, pal.sunX, pal.sunY, 190);
  halo.addColorStop(0, 'rgba(255,214,150,0.75)');
  halo.addColorStop(0.35, 'rgba(255,180,110,0.28)');
  halo.addColorStop(1, 'rgba(255,180,110,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(pal.sunX - 200, pal.sunY - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(pal.sunX, pal.sunY, 46, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(pal.sunX, pal.sunY, 54, 0, Math.PI * 2); ctx.stroke();

  // Slow clouds: shaded bellies, lit tops, so the sky has weather in it.
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + game.time * (4 + i)) % (W + 320)) - 160;
    const cy = 62 + (i % 3) * 54;
    const s = 0.62 + (i % 3) * 0.3;
    const puff = (dy, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(cx, cy + dy, 66 * s, 22 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 40 * s, cy + 8 + dy, 42 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44 * s, cy + 7 + dy, 46 * s, 17 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 4 * s, cy - 13 * s + dy, 38 * s, 18 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    puff(7, pal.phase > 0.6 ? 'rgba(120,70,110,0.25)' : 'rgba(140,170,200,0.22)');
    puff(0, 'rgba(255,244,226,0.48)');
    puff(-6, 'rgba(255,252,244,0.32)');
  }

  // Birds crossing at dawn and dusk.
  if (pal.phase < 0.25 || pal.phase > 0.75) {
    ctx.strokeStyle = 'rgba(30,42,58,0.75)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) {
      const bx = ((game.time * 26 + i * 90) % (W + 200)) - 100;
      const by = 92 + i * 17 + Math.sin(game.time * 2 + i) * 5;
      const flap = Math.sin(game.time * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by - flap); ctx.quadraticCurveTo(bx - 4, by + 3, bx, by);
      ctx.quadraticCurveTo(bx + 4, by + 3, bx + 11, by - flap);
      ctx.stroke();
    }
  }
}

function mountainLayer(ctx, baseY, amp, color, seed, snow) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  const peaks = [];
  for (let x = 0; x <= W; x += 80) {
    const y = baseY - amp * (0.35 + 0.65 * Math.abs(Math.sin(seed + x * 0.011) * Math.cos(seed * 2 + x * 0.004)));
    peaks.push([x, y]);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, baseY); ctx.closePath(); ctx.fill();
  if (snow) {
    ctx.fillStyle = 'rgba(255,250,240,0.85)';
    for (const [x, y] of peaks) {
      if (y > baseY - amp * 0.78) continue;
      ctx.beginPath();
      ctx.moveTo(x - 17, y + 21); ctx.lineTo(x, y); ctx.lineTo(x + 17, y + 21);
      ctx.lineTo(x + 6, y + 14); ctx.lineTo(x, y + 19); ctx.lineTo(x - 7, y + 13);
      ctx.closePath(); ctx.fill();
    }
  }
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2 * s, y - 14 * s, 4 * s, 14 * s);
  for (let i = 0; i < 3; i++) {
    const wdt = (26 - i * 6) * s, ty = y - (14 + i * 17) * s;
    ctx.beginPath();
    ctx.moveTo(x - wdt / 2, ty); ctx.lineTo(x, ty - 24 * s); ctx.lineTo(x + wdt / 2, ty);
    ctx.closePath(); ctx.fill();
  }
}

function drawShore(ctx, game, pal) {
  mountainLayer(ctx, WATER_Y + 4, 235, pal.hill, 1.7, true);
  mountainLayer(ctx, WATER_Y + 6, 150, pal.hill2, 4.3, false);
  // Pine shores closing in from both sides.
  const shore = pal.phase > 0.5 ? '#22344a' : '#2c4f42';
  for (let i = 0; i < 9; i++) pine(ctx, 18 + i * 34, WATER_Y + 8 - (i % 3) * 4, 1.15 - i * 0.07, shore);
  for (let i = 0; i < 8; i++) pine(ctx, W - 14 - i * 36, WATER_Y + 8 - (i % 3) * 4, 1.2 - i * 0.08, shore);
  ctx.fillStyle = shore;
  ctx.beginPath(); ctx.ellipse(60, WATER_Y + 16, 190, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(W - 40, WATER_Y + 18, 210, 28, 0, 0, Math.PI * 2); ctx.fill();
}

function drawWater(ctx, game, pal) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, pal.waterTop);
  g.addColorStop(0.35, mix(pal.waterTop, pal.waterBot, 0.55));
  g.addColorStop(1, pal.waterBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  if (game.spot === 'deep') { ctx.fillStyle = 'rgba(8,24,44,0.34)'; ctx.fillRect(0, WATER_Y, W, H - WATER_Y); }

  // Sun glitter path.
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 10 + i * 7.4;
    const spread = 26 + i * 3.4;
    const wob = Math.sin(game.time * 2.4 + i * 1.93) * spread * 0.5;
    const len = 14 + ((i * 53) % 40) + i * 0.8;
    ctx.strokeStyle = `rgba(255,214,150,${(0.34 - i * 0.005).toFixed(3)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(pal.sunX + wob - len / 2, y);
    ctx.lineTo(pal.sunX + wob + len / 2, y);
    ctx.stroke();
  }
  // Wind streaks.
  ctx.strokeStyle = 'rgba(235,250,255,0.20)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 34; i++) {
    const y = WATER_Y + 16 + ((i * 67) % 300);
    const x = ((i * 211 + game.time * (14 + (i % 5) * 5)) % (W + 160)) - 80;
    const len = 26 + (i % 4) * 16;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  // Caustic light patches drifting under the surface.
  for (let i = 0; i < 16; i++) {
    const x = ((i * 173 + game.time * 9) % (W + 200)) - 100;
    const y = WATER_Y + 40 + ((i * 89) % 250);
    const r = 46 + (i % 4) * 22;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, r);
    glow.addColorStop(0, 'rgba(190,240,235,0.13)'); glow.addColorStop(1, 'rgba(190,240,235,0)');
    ctx.fillStyle = glow;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.32); ctx.translate(-x, -y);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Mist lying on the water at the day's edges.
  const mist = Math.max(0, 0.5 - Math.sin(pal.phase * Math.PI) * 0.62);
  if (mist > 0.03) {
    for (let i = 0; i < 5; i++) {
      const x = ((i * 317 + game.time * 6) % (W + 420)) - 210;
      const y = WATER_Y - 6 + (i % 3) * 13;
      const glow = ctx.createRadialGradient(x, y, 4, x, y, 210);
      glow.addColorStop(0, `rgba(255,238,220,${mist.toFixed(3)})`);
      glow.addColorStop(1, 'rgba(255,238,220,0)');
      ctx.fillStyle = glow;
      ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.16); ctx.translate(-x, -y);
      ctx.beginPath(); ctx.arc(x, y, 210, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  // The bright waterline.
  ctx.fillStyle = 'rgba(255,240,210,0.75)';
  ctx.fillRect(0, WATER_Y - 1.5, W, 3);
  // Fireflies over the reeds at dusk — the lake's own lamps answering Old Lantern.
  if (pal.phase > 0.72) {
    for (let i = 0; i < 18; i++) {
      const x = 60 + ((i * 149) % 1160) + Math.sin(game.time * 0.7 + i * 2.4) * 22;
      const y = WATER_Y - 26 - ((i * 67) % 120) + Math.cos(game.time * 0.9 + i * 1.7) * 12;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(game.time * 1.6 + i * 2.9));
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 8);
      glow.addColorStop(0, `rgba(255,226,140,${(0.55 * tw).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(255,226,140,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// Foreground reeds framing the bottom corners: the viewer stands in the lake too.
function drawForegroundReeds(ctx, game) {
  const t = game.time;
  for (const side of [0, 1]) {
    for (let i = 0; i < 15; i++) {
      const x = side ? W - 6 - i * 15 - ((i * 37) % 13) : 6 + i * 15 + ((i * 41) % 13);
      const hgt = 120 + ((i * 53) % 130);
      const sway = Math.sin(t * 1.1 + i * 1.3 + side * 4) * 7;
      ctx.strokeStyle = i % 3 ? 'rgba(16,44,40,0.92)' : 'rgba(24,62,50,0.92)';
      ctx.lineWidth = 6.5 - (i % 3);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, H + 6);
      ctx.quadraticCurveTo(x + sway * 0.3, H - hgt * 0.6, x + sway + (side ? -16 : 16), H - hgt);
      ctx.stroke();
      if (i % 4 === 1) {
        ctx.fillStyle = 'rgba(74,50,32,0.95)';
        ctx.beginPath();
        ctx.ellipse(x + sway + (side ? -16 : 16), H - hgt - 12, 6.5, 20, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

// Shadowy fish cruising below the surface — the lake is alive before you cast.
function drawFishShadows(ctx, game) {
  ctx.fillStyle = 'rgba(10,34,48,0.4)';
  for (let i = 0; i < 7; i++) {
    const speed = 12 + (i % 3) * 8;
    const dir = i % 2 ? 1 : -1;
    let x = (i * 197 + game.time * speed * dir) % (W + 240);
    if (x < -120) x += W + 240;
    x -= 120;
    const y = WATER_Y + 74 + (i % 4) * 52 + Math.sin(game.time * 0.9 + i * 2.2) * 9;
    const len = 52 + (i % 3) * 26;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    const wag = Math.sin(game.time * 5 + i * 2.1) * len * 0.05;
    ctx.beginPath();
    ctx.moveTo(len / 2, 0);
    ctx.quadraticCurveTo(len * 0.1, -len * 0.17, -len * 0.38, -len * 0.05);
    ctx.lineTo(-len * 0.62, -len * 0.2 + wag);
    ctx.quadraticCurveTo(-len * 0.5, wag * 0.5, -len * 0.62, len * 0.2 + wag);
    ctx.lineTo(-len * 0.38, len * 0.05);
    ctx.quadraticCurveTo(len * 0.1, len * 0.17, len / 2, 0);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); // dorsal shadow
    ctx.moveTo(-len * 0.12, -len * 0.13);
    ctx.quadraticCurveTo(len * 0.05, -len * 0.3, len * 0.2, -len * 0.12);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawSpotDressing(ctx, game) {
  const t = game.time;
  if (game.spot === 'reed') {
    for (let i = 0; i < 26; i++) {
      const x = 356 + i * 34 + Math.sin(i * 7.3) * 9;
      if (x > 560 && x < 1080 && i % 2) continue; // keep the casting water open
      const hgt = 74 + ((i * 41) % 56);
      const sway = Math.sin(t * 1.3 + i) * 5;
      ctx.strokeStyle = i % 3 ? '#4a7d4f' : '#6a9a58';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 26);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 26 - hgt * 0.6, x + sway, WATER_Y + 26 - hgt);
      ctx.stroke();
      if (i % 4 === 0) {
        ctx.fillStyle = '#7a5230';
        ctx.beginPath(); ctx.ellipse(x + sway, WATER_Y + 22 - hgt, 5, 15, sway * 0.02, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (game.spot === 'lily') {
    for (let i = 0; i < 15; i++) {
      const x = 430 + ((i * 149) % 760);
      const y = WATER_Y + 34 + ((i * 61) % 190);
      const r = 20 + ((i * 29) % 22);
      const bob = Math.sin(t * 1.1 + i * 1.7) * 2.4;
      ctx.fillStyle = i % 3 ? '#3f8261' : '#57a06b';
      ctx.save();
      ctx.translate(x, y + bob);
      ctx.scale(1, 0.42);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, 0.35, Math.PI * 2 - 0.35);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(20,60,40,0.35)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = 'rgba(220,255,220,0.35)'; ctx.lineWidth = 2;
      for (let v = 0; v < 7; v++) {
        const a = 0.6 + v * 0.82;
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.3, r * 0.4, r * 0.18, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (i % 4 === 1) {
        ctx.fillStyle = '#f6c6d9';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * 7, y + bob - 4 + Math.sin(a) * 4, 7, 4.4, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffd166';
        ctx.beginPath(); ctx.arc(x, y + bob - 4, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else {
    // Deep channel: god rays slanting down, dark rocks and rising bubbles.
    for (let i = 0; i < 5; i++) {
      const x = 520 + i * 150 + Math.sin(t * 0.4 + i) * 18;
      const grad = ctx.createLinearGradient(x, WATER_Y, x - 90, H);
      grad.addColorStop(0, 'rgba(255,214,150,0.08)'); grad.addColorStop(1, 'rgba(255,214,150,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 54, WATER_Y);
      ctx.lineTo(x - 30, H); ctx.lineTo(x - 120, H);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(16,34,52,0.85)';
    for (const [x, y, r] of [[1120, H - 26, 120], [980, H - 8, 84], [520, H - 4, 66]]) {
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.42, 0, Math.PI, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(210,240,255,0.5)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 18; i++) {
      const x = 560 + ((i * 83) % 620);
      const y = H - ((game.time * (16 + (i % 4) * 7) + i * 53) % 300);
      ctx.beginPath(); ctx.arc(x + Math.sin(game.time * 2 + i) * 4, y, 2.4 + (i % 3), 0, Math.PI * 2); ctx.stroke();
    }
  }
}

function drawDockAndAngler(ctx, game) {
  const bend = game.cast && game.cast.phase === 'fight' ? game.cast.tension : 0.12;
  // Dock planks and posts.
  ctx.fillStyle = '#6e4f33';
  ctx.fillRect(0, WATER_Y + 58, 330, 15);
  ctx.fillStyle = '#85633f';
  for (let i = 0; i < 7; i++) ctx.fillRect(4 + i * 47, WATER_Y + 58, 42, 15);
  ctx.fillStyle = '#543c27';
  for (const x of [34, 150, 292]) ctx.fillRect(x, WATER_Y + 70, 15, 120);
  ctx.fillStyle = 'rgba(10,34,48,0.35)';
  ctx.fillRect(0, WATER_Y + 73, 330, 8);

  // Bucket with the day's catch tails showing.
  const bx = 84, by = WATER_Y + 58;
  ctx.fillStyle = '#7d8a94';
  ctx.beginPath(); ctx.moveTo(bx - 25, by - 38); ctx.lineTo(bx + 25, by - 38); ctx.lineTo(bx + 19, by); ctx.lineTo(bx - 19, by); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d6a72'; ctx.fillRect(bx - 25, by - 42, 50, 7);
  if (game.creel.length) {
    ctx.fillStyle = '#c97b3f';
    for (let i = 0; i < Math.min(3, game.creel.length); i++) {
      const tx = bx - 13 + i * 13;
      ctx.beginPath();
      ctx.moveTo(tx, by - 40); ctx.lineTo(tx - 8, by - 60 - i * 3); ctx.lineTo(tx + 4, by - 58 - i * 3); ctx.lineTo(tx + 7, by - 40);
      ctx.closePath(); ctx.fill();
    }
  }
  // Tackle box, coiled rope and a landing net leaning on the post.
  ctx.fillStyle = '#7a3b2e'; roundRect(ctx, 128, WATER_Y + 26, 58, 32, 5); ctx.fill();
  ctx.fillStyle = '#93503c'; roundRect(ctx, 128, WATER_Y + 26, 58, 11, 5); ctx.fill();
  ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(157, WATER_Y + 24, 11, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(152, WATER_Y + 38, 10, 8);
  ctx.strokeStyle = 'rgba(217,201,163,0.9)'; ctx.lineWidth = 3.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(262, WATER_Y + 52 - i * 3, 24 - i * 5, 7 - i, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(322, WATER_Y + 56); ctx.lineTo(296, WATER_Y - 38); ctx.stroke();
  ctx.strokeStyle = 'rgba(220,235,240,0.75)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(292, WATER_Y - 52, 21, 27, 0.32, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(220,235,240,0.35)'; ctx.lineWidth = 1.4;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(292 + i * 8, WATER_Y - 76); ctx.lineTo(292 + i * 8, WATER_Y - 28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(274, WATER_Y - 52 + i * 10); ctx.lineTo(310, WATER_Y - 52 + i * 10); ctx.stroke();
  }
  // Lantern on a post, lit at the day's edges.
  const phase = dayPhase(game);
  const lit = phase < 0.3 || phase > 0.7;
  ctx.fillStyle = '#4a3826'; ctx.fillRect(306, WATER_Y - 66, 7, 124);
  if (lit) {
    const glow = ctx.createRadialGradient(310, WATER_Y - 78, 4, 310, WATER_Y - 78, 86);
    glow.addColorStop(0, 'rgba(255,190,100,0.55)'); glow.addColorStop(1, 'rgba(255,190,100,0)');
    ctx.fillStyle = glow; ctx.fillRect(220, WATER_Y - 168, 180, 180);
  }
  ctx.fillStyle = '#33302c'; ctx.fillRect(297, WATER_Y - 94, 26, 32);
  ctx.fillStyle = lit ? '#ffcf87' : '#9db4bd'; ctx.fillRect(301, WATER_Y - 90, 18, 24);
  ctx.fillStyle = '#33302c';
  ctx.beginPath(); ctx.moveTo(294, WATER_Y - 94); ctx.lineTo(310, WATER_Y - 108); ctx.lineTo(326, WATER_Y - 94); ctx.closePath(); ctx.fill();

  // The angler: coat, scarf, wide hat, leaning into the fight.
  const ax = 212, ay = WATER_Y + 58;
  const lean = bend * 14;
  ctx.fillStyle = '#3a3f4a'; // boots & legs
  ctx.fillRect(ax - 17, ay - 52, 13, 52); ctx.fillRect(ax + 5, ay - 52, 13, 52);
  ctx.fillStyle = '#2b2f38'; ctx.fillRect(ax - 20, ay - 9, 20, 9); ctx.fillRect(ax + 3, ay - 9, 20, 9);
  ctx.fillStyle = '#a8542f'; // coat
  ctx.beginPath();
  ctx.moveTo(ax - 24, ay - 46); ctx.lineTo(ax - 19 + lean * 0.4, ay - 118);
  ctx.lineTo(ax + 21 + lean * 0.4, ay - 118); ctx.lineTo(ax + 26, ay - 46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8f4426'; ctx.fillRect(ax - 24, ay - 58, 50, 9);
  ctx.fillStyle = '#8f4426'; // coat shading, pocket and buttons
  ctx.beginPath();
  ctx.moveTo(ax - 24, ay - 46); ctx.lineTo(ax - 19 + lean * 0.4, ay - 118);
  ctx.lineTo(ax - 4 + lean * 0.4, ay - 118); ctx.lineTo(ax - 6, ay - 46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7c3a20'; ctx.fillRect(ax + 8, ay - 76, 15, 13);
  ctx.fillStyle = '#ffd166';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(ax + 3 + lean * 0.4, ay - 106 + i * 17, 2.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#e8b98a'; // head, nose and grey beard in profile
  ctx.beginPath(); ctx.arc(ax + 2 + lean * 0.5, ay - 136, 17, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(ax + 16 + lean * 0.5, ay - 140); ctx.lineTo(ax + 23 + lean * 0.5, ay - 133);
  ctx.lineTo(ax + 15 + lean * 0.5, ay - 130); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#cfd4d8';
  ctx.beginPath();
  ctx.moveTo(ax + 6 + lean * 0.5, ay - 128);
  ctx.quadraticCurveTo(ax + 20 + lean * 0.5, ay - 122, ax + 14 + lean * 0.5, ay - 106);
  ctx.quadraticCurveTo(ax + 4 + lean * 0.5, ay - 112, ax + 2 + lean * 0.5, ay - 122);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#26313a';
  ctx.beginPath(); ctx.arc(ax + 11 + lean * 0.5, ay - 140, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9c26a'; // hat
  ctx.beginPath(); ctx.ellipse(ax + 2 + lean * 0.5, ay - 148, 31, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 2 + lean * 0.5, ay - 156, 17, 11, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b3392e'; // scarf, fluttering
  const flut = Math.sin(game.time * 3.2) * 4;
  ctx.beginPath();
  ctx.moveTo(ax - 8 + lean * 0.5, ay - 122); ctx.lineTo(ax - 40, ay - 112 + flut);
  ctx.lineTo(ax - 36, ay - 98 + flut); ctx.lineTo(ax - 6 + lean * 0.5, ay - 110);
  ctx.closePath(); ctx.fill();
  // Arm to the rod grip.
  ctx.strokeStyle = '#a8542f'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax + 14 + lean * 0.4, ay - 108); ctx.lineTo(ax + 52 + lean, ay - 92); ctx.stroke();
  ctx.strokeStyle = '#8f4426'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(ax + 8 + lean * 0.4, ay - 100); ctx.lineTo(ax + 40 + lean, ay - 78); ctx.stroke();

  // Rod: a long curve that bends harder as tension climbs.
  const grip = { x: ax + 46 + lean, y: ay - 86 };
  const tip = { x: ROD_TIP.x + bend * 26, y: ROD_TIP.y + bend * 58 };
  const rodColor = ['#7a5a36', '#9a6b3f', '#b98a4a', '#d9b26a'][game.gear.rod];
  ctx.strokeStyle = rodColor; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(grip.x - 22, grip.y + 14);
  ctx.quadraticCurveTo(grip.x + 66, grip.y - 96 + bend * 40, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,244,214,0.65)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(grip.x - 22, grip.y + 12);
  ctx.quadraticCurveTo(grip.x + 66, grip.y - 98 + bend * 40, tip.x, tip.y);
  ctx.stroke();
  // Rod guides along the curve, and hands on the grip.
  ctx.strokeStyle = 'rgba(240,240,230,0.85)'; ctx.lineWidth = 1.8;
  for (const t of [0.34, 0.55, 0.74, 0.9]) {
    const gx = (1 - t) * (1 - t) * (grip.x - 22) + 2 * (1 - t) * t * (grip.x + 66) + t * t * tip.x;
    const gy = (1 - t) * (1 - t) * (grip.y + 14) + 2 * (1 - t) * t * (grip.y - 96 + bend * 40) + t * t * tip.y;
    ctx.beginPath(); ctx.arc(gx, gy + 4, 4.6 - t * 2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(ax + 52 + lean, ay - 92, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 40 + lean, ay - 78, 7, 0, Math.PI * 2); ctx.fill();
  // Reel.
  ctx.fillStyle = '#3c4652';
  ctx.beginPath(); ctx.arc(grip.x + 8, grip.y + 8, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c8d4dc'; ctx.lineWidth = 2.4;
  const spin = game.cast && game.cast.phase === 'fight' && game.keys.has(' ') ? game.time * 14 : 0.6;
  ctx.beginPath(); ctx.moveTo(grip.x + 8, grip.y + 8);
  ctx.lineTo(grip.x + 8 + Math.cos(spin) * 13, grip.y + 8 + Math.sin(spin) * 13); ctx.stroke();
  return tip;
}

// One fish, drawn from its species shape. len in pixels, flip faces it left.
export function drawFish(ctx, sp, x, y, len, { flip = false, tilt = 0, alpha = 1, wiggle = 0 } = {}) {
  const s = sp.shape, c = sp.colors;
  const depth = len * s.depth;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(flip ? -1 : 1, 1);
  ctx.globalAlpha = alpha;
  if (sp.pattern === 'glow') {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 0.85);
    glow.addColorStop(0, 'rgba(255,205,110,0.65)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-len, -len * 0.7, len * 2, len * 1.4);
  }
  const tailWag = Math.sin(wiggle) * len * 0.05;
  // Forked tail: two swept lobes with a notch, translucent, rayed — a fin, not a flag.
  const tailX = -len * (0.4 + 0.26 * s.tail);
  const tailY = depth * (0.44 + s.tail * 0.22);
  const finGrad = ctx.createLinearGradient(-len * 0.4, 0, tailX, 0);
  finGrad.addColorStop(0, c.fin); finGrad.addColorStop(1, mix(c.fin, '#ffffff', 0.35));
  ctx.globalAlpha = alpha * 0.92;
  ctx.fillStyle = finGrad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.4, -depth * 0.1);
  ctx.quadraticCurveTo(-len * 0.52, -tailY * 0.72 + tailWag, tailX, -tailY + tailWag);
  ctx.quadraticCurveTo(-len * 0.56, -tailY * 0.18 + tailWag * 0.6, -len * 0.54, tailWag * 0.5);
  ctx.quadraticCurveTo(-len * 0.56, tailY * 0.18 + tailWag * 0.6, tailX, tailY + tailWag);
  ctx.quadraticCurveTo(-len * 0.52, tailY * 0.72 + tailWag, -len * 0.4, depth * 0.1);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,50,0.35)'; ctx.lineWidth = Math.max(1.2, len * 0.008);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, i * depth * 0.05);
    ctx.quadraticCurveTo(-len * 0.56, i * tailY * 0.32 + tailWag * 0.7, tailX + len * 0.02, i * tailY * 0.44 + tailWag);
    ctx.stroke();
  }
  // Dorsal fin with a spiny leading edge, plus a small anal fin underneath.
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.2, -depth * 0.4);
  ctx.quadraticCurveTo(-len * 0.02, -depth * (0.64 + s.fin * 0.2), len * 0.16, -depth * (0.56 + s.fin * 0.12));
  ctx.quadraticCurveTo(len * 0.26, -depth * 0.44, len * 0.28, -depth * 0.36);
  ctx.quadraticCurveTo(len * 0.02, -depth * 0.28, -len * 0.2, -depth * 0.4);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-len * 0.3, depth * 0.34);
  ctx.quadraticCurveTo(-len * 0.16, depth * (0.62 + s.fin * 0.2), -len * 0.02, depth * 0.44);
  ctx.quadraticCurveTo(-len * 0.16, depth * 0.34, -len * 0.3, depth * 0.34);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = alpha;
  // Body: narrow peduncle, deep shoulder, blunt forehead, small mouth.
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(-len * 0.46, -depth * 0.09);
    ctx.quadraticCurveTo(-len * 0.3, -depth * 0.44, -len * 0.05, -depth * 0.54);
    ctx.quadraticCurveTo(len * 0.2, -depth * 0.56, len * 0.34, -depth * 0.36);
    ctx.quadraticCurveTo(len * (0.42 + s.snout * 0.13), -depth * 0.14, len * (0.455 + s.snout * 0.11), depth * 0.02);
    ctx.quadraticCurveTo(len * (0.42 + s.snout * 0.1), depth * 0.18, len * 0.32, depth * 0.34);
    ctx.quadraticCurveTo(len * 0.08, depth * 0.54, -len * 0.16, depth * 0.5);
    ctx.quadraticCurveTo(-len * 0.36, depth * 0.42, -len * 0.46, depth * 0.09);
    ctx.closePath();
  };
  const grad = ctx.createLinearGradient(0, -depth * 0.6, 0, depth * 0.6);
  grad.addColorStop(0, c.back); grad.addColorStop(0.45, c.side); grad.addColorStop(1, c.belly);
  bodyPath(); ctx.fillStyle = grad; ctx.fill();
  ctx.save(); bodyPath(); ctx.clip();
  // Scale texture on every species: overlapping arcs that catch the light.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = Math.max(1, len * 0.007);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(-len * 0.4 + i * len * 0.095 + (r % 2) * len * 0.045, -depth * 0.38 + r * depth * 0.19, len * 0.052, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(20,40,50,0.13)';
  for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(-len * 0.4 + i * len * 0.095 + (r % 2) * len * 0.045, -depth * 0.36 + r * depth * 0.19, len * 0.052, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  }
  // Pattern.
  if (sp.pattern === 'stripes' || sp.pattern === 'bars') {
    ctx.fillStyle = 'rgba(24,44,30,0.42)';
    for (let i = 0; i < 6; i++) {
      const bx = -len * 0.36 + i * len * 0.13;
      ctx.beginPath();
      ctx.moveTo(bx, -depth * 0.6); ctx.lineTo(bx + len * 0.045, -depth * 0.6);
      ctx.lineTo(bx + len * 0.015, depth * 0.6); ctx.lineTo(bx - len * 0.03, depth * 0.6);
      ctx.closePath(); ctx.fill();
    }
  } else if (sp.pattern === 'spots' || sp.pattern === 'embers' || sp.pattern === 'glow') {
    for (let i = 0; i < 22; i++) {
      const px = -len * 0.42 + ((i * 37) % 82) / 100 * len;
      const py = -depth * 0.42 + ((i * 53) % 74) / 100 * depth;
      const pr = len * (0.012 + (i % 4) * 0.006);
      if (sp.pattern === 'glow') {
        const halo = ctx.createRadialGradient(px, py, 0, px, py, pr * 3.2);
        halo.addColorStop(0, 'rgba(255,230,160,0.7)'); halo.addColorStop(1, 'rgba(255,200,90,0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(px, py, pr * 3.2, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = sp.pattern === 'embers' ? 'rgba(255,140,60,0.9)' : 'rgba(255,246,210,0.8)';
        ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (sp.pattern === 'mottle') {
    ctx.fillStyle = 'rgba(38,52,32,0.4)';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.ellipse(-len * 0.36 + ((i * 29) % 72) / 100 * len, -depth * 0.34 + ((i * 41) % 60) / 100 * depth, len * 0.09, depth * 0.16, i, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Lateral line and a wet shine along the back.
  ctx.strokeStyle = 'rgba(20,40,50,0.3)'; ctx.lineWidth = Math.max(1.2, len * 0.008);
  ctx.setLineDash([len * 0.03, len * 0.022]);
  ctx.beginPath();
  ctx.moveTo(-len * 0.44, 0);
  ctx.quadraticCurveTo(0, -depth * 0.06, len * 0.3, -depth * 0.02);
  ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath(); ctx.ellipse(-len * 0.02, -depth * 0.3, len * 0.32, depth * 0.11, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.ellipse(len * 0.05, depth * 0.28, len * 0.3, depth * 0.12, 0.04, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  bodyPath();
  ctx.strokeStyle = 'rgba(12,28,38,0.6)'; ctx.lineWidth = Math.max(2.2, len * 0.012); ctx.stroke();
  // Pectoral fin: a rayed teardrop that rows as the fish fights.
  ctx.save();
  ctx.translate(len * 0.18, depth * 0.2);
  ctx.rotate(0.85 + Math.sin(wiggle * 1.4) * 0.3);
  ctx.globalAlpha = alpha * 0.9;
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.07, depth * 0.18 * s.fin, len * 0.015, depth * 0.42 * s.fin);
  ctx.quadraticCurveTo(-len * 0.05, depth * 0.2 * s.fin, 0, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,50,0.35)'; ctx.lineWidth = Math.max(1, len * 0.006);
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(i * len * 0.028, depth * 0.38 * s.fin); ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = alpha;
  // Gill plate shading, cheek, eye with iris and glint, lips.
  ctx.strokeStyle = 'rgba(20,36,44,0.45)'; ctx.lineWidth = Math.max(1.8, len * 0.01);
  ctx.beginPath(); ctx.arc(len * 0.27, depth * 0.02, depth * 0.36, -1.15, 1.15); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.arc(len * 0.285, depth * 0.02, depth * 0.36, -1.0, 1.0); ctx.stroke();
  const eyeR = Math.max(3.4, len * 0.038);
  ctx.fillStyle = '#fffdf4';
  ctx.beginPath(); ctx.arc(len * 0.36, -depth * 0.14, eyeR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = sp.pattern === 'glow' ? '#b97a1e' : '#2e5a6e';
  ctx.beginPath(); ctx.arc(len * 0.368, -depth * 0.14, eyeR * 0.66, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#101c24';
  ctx.beginPath(); ctx.arc(len * 0.372, -depth * 0.14, eyeR * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.36 - eyeR * 0.25, -depth * 0.14 - eyeR * 0.3, eyeR * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,36,44,0.6)'; ctx.lineWidth = Math.max(1.8, len * 0.01);
  ctx.beginPath();
  ctx.arc(len * (0.415 + s.snout * 0.1), depth * 0.06, len * 0.042, 0.5, 2.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(len * (0.44 + s.snout * 0.1), depth * 0.1);
  ctx.quadraticCurveTo(len * 0.38, depth * 0.17, len * 0.33, depth * 0.15);
  ctx.stroke();
  ctx.restore();
}

// The line itself, drawn twice: a dark under-stroke so it reads against sky and water
// alike, then the bright core. A line you cannot see is a fight you cannot read.
function drawFishingLine(ctx, x1, y1, cx, cy, x2, y2, { hot = false } = {}) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(10,26,38,0.55)'; ctx.lineWidth = 5.2;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke();
  ctx.strokeStyle = hot ? '#ff8a5c' : '#ffffff'; ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke();
}

// White foam crown where a fish breaks the surface — the splash you can see frozen.
function drawFoamCrown(ctx, x, power = 1) {
  ctx.fillStyle = 'rgba(240,252,255,0.9)';
  for (let i = 0; i < 22; i++) {
    const dx = (i - 10.5) * 8.5 * power + Math.sin(i * 12.9) * 5;
    const hgt = Math.max(4, (30 - Math.abs(i - 10.5) * 2.7) * power) * (0.7 + ((i * 37) % 10) / 22);
    ctx.beginPath();
    ctx.ellipse(x + dx, WATER_Y + 2 - hgt * 0.4, 5.2 * power, hgt * 0.42, dx * 0.005, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(240,252,255,0.55)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(x, WATER_Y + 7, 92 * power, 15 * power, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,252,255,0.3)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, WATER_Y + 9, 134 * power, 22 * power, 0, 0, Math.PI * 2); ctx.stroke();
}

function drawLineAndBobber(ctx, game, tip) {
  const c = game.cast;
  if (!c) return;
  const stats = gearStats(game);
  ctx.lineCap = 'round';
  if (c.phase === 'aim' || c.phase === 'charge') {
    // Target ring on the water and the dangling lure.
    const pulse = 1 + Math.sin(game.time * 4) * 0.08;
    ctx.strokeStyle = 'rgba(255,209,102,0.95)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(c.targetX, WATER_Y + 8, 46 * pulse, 12 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,209,102,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(c.targetX, WATER_Y + 8, 70 * pulse, 18 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(245,250,255,0.8)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 8, tip.y + 44, tip.x + 4, tip.y + 74 + Math.sin(game.time * 2.4) * 3);
    ctx.stroke();
    drawBobber(ctx, tip.x + 4, tip.y + 80 + Math.sin(game.time * 2.4) * 3, 0);
    return;
  }
  if (c.phase === 'flying') {
    ctx.strokeStyle = 'rgba(245,250,255,0.85)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + c.bobber.x) / 2, Math.min(tip.y, c.bobber.y) - 30, c.bobber.x, c.bobber.y);
    ctx.stroke();
    drawBobber(ctx, c.bobber.x, c.bobber.y, 0);
    return;
  }
  if (c.phase === 'waiting' || c.phase === 'bite') {
    const dip = c.phase === 'bite' ? 20 : c.dipped * 9;
    const bobY = WATER_Y + 4 + Math.sin(game.time * 2.2) * 2.4 + dip;
    drawFishingLine(ctx, tip.x, tip.y, (tip.x + c.bobber.x) / 2, WATER_Y - 66, c.bobber.x, bobY - 10);
    // The fish under the bobber, circling in — visible hunger before the plunge.
    ctx.fillStyle = 'rgba(8,36,50,0.55)';
    const circ = game.time * (c.phase === 'bite' ? 3.4 : 1.4);
    ctx.save();
    ctx.translate(c.bobber.x + Math.cos(circ) * 52, WATER_Y + 58 + Math.sin(circ) * 12);
    ctx.scale(Math.sin(circ) > 0 ? -1 : 1, 1);
    ctx.beginPath(); ctx.ellipse(0, 0, 46, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-42, 0); ctx.lineTo(-66, -15); ctx.lineTo(-66, 15); ctx.closePath(); ctx.fill();
    ctx.restore();
    if (c.phase === 'bite') {
      drawFoamCrown(ctx, c.bobber.x, 0.8);
      // A dorsal fin knifing through the surface beside the plunging bobber,
      // and the strike window closing: strike while the ring is gold.
      ctx.fillStyle = 'rgba(24,58,66,0.95)';
      ctx.beginPath();
      ctx.moveTo(c.bobber.x + 58, WATER_Y + 6);
      ctx.quadraticCurveTo(c.bobber.x + 78, WATER_Y - 34, c.bobber.x + 104, WATER_Y - 30);
      ctx.quadraticCurveTo(c.bobber.x + 92, WATER_Y - 8, c.bobber.x + 98, WATER_Y + 6);
      ctx.closePath(); ctx.fill();
      const ring = 118 - (game.time % 1.15) / 1.15 * 62;
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.ellipse(c.bobber.x, WATER_Y + 10, ring, ring * 0.27, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(c.bobber.x, WATER_Y + 10, 56, 15, 0, 0, Math.PI * 2); ctx.stroke();
      text(ctx, 'strike in the gold ring!', c.bobber.x, WATER_Y + 66, { size: 20, color: '#ffe9b0', align: 'center' });
      // The bite badge: a red disc and a shout, unmissable at any size.
      const pulse = 1 + Math.sin(game.time * 14) * 0.09;
      ctx.fillStyle = '#e83a26';
      ctx.beginPath(); ctx.arc(c.bobber.x, WATER_Y - 104, 40 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff7e6'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(c.bobber.x, WATER_Y - 104, 40 * pulse, 0, Math.PI * 2); ctx.stroke();
      text(ctx, '!', c.bobber.x, WATER_Y - 102, { size: 62, color: '#ffffff', align: 'center' });
      text(ctx, 'IT BITES — STRIKE!', c.bobber.x, WATER_Y - 168, { size: 34, color: '#ffd166', align: 'center' });
    }
    drawBobber(ctx, c.bobber.x, bobY, dip * 0.02);
    return;
  }
  if (c.phase === 'fight') {
    const fx = c.fishX, fy = c.fishY;
    const taut = c.tension;
    const sag = Math.max(0, (0.32 - taut)) * 260;
    const vib = taut > 0.8 ? Math.sin(game.time * 55) * 2.2 : 0;
    const len = 104 + Math.min(124, c.fish.cm * 1.75);
    // Line runs to the fish's mouth, where the hook and lure sit — visibly on the line.
    const mouthX = fx - len * 0.44;
    const mouthY = fy - 4;
    // The leaping fish's shadow on the water, and spray thrown off its tail.
    if (fy < WATER_Y) {
      ctx.fillStyle = 'rgba(8,30,44,0.4)';
      ctx.beginPath();
      ctx.ellipse(fx + 14, WATER_Y + 26, len * 0.42, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(240,252,255,0.9)';
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI;
        const px = fx + Math.cos(a) * len * 0.52 + Math.sin(i * 7.7) * 9;
        const py = WATER_Y - Math.sin(a) * (54 + (i % 5) * 13) + ((i * 31) % 17);
        ctx.beginPath(); ctx.arc(px, py, 2.2 + (i % 4) * 1.1, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (fy < WATER_Y + 30) drawFoamCrown(ctx, fx, 0.65 + Math.min(0.7, c.fish.cm / 130));
    drawFishingLine(ctx, tip.x, tip.y, (tip.x + mouthX) / 2, (tip.y + mouthY) / 2 + sag + vib, mouthX, mouthY, { hot: taut > 0.86 });
    const tilt = c.fishState === 'jump' ? -0.7 + c.jumpT * 1.5 : Math.sin(game.time * 6) * 0.14;
    drawFish(ctx, c.species, fx, fy, len, { flip: c.fishState !== 'run', tilt, wiggle: game.time * 11 });
    // Hook + flashing lure at the mouth.
    ctx.strokeStyle = '#e8f2f8'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(mouthX - 2, mouthY + 7, 8, Math.PI * 0.9, Math.PI * 2.15); ctx.stroke();
    ctx.fillStyle = '#ff5a46';
    ctx.beginPath(); ctx.ellipse(mouthX - 12, mouthY - 3, 10, 5.5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(mouthX - 16, mouthY - 6, 3.6, 0, Math.PI * 2); ctx.fill();
    if (c.fishState === 'run') text(ctx, 'IT RUNS — GIVE LINE!', fx, Math.max(150, fy - 108), { size: 27, color: '#ffb37a', align: 'center' });
    if (c.fishState === 'rest') text(ctx, 'It rests — reel now!', fx, Math.max(150, fy - 108), { size: 25, color: '#a7e8c0', align: 'center' });
    void stats;
  }
}

function drawBobber(ctx, x, y, tilt) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  ctx.fillStyle = '#f4f1e6';
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d93b2e';
  ctx.beginPath(); ctx.arc(0, 0, 15, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(12,28,38,0.6)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#33302c'; ctx.fillRect(-2.5, -34, 5, 20);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, -37, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawScene(ctx, game) {
  const pal = palette(game);
  ctx.save();
  if (game.shake > 0.01) {
    ctx.translate((Math.random() - 0.5) * game.shake * 9, (Math.random() - 0.5) * game.shake * 7);
  }
  drawSky(ctx, game, pal);
  drawShore(ctx, game, pal);
  drawWater(ctx, game, pal);
  drawFishShadows(ctx, game);
  drawSpotDressing(ctx, game);
  drawRipples(ctx);
  const tip = drawDockAndAngler(ctx, game);
  drawLineAndBobber(ctx, game, tip);
  drawDroplets(ctx);
  drawForegroundReeds(ctx, game);
  ctx.restore();
  if (game.flash > 0.01) {
    ctx.fillStyle = `rgba(255,240,200,${(game.flash * 0.35).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
}
