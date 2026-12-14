// Product lookups, names, pictures and order matching.
import { game } from './game.js';

export const IMG = 'assets/images/';

// The path to a picture. The single-file version has the pictures built in (window.IMAGES).
export const pic = name => (window.IMAGES && window.IMAGES[name]) || IMG + name;

export function allProducts() {
  const d = game.data.products;
  return [
    ...d.drinks.map(p => ({ ...p, group: 'drinks' })),
    ...d.snacks.map(p => ({ ...p, group: 'snacks' })),
    ...d.candies.map(p => ({ ...p, group: 'candies' })),
    ...d.bottles.map(p => ({ ...p, group: 'bottles' }))
  ];
}

export function product(id) {
  return allProducts().find(p => p.id === id);
}

export function isUnlocked(id) {
  const p = product(id);
  return !p || p.cost === 0 || game.state.unlocked.includes(id);
}

export const candyImg = id => pic(`candy-${id}.jpg`);
export const bottleImg = id => pic(`drink-${id}.jpg`);

export function productImg(p) {
  if (p.group === 'candies') return candyImg(p.id);
  if (p.group === 'bottles') return bottleImg(p.id);
  if (p.group === 'drinks') return pic(p.id === 'milktea' ? 'icon-milktea.jpg' : 'icon-cup.jpg');
  return pic(p.img);
}

// The colour of each drink in the cup.
export const drinkColour = {
  blacktea: '#8a3a14', milktea: '#c48a55', chaau: '#d3a46e', yuenyeung: '#93613d', coffee: '#4b2a16', mystery: '#a58b6c'
};

export const SERVE_NAME = { cup: 'paper bowl', skewer: 'on a stick', bag: 'in the bag' };

export const sauceNames = { soy: 'soy', sweet: 'sweet sauce', sesamesauce: 'sesame sauce', sesame: 'sesame seeds', chilli: 'chilli' };

const name = id => (product(id) || { en: id }).en;

// A short label for a dish on the counter.
// The siu mai skewer picture that matches its sauces.
export function siumaiStick(sauces = []) {
  const soy = sauces.includes('soy'), chilli = sauces.includes('chilli');
  return soy && chilli ? 'stick-siumai-both.webp' : soy ? 'stick-siumai-soy.webp' : chilli ? 'stick-siumai-chilli.webp' : 'stick-siumai.webp';
}

// Sauces you can put on siu mai.
const SM_SAUCE = { soy: ['豉油', 'soy sauce'], chilli: ['辣椒油', 'chilli oil'] };

export function dishLabel(d) {
  if (d.kind === 'tea') {
    const p = product(d.recipe);
    return p ? `${p.zh} ${p.en}` : 'Mystery drink';
  }
  if (d.kind === 'fishball') return `${d.spicy ? 'Spicy c' : 'C'}urry fish balls (${SERVE_NAME[d.serve]})`;
  if (d.kind === 'bowl') return '紙碗 Bowl: ' + d.foods.map(f => product(f.kind).en).join(' + ');
  if (d.kind === 'siumai') return `Fish siu mai (${SERVE_NAME[d.serve]})${(d.sauces || []).length ? ' · ' + d.sauces.map(x => SM_SAUCE[x][1]).join(' + ') : ''}`;
  if (d.kind === 'riceroll') return `Rice rolls${d.sauces.length ? ' · ' + d.sauces.map(s => sauceNames[s]).join(', ') : ' (plain)'}`;
  if (d.kind === 'bag') {
    const parts = d.candies.map(name);
    Object.entries(d.drinks).forEach(([id, n]) => parts.push(`${name(id)} ×${n}`));
    (d.foods || []).forEach(f => parts.push(dishLabel(f)));
    return 'Bag: ' + parts.join(', ');
  }
  return '';
}

// Chinese names for the packaging and sauces.
const SERVE_ZH = { cup: '紙碗', skewer: '串', bag: '膠袋' };
const SAUCE_ZH = { soy: '豉油', sweet: '甜醬', sesamesauce: '芝麻醬', sesame: '芝麻', chilli: '辣醬' };
const zhName = id => (product(id) || { zh: id }).zh;

// A label for one line of an order, in Chinese and English.
export function itemLabel(it) {
  if (it.kind === 'tea') { const p = product(it.recipe); return `${p.zh} ${p.en}`; }
  if (it.kind === 'fishball') return `${it.spicy ? '辣' : ''}咖喱魚蛋${it.serve ? `（${SERVE_ZH[it.serve]}）` : ''} ${it.spicy ? 'Spicy c' : 'C'}urry fish balls${it.serve ? ` (${SERVE_NAME[it.serve]})` : ''}`;
  if (it.kind === 'siumai') {
    const zh = it.sauces && it.sauces.length ? `：${it.sauces.map(x => SM_SAUCE[x][0]).join('、')}` : '';
    const en = it.sauces && it.sauces.length ? ` · ${it.sauces.map(x => SM_SAUCE[x][1]).join(' + ')}` : '';
    return `魚肉燒賣${it.serve ? `（${SERVE_ZH[it.serve]}）` : ''}${zh} Fish siu mai${it.serve ? ` (${SERVE_NAME[it.serve]})` : ''}${en}`;
  }
  if (it.kind === 'riceroll') return it.sauces ? `腸粉：${it.sauces.map(x => SAUCE_ZH[x]).join('、')} Rice rolls · ${it.sauces.map(x => sauceNames[x]).join(', ')}` : '腸粉 Steamed rice rolls';
  if (it.kind === 'bag') {
    const zh = []; const en = [];
    (it.candies || []).forEach(c => { zh.push(zhName(c)); en.push(name(c)); });
    Object.entries(it.drinks || {}).forEach(([id, n]) => { zh.push(`${zhName(id)}${n > 1 ? ` ×${n}` : ''}`); en.push(`${name(id)}${n > 1 ? ' ×' + n : ''}`); });
    if (it.anyCandies) { zh.push(`${it.anyCandies} 款糖`); en.push(`${it.anyCandies} kinds of sweets`); }
    if (it.anyDrinks) { zh.push(`${it.anyDrinks} 支汽水`); en.push(`${it.anyDrinks} bottles (any)`); }
    return `膠袋：${zh.join('、')} Bag: ${en.join(', ')}`;
  }
  return '';
}

export function dishImg(d) {
  // drinks: Cherry's painted cup (no background), with the drink's own colour
  const CUPS = { blacktea: 'blacktea-cup.webp', milktea: 'cup-milktea.webp', coffee: 'cup-coffee.webp', chaau: 'cup-chaau.webp', yuenyeung: 'cup-yuenyeung.webp' };
  if (d.kind === 'tea') return pic(CUPS[d.recipe] || 'mystery-cup.webp');
  if (d.kind === 'bowl') return pic(`bowl-${['fishball', 'riceroll', 'siumai'].filter(k => d.foods.some(f => f.kind === k)).join('-')}.webp`);
  if (d.kind === 'fishball') return pic(d.serve === 'cup' ? 'bowl-fishball.webp' : d.spicy ? 'stick-fishball-chilli.webp' : 'stick-fishball.webp');
  if (d.kind === 'riceroll') return pic(d.serve === 'cup' ? 'bowl-riceroll.webp' : 'icon-riceroll.jpg');
  if (d.kind === 'siumai') return pic(d.serve === 'cup' ? 'bowl-siumai.webp' : siumaiStick(d.sauces));
  return pic('dish-bag.webp');
}

// Which product ids an order line needs to be unlocked.
export function itemNeeds(it) {
  if (it.kind === 'tea') return [it.recipe];
  if (it.kind === 'fishball' || it.kind === 'riceroll' || it.kind === 'siumai') return [it.kind];
  return [...(it.candies || []), ...Object.keys(it.drinks || {})];
}

export function itemPrice(it) {
  const price = id => (product(id) || { price: 5 }).price;
  if (it.kind === 'tea') return price(it.recipe);
  if (it.kind === 'fishball') return price('fishball') + (it.spicy ? 1 : 0);
  if (it.kind === 'siumai') return price('siumai');
  if (it.kind === 'riceroll') return price('riceroll') + (it.sauces ? it.sauces.length : 1);
  let sum = 0;
  (it.candies || []).forEach(c => { sum += price(c); });
  Object.entries(it.drinks || {}).forEach(([id, n]) => { sum += price(id) * n; });
  sum += (it.anyCandies || 0) * 5 + (it.anyDrinks || 0) * 7;
  return sum;
}

const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));

// Does this dish fit this order line?
export function matches(it, d) {
  if (it.kind !== d.kind) return false;
  if (it.kind === 'tea') return it.recipe === d.recipe;
  if (it.kind === 'fishball') return it.spicy === d.spicy && (!it.serve || it.serve === d.serve);
  // siu mai: the right package, and the right sauces if the customer asked for any
  if (it.kind === 'siumai') return (!it.serve || it.serve === d.serve) && (!it.sauces || sameSet(it.sauces, d.sauces || []));
  if (it.kind === 'riceroll') return !it.sauces || sameSet(it.sauces, d.sauces);

  // bag: check the sweets and the bottles
  const total = Object.values(d.drinks).reduce((a, b) => a + b, 0);
  if (it.candies) { if (!sameSet(it.candies, d.candies)) return false; }
  else if (it.anyCandies) { if (d.candies.length < it.anyCandies) return false; }
  else if (d.candies.length) return false;

  if (it.drinks) {
    const want = Object.entries(it.drinks);
    if (want.length !== Object.keys(d.drinks).length) return false;
    if (!want.every(([id, n]) => d.drinks[id] === n)) return false;
  } else if (it.anyDrinks) { if (total !== it.anyDrinks) return false; }
  else if (total) return false;
  return true;
}
