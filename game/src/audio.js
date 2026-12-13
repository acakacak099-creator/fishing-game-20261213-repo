// Tiny WebAudio sounds, made on the spot: no files, no network.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, gain, filterFreq) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  cast() { noise(0.35, 0.12, 1800); },
  plip() { tone(620, 0.12, 'sine', 0.08, 240); },
  nibble() { tone(880, 0.07, 'sine', 0.05, 700); },
  strike() { tone(1180, 0.16, 'triangle', 0.14, 1560); noise(0.18, 0.1, 2600); },
  splash() { noise(0.4, 0.16, 900); },
  snap() { tone(220, 0.2, 'sawtooth', 0.1, 70); noise(0.12, 0.12, 3200); },
  caught() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.11), i * 95)); },
  coin() { tone(1320, 0.1, 'square', 0.05); setTimeout(() => tone(1760, 0.16, 'square', 0.05), 70); },
  buy() { tone(740, 0.12, 'triangle', 0.1); setTimeout(() => tone(988, 0.18, 'triangle', 0.1), 90); },
};
