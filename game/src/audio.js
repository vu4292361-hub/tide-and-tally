// Tiny WebAudio synth: every sound is made on the spot, no files.
// Cast whoosh, bobber plop, nibble ticks, the bite ding, reel
// clicks, splashes, coins and a little fanfare for a rare catch.

let ctx = null;
let muted = false;
let lastReel = 0;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, freq = 900, delay = 0) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export function playEvent(name) {
  if (muted) return;
  switch (name) {
    case 'cast': noise(0.35, 0.05, 1400); break;
    case 'plop': tone(320, 0.16, 'sine', 0.14, 90); noise(0.12, 0.05, 700); break;
    case 'nibble': tone(660, 0.06, 'triangle', 0.05); break;
    case 'bite': tone(1180, 0.22, 'triangle', 0.16); tone(1560, 0.3, 'triangle', 0.12, null, 0.07); noise(0.2, 0.07, 600); break;
    case 'hook': tone(520, 0.14, 'square', 0.06, 880); noise(0.25, 0.09, 500); break;
    case 'surge': noise(0.3, 0.08, 420); break;
    case 'reel': {
      const now = performance.now();
      if (now - lastReel > 90) { lastReel = now; tone(1900, 0.03, 'square', 0.018); }
      break;
    }
    case 'catch': tone(784, 0.16, 'triangle', 0.13); tone(1046, 0.24, 'triangle', 0.13, null, 0.1); noise(0.3, 0.06, 800); break;
    case 'fanfare':
      [659, 784, 988, 1318].forEach((f, i) => tone(f, 0.34, 'triangle', 0.14, null, i * 0.11));
      break;
    case 'coin': tone(1568, 0.1, 'square', 0.05); tone(2093, 0.22, 'square', 0.05, null, 0.07); break;
    case 'snap': noise(0.18, 0.14, 2400); tone(220, 0.3, 'sawtooth', 0.06, 70, 0.03); break;
    case 'spook': noise(0.22, 0.06, 520); tone(392, 0.2, 'sine', 0.07, 262); break;
    case 'click': tone(880, 0.05, 'triangle', 0.05); break;
    case 'dusk': tone(523, 0.5, 'sine', 0.09); tone(392, 0.7, 'sine', 0.09, null, 0.22); break;
    case 'dawn': tone(392, 0.4, 'sine', 0.09); tone(587, 0.6, 'sine', 0.09, null, 0.2); break;
    default: break;
  }
}
