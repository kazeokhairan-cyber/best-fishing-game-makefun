// Dawnwater Ledger sound: everything is synthesized with WebAudio — water, line and coin.
// No audio files. The context wakes on the first key press or click (browser rules).

let ctx = null;
let master = null;
let muted = false;

export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startLakeAmbience();
}

export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { gain = 0.2, freq = 900, q = 0.8, delay = 0, sweepTo = null } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.Q.value = q;
  filter.frequency.setValueAtTime(freq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// A soft looping wash of filtered noise: the lake breathing against the dock.
function startLakeAmbience() {
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3; }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.16;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start(); lfo.start();
}

export const sfx = {
  castWhoosh() { noiseBurst(0.35, { gain: 0.16, freq: 500, sweepTo: 1800, q: 1.4 }); },
  splash(big = 1) { noiseBurst(0.4, { gain: 0.22 * big, freq: 1100, sweepTo: 380, q: 0.7 }); tone(220, 0.18, { gain: 0.06, slideTo: 90 }); },
  nibble() { tone(880, 0.09, { gain: 0.1, slideTo: 620 }); },
  bite() { tone(1180, 0.12, { gain: 0.18, slideTo: 700 }); noiseBurst(0.18, { gain: 0.14, freq: 1500, sweepTo: 600 }); },
  hook() { tone(520, 0.16, { type: 'triangle', gain: 0.22, slideTo: 940 }); },
  reelClick() { noiseBurst(0.03, { gain: 0.07, freq: 2600, q: 3 }); },
  creak() { tone(140 + Math.random() * 60, 0.14, { type: 'sawtooth', gain: 0.035, slideTo: 90 }); },
  snap() { noiseBurst(0.12, { gain: 0.3, freq: 3200, q: 2 }); tone(1500, 0.25, { gain: 0.12, slideTo: 300 }); },
  escape() { noiseBurst(0.5, { gain: 0.16, freq: 900, sweepTo: 300 }); tone(392, 0.3, { gain: 0.1, slideTo: 262 }); },
  land() {
    noiseBurst(0.45, { gain: 0.26, freq: 1000, sweepTo: 320 });
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.16, delay: i * 0.09 }));
  },
  coin() { tone(1568, 0.1, { gain: 0.14 }); tone(2093, 0.22, { gain: 0.14, delay: 0.07 }); },
  buy() { tone(784, 0.12, { type: 'triangle', gain: 0.16 }); tone(1175, 0.24, { type: 'triangle', gain: 0.16, delay: 0.09 }); },
  denied() { tone(196, 0.2, { type: 'square', gain: 0.07 }); },
  page() { noiseBurst(0.14, { gain: 0.1, freq: 2000, sweepTo: 900, q: 1.2 }); },
  dawnBird() { tone(2400, 0.12, { gain: 0.045, slideTo: 3100 }); tone(2800, 0.1, { gain: 0.04, slideTo: 2200, delay: 0.16 }); },
};
