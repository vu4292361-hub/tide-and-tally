// Screenshot staging (?shot=cover|bite|catch|dusk&seed=N).
// Each scene is reached by playing the real rules forward —
// rolling real catches into the creel and log, hooking a real
// fish — then freezing the moment the shutter needs.

import { speciesById } from './config.js';
import { rollCatch } from './state.js';

function bankCatch(game, speciesId, kgBoost = 0) {
  const species = speciesById(speciesId);
  const caught = rollCatch(game, species);
  if (kgBoost) {
    caught.kg = Math.min(species.maxKg, caught.kg + kgBoost);
    caught.value = Math.max(1, Math.round(caught.kg * species.perKg * (0.9 + species.rarity * 0.12)));
  }
  caught.isNew = !game.log[speciesId];
  caught.day = game.day;
  game.creel.push(caught);
  const entry = game.log[speciesId] || { count: 0, bestKg: 0 };
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, caught.kg);
  game.log[speciesId] = entry;
  if (!game.bestToday || caught.value > game.bestToday.value) game.bestToday = caught;
  game.castsToday += 1;
  game.castsLeft -= 1;
  return caught;
}

function morningCreel(game) {
  bankCatch(game, 'perch', 0.4);
  bankCatch(game, 'bream', 0.7);
  bankCatch(game, 'trout', 0.9);
  bankCatch(game, 'carp', 1.1);
  bankCatch(game, 'tench', 0.8);
  game.coins = 132;
  game.earnedTotal = 132;
}

export function stageShot(game, name) {
  if (name === 'cover') {
    // Mid-fight with a Pearl Sturgeon leaping on the line, the
    // morning's catch already counted in the tally sidebar.
    morningCreel(game);
    game.spot = game.spot.id === 'deep' ? game.spot : { id: 'deep', name: 'Deep Channel', key: '3', depth: 'deep', rareBonus: 0.08, note: 'slow bites, big fish' };
    game.bait = { id: 'lure', name: 'Glow Lure', rareBonus: 0.07, biteSpeed: 0.7, note: 'rare fish notice it' };
    const species = speciesById('sturgeon');
    game.hooked = rollCatch(game, species);
    game.hooked.kg = 6.84;
    game.hooked.cm = 118;
    game.hooked.value = Math.round(6.84 * species.perKg * 1.38);
    game.fight = { distance: 21, tension: 58, stamina: 64, slackT: 0, surgeT: 2.4, surging: 0, strength: species.fight };
    game.bobber = { x: 640, y: 312, vx: 0, vy: 0, landed: true, targetX: 640 };
    game.phase = 'fight';
    game.time = 2.05; // fish at the top of its leap
    game.message = 'Hooked! Hold to reel — ease off when it surges.';
    return { freeze: true };
  }
  if (name === 'bite') {
    bankCatch(game, 'dace');
    bankCatch(game, 'perch', 0.3);
    game.bobber = { x: 688, y: 315, vx: 0, vy: 0, landed: true, targetX: 688 };
    game.phase = 'bite';
    game.biteT = 0.9;
    game.nibbles = 2;
    game.time = 4.4;
    game.message = 'BITE! Press SPACE / click NOW!';
    return { freeze: true };
  }
  if (name === 'catch') {
    morningCreel(game);
    const caught = bankCatch(game, 'moonkoi', 1.6);
    caught.isNew = true;
    game.lastCatch = caught;
    game.phase = 'caught';
    game.time = 6.1;
    game.message = `${caught.name} — ${caught.kg.toFixed(2)} kg, worth ${caught.value} coins.`;
    return { freeze: true, showCard: true };
  }
  if (name === 'dusk') {
    morningCreel(game);
    bankCatch(game, 'pike', 2.2);
    bankCatch(game, 'eel', 0.5);
    bankCatch(game, 'catfish', 1.8);
    game.castsLeft = 0;
    game.castsToday = 12;
    game.phase = 'dusk';
    game.time = 8.8;
    game.message = 'Dusk. Sell the creel, visit the shop, then start tomorrow.';
    return { freeze: true, openShop: true };
  }
  return { freeze: false };
}
