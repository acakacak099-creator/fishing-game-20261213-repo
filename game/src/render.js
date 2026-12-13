// Painting the lake: sky by the hour, water, dock, angler, line and fish.
// Everything is drawn with canvas shapes; there are no image files.

export const W = 1280;
export const H = 720;
export const WATER_Y = 438;

const PALETTES = [
  { hour: 6, sky: ['#2e3a5c', '#7d6a8a', '#e8a87c'], water: ['#33506b', '#1d3348'], hill: '#2c3a52' },
  { hour: 9, sky: ['#7db8dd', '#bfe0ee', '#f4ecd2'], water: ['#4d84a8', '#2c5a7d'], hill: '#4a6b5e' },
  { hour: 16, sky: ['#6fa8cf', '#c4dde8', '#f2e3bd'], water: ['#47799c', '#29516e'], hill: '#46685a' },
  { hour: 18.5, sky: ['#3a3560', '#a85d6e', '#f0a35e'], water: ['#3c4a6e', '#222f4c'], hill: '#2e3350' },
  { hour: 20, sky: ['#0d1428', '#1c2745', '#33406b'], water: ['#1a2a44', '#0e1a2e'], hill: '#141e33' },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',')})`;
}
export function paletteAt(hour) {
  let lo = PALETTES[0], hi = PALETTES[PALETTES.length - 1];
  for (let i = 0; i < PALETTES.length - 1; i++) {
    if (hour >= PALETTES[i].hour && hour <= PALETTES[i + 1].hour) { lo = PALETTES[i]; hi = PALETTES[i + 1]; break; }
  }
  const t = hi.hour === lo.hour ? 0 : (hour - lo.hour) / (hi.hour - lo.hour);
  return {
    sky: lo.sky.map((c, i) => mix(c, hi.sky[i], t)),
    water: lo.water.map((c, i) => mix(c, hi.water[i], t)),
    hill: mix(lo.hill, hi.hill, t),
  };
}

function ridge(ctx, baseY, amp, seed, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed) * amp + Math.sin(x * 0.011 + seed * 2) * amp * 0.4);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2 * s, y - 14 * s, 4 * s, 14 * s);
  for (let i = 0; i < 3; i++) {
    const w = (26 - i * 6) * s, top = y - (16 + i * 15) * s;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top + 18 * s);
    ctx.lineTo(x, top);
    ctx.lineTo(x + w / 2, top + 18 * s);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawSky(ctx, S, t) {
  const pal = paletteAt(S.hour);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.sky[0]); g.addColorStop(0.62, pal.sky[1]); g.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  // stars fade in after dusk
  const night = Math.max(0, Math.min(1, (S.hour - 18.6) / 1.2));
  if (night > 0) {
    ctx.fillStyle = `rgba(255,250,230,${0.85 * night})`;
    for (let i = 0; i < 90; i++) {
      const x = (i * 173) % W, y = (i * 97) % 300;
      const tw = 0.6 + 0.4 * Math.sin(t * 2 + i);
      ctx.globalAlpha = night * tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // sun by day, moon by night, both arcing
  const dayT = (S.hour - 6) / 14;
  const sunX = 140 + dayT * 1000, sunY = 360 - Math.sin(Math.min(1, Math.max(0, dayT)) * Math.PI) * 270;
  if (S.hour < 19.2) {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
    glow.addColorStop(0, 'rgba(255,214,140,0.95)');
    glow.addColorStop(0.25, 'rgba(255,180,100,0.45)');
    glow.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
    ctx.fillStyle = '#ffe3a3';
    ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath(); ctx.arc(1050, 105, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.sky[0];
    ctx.beginPath(); ctx.arc(1064, 96, 23, 0, Math.PI * 2); ctx.fill();
  }
  ridge(ctx, 392, 120, 1.7, pal.hill);
  ridge(ctx, 424, 62, 4.2, mix(pal.hill, '#101623', 0.45));
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 50 + ((i * 37) % 23);
    if (x > 300 && x < 360) continue;
    pine(ctx, x, WATER_Y - 4 - ((i * 13) % 16), 0.8 + ((i * 7) % 5) * 0.14, mix(pal.hill, '#0c1420', 0.55));
  }
  return pal;
}

export function drawWater(ctx, S, t, pal) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, pal.water[0]); g.addColorStop(1, pal.water[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun / moon glitter path
  const dayT = (S.hour - 6) / 14;
  const gx = S.hour < 19.2 ? 140 + dayT * 1000 : 1050;
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 6;
    const spread = 26 + i * 3.4;
    const x = gx + Math.sin(i * 12.9898) * spread + Math.sin(t * 1.7 + i * 1.3) * 7;
    const len = 14 + ((i * 29) % 38);
    ctx.fillStyle = S.hour < 19.2 ? 'rgba(255,205,130,0.34)' : 'rgba(220,232,255,0.3)';
    ctx.fillRect(x - len / 2, y, len, 2.4);
  }
  // gentle surface strokes
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 34; i++) {
    const x = (i * 211 + Math.sin(t * 0.6 + i) * 16) % W;
    const y = WATER_Y + 16 + ((i * 53) % 240);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 22, y - 3, x + 46, y);
    ctx.stroke();
  }
  // the deep hole reads darker
  const deep = ctx.createRadialGradient(1010, WATER_Y + 120, 10, 1010, WATER_Y + 120, 210);
  deep.addColorStop(0, 'rgba(4,10,24,0.55)');
  deep.addColorStop(1, 'rgba(4,10,24,0)');
  ctx.fillStyle = deep;
  ctx.fillRect(760, WATER_Y, 520, H - WATER_Y);
}

export function drawSpots(ctx, S, t) {
  // reed beds
  ctx.strokeStyle = '#3f6b3a';
  ctx.lineWidth = 3;
  for (let i = 0; i < 30; i++) {
    const x = 372 + i * 5.2 + Math.sin(i * 7) * 4;
    const sway = Math.sin(t * 1.3 + i * 0.7) * 5;
    const hgt = 58 + ((i * 17) % 44);
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 26);
    ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y - hgt * 0.5, x + sway, WATER_Y - hgt);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(x + sway - 2.5, WATER_Y - hgt - 14, 5, 17);
    }
  }
  // dock pilings in the water
  ctx.fillStyle = 'rgba(52,38,26,0.92)';
  for (const x of [652, 706, 762]) {
    ctx.fillRect(x, WATER_Y - 34, 13, 120);
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    ctx.fillRect(x, WATER_Y + 2, 13, 3);
    ctx.fillStyle = 'rgba(52,38,26,0.92)';
  }
  // aim markers while choosing a cast
  if (S.phase === 'aim' || S.phase === 'charge') {
    S.spots.forEach((spot, i) => {
      const active = i === S.spotIndex;
      const pulse = 1 + Math.sin(t * 3.4) * 0.08;
      ctx.strokeStyle = active ? 'rgba(255,214,120,0.95)' : 'rgba(255,255,255,0.4)';
      ctx.lineWidth = active ? 3 : 2;
      ctx.beginPath();
      ctx.ellipse(spot.x, WATER_Y + 34, 62 * pulse, 13 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = active ? '#ffd678' : 'rgba(255,255,255,0.75)';
      ctx.font = '600 17px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(spot.name, spot.x, WATER_Y + 76);
    });
  }
}

export function drawDockAndAngler(ctx, S, t) {
  // dock planks reaching from the left bank
  ctx.fillStyle = '#5a4230';
  ctx.fillRect(0, WATER_Y + 38, 318, 15);
  ctx.fillStyle = '#6d5138';
  for (let x = 6; x < 318; x += 42) ctx.fillRect(x, WATER_Y + 38, 38, 6);
  ctx.fillStyle = '#43301f';
  for (const x of [40, 150, 286]) ctx.fillRect(x, WATER_Y + 50, 14, 86);
  // tackle box and creel on the dock
  ctx.fillStyle = '#8a3b2e';
  ctx.fillRect(96, WATER_Y + 12, 52, 27);
  ctx.fillStyle = '#c9a24d';
  ctx.fillRect(96, WATER_Y + 23, 52, 4);
  ctx.fillStyle = '#a87f45';
  ctx.beginPath();
  ctx.moveTo(196, WATER_Y + 38); ctx.lineTo(202, WATER_Y + 14); ctx.lineTo(238, WATER_Y + 14); ctx.lineTo(244, WATER_Y + 38);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7c5a2c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(220, WATER_Y + 15, 15, Math.PI, 0); ctx.stroke();

  // the angler, a warm silhouette with a lantern
  const ax = 268, ay = WATER_Y + 38;
  const lean = S.phase === 'reel' ? -7 - S.tension * 0.05 : S.phase === 'charge' ? 5 : 0;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(lean * Math.PI / 180);
  ctx.fillStyle = '#23202e';
  ctx.fillRect(-7, -52, 9, 52);            // legs
  ctx.fillRect(4, -52, 9, 52);
  ctx.beginPath();                          // coat
  ctx.moveTo(-13, -52); ctx.lineTo(-9, -96); ctx.lineTo(13, -96); ctx.lineTo(16, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b98a';                // head
  ctx.beginPath(); ctx.arc(3, -106, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#37455e';                // hat
  ctx.fillRect(-13, -114, 32, 5);
  ctx.fillRect(-6, -126, 18, 13);
  ctx.fillStyle = '#b8452f';               // scarf
  ctx.fillRect(-6, -98, 18, 7);
  ctx.strokeStyle = '#23202e';             // arm reaching for the rod handle
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -88);
  ctx.quadraticCurveTo(24, -78, 17, -63);
  ctx.stroke();
  ctx.fillStyle = '#e8b98a';               // hand on the grip
  ctx.beginPath(); ctx.arc(17, -62, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // lantern glow on the dock post
  const flicker = 0.85 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05;
  const lg = ctx.createRadialGradient(318, WATER_Y - 6, 2, 318, WATER_Y - 6, 95);
  lg.addColorStop(0, `rgba(255,196,96,${0.75 * flicker})`);
  lg.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(218, WATER_Y - 106, 200, 200);
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(312, WATER_Y - 22, 12, 20);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(315, WATER_Y - 18, 6, 11);
}

export function rodTip(S) {
  const bend = S.phase === 'reel' ? S.tension * 0.55 : S.phase === 'charge' ? -S.power * 0.35 : 6;
  return { x: 268 + 148, y: WATER_Y - 148 + bend, handX: 282, handY: WATER_Y - 62 };
}

export function drawRodAndLine(ctx, S, t) {
  const tip = rodTip(S);
  ctx.strokeStyle = '#3a2c1e';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(tip.handX - 16, tip.handY + 12);
  ctx.quadraticCurveTo(tip.handX + 70, tip.handY - 62, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(tip.handX + 4, tip.handY + 6, 8, 0, Math.PI * 2); ctx.stroke();

  if (!S.bobber.visible) return;
  const b = S.bobber;
  const sag = S.phase === 'reel' ? 6 : 42;
  ctx.strokeStyle = S.phase === 'reel' && S.tension > 78 ? 'rgba(255,120,90,0.95)' : 'rgba(240,244,255,0.85)';
  ctx.lineWidth = S.phase === 'reel' ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + sag, b.x, b.y);
  ctx.stroke();
  if (S.phase !== 'reel') {
    // bobber: red over white, riding the ripple
    const dip = b.dip || 0;
    ctx.fillStyle = '#f4f1e8';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 8, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#d63c2e';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 2; i++) {
      const r = 14 + ((t * 26 + i * 15) % 30);
      ctx.globalAlpha = 0.55 * (1 - r / 46);
      ctx.beginPath(); ctx.ellipse(b.x, b.y + 5, r, r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

// A fish drawn from its species colours; used for shadows, the fight,
// and the catch card portrait.
export function drawFish(ctx, species, x, y, size, angle, alpha, flip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;
  const L = size, Hh = size * (species.shape === 'round' ? 0.52 : species.shape === 'eel' ? 0.2 : 0.36);
  if (species.glow) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, L * 0.85);
    g.addColorStop(0, 'rgba(255,196,96,0.75)');
    g.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-L, -L, L * 2, L * 2);
  }
  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.lineTo(-L * 0.68, -Hh * 0.72);
  ctx.quadraticCurveTo(-L * 0.58, 0, -L * 0.68, Hh * 0.72);
  ctx.closePath(); ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.46, 0);
  ctx.quadraticCurveTo(-L * 0.1, -Hh * 0.62, L * 0.3, -Hh * 0.3);
  ctx.quadraticCurveTo(L * 0.52, 0, L * 0.3, Hh * 0.3);
  ctx.quadraticCurveTo(-L * 0.1, Hh * 0.62, -L * 0.46, 0);
  ctx.fill();
  // dorsal + pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.12, -Hh * 0.42);
  ctx.quadraticCurveTo(L * 0.05, -Hh * 0.85, L * 0.2, -Hh * 0.36);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(L * 0.08, Hh * 0.18);
  ctx.quadraticCurveTo(L * 0.2, Hh * 0.55, L * 0.3, Hh * 0.2);
  ctx.closePath(); ctx.fill();
  // markings: stripes for trout/koi, whiskers for the cat
  if (species.shape === 'trout' || species.shape === 'koi' || species.shape === 'long') {
    ctx.fillStyle = species.fin;
    ctx.globalAlpha = alpha * 0.55;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(-L * 0.22 + i * L * 0.15, (i % 2 ? -1 : 1) * Hh * 0.14, L * 0.045, Hh * 0.3, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = alpha;
  }
  if (species.shape === 'cat') {
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = Math.max(1.4, size * 0.016);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.46, s * Hh * 0.12);
      ctx.quadraticCurveTo(L * 0.66, s * Hh * 0.3, L * 0.78, s * Hh * 0.52);
      ctx.stroke();
    }
  }
  // eye and gill
  ctx.fillStyle = '#14181f';
  ctx.beginPath(); ctx.arc(L * 0.34, -Hh * 0.12, Math.max(2, size * 0.035), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,24,31,0.35)';
  ctx.lineWidth = Math.max(1.2, size * 0.014);
  ctx.beginPath();
  ctx.arc(L * 0.22, 0, Hh * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.restore();
}

export function drawParticles(ctx, S) {
  for (const p of S.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
