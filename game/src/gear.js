// The tackle shop: rods forgive tension, lures tilt rarity,
// bait hurries the bite, a bigger creel holds a longer day.

export const GEAR = {
  rod: {
    label: 'Rod',
    tiers: [
      { name: 'Willow Switch', price: 0, tensionCap: 100, reelSpeed: 1.0, note: 'Bends like a promise.' },
      { name: 'Split-Cane Rod', price: 45, tensionCap: 125, reelSpeed: 1.15, note: 'Forgives a heavy hand.' },
      { name: 'Lanternwood Rod', price: 130, tensionCap: 155, reelSpeed: 1.32, note: 'Built for the deep hole.' },
    ],
  },
  lure: {
    label: 'Lure',
    tiers: [
      { name: 'Plain Hook', price: 0, note: 'Whatever swims by.' },
      { name: 'Copper Spoon', price: 35, note: 'Flashes. Rare fish notice.' },
      { name: 'Glow Moth Lure', price: 110, note: 'Dusk and night fish rise to it.' },
    ],
  },
  bait: {
    label: 'Bait',
    tiers: [
      { name: 'Bread Crust', price: 0, biteSpeed: 1.0, note: 'Slow, honest.' },
      { name: 'Garden Worms', price: 25, biteSpeed: 1.45, note: 'Bites come sooner.' },
      { name: 'Honeyed Grubs', price: 80, biteSpeed: 2.0, note: 'The lake queues up.' },
    ],
  },
  creel: {
    label: 'Creel',
    tiers: [
      { name: 'Canvas Sack', price: 0, capacity: 8, note: 'Holds 8 fish.' },
      { name: 'Wicker Creel', price: 40, capacity: 14, note: 'Holds 14 fish.' },
      { name: 'Cold-Box Creel', price: 100, capacity: 24, note: 'Holds 24 fish.' },
    ],
  },
};

export const GEAR_KEYS = Object.keys(GEAR);
