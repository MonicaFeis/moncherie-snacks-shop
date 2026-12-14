// Very small sound effects made with the Web Audio API (no sound files needed).
import { game } from './game.js';

let ctx = null;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Play one soft note.
function tone(freq, start, len, type = 'sine', vol = .12) {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, a.currentTime + start);
  g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + start + len);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + start);
  o.stop(a.currentTime + start + len + .05);
}

// A short burst of noise, for pouring and sizzling.
function noise(len = .4, vol = .05) {
  const a = audio();
  if (!a) return;
  const buf = a.createBuffer(1, a.sampleRate * len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource();
  const g = a.createGain();
  const f = a.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 1400;
  g.gain.value = vol;
  src.buffer = buf;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}

// Browsers (Safari and iPhone most of all) only allow sound after the player taps.
// So on the first tap we start the sound engine and play a silent note to "unlock" it.
// We also do this on every tap, in case the browser paused the sound again (for example after the tab was hidden).
function unlock() {
  // iPhone: let the game sound play even when the phone's ring switch is on silent (Safari 17+)
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older browsers */ }
  const a = audio();
  if (!a) return;
  const src = a.createBufferSource();
  src.buffer = a.createBuffer(1, 1, 22050);
  src.connect(a.destination);
  src.start(0);
}
['pointerdown', 'touchend', 'keydown'].forEach(ev => window.addEventListener(ev, () => {
  if (!ctx || ctx.state !== 'running') unlock();
}, { capture: true, passive: true }));

const sounds = {
  bell: () => { tone(1568, 0, 1.2, 'sine', .14); tone(2093, .02, .9, 'sine', .06); },
  pop: () => tone(660, 0, .12, 'triangle', .1),
  click: () => tone(440, 0, .07, 'square', .03),
  pour: () => noise(.6, .05),
  sizzle: () => noise(.9, .035),
  coin: () => { tone(988, 0, .12, 'square', .05); tone(1319, .09, .3, 'square', .05); },
  tie: () => { tone(330, 0, .1, 'triangle', .08); tone(494, .08, .14, 'triangle', .08); }
};

export function sound(name) {
  if (!game.state || !game.state.sound) return;
  try { sounds[name] && sounds[name](); } catch (e) { /* sound is optional */ }
}
