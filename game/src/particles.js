// Dawnwater Ledger particles and ripples: splash droplets, expanding rings on the water,
// drifting motes in the dawn light, and the coin sparkle when a catch is sold.

const droplets = [];
const ripples = [];
const sparkles = [];

export function splash(x, y, power = 1, color = '#dff4ff') {
  const n = Math.round(14 * power);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
    const v = (60 + Math.random() * 190) * Math.sqrt(power);
    droplets.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      r: 1.4 + Math.random() * 2.6, life: 0, ttl: 0.55 + Math.random() * 0.5, color,
    });
  }
  ripple(x, y, 26 * power);
  ripple(x, y, 52 * power, 0.25);
}

export function ripple(x, y, maxR = 40, delay = 0) {
  ripples.push({ x, y, r: 4, maxR, life: -delay, ttl: 1.5 });
}

export function sparkle(x, y, color = '#ffd166', n = 16) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 30 + Math.random() * 90;
    sparkles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0, ttl: 0.7 + Math.random() * 0.5, color });
  }
}

export function updateParticles(dt) {
  for (let i = droplets.length - 1; i >= 0; i--) {
    const p = droplets[i];
    p.life += dt; p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.life > p.ttl) droplets.splice(i, 1);
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    r.life += dt;
    if (r.life > 0) r.r += (r.maxR - r.r) * dt * 2.4;
    if (r.life > r.ttl) ripples.splice(i, 1);
  }
  for (let i = sparkles.length - 1; i >= 0; i--) {
    const p = sparkles[i];
    p.life += dt; p.vy += 160 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.life > p.ttl) sparkles.splice(i, 1);
  }
}

export function drawRipples(ctx) {
  for (const r of ripples) {
    if (r.life < 0) continue;
    const fade = 1 - r.life / r.ttl;
    ctx.strokeStyle = `rgba(230, 248, 255, ${(0.55 * fade).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawDroplets(ctx) {
  for (const p of droplets) {
    const fade = 1 - p.life / p.ttl;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, fade);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const p of sparkles) {
    const fade = 1 - p.life / p.ttl;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, fade);
    const s = 3.2 * fade + 1;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x + s * 0.35, p.y); ctx.lineTo(p.x, p.y + s); ctx.lineTo(p.x - s * 0.35, p.y);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
