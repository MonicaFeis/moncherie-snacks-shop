// Sound effects and soft background music, all made with the Web Audio API (no sound files needed).
// The ♪ button turns both on and off.
import { game } from './game.js';

let ctx = null;
let fxOut = null;     // all the effects go through here (one volume knob)
let musicOut = null;  // the music goes through here (a softer volume knob)

let madeInTap = false;   // Safari only lets sound play if the engine was made during a tap

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    fxOut = ctx.createGain();
    fxOut.gain.value = 2.2;   // the effects were too quiet, so they are louder now
    fxOut.connect(ctx.destination);
    musicOut = ctx.createGain();
    musicOut.gain.value = 0;  // starts silent, then fades in
    musicOut.connect(ctx.destination);
    // when the browser lets the sound start, start the music too
    ctx.onstatechange = () => { if (ctx && ctx.state === 'running') updateMusic(); };
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Play one soft note. "out" says where it goes: the effects or the music.
function tone(freq, start, len, type = 'sine', vol = .12, out = fxOut, at = null) {
  const a = audio();
  if (!a) return;
  const t0 = (at === null ? a.currentTime : at) + start;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = freq;
  // a quick soft start, so the note does not click
  g.gain.setValueAtTime(.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + .015);
  g.gain.exponentialRampToValueAtTime(.0001, t0 + len);
  o.connect(g).connect(out || a.destination);
  o.start(t0);
  o.stop(t0 + len + .05);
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
  src.connect(f).connect(g).connect(fxOut);
  src.start();
}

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

// ---------------- Background music ----------------
// A gentle, slow tune on the Chinese five-note scale (like an old music box in a 1980s shop).
// It loops forever. Each step is one eighth note; 0 means a rest.
const N = { G3: 196, A3: 220, C4: 262, D4: 294, E4: 330, G4: 392, A4: 440, C5: 523, D5: 587, E5: 659 };
const MELODY = [
  'E4', 0, 'G4', 'A4', 'G4', 0, 'E4', 'D4',   'C4', 0, 'D4', 'E4', 'G4', 0, 0, 0,
  'A4', 0, 'C5', 'A4', 'G4', 0, 'E4', 'G4',   'D4', 0, 'E4', 'D4', 'C4', 0, 0, 0,
  'E4', 'G4', 'A4', 0, 'C5', 'D5', 'C5', 'A4', 'G4', 0, 'A4', 'G4', 'E4', 0, 'D4', 0,
  'C4', 'D4', 'E4', 0, 'G4', 0, 'E4', 'D4',   'C4', 0, 0, 0, 'G3', 0, 0, 0
];
// low notes, one for every bar of 8 steps
const BASS = ['C4', 'A3', 'A3', 'G3', 'C4', 'G3', 'A3', 'C4'].map(n => N[n] / 2);
const STEP = 60 / 84 / 2;  // 84 beats a minute, two steps a beat

let playing = false;
let timer = null;
let nextTime = 0;
let pos = 0;

// Plan the next notes a little ahead of time, so the music stays smooth.
function schedule() {
  const a = ctx;
  while (nextTime < a.currentTime + .3) {
    const m = MELODY[pos % MELODY.length];
    if (m) {
      tone(N[m], 0, STEP * 2.2, 'triangle', .09, musicOut, nextTime);
      tone(N[m] * 2, 0, STEP * 1.2, 'sine', .02, musicOut, nextTime);   // a little shine on top
    }
    if (pos % 8 === 0) tone(BASS[(pos / 8) % BASS.length], 0, STEP * 7, 'sine', .07, musicOut, nextTime);
    if (pos % 8 === 4) tone(BASS[Math.floor(pos / 8) % BASS.length] * 1.5, 0, STEP * 3, 'sine', .035, musicOut, nextTime);
    nextTime += STEP;
    pos++;
  }
}

function startMusic() {
  if (playing || !game.state || !game.state.sound || document.hidden) return;
  const a = audio();
  if (!a || a.state !== 'running') return;   // wait for the first tap
  playing = true;
  nextTime = a.currentTime + .1;
  musicOut.gain.cancelScheduledValues(a.currentTime);
  musicOut.gain.setValueAtTime(.0001, a.currentTime);
  musicOut.gain.exponentialRampToValueAtTime(.7, a.currentTime + 2);   // fade in
  timer = setInterval(schedule, 100);
  schedule();
}

function stopMusic() {
  if (!playing) return;
  playing = false;
  clearInterval(timer);
  if (ctx) {
    musicOut.gain.cancelScheduledValues(ctx.currentTime);
    musicOut.gain.setTargetAtTime(0, ctx.currentTime, .15);   // fade out quickly
  }
}

// Call this after the ♪ button changes the setting.
export function updateMusic() {
  if (game.state && game.state.sound) startMusic(); else stopMusic();
}

// The music stops when the tab is hidden and comes back when you return.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stopMusic(); return; }
  // coming back: wake the sound up again if Safari paused it
  if (ctx && ctx.state !== 'running' && madeInTap) { try { ctx.resume(); } catch (e) { /* needs a tap */ } }
  updateMusic();
});

// Browsers (Safari and iPhone most of all) only allow sound after the player taps.
// Safari only counts some events as a real tap for sound: click, touchend and keydown.
// (pointerdown is NOT one of them, so we do not use it.)

// A tiny silent sound file (0.1 second of silence), made in code.
// Playing it once on the first tap tells iPhone this page plays real sound,
// so the game is not muted by the silent switch.
function silentClip() {
  const rate = 8000, n = 800;
  const buf = new ArrayBuffer(44 + n);
  const v = new DataView(buf);
  const text = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  text(0, 'RIFF'); v.setUint32(4, 36 + n, true); text(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  text(36, 'data'); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);   // 128 = silence in 8-bit sound
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
let clipDone = false;

function unlock() {
  // iPhone: let the game sound play even when the phone's ring switch is on silent (Safari 17+)
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older browsers */ }
  // older iPhones: play the silent clip once, in the tap
  if (!clipDone) {
    clipDone = true;
    try {
      const el = new Audio(silentClip());
      el.setAttribute('playsinline', '');
      const p = el.play();
      if (p && p.catch) p.catch(() => { clipDone = false; });   // try again on the next tap
    } catch (e) { clipDone = false; }
  }
  // Safari on Mac: if the sound engine was made before a real tap, it can stay paused forever.
  // So we throw that one away and make a new one now, during the tap.
  if (ctx && !madeInTap && ctx.state !== 'running') {
    stopMusic();
    try { ctx.close(); } catch (e) { /* already closed */ }
    ctx = null;
  }
  const a = audio();
  if (!a) return;
  madeInTap = true;
  try { a.resume(); } catch (e) { /* older browsers */ }
  const src = a.createBufferSource();
  src.buffer = a.createBuffer(1, 1, 22050);
  src.connect(a.destination);
  src.start(0);
}
['click', 'touchend', 'keydown'].forEach(ev => window.addEventListener(ev, () => {
  // also when Safari paused the sound by itself ("interrupted", for example after a phone call)
  if (!ctx || ctx.state !== 'running') unlock();
  // the music starts once the browser allows sound (resume can take a moment)
  setTimeout(updateMusic, 150);
}, { capture: true, passive: true }));
