// TIDE & TALLY — every tunable number and table in one place:
// the species that swim here, the spots, the baits, the shop,
// and how a day is scored. Pure data, no logic.

export const VIEW = { width: 960, height: 640, waterY: 300, dockX: 150 };

export const DAY = {
  casts: 12,          // casts before dusk ends the day
  goalCoins: 500,     // season goal shown on the tally board
  startHour: 6,       // dawn
  endHour: 19,        // dusk
};

// rarity: 1 common .. 5 legendary. weight in kg, value in coins per kg.
export const SPECIES = [
  { id: 'minnow',   name: 'Dawn Minnow',    rarity: 1, minKg: 0.05, maxKg: 0.30, perKg: 6,   fight: 0.25, color: '#b8c9c4', belly: '#e8f0ea', spots: ['shallows', 'dock', 'deep'] },
  { id: 'dace',     name: 'Silver Dace',    rarity: 1, minKg: 0.10, maxKg: 0.55, perKg: 9,   fight: 0.35, color: '#c3d2dd', belly: '#f2f7fa', spots: ['shallows', 'dock'] },
  { id: 'perch',    name: 'Reed Perch',     rarity: 2, minKg: 0.25, maxKg: 1.10, perKg: 14,  fight: 0.50, color: '#7fa653', belly: '#e6e3b8', spots: ['shallows', 'dock'] },
  { id: 'bream',    name: 'Copper Bream',   rarity: 2, minKg: 0.40, maxKg: 1.80, perKg: 16,  fight: 0.45, color: '#b07a45', belly: '#ecd9ae', spots: ['dock', 'deep'] },
  { id: 'carp',     name: 'Moss Carp',      rarity: 2, minKg: 0.80, maxKg: 3.20, perKg: 13,  fight: 0.65, color: '#6d7f4e', belly: '#d8dcb4', spots: ['shallows', 'deep'] },
  { id: 'trout',    name: 'Ember Trout',    rarity: 3, minKg: 0.50, maxKg: 2.40, perKg: 30,  fight: 0.80, color: '#c96f4a', belly: '#f6ddba', spots: ['shallows', 'deep'] },
  { id: 'eel',      name: 'Glass Eel',      rarity: 3, minKg: 0.30, maxKg: 1.40, perKg: 38,  fight: 0.70, color: '#9fc6c0', belly: '#eef7f2', spots: ['deep', 'dock'] },
  { id: 'catfish',  name: 'Night Catfish',  rarity: 3, minKg: 1.50, maxKg: 5.50, perKg: 24,  fight: 0.95, color: '#4d5a6b', belly: '#b9c2cc', spots: ['deep'] },
  { id: 'tench',    name: 'Golden Tench',   rarity: 4, minKg: 0.90, maxKg: 3.00, perKg: 55,  fight: 0.85, color: '#d9a93c', belly: '#f7e7b0', spots: ['shallows', 'deep'] },
  { id: 'pike',     name: 'Storm Pike',     rarity: 4, minKg: 2.00, maxKg: 7.00, perKg: 48,  fight: 1.15, color: '#5d7d74', belly: '#dfe8d8', spots: ['deep', 'dock'] },
  { id: 'sturgeon', name: 'Pearl Sturgeon', rarity: 4, minKg: 3.00, maxKg: 9.00, perKg: 70,  fight: 1.05, color: '#8b93a8', belly: '#eceef4', spots: ['deep'] },
  { id: 'moonkoi',  name: 'Moon Koi',       rarity: 5, minKg: 1.20, maxKg: 3.60, perKg: 160, fight: 1.25, color: '#e3cfa3', belly: '#f7ecd2', spots: ['shallows', 'dock', 'deep'] },
];

export const SPOTS = [
  { id: 'shallows', name: 'Reed Shallows', key: '1', depth: 'shallow', rareBonus: 0.00, note: 'calm water, quick bites' },
  { id: 'dock',     name: 'Old Dock',      key: '2', depth: 'mid',     rareBonus: 0.03, note: 'steady, all-round' },
  { id: 'deep',     name: 'Deep Channel',  key: '3', depth: 'deep',    rareBonus: 0.08, note: 'slow bites, big fish' },
];

export const BAITS = [
  { id: 'worm',  name: 'Garden Worm',  rareBonus: 0.00, biteSpeed: 1.00, note: 'trusty, bites fast' },
  { id: 'bread', name: 'Honey Bread',  rareBonus: 0.02, biteSpeed: 0.85, note: 'sweet, draws carp' },
  { id: 'lure',  name: 'Glow Lure',    rareBonus: 0.07, biteSpeed: 0.70, note: 'rare fish notice it' },
];

export const UPGRADES = [
  { id: 'line',   name: 'Braided Line',  cost: 60,  max: 3, note: '+18 line strength each' },
  { id: 'lure+',  name: 'Lucky Charm',   cost: 90,  max: 3, note: '+4% rare fish each' },
  { id: 'creel',  name: 'Big Creel',     cost: 70,  max: 3, note: '+3 casts a day each' },
  { id: 'reel',   name: 'Smooth Reel',   cost: 80,  max: 3, note: 'reel in 18% faster each' },
];

export const FIGHT = {
  tensionMax: 100,       // line snaps at the cap (raised by Braided Line)
  reelRate: 26,          // metres per second pulled in while holding
  runRate: 15,           // metres per second the fish takes back
  startDistance: 34,     // metres of line out when the fight starts
  slackLimit: 2.6,       // seconds of near-zero tension before it shakes free
  greenLow: 35,          // sweet-spot tension band: stamina drains fastest
  greenHigh: 78,
};

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

export function rarityStars(rarity) {
  return '★'.repeat(rarity) + '☆'.repeat(5 - rarity);
}

export function rarityName(rarity) {
  return ['', 'common', 'uncommon', 'rare', 'epic', 'LEGENDARY'][rarity] || '';
}
