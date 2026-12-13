// Lantern Tide: the day loop. Aim at a spot, charge the cast, read the
// bobber, strike on the plunge, then play the tension until the fish
// is in the creel — or the line gives up first.

import { SPOTS, pickFish, rollWeight } from './species.js';
import { GEAR, GEAR_KEYS } from './gear.js';
import { sfx, setMuted, isMuted } from './audio.js';
import {
  W, H, WATER_Y, drawSky, drawWater, drawSpots, drawDockAndAngler,
  drawRodAndLine, drawFish, drawParticles,
} from './render.js';
import {
  drawHud, drawPrompt, drawPowerMeter, drawTension, drawCatchCard,
  drawLog, drawShop, drawTitle, drawDayEnd, drawToast,
} from './panels.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');

// Seeded randomness so screenshot stagings (?shot=...&seed=1) are stable.
const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed') || 7) >>> 0;
function rng() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

const FLAVOUR = {
  common: 'Into the creel it goes, still flipping.',
  uncommon: 'A fine one. The dock lantern approves.',
  rare: 'Rare enough that the reeds seem to whisper.',
  legendary: 'It glows. For a moment, so do you.',
};

const S = {
  phase: 'title', phaseTime: 0,
  day: 1, hour: 17.6, coins: 20,
  spots: SPOTS, spotIndex: 1,
  gear: { rod: 0, lure: 0, bait: 0, creel: 0 },
  creel: [], log: {}, caughtToday: 0, earnedToday: 0, bestToday: 0,
  power: 0, powerDir: 1,
  bobber: { visible: false, x: 700, y: WATER_Y + 30, dip: 0 },
  castDistance: 300, distance: 300,
  biteTimer: 0, nibbleTimer: 0, strikeWindow: 0, hooked: null,
  tension: 0, tensionCap: 100, fishRun: 0, runTimer: 0,
  lastCatch: null, shopIndex: 0, returnPhase: 'aim',
  toast: '', toastTime: 0, particles: [], shadows: [],
  holding: false, shotMode: params.get('shot') || '',
};
Object.defineProperty(S, 'capacity', { get: () => GEAR.creel.tiers[S.gear.creel].capacity });

function toast(text) { S.toast = text; S.toastTime = 2.6; }
function setPhase(phase) { S.phase = phase; S.phaseTime = 0; }

function splash(x, y, n, color = 'rgba(220,240,255,0.9)') {
  for (let i = 0; i < n; i++) {
    S.particles.push({
      x, y, vx: (rng() - 0.5) * 190, vy: -60 - rng() * 170,
      r: 1.6 + rng() * 2.6, age: 0, life: 0.55 + rng() * 0.5, color,
    });
  }
}

function startCast() {
  const spot = SPOTS[S.spotIndex];
  const reach = 90 + (S.power / 100) * 260;
  S.bobber.x = Math.min(1210, spot.x - 130 + reach * (0.55 + rng() * 0.5));
  S.bobber.y = WATER_Y + 26 + rng() * 42;
  S.bobber.visible = true;
  S.bobber.dip = 0;
  S.castDistance = Math.max(120, S.bobber.x - 300);
  S.distance = S.castDistance;
  const baitSpeed = GEAR.bait.tiers[S.gear.bait].biteSpeed;
  S.biteTimer = (2.6 + rng() * 4.4) / baitSpeed;
  S.nibbleTimer = 0.7 + rng();
  sfx.cast();
  setTimeout(() => { sfx.plip(); splash(S.bobber.x, S.bobber.y, 14); }, 260);
  setPhase('wait');
}

function hookFish() {
  const species = pickFish(SPOTS[S.spotIndex].id, S.hour, S.gear.lure, rng);
  const weight = rollWeight(species, rng);
  S.hooked = { species, weight, x: S.bobber.x, y: WATER_Y + 66 };
  S.tensionCap = GEAR.rod.tiers[S.gear.rod].tensionCap;
  S.tension = 34;
  S.fishRun = 0;
  S.runTimer = 1.1 + rng() * 1.4;
  sfx.strike();
  splash(S.bobber.x, WATER_Y + 30, 30);
  setPhase('reel');
}

function landFish() {
  const { species, weight } = S.hooked;
  const value = Math.max(1, Math.round(species.price * (0.55 + weight)));
  const entry = { species, weight, value };
  S.lastCatch = { ...entry, flavour: FLAVOUR[species.rarity] };
  if (S.creel.length < S.capacity) S.creel.push(entry);
  else toast('Creel full — released. Sell at the shop!');
  S.caughtToday++;
  S.bestToday = Math.max(S.bestToday, weight);
  const rec = S.log[species.id] || { count: 0, best: 0 };
  rec.count++; rec.best = Math.max(rec.best, weight);
  S.log[species.id] = rec;
  S.hooked = null;
  S.bobber.visible = false;
  sfx.caught();
  splash(330, WATER_Y + 34, 36, 'rgba(255,214,120,0.95)');
  setPhase('caught');
}

function loseFish(reason) {
  S.hooked = null;
  S.bobber.visible = false;
  toast(reason);
  setPhase('aim');
}

function sellCreel() {
  const value = S.creel.reduce((sum, f) => sum + f.value, 0);
  if (!value) { toast('Nothing to sell yet.'); return; }
  S.coins += value;
  S.earnedToday += value;
  S.creel = [];
  sfx.coin();
  toast(`Sold for ${value} coins.`);
}

function buySelected() {
  if (S.shopIndex === 0) { sellCreel(); return; }
  const key = GEAR_KEYS[S.shopIndex - 1];
  const next = GEAR[key].tiers[S.gear[key] + 1];
  if (!next) { toast('Already the finest.'); return; }
  if (S.coins < next.price) { toast(`Need ${next.price} coins for the ${next.name}.`); return; }
  S.coins -= next.price;
  S.gear[key]++;
  sfx.buy();
  toast(`${next.name} is yours.`);
}

function endDay() {
  S.bobber.visible = false;
  S.hooked = null;
  setPhase('dayend');
}
function nextDay() {
  const sold = S.creel.reduce((sum, f) => sum + f.value, 0);
  S.coins += sold;
  S.creel = [];
  S.day++;
  S.hour = 6.2;
  S.caughtToday = 0;
  S.earnedToday = 0;
  S.bestToday = 0;
  toast(`Day ${S.day}. The lake is glass.`);
  setPhase('aim');
}

// --- input ---------------------------------------------------------------
function press() {
  S.holding = true;
  if (S.phase === 'title') { setPhase('aim'); return; }
  if (S.phase === 'aim') {
    if (S.creel.length >= S.capacity) { toast('Creel full — sell at the shop (B).'); return; }
    S.power = 0; S.powerDir = 1;
    setPhase('charge');
  } else if (S.phase === 'strike') {
    hookFish();
  } else if (S.phase === 'caught') {
    setPhase('aim');
  } else if (S.phase === 'dayend') {
    nextDay();
  }
}
function release() {
  S.holding = false;
  if (S.phase === 'charge') startCast();
}

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') {
    e.preventDefault();
    if (S.phase === 'shop' && k === 'enter') buySelected();
    else press();
  } else if (k === 'arrowleft' || k === 'a') {
    if (S.phase === 'aim') S.spotIndex = Math.max(0, S.spotIndex - 1);
  } else if (k === 'arrowright' || k === 'd') {
    if (S.phase === 'aim') S.spotIndex = Math.min(SPOTS.length - 1, S.spotIndex + 1);
  } else if (k === 'arrowup' || k === 'w') {
    if (S.phase === 'shop') S.shopIndex = Math.max(0, S.shopIndex - 1);
  } else if (k === 'arrowdown' || k === 's') {
    if (S.phase === 'shop') S.shopIndex = Math.min(GEAR_KEYS.length, S.shopIndex + 1);
  } else if (k === 'b') {
    if (S.phase === 'shop') setPhase(S.returnPhase);
    else if (['aim', 'caught'].includes(S.phase)) { S.returnPhase = 'aim'; setPhase('shop'); }
  } else if (k === 'l') {
    if (S.phase === 'log') setPhase(S.returnPhase);
    else if (['aim', 'caught', 'shop'].includes(S.phase)) { S.returnPhase = 'aim'; setPhase('log'); }
  } else if (k === 'escape') {
    if (S.phase === 'shop' || S.phase === 'log') setPhase('aim');
  } else if (k === 'm') {
    setMuted(!isMuted());
    toast(isMuted() ? 'Sound off.' : 'Sound on.');
  }
});
addEventListener('keyup', (e) => {
  if (e.key === ' ') release();
});
canvas.addEventListener('pointerdown', () => press());
addEventListener('pointerup', () => release());

// --- simulation ----------------------------------------------------------
function update(dt, t) {
  S.phaseTime += dt;
  if (S.toastTime > 0) S.toastTime -= dt;
  for (const p of S.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 620 * dt;
  }
  S.particles = S.particles.filter((p) => p.age < p.life);

  const fishing = ['aim', 'charge', 'wait', 'strike', 'reel', 'caught'].includes(S.phase);
  if (fishing && !S.shotMode) {
    S.hour += dt / 46; // a full day in about eleven minutes
    if (S.hour >= 20 && S.phase !== 'reel') { endDay(); return; }
  }

  // ambient fish shadows drifting under the surface
  if (S.shadows.length < 7 && rng() < dt * 0.7) {
    S.shadows.push({
      x: 380 + rng() * 820, y: WATER_Y + 60 + rng() * 170,
      vx: (rng() < 0.5 ? -1 : 1) * (14 + rng() * 26), size: 46 + rng() * 60,
      species: pickFish(SPOTS[Math.floor(rng() * 3)].id, S.hour, 0, rng),
    });
  }
  for (const sh of S.shadows) sh.x += sh.vx * dt;
  S.shadows = S.shadows.filter((sh) => sh.x > 330 && sh.x < 1260);

  if (S.phase === 'charge') {
    S.power += S.powerDir * dt * 95;
    if (S.power >= 100) { S.power = 100; S.powerDir = -1; }
    if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
  } else if (S.phase === 'wait') {
    S.bobber.dip = Math.sin(t * 2.4) * 2.2;
    // a shadow gathers under the bobber as the bite nears: read it
    if (S.biteTimer < 1.6 && rng() < dt * 2.2) {
      S.shadows.push({
        x: S.bobber.x - 90 - rng() * 60, y: WATER_Y + 74 + rng() * 30,
        vx: 34 + rng() * 20, size: 62 + rng() * 46,
        species: pickFish(SPOTS[S.spotIndex].id, S.hour, S.gear.lure, rng),
      });
    }
    S.biteTimer -= dt;
    S.nibbleTimer -= dt;
    if (S.nibbleTimer <= 0 && S.biteTimer > 0.4) {
      S.nibbleTimer = 0.8 + rng() * 1.6;
      S.bobber.dip = 7;
      sfx.nibble();
      splash(S.bobber.x, S.bobber.y, 4);
    }
    if (S.biteTimer <= 0) {
      S.bobber.dip = 15;
      S.strikeWindow = 0.85;
      sfx.plip();
      splash(S.bobber.x, S.bobber.y, 18);
      setPhase('strike');
    }
  } else if (S.phase === 'strike') {
    S.bobber.dip = 15 + Math.sin(t * 30) * 2;
    S.strikeWindow -= dt;
    if (S.strikeWindow <= 0) {
      S.bobber.visible = false;
      toast('Too slow — it spat the hook.');
      setPhase('aim');
    }
  } else if (S.phase === 'reel' && S.hooked) {
    const fight = S.hooked.species.fight * (0.7 + S.hooked.weight * 0.22);
    S.runTimer -= dt;
    if (S.runTimer <= 0) {
      S.fishRun = rng() < 0.55 ? 0.75 + rng() * 0.6 : 0.1 + rng() * 0.3;
      S.runTimer = 0.9 + rng() * 1.5;
      if (S.fishRun > 0.9) splash(S.hooked.x, WATER_Y + 30, 16);
    }
    const reelSpeed = GEAR.rod.tiers[S.gear.rod].reelSpeed;
    if (S.holding) {
      S.distance -= dt * 62 * reelSpeed;
      S.tension += dt * (26 + fight * 30 + S.fishRun * 46);
    } else {
      S.distance += dt * (8 + S.fishRun * 30 * fight);
      S.tension -= dt * 58;
    }
    S.tension = Math.max(0, S.tension);
    S.distance = Math.min(S.castDistance * 1.25, S.distance);
    const frac = 1 - S.distance / S.castDistance;
    S.hooked.x = 330 + (S.bobber.x - 330) * (1 - frac);
    S.hooked.y = WATER_Y + 58 + Math.sin(t * 5.2) * 16;
    S.bobber.x = S.hooked.x;
    S.bobber.y = WATER_Y + 30 + Math.sin(t * 7) * 5;
    if (rng() < dt * (2 + S.fishRun * 6)) splash(S.hooked.x, WATER_Y + 30, 8);
    if (S.tension >= S.tensionCap) {
      sfx.snap();
      loseFish('The line snapped! Ease off during a run.');
    } else if (S.distance <= 6) {
      landFish();
    } else if (S.distance >= S.castDistance * 1.24) {
      loseFish('It shook free in the deep.');
    }
  }
}

function draw(t) {
  const pal = drawSky(ctx, S, t);
  drawWater(ctx, S, t, pal);
  for (const sh of S.shadows) {
    drawFish(ctx, sh.species, sh.x, sh.y, sh.size, 0, 0.3, sh.vx < 0);
  }
  drawSpots(ctx, S, t);
  if (S.phase === 'reel' && S.hooked) {
    const size = 90 + S.hooked.weight * 26;
    drawFish(ctx, S.hooked.species, S.hooked.x, S.hooked.y, size,
      Math.sin(t * 6) * 0.35, 0.96, true);
  }
  drawDockAndAngler(ctx, S, t);
  drawRodAndLine(ctx, S, t);
  drawParticles(ctx, S);
  if (S.phase === 'strike') {
    ctx.fillStyle = '#ffd678';
    ctx.font = '700 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', S.bobber.x, S.bobber.y - 42 + Math.sin(t * 16) * 4);
  }
  drawHud(ctx, S);
  drawPowerMeter(ctx, S);
  drawTension(ctx, S);
  drawCatchCard(ctx, S, t);
  drawLog(ctx, S);
  drawShop(ctx, S);
  drawDayEnd(ctx, S);
  drawTitle(ctx, S, t);
  drawToast(ctx, S);
  drawPrompt(ctx, S, t);
}

// --- screenshot staging ----------------------------------------------------
// ?shot=cover|bite|log|night poses a real moment of the game for the
// maker's screenshots; normal play never passes the parameter.
function stageShot(name) {
  S.hour = 18.4;
  S.coins = 86;
  S.gear = { rod: 1, lure: 1, bait: 1, creel: 1 };
  const perch = { species: pickFish('dock', 18.4, 1, () => 0.05), weight: 0.72, value: 8 };
  S.creel = [perch, perch, perch, perch, perch];
  S.caughtToday = 5;
  S.bestToday = 2.31;
  S.earnedToday = 54;
  for (const id of ['sunperch', 'reedling', 'mudcat', 'pikefin', 'ember_trout']) {
    S.log[id] = { count: 2 + Math.floor(rng() * 5), best: 0.6 + rng() * 2.4 };
  }
  if (name === 'cover') {
    S.spotIndex = 2;
    S.bobber = { visible: true, x: 880, y: WATER_Y + 32, dip: 6 };
    S.castDistance = 580; S.distance = 300;
    S.hooked = { species: pickFish('deep', 18.4, 2, () => 0.995), weight: 3.42, x: 880, y: WATER_Y + 64 };
    S.tensionCap = GEAR.rod.tiers[1].tensionCap;
    S.tension = 74; S.fishRun = 0.95;
    setPhase('reel');
  } else if (name === 'bite') {
    S.hour = 7.1;
    S.spotIndex = 0;
    S.bobber = { visible: true, x: 520, y: WATER_Y + 40, dip: 15 };
    setPhase('strike');
    S.strikeWindow = 99;
  } else if (name === 'log') {
    S.hour = 19.1;
    setPhase('log');
  } else if (name === 'night') {
    S.hour = 19.85;
    S.spotIndex = 2;
    S.lastCatch = {
      species: pickFish('deep', 19.85, 2, () => 0.999), weight: 4.87, value: 164,
      flavour: FLAVOUR.legendary,
    };
    S.phaseTime = 1;
    setPhase('caught');
    S.phaseTime = 1;
  }
}
if (S.shotMode) stageShot(S.shotMode);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (!S.shotMode) update(dt, t);
  else {
    // keep water, particles and the posed fish alive in a still
    for (const p of S.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; }
    S.particles = S.particles.filter((p) => p.age < p.life);
    if (S.phase === 'reel' && S.hooked && rng() < dt * 7) splash(S.hooked.x, WATER_Y + 30, 7);
    if (S.shadows.length < 6) {
      S.shadows.push({ x: 420 + rng() * 760, y: WATER_Y + 80 + rng() * 150, vx: 18, size: 60 + rng() * 50, species: pickFish('dock', S.hour, 0, rng) });
    }
    for (const sh of S.shadows) sh.x += sh.vx * dt;
  }
  draw(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
