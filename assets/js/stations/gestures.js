// Mini-games with the hand (like Cooking Mama), drawn on top of the counter picture.
// Each step can have one small game. When the game is done, the step runs (the same as the Next button).
//
// Kinds of games:
//   drag    drag the food into the pot / steamer
//   pull    pull the tea sock down and up
//   stir    stir in circles
//   hold    press and hold until it is poured (let go to pause)
//   tap     tap a few times
//   cut     swipe down along the dotted line
//   swipeup swipe up to roll (or lift a lid)
//   swipedown swipe down (to put a lid on)
//   pour    grab the jug or ladle and tilt it: the more you tilt, the faster it pours
//
// Cosy rules: no timer, no score and you cannot fail. If a move is too small, you simply keep going.
// The pictures fade smoothly from one to the next while you move your hand.
// The Next button still works too (for keyboard and screen reader players).
import { pic } from '../catalog.js';
import { esc } from '../helpers.js';
import { sound } from '../sound.js';

// What to tell the player for each kind of game.
const TIPS = {
  drag: ['拖入去', 'Drag it in'],
  pull: ['上下拉', 'Pull down and up'],
  stir: ['打圈攪', 'Stir in circles'],
  hold: ['撳住', 'Press and hold'],
  tap: ['撳一撳', 'Tap'],
  cut: ['沿虛線向下劃', 'Swipe down the dotted line'],
  swipeup: ['向上掃，捲起', 'Swipe up to roll'],
  swipedown: ['向下掃', 'Swipe down'],
  pour: ['拎起佢，向左傾倒', 'Grab it and tilt to pour']
};

// The HTML for the game layer. g = { type, act, img, at: [x, y], line, taps, frames }
// frames: pictures from Cherry's cooking animation. While you move your hand, the big picture
// changes with it (for example the batter pours while you hold, the sheet rolls up while you swipe).
export function gameLayer(g) {
  const [zh, en] = g.tip || TIPS[g.type];
  const [x, y] = g.at || [50, 55];
  const taps = g.taps || 1;
  let parts = '';
  if (g.type === 'drag') {
    // no drawn circle: the pot / tray / steamer in the picture is the target, it glows softly
    parts = `<span class="mg-glow" style="left:${x}%;top:${y}%"></span>
      <i class="mg-ghost" style="--x:${x}%;--y:${y}%">👆</i>
      <img class="mg-token${/\.webp$/.test(g.img) ? ' cut' : ''}" src="${pic(g.img)}" alt="" style="left:84%;top:74%" draggable="false">`;
  }
  if (g.type === 'pull') parts = `<span class="mg-track" style="left:${x}%"><i class="mg-knob" style="background-image:url(${pic('icon-tea-pull.jpg')})"></i></span>`;
  // Cherry's painted tools: the cooking ladle for the pot (tool: 'ladle'), the coffee spoon for drinks
  const kind = g.tool === 'ladle' ? 'ladle' : 'spoon';
  const tool = `<img src="${pic(`${kind}.webp`)}" alt="">`;
  if (g.type === 'stir') parts = g.loop
    // the spoon is in the picture: only a soft round arrow shows the move
    ? `<span class="mg-circle" style="left:${x}%;top:${y}%"></span><span class="mg-orbit" hidden></span><span class="mg-spoon" hidden></span><span class="mg-bar"><b></b></span>`
    : `<span class="mg-orbit ${kind}" style="left:${x}%;top:${y}%">${tool}</span>
    <span class="mg-spoon ${kind}" hidden>${tool}</span><span class="mg-bar"><b></b></span>`;
  if (g.type === 'hold') parts = `<i class="mg-press">👆</i><span class="mg-bar"><b></b></span>`;
  // pour: the jug (or ladle) waits above the cup or pot, with a curved arrow showing the tilt
  if (g.type === 'pour') {
    // Cherry's painted tools: the ladle (curry), the hot water pot (filter), the jugs of tea / coffee (into the cup), the batter jug
    const tool = g.tool || 'jug';
    const src = pic({ ladle: 'ladle.webp', hotpot: 'hotpot.webp', 'jug-tea': 'jug-tea.webp', 'jug-coffee': 'jug-coffee.webp', 'jug-black': 'jug-black.webp',
      // Cherry's sauces: the soy sauce bottle, a spoon of chilli oil, and the 4 small bowls of rice roll sauce
      soy: 'pour-soy.webp', chilli: 'pour-chilli.webp',
      'rr-soy': 'pour-rr-soy.webp', 'rr-sweet': 'pour-rr-sweet.webp', 'rr-sesamesauce': 'pour-rr-sesamesauce.webp', 'rr-sesame': 'pour-rr-sesame.webp' }[tool] || 'jug.webp');
    // sauces: a thin stream of sauce falls onto the food while you tilt (its colour matches the sauce)
    const SAUCE_COLOUR = { soy: '#3a1d0c', chilli: '#c8321b', 'rr-soy': '#3a1d0c', 'rr-sweet': '#b8331f', 'rr-sesamesauce': '#c99a52', 'rr-sesame': '#f1dc9c' };
    const drizzle = SAUCE_COLOUR[tool] ? `<span class="mg-drizzle${tool === 'rr-sesame' ? ' seeds' : ''}" style="left:${x}%;top:${y}%;--c:${SAUCE_COLOUR[tool]}"></span>` : '';
    // the ladle is three layers: the empty ladle (one sprite you move), the curry inside it (gets less as you pour)
    // and the stream of curry that flows out while it is tilted
    const body = tool === 'ladle'
      ? `<img src="${pic('ladle-empty.webp')}" alt=""><img class="ladle-sauce" src="${pic('ladle-sauce.webp')}" alt=""><img class="ladle-stream" src="${pic('ladle-stream.webp')}" alt="">`
      : `<img src="${src}" alt="">`;
    const sauce = SAUCE_COLOUR[tool] ? ' sauce' : '';
    // a sauce tool waits closer, so its lip is right above the food where the stream falls
    parts = `${drizzle}<span class="mg-jug ${tool}${sauce}" style="left:${x + (sauce ? 9 : 16)}%;top:${y - (sauce ? 30 : 22)}%">${body}<i class="mg-tilt">↶</i></span>
      <span class="mg-bar"><b></b></span>`;
  }
  // tap: Cherry's painted hand shows where to tap (or the food picture, if the step has one)
  if (g.type === 'tap') parts = `<span class="mg-bubble${g.img ? '' : ' hand'}" style="left:${x}%;top:${y}%">${g.img ? `<img src="${pic(g.img)}" alt="">` : `<img class="mg-hand" src="${pic('hand.webp')}" alt="">`}${taps > 1 ? `<b>×${taps}</b>` : '<b hidden></b>'}</span>`;
  if (g.type === 'cut') parts = `<span class="mg-line" style="left:${g.line || 50}%"></span>`;
  if (g.type === 'swipeup') parts = '<span class="mg-up">⇡</span>';
  if (g.type === 'swipedown') parts = '<span class="mg-up mg-down">⇣</span>';
  const frames = g.frames ? ` data-frames='${JSON.stringify(g.frames.map(f => pic(f)))}'` : '';
  // loop: pictures of a painted spoon going round (stir). They turn with the finger, so the spoon moves for real.
  const loop = g.loop ? ` data-loop='${JSON.stringify(g.loop.map(f => pic(f)))}'` : '';
  return `<div class="mg mg-${g.type}" data-mg="${g.type}" data-mg-act="${g.act}" data-x="${x}" data-y="${y}"${frames}${loop}
      data-line="${g.line || 50}" data-taps="${taps}" role="presentation">
    <div class="mg-card"><b>${zh}</b><p>${esc(en)}</p></div>${parts}<img class="mg-ok" src="${pic('tick.webp')}" alt=""></div>`;
}

// Where the pointer is inside the game layer, in % of its width and height.
function spot(el, e) {
  const r = el.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100, r };
}

// Show the animation picture that matches how far the hand has got (t from 0 to 1).
// Two pictures sit on top of each other and fade, so the cooking moves smoothly, not in jumps.
// The shown value also glides after the hand (a small easing), so fast moves still look soft.
function film(el) {
  if (el._film) return el._film;
  const img = el.parentElement.querySelector('.tv-art, img:not(.mg-token)');
  if (!img || !el.dataset.frames) return null;
  const frames = JSON.parse(el.dataset.frames);
  frames.forEach(f => { const p = new Image(); p.src = f; });   // load them all now, so there is no blink
  const top = img.cloneNode();
  top.removeAttribute('alt');
  top.classList.add('mg-fade');
  img.after(top);
  el._film = { img, top, frames, first: img.src, shown: 0, want: 0, raf: 0 };
  return el._film;
}
function draw(fm) {
  const n = fm.frames.length - 1;
  const pos = Math.max(0, Math.min(1, fm.shown)) * n;
  const a = Math.floor(pos), b = Math.min(n, a + 1);
  if (fm.img.src !== fm.frames[a]) fm.img.src = fm.frames[a];
  if (fm.top.src !== fm.frames[b]) fm.top.src = fm.frames[b];
  fm.top.style.opacity = (pos - a).toFixed(3);
}
function scrub(el, t) {
  const fm = film(el);
  if (!fm) return;
  fm.want = Math.max(fm.want, Math.max(0, Math.min(1, t)));   // the cooking only goes forward
  if (fm.raf) return;
  const step = () => {
    fm.shown += (fm.want - fm.shown) * 0.25;
    if (Math.abs(fm.want - fm.shown) < 0.004) fm.shown = fm.want;
    draw(fm);
    fm.raf = fm.shown === fm.want ? 0 : requestAnimationFrame(step);
  };
  fm.raf = requestAnimationFrame(step);
}
// back to the first picture (when the food is let go far away from the pot)
function unscrub(el) {
  const fm = el._film;
  if (!fm) return;
  cancelAnimationFrame(fm.raf);
  Object.assign(fm, { shown: 0, want: 0, raf: 0 });
  draw(fm);
}

// One handler for each kind of game: down, move and up return true when the game is done.
const PLAY = {
  drag: {
    down(el, p) {
      el._token = el.querySelector('.mg-token');
      el._token.classList.remove('back');
      this.move(el, p);
    },
    move(el, p) {
      Object.assign(el._token.style, { left: `${p.x}%`, top: `${p.y}%` });
      const d = Math.hypot((p.x - el.dataset.x) * 1.4, p.y - el.dataset.y);
      const d0 = Math.hypot((84 - el.dataset.x) * 1.4, 74 - el.dataset.y);
      scrub(el, Math.max(0, 1 - d / d0) * 0.6);   // the picture starts to move as the food comes close
      return d < 7;   // it is in: no need to let go
    },
    up(el, p) {
      // let go near the pot: it goes in. Far away: it slides back softly.
      const d = Math.hypot((p.x - el.dataset.x) * 1.4, p.y - el.dataset.y);
      if (d < 30) return true;
      el._token.classList.add('back');
      Object.assign(el._token.style, { left: '84%', top: '74%' });
      unscrub(el);
      return false;
    },
    // when it goes in, the food glides to the middle and the picture plays to the end
    end(el) {
      Object.assign(el._token.style, { left: `${el.dataset.x}%`, top: `${el.dataset.y}%`, opacity: 0 });
      el._token.classList.add('back');
    }
  },
  pull: {
    down(el, p) { el._low = el._low || false; this.move(el, p); },
    move(el, p) {
      const y = Math.max(15, Math.min(85, p.y));
      el.querySelector('.mg-knob').style.top = `${(y - 15) / 70 * 100}%`;
      if (y > 62) el._low = true;                   // went down
      scrub(el, el._low ? 0.5 + (62 - y) / 52 : (y - 15) / 94);
      return el._low && y < 40;                     // and back up: one pull done
    },
    up() { return false; }
  },
  stir: {
    down(el, p) { el._turn = el._turn || 0; el._last = null; this.move(el, p); },
    move(el, p) {
      const dx = (p.x - el.dataset.x) * p.r.width / 100, dy = (p.y - el.dataset.y) * p.r.height / 100;
      const a = Math.atan2(dy, dx);
      if (el._last != null && Math.hypot(dx, dy) > 6) {
        let d = a - el._last;
        if (d > Math.PI) d -= 2 * Math.PI;
        if (d < -Math.PI) d += 2 * Math.PI;
        el._turn += Math.abs(d);   // any direction counts
      }
      el._last = a;
      // the spoon follows the finger
      // painted spoon pictures: show the one for how far round the finger has gone
      if (el.dataset.loop) {
        el._loop = el._loop || JSON.parse(el.dataset.loop);
        const img = el.parentElement.querySelector('.tv-art');
        const n = el._loop.length;
        const i = Math.floor((el._turn / (2 * Math.PI)) * n * 1.5) % n;
        if (img && img.src !== el._loop[i]) img.src = el._loop[i];
        el.querySelector('.mg-circle').classList.add('on');
      }
      const spoon = el.querySelector('.mg-spoon');
      spoon.hidden = !!el.dataset.loop;
      el.querySelector('.mg-orbit').hidden = true;
      Object.assign(spoon.style, { left: `${p.x}%`, top: `${p.y}%` });
      const done = Math.min(1, el._turn / (2 * Math.PI * 1.25)); // a round and a bit
      el.querySelector('.mg-bar b').style.width = `${done * 100}%`;
      scrub(el, done);
      return done >= 1;
    },
    up() { return false; }
  },
  hold: {
    // the drink pours while you hold; let go and it pauses, hold again to go on
    down(el) {
      el._v = el._v || 0;
      let last = performance.now();
      const bar = el.querySelector('.mg-bar b');
      const tick = now => {
        el._v = Math.min(1, el._v + (now - last) / 1300);
        last = now;
        bar.style.width = `${el._v * 100}%`;
        scrub(el, el._v);
        if (el._v >= 1) { el._holdDone(); return; }
        el._raf = requestAnimationFrame(tick);
      };
      el._raf = requestAnimationFrame(tick);
      return false;
    },
    move() { return false; },
    up(el) { cancelAnimationFrame(el._raf); return false; }
  },
  pour: {
    // Grab anywhere and move your finger to the left (or down): the jug tilts with you.
    // Tilted far enough, it pours, faster the more you tilt. Let go and it stands up again (and stops).
    down(el, p) {
      el._v = el._v || 0;
      el._p0 = p; el._tilt = 0;
      const jug = el.querySelector('.mg-jug');
      jug.classList.add('held');
      // the ladle can be picked up and moved: remember where it sits, so it can go back there
      if (jug.classList.contains('ladle')) {
        el._home = el._home || { left: jug.style.left, top: jug.style.top };
        el._grab = { dx: parseFloat(jug.style.left) - p.x, dy: parseFloat(jug.style.top) - p.y };
      }
      const sauce = jug.querySelector('.ladle-sauce');
      const bar = el.querySelector('.mg-bar b');
      let last = performance.now();
      const tick = now => {
        const dt = now - last; last = now;
        if (el._tilt > 0.45) el._v = Math.min(1, el._v + dt / 1500 * (0.4 + el._tilt));
        bar.style.width = `${el._v * 100}%`;
        jug.classList.toggle('flowing', el._tilt > 0.45 && el._v < 1);
        el.classList.toggle('flowing', el._tilt > 0.45 && el._v < 1);   // shows the sauce stream
        // less curry in the ladle as it pours out
        if (sauce) sauce.style.transform = `scale(${Math.max(0, 1 - el._v * 0.9)})`, sauce.style.opacity = String(1 - el._v);
        if (el._v >= 1 && el._home) {
          // empty: the ladle goes back to where it was
          jug.classList.remove('held', 'flowing');
          Object.assign(jug.style, el._home);
          jug.style.setProperty('--tilt', '0deg');
        }
        scrub(el, el._v);
        if (el._v >= 1) { el._holdDone(); return; }
        el._raf = requestAnimationFrame(tick);
      };
      el._raf = requestAnimationFrame(tick);
      return false;
    },
    move(el, p) {
      const t = Math.max(0, Math.min(1, ((el._p0.x - p.x) / 16) + ((p.y - el._p0.y) / 40)));
      el._tilt = t;
      const jug = el.querySelector('.mg-jug');
      jug.style.setProperty('--tilt', `${-t * 75}deg`);
      // the ladle follows the finger (the other jugs stay in their place and only tilt)
      if (el._grab) Object.assign(jug.style, { left: `${p.x + el._grab.dx}%`, top: `${p.y + el._grab.dy}%` });
      return false;
    },
    up(el) {
      cancelAnimationFrame(el._raf);
      el._tilt = 0;
      const jug = el.querySelector('.mg-jug');
      jug.classList.remove('held', 'flowing');
      el.classList.remove('flowing');
      jug.style.setProperty('--tilt', '0deg');
      if (el._home) Object.assign(jug.style, el._home);   // let go: the ladle goes back to its place
      return false;
    }
  },
  tap: {
    down(el) {
      el._n = (el._n || 0) + 1;
      const left = Number(el.dataset.taps) - el._n;
      const b = el.querySelector('.mg-bubble');
      b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
      b.querySelector('b').textContent = left > 0 ? `×${left}` : '✓';
      scrub(el, el._n / Number(el.dataset.taps));
      sound('pop');
      return left <= 0;
    },
    move() { return false; },
    up() { return false; }
  },
  cut: {
    down(el, p) { el._y0 = p.y; },
    move(el, p) {
      // the scissors cut as you swipe down near the line; far enough and it is cut
      if (Math.abs(p.x - el.dataset.line) > 25) return false;
      const t = (p.y - el._y0) / 28;
      scrub(el, t);
      return t >= 1;
    },
    up() { return false; }
  },
  swipedown: {
    down(el, p) { el._y0 = p.y; },
    move(el, p) {
      const t = (p.y - el._y0) / 24;
      scrub(el, t);
      return t >= 1;
    },
    up() { return false; }
  },
  swipeup: {
    down(el, p) { el._y0 = p.y; },
    move(el, p) {
      const t = (el._y0 - p.y) / 24;
      scrub(el, t);
      return t >= 1;
    },
    up() { return false; }
  }
};

// A soft tick, the picture plays to the end, then the step runs.
function finish(el, onDone) {
  el.dataset.done = '1';
  el.classList.add('mg-done');
  const g = PLAY[el.dataset.mg];
  if (g.end) g.end(el);
  scrub(el, 1);
  sound('pop');
  setTimeout(() => onDone(el.dataset.mgAct), 380);
}

// Listen on the station area once. The game layers come and go with each step.
export function initGames(root, onDone) {
  let el = null;
  const done = g => { if (g === el) el = null; if (!g.dataset.done) finish(g, onDone); };
  const check = ok => { if (ok && el) done(el); };
  root.addEventListener('pointerdown', e => {
    const mg = e.target.closest('.mg');
    if (!mg || mg.dataset.done) return;
    e.preventDefault();
    el = mg;
    el.classList.add('mg-on');
    el._holdDone = () => done(mg);
    try { el.setPointerCapture(e.pointerId); } catch { /* not every browser */ }
    check(PLAY[el.dataset.mg].down(el, spot(el, e)));
  });
  root.addEventListener('pointermove', e => {
    if (!el) return;
    check(PLAY[el.dataset.mg].move(el, spot(el, e)));
  });
  const end = e => {
    if (!el) return;
    const g = el;
    g.classList.remove('mg-on');
    const ok = PLAY[g.dataset.mg].up(g, spot(g, e));
    el = null;
    if (ok) done(g);
  };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);
}
