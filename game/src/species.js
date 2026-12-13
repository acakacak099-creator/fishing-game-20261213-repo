// The lake's fish: where each species feeds, when, how hard it fights,
// and what the shop pays for it. Rarity is earned by reading spot + time.

export const SPOTS = [
  { id: 'reeds', name: 'Reed Beds', x: 430, hint: 'Shallow and weedy. Small fish, fast bites.' },
  { id: 'dock', name: 'Old Dock Pilings', x: 700, hint: 'Shade and structure. Steady, honest fish.' },
  { id: 'deep', name: 'The Deep Hole', x: 1010, hint: 'Cold and dark. Slow bites, heavy fish.' },
];

export const SPECIES = [
  { id: 'sunperch', name: 'Sunperch', rarity: 'common', spots: ['reeds', 'dock'], times: ['dawn', 'day', 'dusk'],
    weight: [0.2, 0.9], price: 6, fight: 0.35, body: '#e8a33d', belly: '#f6d488', fin: '#b96a1e', shape: 'round' },
  { id: 'reedling', name: 'Reedling', rarity: 'common', spots: ['reeds'], times: ['dawn', 'day'],
    weight: [0.1, 0.5], price: 4, fight: 0.25, body: '#7fae56', belly: '#cfe3a8', fin: '#4c7a33', shape: 'slim' },
  { id: 'mudcat', name: 'Mudcat', rarity: 'common', spots: ['dock', 'deep'], times: ['day', 'dusk', 'night'],
    weight: [0.8, 2.6], price: 9, fight: 0.55, body: '#6b5a73', belly: '#b9a8c4', fin: '#463a52', shape: 'cat' },
  { id: 'pikefin', name: 'Pikefin', rarity: 'uncommon', spots: ['reeds', 'dock'], times: ['dawn', 'dusk'],
    weight: [0.7, 2.2], price: 14, fight: 0.8, body: '#4d8f7b', belly: '#d8e8c8', fin: '#2c5f4e', shape: 'long' },
  { id: 'glass_eel', name: 'Glass Eel', rarity: 'uncommon', spots: ['deep', 'dock'], times: ['dusk', 'night'],
    weight: [0.3, 1.1], price: 18, fight: 0.7, body: '#a8c8d8', belly: '#eaf6fb', fin: '#6d97ad', shape: 'eel' },
  { id: 'ember_trout', name: 'Ember Trout', rarity: 'rare', spots: ['deep'], times: ['dawn', 'dusk'],
    weight: [1.2, 3.4], price: 32, fight: 1.05, body: '#c65b39', belly: '#f2c094', fin: '#7e3320', shape: 'trout' },
  { id: 'mooncarp', name: 'Mooncarp', rarity: 'rare', spots: ['dock', 'deep'], times: ['night'],
    weight: [1.8, 4.6], price: 40, fight: 0.95, body: '#8d9fc4', belly: '#e6ecfa', fin: '#55648f', shape: 'round' },
  { id: 'lantern_koi', name: 'Lantern Koi', rarity: 'legendary', spots: ['deep'], times: ['dusk', 'night'],
    weight: [2.4, 5.8], price: 120, fight: 1.35, body: '#f2e3c9', belly: '#fff8ea', fin: '#d96f32', shape: 'koi', glow: true },
];

export function timeOfDay(hour) {
  if (hour < 8) return 'dawn';
  if (hour < 17) return 'day';
  if (hour < 19.5) return 'dusk';
  return 'night';
}

// Pick the fish that takes the bait: spot and time gate the pool,
// lure quality tilts it toward the rare end.
export function pickFish(spotId, hour, lureTier, rng) {
  const tod = timeOfDay(hour);
  const pool = SPECIES.filter((s) => s.spots.includes(spotId) && s.times.includes(tod));
  const fallback = SPECIES.filter((s) => s.spots.includes(spotId));
  const choices = pool.length ? pool : fallback;
  const rarityWeight = { common: 10, uncommon: 5, rare: 2.2, legendary: 0.55 };
  let total = 0;
  const weights = choices.map((s) => {
    const tilt = s.rarity === 'common' ? 1 : 1 + lureTier * 0.9;
    const w = rarityWeight[s.rarity] * tilt;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < choices.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return choices[i];
  }
  return choices[choices.length - 1];
}

export function rollWeight(species, rng) {
  const [lo, hi] = species.weight;
  const t = Math.pow(rng(), 1.6); // most fish modest, a few lunkers
  return Math.round((lo + (hi - lo) * t) * 100) / 100;
}
