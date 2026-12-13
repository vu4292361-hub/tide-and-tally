// TIDE & TALLY — all art is drawn in code on one canvas:
// a dawn-to-dusk sky, layered hills, a wooden dock, the angler,
// rippling water with fish shadows, the line, the bobber, and
// the fish itself when it leaps on the end of the line.

import { VIEW, speciesById } from './config.js';
import { hourOfDay, tensionCap } from './state.js';
import { clamp, lerp } from './random.js';

const W = VIEW.width;
const H = VIEW.height;
const WATER_Y = VIEW.waterY;

export function skyPalette(hour) {
  // keyframes: dawn 6, morning 9, noon 13, golden 17, dusk 19
  const stops = [
    { h: 6,  top: '#7d86b8', mid: '#e8a37c', low: '#f7cf9a', water: '#4a6b7d', deep: '#22384a', sun: '#ffd9a0' },
    { h: 9,  top: '#6fb3d9', mid: '#a8d4e8', low: '#e8f3e2', water: '#3f7d8c', deep: '#1d4256', sun: '#fff3c4' },
    { h: 13, top: '#4f9fd8', mid: '#93cfe9', low: '#dff2e4', water: '#2f7f96', deep: '#17465e', sun: '#fff8d6' },
    { h: 17, top: '#6d7fb8', mid: '#e89a6d', low: '#f9c784', water: '#46697e', deep: '#20344c', sun: '#ffb877' },
    { h: 19, top: '#3c3f6e', mid: '#9a5f7d', low: '#e88a5f', water: '#35496b', deep: '#16233c', sun: '#ff9a66' },
  ];
  let a = stops[0];
  let b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (hour >= stops[i].h && hour <= stops[i + 1].h) { a = stops[i]; b = stops[i + 1]; break; }
  }
  const t = clamp((hour - a.h) / Math.max(0.01, b.h - a.h), 0, 1);
  const mix = (ca, cb) => {
    const pa = [1, 3, 5].map((i) => parseInt(ca.slice(i, i + 2), 16));
    const pb = [1, 3, 5].map((i) => parseInt(cb.slice(i, i + 2), 16));
    return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
  };
  return {
    top: mix(a.top, b.top), mid: mix(a.mid, b.mid), low: mix(a.low, b.low),
    water: mix(a.water, b.water), deep: mix(a.deep, b.deep), sun: mix(a.sun, b.sun),
  };
}

export function drawScene(ctx, game, fx) {
  const hour = hourOfDay(game);
  const pal = skyPalette(hour);
  drawSky(ctx, game, pal, hour);
  drawHills(ctx, pal, hour);
  drawWater(ctx, game, pal);
  drawShadows(ctx, game);
  drawReeds(ctx, game);
  drawDock(ctx, game);
  drawLineAndBobber(ctx, game);
  drawAngler(ctx, game);
  drawHookedFish(ctx, game);
  drawParticles(ctx, fx);
  drawMeters(ctx, game);
}

function drawSky(ctx, game, pal, hour) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.62, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  // sun travels an arc from dawn (left) to dusk (right)
  const t = clamp((hour - 6) / 13, 0, 1);
  const sunX = lerp(150, 830, t);
  const sunY = 250 - Math.sin(t * Math.PI) * 185;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, pal.sun + '');
  glow.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();
  // drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 230 + game.time * (4 + i)) % (W + 220)) - 110;
    const cy = 44 + i * 26;
    cloud(ctx, cx, cy, 34 + i * 7);
  }
  // birds
  ctx.strokeStyle = 'rgba(40,45,70,0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 260 + game.time * 22) % (W + 120)) - 60;
    const by = 70 + i * 18 + Math.sin(game.time * 2 + i) * 4;
    const flap = Math.sin(game.time * 7 + i * 1.7) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 3, bx + 9, by + flap);
    ctx.stroke();
  }
}

function cloud(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.arc(x + r * 0.55, y + 3, r * 0.42, 0, Math.PI * 2);
  ctx.arc(x - r * 0.55, y + 4, r * 0.4, 0, Math.PI * 2);
  ctx.arc(x + r * 0.15, y - r * 0.28, r * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills(ctx, pal, hour) {
  const dusk = clamp((hour - 16) / 3, 0, 1);
  const layers = [
    { y: 252, amp: 52, color: `rgba(90,110,140,${0.45 + dusk * 0.2})`, seed: 3 },
    { y: 282, amp: 40, color: `rgba(62,92,86,${0.65 + dusk * 0.2})`, seed: 7 },
    { y: 302, amp: 26, color: `rgba(42,72,62,${0.9})`, seed: 11 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y + 2);
    for (let x = 0; x <= W; x += 16) {
      const y = layer.y
        - Math.abs(Math.sin(x * 0.004 + layer.seed)) * layer.amp
        - Math.sin(x * 0.013 + layer.seed * 2) * 9;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, WATER_Y + 2);
    ctx.closePath();
    ctx.fill();
  }
  // pine silhouettes on the near shore
  ctx.fillStyle = 'rgba(30,56,48,0.95)';
  for (let i = 0; i < 14; i++) {
    const x = 24 + i * 72 + Math.sin(i * 9.1) * 14;
    if (x > 240 && x < 330) continue;
    const h = 34 + (Math.sin(i * 5.3) * 0.5 + 0.5) * 30;
    pine(ctx, x, WATER_Y + 4, h);
  }
}

function pine(ctx, x, baseY, h) {
  ctx.fillRect(x - 2, baseY - h * 0.22, 4, h * 0.22);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.42 - i * 0.1);
    const y = baseY - h * 0.18 - i * h * 0.26;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x, y - h * 0.34);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, game, pal) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.water);
  grad.addColorStop(1, pal.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path
  const hour = hourOfDay(game);
  const t = clamp((hour - 6) / 13, 0, 1);
  const sunX = lerp(150, 830, t);
  ctx.fillStyle = 'rgba(255,230,170,0.20)';
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 7.2;
    const spread = 14 + i * 2.6;
    const wob = Math.sin(game.time * 2.4 + i * 1.9) * spread * 0.5;
    const len = 12 + (Math.sin(i * 7.7) * 0.5 + 0.5) * 34;
    ctx.fillRect(sunX + wob - len / 2, y, len, 2.4);
  }
  // gentle ripple lines
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 9; row++) {
    const y = WATER_Y + 26 + row * 38;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const yy = y + Math.sin(x * 0.02 + game.time * 1.6 + row * 1.3) * 2.4;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // lily pads near the shallows
  ctx.fillStyle = 'rgba(74,124,82,0.9)';
  const pads = [[356, 352, 17], [402, 384, 13], [846, 366, 15], [892, 402, 11], [316, 410, 12]];
  for (const [x, y, r] of pads) {
    const bob = Math.sin(game.time * 1.4 + x) * 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y + bob, r, r * 0.36, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(x, y + bob);
    ctx.fill();
  }
  ctx.fillStyle = '#f2b8c6';
  ctx.beginPath();
  ctx.arc(402, 378 + Math.sin(game.time * 1.4 + 402) * 1.6, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawShadows(ctx, game) {
  for (const s of game.shadows) {
    const dir = s.vx >= 0 ? 1 : -1;
    const wiggle = Math.sin(s.phase) * 0.16;
    ctx.save();
    ctx.globalAlpha = 0.34;
    drawFishShape(ctx, s.x, s.y, s.size, '#10222e', '#10222e', dir, wiggle);
    ctx.restore();
  }
}

export function drawFishShape(ctx, x, y, size, color, belly, dir, wiggle, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const tailSwing = Math.sin(wiggle * 6) * size * 0.16;
  // tail
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-size * 0.72, 0);
  ctx.lineTo(-size * 1.18, -size * 0.34 + tailSwing);
  ctx.lineTo(-size * 1.05, tailSwing * 0.4);
  ctx.lineTo(-size * 1.18, size * 0.34 + tailSwing);
  ctx.closePath();
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -size * 0.42, 0, size * 0.42);
  grad.addColorStop(0, color);
  grad.addColorStop(0.72, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.82, size * 0.40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(52,48,36,0.38)';
  ctx.lineWidth = Math.max(1.2, size * 0.035);
  ctx.stroke();
  // dorsal fin
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-size * 0.28, -size * 0.34);
  ctx.quadraticCurveTo(size * 0.05, -size * 0.72, size * 0.34, -size * 0.30);
  ctx.quadraticCurveTo(size * 0.02, -size * 0.20, -size * 0.28, -size * 0.34);
  ctx.fill();
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = Math.max(1.2, size * 0.045);
  ctx.beginPath();
  ctx.arc(size * 0.42, 0, size * 0.30, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#16222c';
  ctx.beginPath();
  ctx.arc(size * 0.58, -size * 0.10, Math.max(1.6, size * 0.075), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(size * 0.60, -size * 0.13, Math.max(0.7, size * 0.03), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawReeds(ctx, game) {
  ctx.strokeStyle = 'rgba(52,96,64,0.95)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const clumps = [268, 292, 902, 928, 64];
  for (const baseX of clumps) {
    for (let i = 0; i < 6; i++) {
      const x = baseX + (i - 2.5) * 7;
      const h = 58 + ((i * 37) % 34);
      const sway = Math.sin(game.time * 1.3 + x * 0.05) * 5;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 46);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 46 - h * 0.6, x + sway, WATER_Y + 46 - h);
      ctx.stroke();
      if (i % 2 === 0) {
        ctx.fillStyle = '#7a5230';
        ctx.beginPath();
        ctx.ellipse(x + sway, WATER_Y + 40 - h, 3.4, 9, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawDock(ctx, game) {
  // posts
  ctx.fillStyle = '#5d4630';
  for (const x of [38, 118, 198, 252]) ctx.fillRect(x, WATER_Y + 18, 13, 120);
  // planks
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#8a6a48' : '#7c5f3f';
    ctx.fillRect(14 + i * 38, WATER_Y + 8, 36, 15);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(14, WATER_Y + 21, 266, 4);
  // creel basket + bucket on the dock, fuller as the day counts up
  const caught = game.creel.length;
  ctx.fillStyle = '#a87f4f';
  ctx.beginPath();
  ctx.moveTo(56, WATER_Y + 8);
  ctx.lineTo(64, WATER_Y - 20);
  ctx.lineTo(104, WATER_Y - 20);
  ctx.lineTo(112, WATER_Y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,62,34,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(60 + i * 2, WATER_Y - 12 + i * 8);
    ctx.lineTo(108 - i * 2, WATER_Y - 12 + i * 8);
    ctx.stroke();
  }
  if (caught > 0) {
    const top = game.creel[game.creel.length - 1];
    const sp = speciesById(top.speciesId);
    drawFishShape(ctx, 84, WATER_Y - 24, 21, sp.color, sp.belly, 1, game.time * 0.4);
  }
  ctx.fillStyle = '#7d8a94';
  ctx.beginPath();
  ctx.moveTo(222, WATER_Y + 8);
  ctx.lineTo(226, WATER_Y - 16);
  ctx.lineTo(252, WATER_Y - 16);
  ctx.lineTo(256, WATER_Y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(180,220,235,0.85)';
  ctx.fillRect(227, WATER_Y - 16, 24, 4);
}

export function rodTip(game) {
  const bend = game.phase === 'charge' ? game.power * 26
    : game.phase === 'fight' && game.fight ? 14 + (game.fight.tension / tensionCap(game)) * 42
    : game.phase === 'bite' ? 30
    : 6;
  return { x: 238 - bend * 0.35, y: 196 + bend * 0.55, bend };
}

function drawAngler(ctx, game) {
  const x = 168;
  const feetY = WATER_Y + 8;
  const bob = Math.sin(game.time * 1.8) * 1.2;
  const lean = game.phase === 'fight' ? -6 : game.phase === 'charge' ? -game.power * 7 : 0;
  ctx.save();
  ctx.translate(x + lean, feetY + bob);
  // legs + boots
  ctx.strokeStyle = '#3e4a5a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(-9, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -52); ctx.lineTo(13, -4); ctx.stroke();
  ctx.fillStyle = '#2c2c30';
  ctx.fillRect(-17, -7, 17, 7);
  ctx.fillRect(7, -7, 17, 7);
  // coat
  ctx.fillStyle = '#c65f3d';
  ctx.beginPath();
  ctx.moveTo(-15, -104);
  ctx.quadraticCurveTo(0, -112, 16, -104);
  ctx.lineTo(19, -48);
  ctx.quadraticCurveTo(0, -40, -17, -48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a84e30';
  ctx.fillRect(-17, -58, 36, 6);
  // head + hat
  ctx.fillStyle = '#eec39a';
  ctx.beginPath(); ctx.arc(2, -120, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e3b34e';
  ctx.beginPath(); ctx.ellipse(2, -128, 21, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -130, 12, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#b23a2e';
  ctx.fillRect(-10, -133, 24, 5);
  // arms to the rod grip
  ctx.strokeStyle = '#c65f3d';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(10, -96); ctx.lineTo(34, -78); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -88); ctx.lineTo(26, -66); ctx.stroke();
  ctx.fillStyle = '#eec39a';
  ctx.beginPath(); ctx.arc(35, -78, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // rod
  const tip = rodTip(game);
  const gripX = x + lean + 30;
  const gripY = feetY - 74 + bob;
  ctx.strokeStyle = '#4a3826';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gripX - 14, gripY + 12);
  ctx.quadraticCurveTo((gripX + tip.x) / 2 + 12, (gripY + tip.y) / 2 - 16, tip.x, tip.y);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#39424e';
  ctx.beginPath(); ctx.arc(gripX + 2, gripY + 8, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8d2da';
  ctx.beginPath(); ctx.arc(gripX + 2, gripY + 8, 3, 0, Math.PI * 2); ctx.fill();
}

function drawLineAndBobber(ctx, game) {
  const tip = rodTip(game);
  ctx.strokeStyle = 'rgba(240,246,250,0.85)';
  ctx.lineWidth = 1.4;
  if (game.phase === 'aim' || game.phase === 'charge' || game.phase === 'dusk') {
    // lure dangling from the tip, aim marker on the water while aiming
    const sway = Math.sin(game.time * 2.2) * 4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(tip.x + 6 + sway, tip.y + 34);
    ctx.stroke();
    ctx.fillStyle = '#d84f3d';
    ctx.beginPath(); ctx.arc(tip.x + 6 + sway, tip.y + 38, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f6f0e2';
    ctx.beginPath(); ctx.arc(tip.x + 6 + sway, tip.y + 35, 4.5, Math.PI, 0); ctx.fill();
    if (game.phase !== 'dusk') {
      const reach = game.phase === 'charge' ? 180 + game.power * 560 : 430;
      const ax = clamp(196 + reach, 300, 930);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.ellipse(ax, WATER_Y + 14, 34, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    return;
  }
  const b = game.bobber;
  if (!b) return;
  let bx = b.x;
  let by = b.y;
  if (game.phase === 'fight' && game.fight) {
    const d = game.fight.distance;
    bx = lerp(300, 880, clamp(d / 46, 0, 1));
    by = WATER_Y + 12 + Math.sin(game.time * 9) * 3;
  } else if (b.landed) {
    const dip = game.phase === 'bite' ? 9 : (game.nibbles > 0 && game.nibbleT > 1.05 ? 4 : 0);
    by = WATER_Y + 6 + Math.sin(game.time * 2.6) * 2.2 + dip;
    // ripples around the bobber
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    for (let i = 0; i < 3; i++) {
      const r = 12 + ((game.time * 16 + i * 13) % 38);
      ctx.globalAlpha = 0.5 - r / 110;
      ctx.beginPath();
      ctx.ellipse(bx, WATER_Y + 10, r, r * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // the line: taut in a fight, a lazy curve while waiting
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (game.phase === 'fight') {
    ctx.lineTo(bx, by);
  } else {
    ctx.quadraticCurveTo((tip.x + bx) / 2, Math.min(tip.y, by) + 46, bx, by - 4);
  }
  ctx.stroke();
  // bobber
  ctx.fillStyle = '#d84f3d';
  ctx.beginPath(); ctx.arc(bx, by, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f6f0e2';
  ctx.beginPath(); ctx.arc(bx, by - 1, 6.5, Math.PI, 0); ctx.fill();
  if (game.phase === 'bite') {
    ctx.fillStyle = '#ffdf4d';
    ctx.strokeStyle = '#8a5a00';
    ctx.lineWidth = 2;
    ctx.font = 'bold 54px Georgia, serif';
    ctx.textAlign = 'center';
    const pop = 1 + Math.sin(game.time * 18) * 0.08;
    ctx.save();
    ctx.translate(bx, by - 52);
    ctx.scale(pop, pop);
    ctx.strokeText('!', 0, 0);
    ctx.fillText('!', 0, 0);
    ctx.restore();
  }
}

function drawHookedFish(ctx, game) {
  if (game.phase !== 'fight' || !game.hooked || !game.fight) return;
  const sp = speciesById(game.hooked.speciesId);
  const d = game.fight.distance;
  const fx = lerp(300, 880, clamp(d / 46, 0, 1));
  const leap = Math.max(0, Math.sin(game.time * 2.7)) ** 3;
  const fy = WATER_Y + 30 - leap * 52;
  const size = clamp(26 + game.hooked.kg * 6, 30, 66);
  // splash ring where it breaks the surface
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(fx, WATER_Y + 14, 30 + leap * 26, 8 + leap * 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(-leap * 0.5 + Math.sin(game.time * 6) * 0.06);
  drawFishShape(ctx, 0, 0, size, sp.color, sp.belly, -1, game.time * 1.6);
  ctx.restore();
  if (game.fight.surging > 0) {
    ctx.fillStyle = 'rgba(255,120,90,0.95)';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('IT SURGES — EASE OFF!', fx, WATER_Y - 66);
  }
}

function drawParticles(ctx, fx) {
  for (const p of fx.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMeters(ctx, game) {
  if (game.phase === 'charge') {
    meter(ctx, 330, 556, 420, 22, game.power, '#57b06a', '#e8c84a', '#d84f3d',
      `CAST POWER ${Math.round(game.power * 100)}% — release to throw`);
  }
  if (game.phase === 'fight' && game.fight) {
    const cap = tensionCap(game);
    const ratio = game.fight.tension / cap;
    meter(ctx, 300, 540, 480, 24, ratio, '#57b06a', '#e8c84a', '#d84f3d',
      `LINE TENSION — keep it in the green, ${game.fight.distance.toFixed(0)} m out`);
    // green sweet-spot band + stamina
    const gx = 300 + (35 / cap) * 480;
    const gw = ((78 - 35) / cap) * 480;
    ctx.fillStyle = 'rgba(87,176,106,0.5)';
    ctx.fillRect(gx, 540, gw, 24);
    ctx.fillStyle = 'rgba(10,20,30,0.62)';
    ctx.beginPath();
    ctx.roundRect(292, 580, 496, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#eaf4fa';
    ctx.font = 'bold 12.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(game.fight.stamina > 0 ? 'FISH STAMINA' : 'IT IS TIRED — REEL IT IN!', 302, 596);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(302, 602, 476, 10);
    ctx.fillStyle = '#7fc7e8';
    const stam = clamp(game.fight.stamina / 130, 0, 1);
    ctx.fillRect(302, 602, 476 * stam, 10);
  }
  if (game.phase === 'wait') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'italic 17px Georgia, serif';
    ctx.textAlign = 'center';
    const dots = '.'.repeat(1 + Math.floor(game.time * 2) % 3);
    ctx.fillText(`waiting for a bite${dots}`, 640, 120);
  }
}

function meter(ctx, x, y, w, h, ratio, c1, c2, c3, label) {
  ctx.fillStyle = 'rgba(10,20,30,0.62)';
  ctx.beginPath();
  ctx.roundRect(x - 8, y - 30, w + 16, h + 44, 10);
  ctx.fill();
  ctx.fillStyle = '#f4ecd8';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 10);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.62, c2);
  grad.addColorStop(1, c3);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w * clamp(ratio, 0, 1), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(x, y, w, h);
}
