// TIDE & TALLY — the shell: canvas loop, keyboard/mouse intents,
// the tally sidebar, catch card, log & shop panel, and particles.
// All rules live in src/state.js; all drawing in src/render.js.

import { DAY, SPECIES, SPOTS, UPGRADES, rarityStars, rarityName, speciesById } from './src/config.js';
import {
  newGame, update, pressDown, pressUp, setSpot, cycleBait,
  sellCreel, buyUpgrade, upgradeCost, nextDay, creelValue,
  creelWeight, logProgress, dismissCatch,
} from './src/state.js';
import { drawScene, drawFishShape } from './src/render.js';
import { playEvent, setMuted, isMuted } from './src/audio.js';
import { stageShot } from './src/shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
let game = newGame(seed);
const staged = params.get('shot') ? stageShot(game, params.get('shot')) : { freeze: false };

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const fx = { particles: [] };
let holding = false;
let shopOpen = Boolean(staged.openShop);
let lastHudKey = '';

const el = (id) => document.getElementById(id);
const els = {
  day: el('hud-day'), casts: el('hud-casts'), coins: el('hud-coins'),
  creel: el('hud-creel'), message: el('message'),
  goalText: el('goal-text'), goalFill: el('goal-fill'),
  creelList: el('creel-list'), tallyTotal: el('tally-total'),
  logGrid: el('log-grid'), logCount: el('log-count'),
  spotRow: el('spot-row'), baitBtn: el('bait-btn'),
  card: el('catch-card'), stamp: el('catch-stamp'),
  catchName: el('catch-name'), catchStars: el('catch-stars'),
  catchDetail: el('catch-detail'), catchValue: el('catch-value'),
  shop: el('shop'), shopSummary: el('shop-summary'),
  shopLog: el('shop-log'), shopItems: el('shop-items'),
  sellBtn: el('sell-btn'), nextDayBtn: el('next-day-btn'),
  help: el('help'), muteBtn: el('mute-btn'),
};

// --- spot buttons -----------------------------------------------------------
for (const spot of SPOTS) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = `${spot.key} · ${spot.name}`;
  btn.dataset.spot = spot.id;
  btn.title = spot.note;
  btn.addEventListener('click', () => { setSpot(game, spot.id); refresh(true); });
  els.spotRow.appendChild(btn);
}

function splash(x, y, n, color = 'rgba(230,245,250,0.9)', spread = 90) {
  for (let i = 0; i < n; i++) {
    fx.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * spread * 2,
      vy: -Math.random() * 150 - 30,
      r: 1.6 + Math.random() * 2.6,
      life: 0.7, maxLife: 0.7, color,
    });
  }
}

function sparkle(x, y) {
  for (let i = 0; i < 26; i++) {
    fx.particles.push({
      x: x + (Math.random() - 0.5) * 120,
      y: y + (Math.random() - 0.5) * 60,
      vx: (Math.random() - 0.5) * 40,
      vy: -30 - Math.random() * 60,
      r: 2 + Math.random() * 2.4,
      life: 1.1, maxLife: 1.1, color: '#ffd94d',
    });
  }
}

function drainEvents() {
  for (const name of game.events.splice(0)) {
    playEvent(name);
    const b = game.bobber;
    if ((name === 'plop' || name === 'bite' || name === 'hook' || name === 'surge') && b) {
      splash(b.x, 312, name === 'plop' ? 16 : 26);
    }
    if (name === 'catch' || name === 'fanfare') {
      splash(300, 312, 34);
      if (name === 'fanfare') sparkle(480, 250);
    }
    if (name === 'coin') sparkle(850, 90);
    if (name === 'dusk' && !staged.freeze) openShop();
  }
}

// --- HUD / sidebar ------------------------------------------------------------

function refresh(force = false) {
  const key = [
    game.day, game.castsLeft, game.coins, game.creel.length,
    game.phase, game.message, game.spot.id, game.bait.id,
    game.earnedTotal, Object.keys(game.log).length,
    game.lastCatch ? game.lastCatch.name : '',
  ].join('|');
  if (!force && key === lastHudKey) return;
  lastHudKey = key;

  els.day.textContent = game.day;
  els.casts.textContent = game.castsLeft;
  els.coins.textContent = game.coins;
  els.creel.textContent = `${game.creel.length} fish · ${creelValue(game)}c`;
  els.message.textContent = game.message;
  els.goalText.textContent = `${game.earnedTotal} / ${DAY.goalCoins} coins earned`;
  els.goalFill.style.width = `${Math.min(100, (game.earnedTotal / DAY.goalCoins) * 100)}%`;
  els.baitBtn.textContent = `Bait: ${game.bait.name} (B)`;
  for (const btn of els.spotRow.children) {
    btn.classList.toggle('active', btn.dataset.spot === game.spot.id);
  }

  if (game.creel.length === 0) {
    els.creelList.innerHTML = '<li class="empty">No fish yet. The water is waiting.</li>';
  } else {
    els.creelList.innerHTML = game.creel.map((c, i) => {
      const cls = c.rarity >= 5 ? 'legendary' : c.rarity >= 3 ? 'rare' : '';
      return `<li class="${cls}"><span>${i + 1}. ${c.name}</span>`
        + `<span>${c.kg.toFixed(2)} kg · ${c.value}c</span></li>`;
    }).join('');
  }
  const best = game.bestToday
    ? ` · best: ${game.bestToday.name} (${game.bestToday.value}c)` : '';
  els.tallyTotal.textContent = game.creel.length
    ? `Counted: ${game.creel.length} fish, ${creelWeight(game).toFixed(2)} kg, `
      + `worth ${creelValue(game)} coins${best}`
    : '';

  const progress = logProgress(game);
  els.logCount.textContent = `— ${progress.found} / ${progress.total} species`;
  els.logGrid.innerHTML = SPECIES.map((s) => {
    const entry = game.log[s.id];
    const swatch = entry ? s.color : '#cbbd97';
    const label = entry ? s.name : '? ? ?';
    const sub = entry ? `×${entry.count} · best ${entry.bestKg.toFixed(2)}kg` : rarityName(s.rarity);
    return `<div class="log-cell${entry ? ' found' : ''}">`
      + `<span class="swatch" style="background:${swatch}"></span>${label}<br>${sub}</div>`;
  }).join('');

  refreshCard();
  if (shopOpen) refreshShop();
}

function refreshCard() {
  const caught = game.lastCatch;
  const show = game.phase === 'caught' && caught;
  els.card.classList.toggle('hidden', !show);
  if (!show) return;
  const species = speciesById(caught.speciesId);
  els.stamp.textContent = caught.isNew ? 'NEW SPECIES!' : rarityName(caught.rarity).toUpperCase();
  els.catchName.textContent = caught.name;
  els.catchStars.textContent = rarityStars(caught.rarity);
  els.catchDetail.textContent = `${caught.kg.toFixed(2)} kg · ${caught.cm} cm · ${rarityName(caught.rarity)}`;
  els.catchValue.textContent = `worth ${caught.value} coins — catch #${game.creel.length} today`;
  const fishCtx = el('catch-fish').getContext('2d');
  fishCtx.clearRect(0, 0, 340, 150);
  const size = Math.min(105, 52 + caught.kg * 9);
  drawFishShape(fishCtx, 170, 76, size, species.color, species.belly, 1, 0.7);
}

// --- log & shop -----------------------------------------------------------------

function openShop() {
  shopOpen = true;
  els.shop.classList.remove('hidden');
  refreshShop();
}

function closeShop() {
  shopOpen = false;
  els.shop.classList.add('hidden');
}

function refreshShop() {
  const progress = logProgress(game);
  els.shopSummary.textContent =
    `Day ${game.day} · ${game.coins} coins in pocket · creel holds `
    + `${game.creel.length} fish worth ${creelValue(game)} coins `
    + `(${creelWeight(game).toFixed(2)} kg) · species log ${progress.found}/${progress.total} `
    + `· season earnings ${game.earnedTotal}/${DAY.goalCoins} coins.`;
  els.shopLog.innerHTML = SPECIES.map((s) => {
    const entry = game.log[s.id];
    if (!entry) {
      return `<div class="shop-log-cell"><b>? ? ?</b>${rarityStars(s.rarity)} ${rarityName(s.rarity)}<br>not caught yet</div>`;
    }
    return `<div class="shop-log-cell found"><b>${s.name}</b>${rarityStars(s.rarity)} ${rarityName(s.rarity)}`
      + `<br>caught ×${entry.count} · best ${entry.bestKg.toFixed(2)} kg</div>`;
  }).join('');
  els.shopItems.innerHTML = '';
  for (const up of UPGRADES) {
    const level = game.upgrades[up.id];
    const cost = upgradeCost(game, up.id);
    const row = document.createElement('div');
    row.className = 'shop-item';
    const pips = '●'.repeat(level) + '○'.repeat(up.max - level);
    row.innerHTML = `<span><b>${up.name}</b> <span class="pips">${pips}</span><br>${up.note}</span>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = cost === null ? 'MAX' : `Buy · ${cost}c`;
    btn.disabled = cost === null || game.coins < cost;
    btn.addEventListener('click', () => {
      buyUpgrade(game, up.id);
      drainEvents();
      refresh(true);
    });
    row.appendChild(btn);
    els.shopItems.appendChild(row);
  }
  els.sellBtn.textContent = game.creel.length
    ? `Sell the creel · +${creelValue(game)} coins`
    : 'Creel is empty';
  els.sellBtn.disabled = game.creel.length === 0;
  els.nextDayBtn.classList.toggle('hidden', game.phase !== 'dusk');
}

// --- input ------------------------------------------------------------------------

function press() {
  if (shopOpen || !els.help.classList.contains('hidden')) return;
  holding = true;
  pressDown(game);
  drainEvents();
  refresh(true);
}

function release() {
  holding = false;
  pressUp(game);
  drainEvents();
  refresh(true);
}

canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
window.addEventListener('pointerup', () => { if (holding) release(); });

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const key = e.key.toLowerCase();
  if (key === ' ' || key === 'enter') {
    e.preventDefault();
    if (shopOpen) return;
    press();
  } else if (key === '1' || key === '2' || key === '3') {
    setSpot(game, SPOTS[Number(key) - 1].id);
    drainEvents(); refresh(true);
  } else if (key === 'b') {
    cycleBait(game);
    drainEvents(); refresh(true);
  } else if (key === 'l' || key === 'tab') {
    e.preventDefault();
    if (shopOpen) closeShop(); else openShop();
  } else if (key === 'escape') {
    closeShop();
    els.help.classList.add('hidden');
  } else if (key === 'm') {
    toggleMute();
  } else if (key === 'r') {
    game = newGame(Math.floor(Math.random() * 1e9));
    closeShop();
    refresh(true);
  } else if (key === 'arrowleft' || key === 'arrowright') {
    const i = SPOTS.indexOf(game.spot);
    const next = SPOTS[(i + (key === 'arrowright' ? 1 : SPOTS.length - 1)) % SPOTS.length];
    setSpot(game, next.id);
    drainEvents(); refresh(true);
  }
});

window.addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter') release();
});

function toggleMute() {
  setMuted(!isMuted());
  els.muteBtn.textContent = `Sound: ${isMuted() ? 'off' : 'on'} (M)`;
}

el('catch-ok').addEventListener('click', () => { dismissCatch(game); refresh(true); });
el('shop-btn').addEventListener('click', openShop);
el('shop-close').addEventListener('click', closeShop);
el('sell-btn').addEventListener('click', () => { sellCreel(game); drainEvents(); refresh(true); });
el('next-day-btn').addEventListener('click', () => {
  nextDay(game);
  drainEvents();
  closeShop();
  refresh(true);
});
el('bait-btn').addEventListener('click', () => { cycleBait(game); drainEvents(); refresh(true); });
el('help-btn').addEventListener('click', () => els.help.classList.remove('hidden'));
el('help-close').addEventListener('click', () => els.help.classList.add('hidden'));
els.muteBtn.addEventListener('click', toggleMute);
el('restart-btn').addEventListener('click', () => {
  game = newGame(Math.floor(Math.random() * 1e9));
  closeShop();
  refresh(true);
});

// --- loop ---------------------------------------------------------------------------

let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  if (!staged.freeze) {
    update(game, dt, holding);
    drainEvents();
    for (const p of fx.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
    }
    fx.particles = fx.particles.filter((p) => p.life > 0);
  }
  drawScene(ctx, game, fx);
  refresh();
  requestAnimationFrame(frame);
}

if (staged.openShop) openShop();
refresh(true);
drawScene(ctx, game, fx);
requestAnimationFrame(frame);
