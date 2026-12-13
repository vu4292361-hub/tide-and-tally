// TIDE & TALLY — the rules. One state machine for the whole day:
//   aim -> charge -> cast -> wait (nibbles, then BITE) -> fight
//   -> caught card -> aim ... -> dusk -> sell / shop -> next day
// Rendering and input only read this state and send intents in.

import { DAY, SPECIES, SPOTS, BAITS, UPGRADES, FIGHT, speciesById } from './config.js';
import { makeRng, range, pickWeighted, clamp } from './random.js';

export function newGame(seed) {
  return {
    seed,
    rng: makeRng(seed),
    phase: 'aim',            // aim|charge|cast|wait|bite|fight|caught|dusk
    day: 1,
    castsLeft: DAY.casts,
    castsToday: 0,
    coins: 0,
    earnedTotal: 0,
    spot: SPOTS[1],
    bait: BAITS[0],
    aimX: 620,               // where the player is aiming on the water
    power: 0,                // 0..1 while charging a cast
    powerDir: 1,
    bobber: null,            // {x, y, vx, vy, landed}
    waitT: 0,                // seconds until the bite
    nibbles: 0,
    nibbleT: 0,
    biteT: 0,                // seconds left in the hook window
    hooked: null,            // the fish on the line {species, kg, cm, value}
    fight: null,             // {distance, tension, stamina, slackT, surgeT, surging}
    creel: [],               // today's counted catches
    log: {},                 // speciesId -> {count, bestKg}
    upgrades: { line: 0, 'lure+': 0, creel: 0, reel: 0 },
    lastCatch: null,
    message: 'Hold SPACE or mouse to charge a cast — release to throw.',
    events: [],              // sound/particle cues drained by the shell
    time: 0,
    shadows: seedShadows(makeRng(seed ^ 0x9e3779b9)),
    bestToday: null,
    escaped: 0,
    snapped: 0,
  };
}

function seedShadows(rng) {
  const shadows = [];
  for (let i = 0; i < 7; i++) {
    shadows.push({
      x: range(rng, 300, 920),
      y: range(rng, 380, 600),
      vx: range(rng, -14, 14) || 8,
      size: range(rng, 16, 44),
      phase: range(rng, 0, Math.PI * 2),
      curious: 0,
    });
  }
  return shadows;
}

export function hourOfDay(game) {
  const used = game.castsToday + (game.phase === 'dusk' ? 1 : 0);
  const total = Math.max(1, DAY.casts + game.upgrades.creel * 3);
  return DAY.startHour + (DAY.endHour - DAY.startHour) * clamp(used / total, 0, 1);
}

export function tensionCap(game) {
  return FIGHT.tensionMax + game.upgrades.line * 18;
}

export function creelValue(game) {
  return game.creel.reduce((sum, c) => sum + c.value, 0);
}

export function creelWeight(game) {
  return game.creel.reduce((sum, c) => sum + c.kg, 0);
}

// --- intents -------------------------------------------------------------

export function setSpot(game, spotId) {
  if (game.phase !== 'aim') return;
  const spot = SPOTS.find((s) => s.id === spotId);
  if (spot) {
    game.spot = spot;
    game.message = `${spot.name} — ${spot.note}.`;
    game.events.push('click');
  }
}

export function cycleBait(game) {
  if (game.phase !== 'aim') return;
  const i = BAITS.indexOf(game.bait);
  game.bait = BAITS[(i + 1) % BAITS.length];
  game.message = `Bait: ${game.bait.name} — ${game.bait.note}.`;
  game.events.push('click');
}

export function pressDown(game) {
  if (game.phase === 'aim') {
    if (game.castsLeft <= 0) return;
    game.phase = 'charge';
    game.power = 0;
    game.powerDir = 1;
  } else if (game.phase === 'bite') {
    hookFish(game);
  } else if (game.phase === 'wait') {
    // Struck too early: the fish spooks and the cast is wasted.
    game.phase = 'aim';
    game.bobber = null;
    game.escaped += 1;
    game.message = 'Too early — it spooked. Wait for the ! and the splash.';
    game.events.push('spook');
    spendCast(game);
  } else if (game.phase === 'caught') {
    dismissCatch(game);
  }
}

export function pressUp(game) {
  if (game.phase === 'charge') throwCast(game);
}

function spendCast(game) {
  game.castsLeft -= 1;
  game.castsToday += 1;
  if (game.castsLeft <= 0 && game.phase === 'aim') {
    game.phase = 'dusk';
    game.message = 'Dusk. Sell the creel, visit the shop, then start tomorrow.';
    game.events.push('dusk');
  }
}

function throwCast(game) {
  const fromX = 196;
  const fromY = 238;
  const reach = 180 + game.power * 560;
  const targetX = clamp(fromX + reach, 300, 930);
  game.bobber = {
    x: fromX, y: fromY,
    vx: (targetX - fromX) / 0.85,
    vy: -330 - game.power * 130,
    landed: false,
    targetX,
  };
  game.phase = 'cast';
  game.message = '';
  game.events.push('cast');
}

function landBobber(game) {
  const bobber = game.bobber;
  bobber.landed = true;
  bobber.y = 306;
  // Deeper, farther casts meet rarer fish; bait and spot help too.
  const farBonus = clamp((bobber.x - 420) / 900, 0, 0.35);
  const speed = game.bait.biteSpeed * (game.spot.id === 'deep' ? 0.75 : 1);
  game.waitT = range(game.rng, 2.2, 5.2) / speed;
  game.nibbles = 0;
  game.nibbleT = range(game.rng, 0.7, 1.4);
  game.pendingRare = farBonus;
  game.phase = 'wait';
  game.message = 'Watch the bobber…';
  game.events.push('plop');
  for (const s of game.shadows) s.curious = 1;
}

export function rollSpecies(game) {
  const rare = game.spot.rareBonus + game.bait.rareBonus
    + game.upgrades['lure+'] * 0.04 + (game.pendingRare || 0);
  const pool = SPECIES.filter((s) => s.spots.includes(game.spot.id));
  return pickWeighted(game.rng, pool, (s) => {
    const base = [0, 34, 22, 11, 4.5, 1.1][s.rarity];
    return base * (1 + rare * (s.rarity - 1) * 2.2);
  });
}

export function rollCatch(game, species) {
  // Weight skews small; a trophy roll occasionally pushes near the cap.
  const t = Math.pow(game.rng(), 1.6);
  const kg = species.minKg + (species.maxKg - species.minKg) * t;
  const cm = Math.round(14 + Math.cbrt(kg) * 26 + game.rng() * 4);
  const value = Math.max(1, Math.round(kg * species.perKg * (0.9 + species.rarity * 0.12)));
  return { speciesId: species.id, name: species.name, rarity: species.rarity, kg, cm, value };
}

function hookFish(game) {
  const species = rollSpecies(game);
  game.hooked = rollCatch(game, species);
  game.fight = {
    distance: FIGHT.startDistance,
    tension: 42,
    stamina: 55 + species.fight * 55 + game.hooked.kg * 4,
    slackT: 0,
    surgeT: range(game.rng, 1.6, 3.0),
    surging: 0,
    strength: species.fight,
  };
  game.phase = 'fight';
  game.message = 'Hooked! Hold to reel — ease off when it surges.';
  game.events.push('hook');
}

function landFish(game) {
  const caught = game.hooked;
  const isNew = !game.log[caught.speciesId];
  caught.isNew = isNew;
  caught.day = game.day;
  game.creel.push(caught);
  const entry = game.log[caught.speciesId] || { count: 0, bestKg: 0 };
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, caught.kg);
  game.log[caught.speciesId] = entry;
  if (!game.bestToday || caught.value > game.bestToday.value) game.bestToday = caught;
  game.lastCatch = caught;
  game.hooked = null;
  game.fight = null;
  game.bobber = null;
  game.phase = 'caught';
  game.message = `${caught.name} — ${caught.kg.toFixed(2)} kg, worth ${caught.value} coins.`;
  game.events.push(caught.rarity >= 4 ? 'fanfare' : 'catch');
  spendCastButKeepCard(game);
}

function spendCastButKeepCard(game) {
  game.castsLeft -= 1;
  game.castsToday += 1;
}

export function dismissCatch(game) {
  if (game.phase !== 'caught') return;
  game.lastCatch = null;
  if (game.castsLeft <= 0) {
    game.phase = 'dusk';
    game.message = 'Dusk. Sell the creel, visit the shop, then start tomorrow.';
    game.events.push('dusk');
  } else {
    game.phase = 'aim';
    game.message = 'Cast again — or press L for the log & shop.';
  }
}

function loseFish(game, why) {
  game.hooked = null;
  game.fight = null;
  game.bobber = null;
  game.phase = 'aim';
  if (why === 'snap') {
    game.snapped += 1;
    game.message = 'The line snapped! Braided Line from the shop would hold.';
    game.events.push('snap');
  } else {
    game.escaped += 1;
    game.message = 'It shook free in the slack. Keep some tension on.';
    game.events.push('spook');
  }
  spendCast(game);
}

// --- shop & day rollover ---------------------------------------------------

export function sellCreel(game) {
  const value = creelValue(game);
  if (value <= 0) return 0;
  game.coins += value;
  game.earnedTotal += value;
  game.creel = [];
  game.message = `Sold the day's catch for ${value} coins.`;
  game.events.push('coin');
  return value;
}

export function buyUpgrade(game, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  if (!up || game.upgrades[up.id] >= up.max) return false;
  const cost = up.cost + game.upgrades[up.id] * 40;
  if (game.coins < cost) {
    game.message = `Need ${cost} coins for ${up.name} — sell some fish first.`;
    return false;
  }
  game.coins -= cost;
  game.upgrades[up.id] += 1;
  game.message = `${up.name} fitted (level ${game.upgrades[up.id]}).`;
  game.events.push('coin');
  return true;
}

export function upgradeCost(game, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  if (!up || game.upgrades[up.id] >= up.max) return null;
  return up.cost + game.upgrades[up.id] * 40;
}

export function nextDay(game) {
  if (game.phase !== 'dusk') return;
  sellCreel(game);
  game.day += 1;
  game.castsToday = 0;
  game.castsLeft = DAY.casts + game.upgrades.creel * 3;
  game.bestToday = null;
  game.phase = 'aim';
  game.message = `Day ${game.day}. The water is glassy — cast away.`;
  game.events.push('dawn');
}

export function logProgress(game) {
  const found = Object.keys(game.log).length;
  return { found, total: SPECIES.length };
}

// --- per-frame update --------------------------------------------------------

export function update(game, dt, holding) {
  game.time += dt;
  updateShadows(game, dt);

  if (game.phase === 'charge') {
    game.power += game.powerDir * dt * 1.15;
    if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
    if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
  } else if (game.phase === 'cast' && game.bobber) {
    const b = game.bobber;
    b.vy += 760 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= 306 && b.vy > 0) landBobber(game);
  } else if (game.phase === 'wait') {
    game.waitT -= dt;
    game.nibbleT -= dt;
    if (game.nibbleT <= 0 && game.waitT > 0.35) {
      game.nibbles += 1;
      game.nibbleT = range(game.rng, 0.6, 1.3);
      game.events.push('nibble');
    }
    if (game.waitT <= 0) {
      game.phase = 'bite';
      game.biteT = 0.95;
      game.message = 'BITE! Press SPACE / click NOW!';
      game.events.push('bite');
    }
  } else if (game.phase === 'bite') {
    game.biteT -= dt;
    if (game.biteT <= 0) {
      game.phase = 'aim';
      game.bobber = null;
      game.escaped += 1;
      game.message = 'It stole the bait. Strike the instant you see !';
      game.events.push('spook');
      spendCast(game);
    }
  } else if (game.phase === 'fight' && game.fight) {
    updateFight(game, dt, holding);
  }
}

function updateFight(game, dt, holding) {
  const f = game.fight;
  const cap = tensionCap(game);
  f.surgeT -= dt;
  if (f.surgeT <= 0) {
    f.surging = f.surging > 0 ? 0 : range(game.rng, 0.7, 1.4);
    f.surgeT = f.surging > 0 ? f.surging : range(game.rng, 1.4, 2.8);
    if (f.surging > 0) game.events.push('surge');
  }
  const surge = f.surging > 0 ? 1.9 : 1;
  if (holding) {
    const reel = FIGHT.reelRate * (1 + game.upgrades.reel * 0.18);
    f.distance -= reel * dt * (f.stamina > 0 ? 0.55 : 1);
    f.tension += (30 + f.strength * 26) * surge * dt;
    if (f.tension >= FIGHT.greenLow && f.tension <= FIGHT.greenHigh) {
      f.stamina -= 26 * dt;               // sweet spot tires it fastest
    } else {
      f.stamina -= 10 * dt;
    }
    game.events.push('reel');
  } else {
    f.tension -= 46 * dt;
    f.distance += FIGHT.runRate * f.strength * surge * dt * (f.stamina > 0 ? 1 : 0.35);
    f.stamina -= 3 * dt;
  }
  f.distance = clamp(f.distance, 0, 60);
  f.stamina = Math.max(0, f.stamina);
  if (f.tension < 6) {
    f.slackT += dt;
    if (f.slackT > FIGHT.slackLimit) return loseFish(game, 'slack');
  } else {
    f.slackT = 0;
  }
  if (f.tension >= cap) return loseFish(game, 'snap');
  f.tension = clamp(f.tension, 0, cap);
  if (f.distance <= 0.5) return landFish(game);
  if (f.distance >= 59) return loseFish(game, 'slack');
}

function updateShadows(game, dt) {
  for (const s of game.shadows) {
    s.phase += dt * 2.2;
    if (s.curious > 0 && game.bobber && game.bobber.landed) {
      const dx = game.bobber.x - s.x;
      s.x += clamp(dx, -1, 1) * 26 * dt;
      s.y += clamp(360 + (s.size % 90) - s.y, -1, 1) * 12 * dt;
      s.curious = Math.max(0, s.curious - dt * 0.12);
    } else {
      s.x += s.vx * dt;
      if (s.x < 280) s.vx = Math.abs(s.vx);
      if (s.x > 930) s.vx = -Math.abs(s.vx);
    }
  }
}

export function describeSpecies(id) {
  const s = speciesById(id);
  return `${s.name} · ${s.minKg}–${s.maxKg} kg · ${s.perKg} coins/kg`;
}
