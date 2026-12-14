// The shop scene: clickable objects on the illustration, the serving counter,
// the order cloud and the decorations.
import { game } from './game.js';
import { $, esc } from './helpers.js';
import { product, isUnlocked, dishImg, dishLabel, itemLabel, pic } from './catalog.js';
import { checkOrder, whyWrong } from './orders.js';

// Turn a rectangle in picture pixels into CSS percentages, so it scales with the art.
function place(r) {
  const [W, H] = game.data.shop.size;
  return `left:${r[0] / W * 100}%;top:${r[1] / H * 100}%;width:${r[2] / W * 100}%;height:${r[3] / H * 100}%`;
}

// The jar lid is a small piece cut out of the same art, so it can lift up.
function lidStyle(r) {
  const [W, H] = game.data.shop.size;
  return `background-image:url(${pic('shop.webp')});background-size:${W / r[2] * 100}% auto;background-position:${r[0] / (W - r[2]) * 100}% ${r[1] / (H - r[3] * .19) * 100}%`;
}

function hotLabel(h) {
  if (h.label) return h.label;
  const p = product(h.candy || h.bottle);
  return `${p.zh} ${p.en}`;
}

export function buildScene(onHot) {
  const shop = game.data.shop;
  const box = $('#hotspots');
  // only invisible buttons on the art: a soft glow on hover, and on what the order needs
  box.innerHTML = shop.hotspots.map(h => `<button class="hot" data-id="${esc(h.id)}" style="${place(h.rect)}" aria-label="${esc(hotLabel(h))}">
      <span class="tip">${esc(hotLabel(h))}</span>${h.candy ? `<span class="lid" style="${lidStyle(h.rect)}"></span>` : ''}</button>`).join('');
  box.addEventListener('click', e => {
    const b = e.target.closest('.hot');
    if (b) onHot(shop.hotspots.find(h => h.id === b.dataset.id), b);
  });
  updateLocks();
}

// Grey out jars and bottles that are not unlocked yet.
export function updateLocks() {
  game.data.shop.hotspots.forEach(h => {
    // the coffee and milk tea sign is a decoration: its tap area only exists once the sign is bought
    if (h.id === 'teaSign') document.querySelector(`.hot[data-id="${h.id}"]`).hidden = !game.state.decor.includes('sign');
    const id = h.candy || h.bottle || (h.station === 'siumai' ? 'siumai' : null);
    if (!id) return;
    document.querySelector(`.hot[data-id="${h.id}"]`).classList.toggle('locked', !isUnlocked(id));
  });
}

// Gently glow the stations the order still needs.
export function markNeeds() {
  const res = checkOrder().filter(r => r.dish < 0).map(r => r.item);
  const kinds = new Set(res.map(i => i.kind));
  const want = new Set();
  res.filter(i => i.kind === 'bag').forEach(i => {
    (i.candies || []).forEach(c => want.add(c));
    Object.keys(i.drinks || {}).forEach(d => want.add(d));
  });
  game.data.shop.hotspots.forEach(h => {
    const el = document.querySelector(`.hot[data-id="${h.id}"]`);
    const need = h.station ? kinds.has(h.station) : want.has(h.candy || h.bottle);
    el.classList.toggle('need', need);
  });
}

// A small picture for each line of the order.
function itemPic(it) {
  if (it.kind === 'tea') return pic(`cup-${it.recipe}.jpg`);
  if (it.kind === 'fishball') return pic('pk-fishball.jpg');
  if (it.kind === 'siumai') return pic('pk-siumai.jpg');
  if (it.kind === 'riceroll') return pic('pk-riceroll.jpg');
  const c = (it.candies || [])[0];
  const d = Object.keys(it.drinks || {})[0];
  return c ? pic(`chip-${c}.jpg`) : d ? pic(`dchip-${d}.jpg`) : it.anyDrinks ? pic('pk-drinks.jpg') : pic('pk-candies.jpg');
}

// Order status: 等候中 Pending → 製作中 Preparing → 齊晒 Ready → 完成 Completed (after serving).
export function orderStatus() {
  if (!game.order) return null;
  const res = checkOrder();
  const done = res.filter(r => r.dish > -1).length;
  if (done === res.length) return 'ready';
  const working = done > 0 || game.ready.length > 0 || ((game.st.bag && game.st.bag.items.length) || 0) > 0;
  return working ? 'preparing' : 'pending';
}
const STATUS = {
  pending: ['等候中', 'Pending'], preparing: ['製作中', 'Preparing'], ready: ['齊晒', 'Ready to serve'], completed: ['完成', 'Completed']
};

// Where to go to make one line of the order, and what it is waiting for.
function lineState(it, done) {
  if (done) return { tag: ['✓', 'Done'] };
  if (['fishball', 'siumai', 'riceroll'].includes(it.kind)) {
    if (game.ready.some(r => r.kind === it.kind)) return { go: 'bag', btn: ['包裝', 'Pack'] };
    return { go: it.kind, btn: ['去整', 'Make'] };
  }
  if (it.kind === 'tea') return { go: 'tea', btn: ['去整', 'Make'] };
  // sweets and drinks: fill the tray first, then pack the bag
  const tray = (game.st.bag && game.st.bag.items) || [];
  const needC = (it.candies || []).some(c => !tray.some(t => t.id === c)) || (it.anyCandies && tray.filter(t => t.type === 'candy').length < it.anyCandies);
  const needD = Object.entries(it.drinks || {}).some(([d, n]) => tray.filter(t => t.id === d).length < n) || (it.anyDrinks && tray.filter(t => t.type === 'drink').length < it.anyDrinks);
  if (needC) return { go: 'candy', btn: ['揀糖', 'Sweets'] };
  if (needD) return { go: 'drinks', btn: ['攞飲品', 'Drinks'] };
  return { go: 'bag', btn: ['包裝', 'Pack'] };
}

// The order ticket on the right: the customer, each item with one button, the counter and Serve.
// Split "中文 English" into a Chinese line and a smaller English line, so long orders stay easy to read.
function nameLines(label) {
  const m = label.match(/^(.*?[^\x00-\x7f])\s+([A-Za-z].*)$/);
  return m ? `<b class="tk-zh">${esc(m[1])}</b><small class="tk-en">${esc(m[2])}</small>` : esc(label);
}

export function renderTicket(thanks) {
  const box = $('#ticket');
  const s = game.state;
  if (thanks) {
    box.className = 'ticket done';
    box.innerHTML = `<div class="tk-paper"><p class="tk-head"><span class="tk-status completed">${STATUS.completed[0]} · ${STATUS.completed[1]}</span></p>
      <p class="tk-thanks">${esc(thanks[0])}<span>${esc(thanks[1])}</span></p></div>`;
    return;
  }
  if (!game.order) {
    box.className = 'ticket idle';
    box.innerHTML = `<div class="tk-paper tk-idle">
      <span class="tk-bell" aria-hidden="true"><img src="${pic('bell.webp')}" alt=""></span>
      <p class="tk-idle-t">冇客等緊<span>No customer yet</span></p>
      <p class="tk-idle-s">今日招呼咗 ${s.today.served} 位客人。<br>${s.today.served} served today.</p>
      <button class="tk-primary" data-ring="1">撳鐘叫客<small>Ring for a customer</small></button></div>`;
    return;
  }
  const res = checkOrder();
  const st = orderStatus();
  const o = game.order;
  const okIdx = new Set(res.map(r => r.dish));
  const usedParts = new Set(res.map(r => r.part).filter(p => p > -1));
  const lines = res.map(r => {
    const ls = lineState(r.item, r.dish > -1);
    // something of this kind is on the counter but it is not right: say why
    const why = r.dish < 0 ? whyWrong(r.item, usedParts) : null;
    const warn = why ? `<span class="tk-warn" role="alert">${esc(why[0])}<small>${esc(why[1])} 撳 × 拎走再整 · Tap × to take it off and redo.</small></span>` : '';
    return `<li class="${r.dish > -1 ? 'done' : ''}${why ? ' wrong' : ''}"><img src="${itemPic(r.item)}" alt=""><span class="tk-name">${nameLines(itemLabel(r.item))}${warn}</span>
      ${ls.tag ? `<img class="tk-tick pic" src="${pic('tick.webp')}" alt="Done">` : `<button class="tk-go" data-go="${ls.go}">${ls.btn[0]}<small>${ls.btn[1]}</small></button>`}</li>`;
  }).join('');
  const counter = game.counter.map((d, i) => `<span class="tk-dish${okIdx.has(i) ? ' ok' : ' extra'}" title="${esc(dishLabel(d))}">
      <img src="${dishImg(d)}" alt="${esc(dishLabel(d))}"><button data-remove="${i}" aria-label="Take ${esc(dishLabel(d))} off the counter">×</button></span>`).join('');
  const left = res.filter(r => r.dish < 0).length;
  box.className = `ticket ${st}`;
  box.innerHTML = `<div class="tk-paper">
    <p class="tk-head"><span class="tk-no"><i class="tk-clip" aria-hidden="true"></i>No. ${String(s.served + 1).padStart(3, '0')}</span>
      <span class="tk-status ${st}">${st === 'ready' ? `<img src="${pic('bell.webp')}" alt="">` : ''}${STATUS[st][0]} · ${STATUS[st][1]}</span></p>
    <p class="tk-quote">${esc(o.zh || '')}<span>${esc(o.text)}</span></p>
    <ul class="tk-items">${lines}</ul>
    <div class="tk-counter"><p><b>出餐枱</b> On the counter</p><div>${counter ? `<span class="tk-tray">${counter}</span>` : '<span class="tk-empty">整好嘅嘢會放喺度。Finished items wait here.</span>'}</div></div>
    <button class="tk-primary${st === 'ready' ? ' go' : ''}" data-serve="1" ${st === 'ready' ? '' : 'disabled'}>
      ${st === 'ready' ? `上菜收錢<small>Serve · ${o.price} coins</small><span class="coin tk-coin" aria-hidden="true"></span>` : `仲差 ${left} 樣<small>${left} more to make</small>`}</button></div>`;
}

// Decorations the player can buy, drawn by Cherry in the same pencil style as the shop.
// Each one is a picture placed on top of the shop picture (left, top, height in %).
const DECOR = {
  // warm light bulbs: two under the little green roof (above the sign), and a row under the red and white awning
  lights: { parts: [['deco-bulb.webp', [4.03, 20.6, 3.33]], ['deco-bulb.webp', [11.81, 20.6, 3.33]], ['deco-bulb.webp', [34.81, 26.6, 2.59]], ['deco-bulb.webp', [43.55, 26.6, 2.59]], ['deco-bulb.webp', [51.34, 26.6, 2.59]], ['deco-bulb.webp', [61.34, 26.6, 2.59]]], cls: 'bulb', preview: 'deco-bulb-icon.webp' },
  // the coffee and milk tea sign, hung on the green plank wall on the left
  sign: { parts: [['deco-sign.webp', [4.16, 31, 10.84]]], cls: 'sign', preview: 'deco-sign-icon.webp' },
  // the shop cat, sitting in front of the counter
  cat: { parts: [['deco-cat.webp', [40.5, 79.6, 9]]], cls: 'cat', preview: 'deco-cat.webp' }
};

function decorImgs(id) {
  const d = DECOR[id];
  if (!d) return '';
  // each part is a picture and its place on the shop: [left, top, width] in %
  return d.parts.map(([img, [x, y, w]], i) => `<img class="deco-img ${d.cls}" src="${pic(img)}" alt="" style="left:${x}%;top:${y}%;width:${w}%;--i:${i}">`).join('');
}

// A small picture of a decoration, for the Decorations panel.
export function decorPreview(id) {
  return DECOR[id] ? `<img src="${pic(DECOR[id].preview)}" alt="">` : '';
}

// The red stools by the little table: the middle of each red seat, in % of the shop picture.
// A person is drawn at the height of a real person sitting down (32% of the picture),
// and placed so their bottom is on the seat and their feet reach the floor.
const SEATS = [[19.1, 87.1], [7.7, 84.2], [31.6, 86.1]];   // front middle, left by the table, front right
const PERSON_H = 44;

function seatedHtml() {
  return (game.state.seated || []).slice(0, SEATS.length).map((id, i) => {
    const [x, y] = SEATS[i];
    return `<img class="person-sit" src="${pic(`person-${id}.webp`)}" alt="" style="left:${x}%;top:${y}%;height:${PERSON_H}%;z-index:${i === 1 ? 1 : 2}">`;
  }).join('');
}

export function renderDecor() {
  $('#decor').innerHTML = seatedHtml() + game.state.decor.map(decorImgs).join('');
}
