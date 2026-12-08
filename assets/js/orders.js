// Orders: make a new order, check it against the counter, and serve it.
import { game } from './game.js';
import { isUnlocked, itemNeeds, itemPrice, matches } from './catalog.js';

const PACK = { cup: ['紙碗', 'a paper bowl'], skewer: ['竹籤', 'a stick'] };

let lastText = '';

// Pick a random order from the templates, using only unlocked products.
export function newOrder() {
  const ok = game.data.orders.templates.filter(t =>
    t.items.every(it => itemNeeds(it).every(isUnlocked)) && t.text !== lastText);
  const t = ok[Math.floor(Math.random() * ok.length)];
  lastText = t.text;
  game.order = {
    text: t.text,
    zh: t.zh,
    // Fish balls and siu mai can go in a bowl or on a stick. If the order does not say,
    // pick one now, so the ticket always tells the player how to pack it.
    items: t.items.map(it => (['fishball', 'siumai'].includes(it.kind) && !it.serve)
      ? { ...it, serve: Math.random() < 0.5 ? 'cup' : 'skewer' } : it),
    price: t.items.reduce((sum, it) => sum + itemPrice(it), 0)
  };
  return game.order;
}

// A takeaway bag can hold food too (fish balls, siu mai, rice rolls).
// For checking, we split each bag into its parts: the sweets and drinks, and each food.
export function counterParts() {
  const parts = [];
  game.counter.forEach((d, i) => {
    if (d.kind === 'bowl') {
      d.foods.forEach(f => parts.push({ d: f, owner: i }));
    } else if (d.kind === 'bag') {
      const hasLoose = d.candies.length || Object.keys(d.drinks).length;
      if (hasLoose) parts.push({ d, owner: i });
      (d.foods || []).forEach(f => parts.push({ d: f, owner: i }));
    } else parts.push({ d, owner: i });
  });
  return parts;
}

// For each order line, find a dish on the counter that fits (dish is the counter index, or -1).
export function checkOrder() {
  if (!game.order) return [];
  const parts = counterParts();
  const used = new Set();
  return game.order.items.map(it => {
    const p = parts.findIndex((x, n) => !used.has(n) && matches(it, x.d));
    if (p > -1) used.add(p);
    return { item: it, dish: p > -1 ? parts[p].owner : -1, part: p };
  });
}

// Which stations still have work to do for this order.
export function neededStations() {
  const need = new Set();
  checkOrder().forEach(r => { if (r.dish < 0) need.add(r.item.kind); });
  return need;
}

// Try to serve. Returns { ok, price, missing }.
export function serve() {
  const res = checkOrder();
  const missing = res.filter(r => r.dish < 0).map(r => r.item);
  if (missing.length) return { ok: false, missing };
  const usedIdx = new Set(res.map(r => r.dish));
  game.counter = game.counter.filter((d, i) => !usedIdx.has(i));
  const price = game.order.price;
  const s = game.state;
  s.coins += price;
  s.earned += price;
  s.served += 1;
  game.order.items.forEach(it => {
    const key = it.kind === 'tea' ? it.recipe : it.kind;
    s.made[key] = (s.made[key] || 0) + 1;
  });
  game.order = null;
  return { ok: true, price };
}

// Reputation level from the number of served orders.
export function level() {
  const lv = game.data.shop.levels;
  let cur = lv[0];
  let next = null;
  lv.forEach((l, i) => { if (game.state.served >= l.at) { cur = l; next = lv[i + 1] || null; } });
  return { cur, next };
}

// An order line is not done, but the same kind of food is on the counter.
// Say what is wrong with it, so the player knows how to fix it.
// usedParts: the counter parts that already fit other lines (we skip those).
export function whyWrong(it, usedParts) {
  const parts = counterParts();
  const d = parts.map((x, n) => (usedParts.has(n) ? null : x.d)).find(x => x && x.kind === it.kind);
  if (!d) return null;
  if (it.serve && d.serve && it.serve !== d.serve && PACK[it.serve] && PACK[d.serve]) {
    return [`包裝錯咗：客人要${PACK[it.serve][0]}，唔係${PACK[d.serve][0]}。`, `Wrong packing: they want ${PACK[it.serve][1]}, not ${PACK[d.serve][1]}.`];
  }
  if (it.kind === 'fishball' && it.spicy !== d.spicy) {
    return it.spicy ? ['客人要加辣。', 'They want extra chilli.'] : ['客人唔要辣。', 'They want no chilli.'];
  }
  if (it.kind === 'riceroll' || it.kind === 'siumai') return ['醬汁唔啱。', 'The sauces are not right.'];
  if (it.kind === 'tea') return ['沖錯咗飲品。', 'This is the wrong drink.'];
  if (it.kind === 'bag') return ['袋入面嘅嘢唔啱，睇清楚要邊啲糖同飲品。', 'The bag is not right: check which sweets and drinks they want.'];
  return ['同客人要嘅唔同。', 'This is not what they asked for.'];
}
