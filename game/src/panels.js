// Interface over the water: HUD, meters, catch card, logbook and shop.
// Panels stay at the edges so the lake keeps the middle of the frame.

import { W, H, WATER_Y, drawFish } from './render.js';
import { SPECIES, timeOfDay } from './species.js';
import { GEAR, GEAR_KEYS } from './gear.js';

const INK = '#f3ead6';
const PANEL = 'rgba(16,22,38,0.82)';
const GOLD = '#ffd678';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = 'rgba(255,214,120,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function clockText(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function drawHud(ctx, S) {
  panel(ctx, 18, 16, 392, 64);
  ctx.fillStyle = GOLD;
  ctx.font = '700 24px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Lantern Tide', 36, 46);
  ctx.fillStyle = INK;
  ctx.font = '16px Georgia, serif';
  const tod = timeOfDay(S.hour);
  ctx.fillText(`Day ${S.day} · ${clockText(S.hour)} (${tod}) · ${S.coins} coins`, 36, 70);
  panel(ctx, W - 330, 16, 312, 64);
  ctx.fillStyle = INK;
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`Creel ${S.creel.length}/${S.capacity} · Caught today ${S.caughtToday}`, W - 312, 42);
  ctx.fillText(`Spot: ${S.spots[S.spotIndex].name}`, W - 312, 66);
}

export function drawPrompt(ctx, S, t) {
  const lines = {
    title: '',
    aim: '← → choose a spot · hold SPACE or mouse to charge the cast · B shop · L log',
    charge: 'Release to cast — farther reaches the deep water',
    wait: 'Watch the bobber. Nibbles lie; the plunge tells the truth.',
    strike: 'STRIKE! Press SPACE or click!',
    reel: 'Hold to reel, ease off when the line sings red',
    caught: 'SPACE to keep fishing · B shop · L log',
    shop: '↑ ↓ choose · ENTER buy · B or ESC back to the water',
    log: 'L or ESC back to the water',
    dayend: 'ENTER to sleep and start a new day',
  };
  const text = lines[S.phase] || '';
  if (!text) return;
  ctx.font = '600 19px Georgia, serif';
  const w = ctx.measureText(text).width + 44;
  const urgent = S.phase === 'strike';
  panel(ctx, (W - w) / 2, H - 58, w, 42, 21);
  ctx.fillStyle = urgent ? (Math.sin(t * 14) > 0 ? '#ff9d7a' : GOLD) : INK;
  ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, H - 30);
}

export function drawPowerMeter(ctx, S) {
  if (S.phase !== 'charge') return;
  const x = 470, y = H - 118, w = 340, h = 20;
  panel(ctx, x - 14, y - 34, w + 28, 66);
  ctx.fillStyle = INK;
  ctx.font = '600 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('CAST POWER', x, y - 12);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x, y, w, h);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fc46a'); grad.addColorStop(0.7, '#ffd678'); grad.addColorStop(1, '#e2603c');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w * S.power / 100, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(x, y, w, h);
}

export function drawTension(ctx, S) {
  if (S.phase !== 'reel') return;
  const x = 400, y = 96, w = 480, h = 22;
  panel(ctx, x - 16, y - 40, w + 32, 92);
  ctx.fillStyle = INK;
  ctx.font = '600 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`LINE TENSION — ${S.hooked.species.name} ${S.hooked.weight.toFixed(2)} kg`, x, y - 16);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x, y, w, h);
  const frac = Math.min(1, S.tension / S.tensionCap);
  ctx.fillStyle = frac > 0.82 ? '#e2603c' : frac > 0.6 ? '#f0a35e' : '#7fc46a';
  ctx.fillRect(x, y, w * frac, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.strokeRect(x, y, w, h);
  // distance-to-dock bar under tension
  ctx.fillStyle = INK;
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Fish to the dock', x, y + 44);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x + 128, y + 32, w - 128, 12);
  ctx.fillStyle = '#8fd0e8';
  ctx.fillRect(x + 128, y + 32, (w - 128) * (1 - S.distance / S.castDistance), 12);
  if (S.fishRun > 0.75) {
    ctx.fillStyle = '#ff9d7a';
    ctx.font = '700 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('IT RUNS — EASE OFF!', W / 2, y + 74);
  }
}

export function drawCatchCard(ctx, S, t) {
  if (S.phase !== 'caught' || !S.lastCatch) return;
  const c = S.lastCatch;
  const w = 520, h = 300, x = (W - w) / 2, y = 150;
  const pop = Math.min(1, S.phaseTime * 4);
  ctx.save();
  ctx.translate(W / 2, y + h / 2);
  ctx.scale(0.92 + 0.08 * pop, 0.92 + 0.08 * pop);
  ctx.translate(-W / 2, -(y + h / 2));
  panel(ctx, x, y, w, h, 18);
  ctx.fillStyle = GOLD;
  ctx.font = '700 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(c.species.name, W / 2, y + 52);
  ctx.fillStyle = INK;
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText(`${c.species.rarity} · ${c.weight.toFixed(2)} kg · worth ${c.value} coins`, W / 2, y + 82);
  drawFish(ctx, c.species, W / 2, y + 168, 300, Math.sin(t * 2.2) * 0.05, 1, false);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = 'rgba(243,234,214,0.85)';
  ctx.fillText(c.flavour, W / 2, y + 258);
  ctx.fillText(`Creel ${S.creel.length}/${S.capacity} — sell at the shop (B)`, W / 2, y + 282);
  ctx.restore();
}

export function drawLog(ctx, S) {
  if (S.phase !== 'log') return;
  const w = 640, h = 520, x = (W - w) / 2, y = 96;
  panel(ctx, x, y, w, h, 18);
  ctx.fillStyle = GOLD;
  ctx.font = '700 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('The Day\'s Log', W / 2, y + 48);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(`Day ${S.day} · earned ${S.earnedToday} coins · ${S.caughtToday} caught · best ${S.bestToday ? S.bestToday.toFixed(2) + ' kg' : '—'}`, W / 2, y + 78);
  let rowY = y + 122;
  ctx.textAlign = 'left';
  for (const sp of SPECIES) {
    const rec = S.log[sp.id];
    ctx.globalAlpha = rec ? 1 : 0.42;
    drawFish(ctx, sp, x + 86, rowY - 6, 92, 0, 1, false);
    ctx.fillStyle = INK;
    ctx.font = '600 18px Georgia, serif';
    ctx.fillText(rec ? sp.name : '???', x + 160, rowY);
    ctx.font = '15px Georgia, serif';
    ctx.fillText(rec ? `${sp.rarity} · caught ${rec.count} · best ${rec.best.toFixed(2)} kg` : `${sp.rarity} · not yet caught`, x + 330, rowY);
    ctx.globalAlpha = 1;
    rowY += 47;
  }
}

export function drawShop(ctx, S) {
  if (S.phase !== 'shop') return;
  const w = 700, h = 540, x = (W - w) / 2, y = 88;
  panel(ctx, x, y, w, h, 18);
  ctx.fillStyle = GOLD;
  ctx.font = '700 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Tackle & Trade', W / 2, y + 48);
  ctx.fillStyle = INK;
  ctx.font = '17px Georgia, serif';
  const creelValue = S.creel.reduce((sum, f) => sum + f.value, 0);
  ctx.fillText(`You hold ${S.coins} coins · creel sells for ${creelValue} coins (ENTER on Sell)`, W / 2, y + 80);
  let rowY = y + 128;
  const rows = ['sell', ...GEAR_KEYS];
  rows.forEach((key, i) => {
    const selected = i === S.shopIndex;
    if (selected) {
      ctx.fillStyle = 'rgba(255,214,120,0.16)';
      ctx.beginPath(); ctx.roundRect(x + 28, rowY - 30, w - 56, 62, 10); ctx.fill();
    }
    ctx.textAlign = 'left';
    if (key === 'sell') {
      ctx.fillStyle = GOLD;
      ctx.font = '700 20px Georgia, serif';
      ctx.fillText(`Sell the creel (${S.creel.length} fish)`, x + 48, rowY);
      ctx.fillStyle = INK;
      ctx.font = '15px Georgia, serif';
      ctx.fillText(creelValue ? `Worth ${creelValue} coins, weighed and fair.` : 'Empty. The lake owes you a fish first.', x + 48, rowY + 24);
    } else {
      const gear = GEAR[key];
      const tier = S.gear[key];
      const next = gear.tiers[tier + 1];
      ctx.fillStyle = GOLD;
      ctx.font = '700 20px Georgia, serif';
      ctx.fillText(`${gear.label}: ${gear.tiers[tier].name}`, x + 48, rowY);
      ctx.fillStyle = INK;
      ctx.font = '15px Georgia, serif';
      ctx.fillText(next ? `Next: ${next.name} — ${next.price} coins · ${next.note}` : 'Finest there is. Nothing left to buy.', x + 48, rowY + 24);
    }
    rowY += 78;
  });
}

export function drawTitle(ctx, S, t) {
  if (S.phase !== 'title') return;
  ctx.fillStyle = 'rgba(10,14,26,0.38)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 92px Georgia, serif';
  ctx.fillText('Lantern Tide', W / 2, 238);
  ctx.fillStyle = INK;
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('One lake, one lantern, and whatever the dusk brings up.', W / 2, 282);
  ctx.font = '19px Georgia, serif';
  const lines = [
    'Pick a spot and a time — dawn, day, dusk and night fish differently.',
    'Hold to charge the cast, watch the bobber, strike on the plunge.',
    'Reel against the tension. Sell the creel, better your gear, chase the Lantern Koi.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 348 + i * 32));
  if (Math.sin(t * 3) > -0.35) {
    ctx.fillStyle = GOLD;
    ctx.font = '700 26px Georgia, serif';
    ctx.fillText('Press SPACE or click to fish', W / 2, 500);
  }
  ctx.fillStyle = 'rgba(243,234,214,0.8)';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('SPACE / mouse cast & strike · ← → spot · B shop · L log · M mute', W / 2, 548);
}

export function drawDayEnd(ctx, S) {
  if (S.phase !== 'dayend') return;
  const w = 560, h = 360, x = (W - w) / 2, y = 170;
  panel(ctx, x, y, w, h, 18);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 36px Georgia, serif';
  ctx.fillText(`Day ${S.day} is done`, W / 2, y + 64);
  ctx.fillStyle = INK;
  ctx.font = '20px Georgia, serif';
  const sold = S.creel.reduce((sum, f) => sum + f.value, 0);
  ctx.fillText(`Caught ${S.caughtToday} fish · best ${S.bestToday ? S.bestToday.toFixed(2) + ' kg' : '—'}`, W / 2, y + 124);
  ctx.fillText(`The creel sells overnight for ${sold} coins.`, W / 2, y + 162);
  ctx.fillText(`Purse after the sale: ${S.coins + sold} coins.`, W / 2, y + 200);
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText(S.caughtToday >= 8 ? 'The lantern burns proud tonight.' : 'The lake keeps its secrets a little longer.', W / 2, y + 258);
}

export function drawToast(ctx, S) {
  if (!S.toast || S.toastTime <= 0) return;
  ctx.font = '600 20px Georgia, serif';
  const w = ctx.measureText(S.toast).width + 48;
  panel(ctx, (W - w) / 2, 170, w, 46, 23);
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'center';
  ctx.fillText(S.toast, W / 2, 200);
}

export { WATER_Y };
