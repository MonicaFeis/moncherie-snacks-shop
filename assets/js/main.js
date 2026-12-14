// Moncherie Snacks Shop: start the game and connect all the parts.
import { game } from './game.js';
import { $, toast, plus, wait, speed } from './helpers.js';
import { loadState, saveState, clearState, freshState } from './state.js';
import { sound, updateMusic } from './sound.js';
import { isUnlocked, product, matches, pic } from './catalog.js';
import { initGames } from './stations/gestures.js';
import { newOrder, serve, level, checkOrder, whyWrong } from './orders.js';
import { say } from './messages.js';
import { upgradeState, clockText, goalTarget, afterServe, checkBadges, nextDay } from './progress.js';
import { showIntro, showSummary } from './overlay.js';
import { buildScene, updateLocks, markNeeds, renderTicket, renderDecor } from './scene.js';
import { openSheet, refreshSheet } from './panels.js';
import tea from './stations/tea.js';
import fishball from './stations/fishball.js';
import riceroll from './stations/riceroll.js';
import bag from './stations/bag.js';
import candy from './stations/candy.js';
import drinks from './stations/drinks.js';
import siumai from './stations/siumai.js';

const STATIONS = { tea, fishball, siumai, riceroll, candy, drinks, bag };
const MAX_COUNTER = 6;
const MYSTERY_COST = 5;   // coins lost for a mystery drink (small: it is a cosy game)

async function loadData() {
  // the single-file version puts the data straight into the page
  if (window.GAME_DATA) return window.GAME_DATA;
  const get = f => fetch(`assets/data/${f}.json`).then(r => r.json());
  const [products, orders, shop] = await Promise.all([get('products'), get('orders'), get('shop')]);
  return { products, orders, shop };
}

// ---------- Top bar ----------
// The light on the shop follows the shop clock:
// morning (07:00), day (10:00), sunset (15:00), evening (17:00), night (18:00).
function timeOfDay(min) {
  if (min < 10 * 60) return 'morning';
  if (min < 15 * 60) return 'day';
  if (min < 17 * 60) return 'sunset';
  if (min < 18 * 60) return 'evening';
  return 'night';
}
// Cherry's painted versions of the shop for some times of day (more can be added here).
const TIME_ART = { sunset: 'shop-sunset.webp', evening: 'shop-sunset.webp', night: 'shop-night.webp' };

function renderLight() {
  const scene = document.getElementById('scene');
  const time = timeOfDay(game.state.clock);
  scene.dataset.time = time;
  // fade in the painted picture for this time of day, or fade it out for the day picture
  const art = document.getElementById('timeArt');
  // at night, the shop with the light bulbs on is used when the player has bought the bulbs
  const bulbs = game.state.decor.includes('lights');
  const file = time === 'night' && bulbs ? 'shop-night-bulbs.webp' : TIME_ART[time];
  if (file) {
    const src = pic(file);
    if (art.getAttribute('src') !== src) art.src = src;
    art.classList.add('on');
  } else art.classList.remove('on');
  scene.classList.toggle('painted', Boolean(file));
  scene.classList.toggle('has-bulbs', game.state.decor.includes('lights'));
}

// Get all the cooking pictures ready when the browser has a quiet moment,
// so the counters never blink or wait for a picture while you cook.
function preloadCooking() {
  const names = [];
  const add = (pre, n) => { for (let i = 0; i < n; i++) names.push(`${pre}${i}.webp`); };
  ['drink-milk-f', 'drink-cond-f', 'drink-cof-f'].forEach(p => add(p, 9));
  add('sm-r', 9); add('rr-r', 9); add('fb-r', 8);
  const later = window.requestIdleCallback || (f => setTimeout(f, 800));
  const unused = ['drink-milk-f5.webp', 'drink-cond-f4.webp'];   // these two pictures are not used
  later(() => names.filter(n => !unused.includes(n)).forEach(n => {
    const im = new Image();
    im.src = pic(n);
    if (im.decode) im.decode().catch(() => {});   // a missing picture is fine here
  }));
}

function renderTop() {
  renderLight();
  const s = game.state;
  $('#coins').textContent = s.coins;
  $('#hudDay').textContent = `第${s.day}日`;
  $('#hudTime').textContent = `Day ${s.day} · ${clockText()}`;
  // today's goal: "2 / 4" until it is reached, then a tick and how many were served (not "7 / 4")
  const goal = goalTarget(), served = s.today.served, met = served >= goal;
  $('#hudCust').textContent = met ? `✓ ${served}` : `${served} / ${goal}`;
  $('#hudGoalTxt').textContent = met ? '達標 Goal met' : '今日目標 Goal';
  $('#hudGoal').style.width = `${Math.min(100, served / goal * 100)}%`;
  $('#hudGoal').parentElement.hidden = met;
  const btn = $('#soundBtn');
  btn.setAttribute('aria-pressed', game.state.sound);
  btn.setAttribute('aria-label', game.state.sound ? 'Sound on' : 'Sound off');
}

// Redraw everything that depends on the order and the counter.
function refresh() {
  renderTop();
  renderTicket();
  markNeeds();
  saveState(game.state);
}

// ---------- Workbench ----------
// The helpers each station can use.
const ctx = {
  redraw: () => { if (!speed.fast) renderBench(); },
  sound,
  toast,
  say,
  currentOrder: () => game.order,
  // the candy counter fills the same takeaway bag that the bag station packs
  bagState: () => (game.st.bag ||= bag.fresh()),
  tray: () => (game.st.bag ||= bag.fresh()),
  ready: () => game.ready,
  toReady: item => { game.ready.push(item); },
  removeReady: idxs => { game.ready = game.ready.filter((r, i) => !idxs.includes(i)); },
  wantedCandies: () => {
    if (!game.order) return [];
    return game.order.items.filter(it => it.kind === 'bag').flatMap(it => it.candies || []);
  },
  wantedDrinks: () => {
    if (!game.order) return [];
    return game.order.items.filter(it => it.kind === 'bag').flatMap(it => Object.keys(it.drinks || {}));
  },
  // Does the customer's bag still need sweets or drinks that are not in the tray yet?
  bagNeeds: () => {
    const need = { candy: false, drink: false };
    if (!game.order) return need;
    const tray = (game.st.bag && game.st.bag.items) || [];
    const n = (type, id) => tray.filter(t => t.type === type && (!id || t.id === id)).length;
    game.order.items.filter(it => it.kind === 'bag').forEach(it => {
      if ((it.candies || []).some(c => !n('candy', c)) || (it.anyCandies && n('candy') < it.anyCandies)) need.candy = true;
      if (Object.entries(it.drinks || {}).some(([d, k]) => n('drink', d) < k) || (it.anyDrinks && n('drink') < it.anyDrinks)) need.drink = true;
    });
    return need;
  },
  open: id => openStation(id),
  countMixBowl: () => { game.state.mixBowls = (game.state.mixBowls || 0) + 1; },
  spaceLeft: () => MAX_COUNTER - game.counter.length,
  back: () => closeStation(),
  bagMatches: dish => !!game.order && game.order.items.some(it => it.kind === 'bag' && matches(it, dish)),
  // A wrong drink (the mix does not match the recipe): show the rainbow mystery cup,
  // a funny line from the customer, and take a few coins for the wasted milk and tea.
  mystery() {
    const lines = [
      ['嘩！呢杯係咩嚟㗎？有彩虹味喎！', 'Wow, what is this? It tastes like a rainbow!'],
      ['飲完好似見到外星人… 👽', 'I drank it and now I can see aliens…'],
      ['老闆，你係咪調咗魔法藥水呀？', 'Boss, did you make a magic potion?'],
      ['好特別… 但我想要返我嗰杯呀。', 'Very special… but I want my own drink, please.'],
      ['呢杯應該擺入博物館！', 'This drink belongs in a museum!']
    ];
    const [zh, en] = lines[Math.floor(Math.random() * lines.length)];
    const cost = Math.min(MYSTERY_COST, game.state.coins);
    game.state.coins -= cost;
    saveState(game.state);
    sound('pop');
    const pop = document.createElement('div');
    pop.className = 'mystery-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Mystery drink');
    pop.innerHTML = `<div class="mp-card"><img class="mp-scene" src="${pic('mystery-scene.webp')}" alt="A rainbow mystery drink">
      <p class="mp-title">神秘飲品！<small>Mystery drink!</small></p>
      <p class="mp-say">「${zh}」<small>${en}</small></p>
      ${cost ? `<p class="mp-cost">−${cost} 錢 <small>coins for the wasted drink</small></p>` : ''}
      <button class="mp-ok">再整過 · Make it again</button></div>`;
    document.body.append(pop);
    refresh();   // show the new coins straight away
    const close = () => pop.remove();
    pop.querySelector('.mp-ok').addEventListener('click', close);
    pop.querySelector('.mp-ok').focus();
    if (cost) plus($('#coins'), `−${cost}`);
  },
  toCounter(dish) {
    if (game.counter.length >= MAX_COUNTER) { toast(say('counterFull'), 'warn'); return false; }
    const before = checkOrder().filter(x => x.dish > -1).length;
    game.counter.push(dish);
    sound('pop');
    // tell the player straight away if this is what the customer wanted
    if (game.order) {
      const res = checkOrder();
      const after = res.filter(x => x.dish > -1).length;
      if (after === res.length) toast(say('allReady'), 'good');
      else if (after > before) toast(say('rightItem'), 'good');
      else {
        // say exactly what is wrong (for example the wrong packing), if we can tell
        const used = new Set(res.map(x => x.part).filter(p => p > -1));
        const why = res.filter(x => x.dish < 0).map(x => whyWrong(x.item, used)).find(Boolean);
        toast(why ? { zh: why[0], en: why[1] } : say('extraItem'), 'warn');
      }
    }
    refresh();
    return true;
  }
};

// The left side shows either the shop picture or the open station.
function renderBench() {
  const open = !!game.current;
  $('#sceneWrap').hidden = open;
  $('#bench').hidden = !open;
  document.body.classList.toggle('zoom', open);
  if (open) $('#benchBody').innerHTML = STATIONS[game.current].render(game.st[game.current], ctx);
}

function openStation(id) {
  if (!isUnlocked(id)) { lockedToast(id); return; }
  if (!game.st[id]) game.st[id] = STATIONS[id].fresh();
  game.current = id;
  $('#sheetOv').hidden = true;
  renderBench();
  refresh();
  // keep the station in view (on phones the page may have been scrolled down to the ticket)
  const top = $('.layout').getBoundingClientRect().top + scrollY - 70;
  if (scrollY > top) scrollTo({ top, behavior: 'smooth' });
}

// Back to the shop picture.
function closeStation() {
  game.current = null;
  renderBench();
  refresh();
}

// One action at a time, so animations do not overlap.
async function runAction(act, btn) {
  if (game.busy || !game.current) return;
  game.busy = true;
  try {
    await STATIONS[game.current].act(game.st[game.current], act, ctx, btn);
  } finally {
    game.busy = false;
    renderBench();
  }
}

function lockedToast(id) {
  const p = product(id);
  toast(say('locked', { name: p.zh, cost: p.cost }), 'warn');
}

// ---------- Shop scene clicks ----------
async function onHot(h, el) {
  sound('click');
  if (h.station) { openStation(h.station); return; }
  const id = h.candy || h.bottle;
  if (!isUnlocked(id)) { lockedToast(id); return; }
  // a jar or a bottle in the shop opens its counter
  openStation(h.candy ? 'candy' : 'drinks');
}

// ---------- Bell and serving ----------
function ringBell() {
  sound('bell');
  if (game.order) { toast(say('newOrderFirst')); return; }
  newOrder();
  const hello = game.data.orders.arrive;
  const [zh, en] = hello[Math.floor(Math.random() * hello.length)];
  toast({ zh, en });
  refresh();
  renderBench();
}


let serving = false;
async function serveOrder() {
  if (serving) return; // ignore extra taps while the thank-you shows
  if (!game.order) { toast(say('ringFirst')); return; }
  const order = game.order;
  const res = serve();
  if (!res.ok) {
    toast(say('notYet', { n: res.missing.length }), 'warn');
    return;
  }
  serving = true;
  sound('coin');
  plus($('#coins'), `+${res.price}`);
  const coin = $('.coin');
  coin.classList.remove('bump'); void coin.offsetWidth; coin.classList.add('bump');
  const day = afterServe(res.price, order);
  const badges = checkBadges();
  const thanks = game.data.orders.thanks;
  renderTop(); markNeeds(); saveState(game.state);
  if (game.current) closeStation();
  renderTicket(thanks[Math.floor(Math.random() * thanks.length)]);
  // good news, one after the other
  if (day.goalBonus) { await wait(900); toast(say('goal', { n: day.goalBonus }), 'star'); sound('coin'); }
  for (const b of badges) { await wait(1500); toast(say('badge', { name: `${b.zh} ${b.en} (+${b.reward})` }), 'star'); sound('bell'); }
  await wait(1700);
  renderTicket();
  renderTop();
  serving = false;
  refreshSheet(onShopChange);
  if (day.closing) closeDay();
}

// Closing time: show the day's summary, then open the next day.
function closeDay() {
  toast(say('closing'));
  game.order = null;
  showSummary(() => {
    nextDay();
    checkBadges();
    saveState(game.state);
    refresh();
  });
}

// ---------- Shop menu (products, decorations, progress) ----------
function onShopChange(msg, reset) {
  if (reset) {
    clearState();
    game.state = freshState();
    game.order = null;
    game.counter = [];
    game.ready = [];
    game.st = {};
    game.current = null;
    upgradeState(game.state);
    toast(say('newShop'), 'good');
  } else if (msg === 'close') {
    $('#sheetOv').hidden = true;
    closeDay();
    return;
  } else {
    sound('coin');
    toast(msg, 'good');
    checkBadges().forEach(b => setTimeout(() => toast(say('badge', { name: `${b.zh} ${b.en} (+${b.reward})` }), 'star'), 1600));
  }
  updateLocks();
  renderDecor();
  refresh();
  renderBench();
  refreshSheet(onShopChange);
}

// ---------- Start ----------
async function start() {
  try {
    game.data = await loadData();
  } catch (e) {
    $('#ticket').innerHTML = '<p>Could not load the game data. Please open the game through a web server (for example the Live Server extension), not by double-clicking the file.</p>';
    return;
  }
  game.state = upgradeState(loadState());
  if (window.IMAGES) $('.shop-art').src = window.IMAGES['shop.webp'];
  buildScene(onHot);
  renderDecor();
  renderBench();
  refresh();
  showIntro(() => { sound('bell'); });

  // the order ticket: ring, go to a station, take something off the counter, serve
  $('#ticket').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.ring) ringBell();
    else if (b.dataset.go) openStation(b.dataset.go);
    else if (b.dataset.remove) { game.counter.splice(Number(b.dataset.remove), 1); sound('click'); refresh(); }
    else if (b.dataset.serve) serveOrder();
  });
  $('#benchBody').addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    runAction(b.dataset.act, b);
  });
  // the hand games on the counter picture: the hand already played the animation,
  // so the step runs at once, without playing it again
  initGames($('#benchBody'), async act => {
    speed.fast = true;
    try { await runAction(act); } finally { speed.fast = false; }
  });
  preloadCooking();
  const openMenu = kind => openSheet(kind, onShopChange);
  $('#menuBtn').addEventListener('click', () => openMenu('products'));
  $('#sheetTabs').addEventListener('click', e => { const b = e.target.closest('[data-sheet]'); if (b) openMenu(b.dataset.sheet); });
  const closeMenu = () => { $('#sheetOv').hidden = true; };
  $('#sheetClose').addEventListener('click', closeMenu);
  $('#sheetOv').addEventListener('click', e => { if (e.target.id === 'sheetOv') closeMenu(); });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('#sheetOv').hidden) closeMenu();
    else if (game.current && !game.busy) closeStation();
  });
  $('#soundBtn').addEventListener('click', () => {
    game.state.sound = !game.state.sound;
    renderTop();
    saveState(game.state);
    updateMusic();   // the music follows the ♪ button
  });
}

// For testing in the browser console: moncherie.game shows the current state.
window.moncherie = { game, refresh, openStation }; // used by the test bot

// For automatic testing only: open the page with ?bot to let a test script read the game state.
if (location.search.includes('bot')) {
  window.__game = game; // test hook only
  document.body.classList.add('bot');   // the test script may still use the "do it for me" button
}

start();
