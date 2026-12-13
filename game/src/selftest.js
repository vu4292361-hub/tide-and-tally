// Headless verification behind `node main.ts --self-test`:
// seeded determinism, the full cast->bite->fight->catch loop
// played by a simple bot, shop maths, and day rollover.

import { SPECIES, SPOTS, BAITS } from './config.js';
import {
  newGame, update, pressDown, pressUp, setSpot, cycleBait,
  sellCreel, buyUpgrade, upgradeCost, nextDay, creelValue,
  rollSpecies, rollCatch, logProgress, tensionCap, dismissCatch,
} from './state.js';

function botCast(game) {
  // Charge to a healthy power, throw, wait out nibbles, strike
  // on the bite, then reel with tension-aware easing.
  pressDown(game);
  let guard = 0;
  while (game.phase === 'charge' && guard++ < 200) {
    update(game, 1 / 60, true);
    if (game.power >= 0.72) pressUp(game);
  }
  guard = 0;
  while ((game.phase === 'cast' || game.phase === 'wait') && guard++ < 60 * 30) {
    update(game, 1 / 60, false);
  }
  if (game.phase === 'bite') pressDown(game);
  guard = 0;
  while (game.phase === 'fight' && guard++ < 60 * 60) {
    const f = game.fight;
    const holding = f.tension < 62 && f.surging <= 0;
    update(game, 1 / 60, holding);
  }
  if (game.phase === 'caught') dismissCatch(game);
}

export async function runSelfTest() {
  const checks = [];
  const check = (name, ok) => checks.push([name, Boolean(ok)]);

  // determinism: same seed, same species rolls
  const a = newGame(42);
  const b = newGame(42);
  const rollsA = Array.from({ length: 12 }, () => rollSpecies(a).id).join(',');
  const rollsB = Array.from({ length: 12 }, () => rollSpecies(b).id).join(',');
  check('seeded species rolls are deterministic', rollsA === rollsB);

  // every species is reachable from some spot, weights in range
  let inRange = true;
  const g0 = newGame(7);
  for (const species of SPECIES) {
    for (let i = 0; i < 40; i++) {
      const c = rollCatch(g0, species);
      if (c.kg < species.minKg || c.kg > species.maxKg || c.value < 1) inRange = false;
    }
  }
  check('catch weights and values stay in species ranges', inRange);
  check('all 12 species live at a spot',
    SPECIES.every((s) => s.spots.length > 0) && SPECIES.length === 12);
  check('spots and baits are complete', SPOTS.length === 3 && BAITS.length === 3);

  // a bot plays a whole day: casts get spent, fish get counted
  const game = newGame(1234);
  let casts = 0;
  while (game.phase !== 'dusk' && casts < 20) {
    botCast(game);
    casts += 1;
  }
  check('bot finishes the day at dusk', game.phase === 'dusk');
  check('bot lands counted catches', game.creel.length >= 3);
  check('catches enter the species log', logProgress(game).found >= 2);
  check('creel value is the sum of catch values',
    creelValue(game) === game.creel.reduce((s, c) => s + c.value, 0));

  // selling and shopping
  const before = game.coins;
  const sold = sellCreel(game);
  check('selling pays the creel value into coins',
    sold > 0 && game.coins === before + sold && game.creel.length === 0);
  game.coins += 500;
  const capBefore = tensionCap(game);
  const cost = upgradeCost(game, 'line');
  check('buying Braided Line raises the tension cap',
    buyUpgrade(game, 'line') && tensionCap(game) === capBefore + 18 && cost > 0);
  check('upgrade cost rises with level', upgradeCost(game, 'line') > cost);
  game.coins = 0;
  check('cannot buy what you cannot afford', buyUpgrade(game, 'reel') === false);

  // next day resets casts and keeps the log
  const foundBefore = logProgress(game).found;
  nextDay(game);
  check('next day restores casts and keeps the log',
    game.day === 2 && game.castsLeft >= 12 && logProgress(game).found === foundBefore
    && game.phase === 'aim');

  // early strike spooks; spot/bait switching only while aiming
  const g2 = newGame(99);
  setSpot(g2, 'deep');
  cycleBait(g2);
  check('spot and bait switch while aiming',
    g2.spot.id === 'deep' && g2.bait.id === 'bread');
  pressDown(g2);
  update(g2, 0.5, true);
  pressUp(g2);
  let guard = 0;
  while (g2.phase === 'cast' && guard++ < 300) update(g2, 1 / 60, false);
  const castsBefore = g2.castsLeft;
  if (g2.phase === 'wait') pressDown(g2);
  check('striking during nibbles spooks the fish and spends the cast',
    g2.phase === 'aim' && g2.castsLeft === castsBefore - 1 && g2.escaped === 1);

  // tension snap: hold forever against a strong fish
  const g3 = newGame(5);
  pressDown(g3);
  update(g3, 0.6, true);
  pressUp(g3);
  guard = 0;
  while (g3.phase !== 'bite' && guard++ < 60 * 30) update(g3, 1 / 60, false);
  if (g3.phase === 'bite') pressDown(g3);
  guard = 0;
  while (g3.phase === 'fight' && guard++ < 60 * 30) update(g3, 1 / 60, true);
  check('holding through every surge snaps or lands, never hangs',
    g3.phase === 'aim' || g3.phase === 'caught' || g3.phase === 'dusk');

  let allPass = true;
  for (const [name, ok] of checks) {
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
    if (!ok) allPass = false;
  }
  console.log(allPass ? `ALL PASS (${checks.length})` : 'SOME CHECKS FAILED');
  return allPass;
}
