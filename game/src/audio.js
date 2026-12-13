// Procedural WebAudio: a pentatonic night-market loop (plucked strings over
// a soft bass and brushed noise) plus synthesized sizzle, coin and bell SFX.
// No audio files. Starts on first user gesture; M mutes.

let ctx = null;
let master = null;
let musicGain = null;
let muted = false;
let step = 0;
let timer = null;
let nextNoteAt = 0;

// A-minor pentatonic wander, written for this stall.
const MELODY = [0, 3, 7, 10, 12, 10, 7, 3, 5, 7, 10, 7, 3, 0, -2, 0,
                0, 3, 7, 12, 15, 12, 10, 7, 10, 7, 5, 3, 2, 3, 0, -2];
const BASS = [0, -1, 0, -1, -4, -1, -2, -1, 0, -1, 0, -1, -5, -1, -2, -1];
const ROOT = 220; // A3

function freq(semi) { return ROOT * Math.pow(2, semi / 12); }

export function initAudio() {
  // Audio must never block play: a throwing AudioContext (restricted
  // iframe, dead device) degrades to silence, clicks still land.
  try {
    if (ctx) {
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        const resumed = ctx.resume();
        if (resumed && resumed.catch) resumed.catch(() => {});
      }
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
    master.connect(comp); comp.connect(ctx.destination);
    startAmbience();
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.34;
    musicGain.connect(master);
    nextNoteAt = ctx.currentTime + 0.1;
    timer = setInterval(schedule, 90);
  } catch {
    ctx = null; master = null; musicGain = null;
    if (timer) { clearInterval(timer); timer = null; }
  }
}

// Market ambience layer: filtered crowd murmur + distant sizzle bed,
// ducked far under the music so the stall feels alive, never noisy.
function startAmbience() {
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.035 * w) / 1.035; d[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620;
  const g = ctx.createGain(); g.gain.value = 0.055;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
  const lfoG = ctx.createGain(); lfoG.gain.value = 0.022;
  lfo.connect(lfoG); lfoG.connect(g.gain);
  src.connect(lp); lp.connect(g); g.connect(master);
  src.start(); lfo.start();
}
function schedule() {
  if (!ctx || !musicGain) return;
  // A backgrounded tab throttles setInterval: on return, skip the missed
  // bars instead of scheduling thousands of past notes in one burst.
  if (nextNoteAt < ctx.currentTime - 0.4) nextNoteAt = ctx.currentTime + 0.05;
  while (nextNoteAt < ctx.currentTime + 0.28) {
    const s = step % 32;
    pluck(freq(MELODY[s]), nextNoteAt, 0.16, 'triangle');
    if (s % 2 === 0) {
      const b = BASS[(s / 2) % 16];
      if (b >= -5 && s % 4 === 0) pluck(freq(b - 12), nextNoteAt, 0.22, 'sine');
    }
    if (s % 8 === 4) brush(nextNoteAt);
    if (s % 4 === 0) woodblock(nextNoteAt, s % 16 === 0 ? 0.075 : 0.045);
    if (s % 8 === 6) pluck(freq(MELODY[s] + 7), nextNoteAt, 0.035, 'sine'); // harmony fifth
    if (s % 16 === 14) pluck(freq(19), nextNoteAt, 0.045, 'sine'); // distant market bell
    if (s % 16 === 0) { // warm pad chord under the pluck line
      for (const semi of [0, 7, 12]) pluck(freq(semi - 12), nextNoteAt, 0.055, 'sine');
    }
    if (s % 4 === 2) pluck(freq(MELODY[s] + 24), nextNoteAt, 0.028, 'sine'); // sparkle octave
    nextNoteAt += 0.215;
    step++;
  }
}

function pluck(f, at, vol, type) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = f;
  gain.gain.setValueAtTime(vol, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.62);
  osc.connect(gain); gain.connect(musicGain);
  osc.start(at); osc.stop(at + 0.66);
}

function woodblock(at, vol) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(760, at);
  osc.frequency.exponentialRampToValueAtTime(420, at + 0.07);
  gain.gain.setValueAtTime(vol, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);
  osc.connect(gain); gain.connect(musicGain);
  osc.start(at); osc.stop(at + 0.1);
}

function brush(at) {
  const len = Math.floor(ctx.sampleRate * 0.07);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass'; filter.frequency.value = 5200;
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  src.connect(filter); filter.connect(gain); gain.connect(musicGain);
  src.start(at);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.9;
  return muted;
}
export function isMuted() { return muted; }

function tone(f, dur, vol, type = 'sine', slideTo = null, delay = 0) {
  if (!ctx || !master || muted) return;
  const at = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
  gain.gain.setValueAtTime(vol, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(at); osc.stop(at + dur + 0.02);
}

function noiseBurst(dur, vol, filterFreq, type = 'bandpass') {
  if (!ctx || !master || muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = type; filter.frequency.value = filterFreq;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start();
}

export const sfx = {
  select() { tone(660, 0.07, 0.08, 'triangle'); },
  play() { noiseBurst(0.16, 0.16, 2600); tone(392, 0.1, 0.07, 'triangle'); },
  sizzle() { noiseBurst(0.5, 0.22, 4200, 'highpass'); noiseBurst(0.34, 0.1, 1800); tone(196, 0.18, 0.035, 'sine', 147); },
  fuse() { tone(523, 0.16, 0.12, 'triangle'); tone(659, 0.18, 0.12, 'triangle', null, 0.08); tone(784, 0.3, 0.14, 'triangle', null, 0.16); noiseBurst(0.4, 0.14, 3800, 'highpass'); },
  serve() { tone(587, 0.12, 0.1, 'sine', 880); tone(1174, 0.16, 0.045, 'sine', null, 0.05); noiseBurst(0.12, 0.05, 3400, 'highpass'); },
  coin() { tone(1318, 0.09, 0.1, 'square'); tone(1760, 0.22, 0.09, 'square', null, 0.07); },
  refused() { tone(196, 0.22, 0.12, 'sawtooth', 147); },
  storm() { tone(330, 0.3, 0.12, 'sawtooth', 165); noiseBurst(0.25, 0.1, 700, 'lowpass'); },
  bell() { tone(1046, 0.7, 0.14, 'sine'); tone(1568, 0.5, 0.07, 'sine', null, 0.02); },
  draw() { noiseBurst(0.08, 0.07, 1800); },
  buy() { sfx.coin(); tone(784, 0.14, 0.09, 'triangle', null, 0.05); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, 0.13, 'triangle', null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 0.12, 'triangle', null, i * 0.16)); },
  click() { tone(520, 0.05, 0.06, 'triangle'); },
  combo(n) { tone(587 * Math.pow(2, (n % 3) * 4 / 12), 0.16, 0.12, 'triangle'); tone(880, 0.12, 0.07, 'sine', null, 0.05); },
  comboBurst() { [659, 784, 988, 1318].forEach((f, i) => tone(f, 0.34, 0.13, 'triangle', null, i * 0.07)); noiseBurst(0.3, 0.1, 5000, 'highpass'); },
  ferment() { [0, 1, 2, 3].forEach((i) => tone(520 + i * 150, 0.11, 0.055, 'sine', 760 + i * 170, i * 0.055)); },
  whoosh() { noiseBurst(0.18, 0.09, 1500, 'bandpass'); },
  stamp() { tone(118, 0.24, 0.2, 'sine', 62); noiseBurst(0.12, 0.12, 500, 'lowpass'); tone(784, 0.34, 0.07, 'triangle', null, 0.1); tone(1046, 0.42, 0.06, 'sine', null, 0.18); },
};
