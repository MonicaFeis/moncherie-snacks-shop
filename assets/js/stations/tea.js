// Coffee and Milk Tea counter (咖啡奶茶檔).
// It uses the shared station frame: the picture, one step at a time, and a Next button.
// The drink is chosen first; ingredients the drink does not use cannot be added.
import { product, isUnlocked, drinkColour, pic } from '../catalog.js';
import { wait, esc } from '../helpers.js';
import { bench, choice } from './closeup.js';

const RECIPES = ['milktea', 'chaau', 'yuenyeung', 'blacktea', 'coffee'];

const RECIPE_HINT = {
  milktea: 'tea + evaporated milk + sugar',
  chaau: 'tea + condensed milk + hot water',
  yuenyeung: 'tea + coffee + evaporated milk + sugar',
  blacktea: 'just tea (sugar if you like)',
  coffee: 'coffee (evaporated milk if you like)'
};

// Coffee has its own steps: the grounds go into the filter, hot water is poured through twice.
const COFFEE_STEPS = [
  ['放咖啡粉入隔袋', 'Put the coffee grounds in the filter'],
  ['沖熱水過濾 2 次', 'Pour hot water through 2 times'],
  ['加淡奶 / 砂糖（隨意）', 'Add milk or sugar (if you like)'],
  ['攪拌均勻', 'Stir well'],
  ['倒入杯', 'Pour into the cup'],
  ['放上杯碟', 'Set on the saucer'],
  ['上枱奉客', 'Serve']
];
const COFFEE_NEXT = { brew: { zh: '落咖啡粉', en: 'Add the grounds' }, pull: { zh: '沖熱水', en: 'Pour hot water through' } };
const isCoffee = s => s.target === 'coffee';
// button pictures for coffee: grounds, hot water, (stir), (stir), pour, saucer, the cup
const COFFEE_ICON = ['icon-cof-grounds.jpg', 'icon-cof-water.jpg', 'icon-tea-stir.jpg', 'icon-tea-stir.jpg', 'icon-cof-cup.jpg', 'icon-cof-cup.jpg', 'icon-cof-cup.jpg'];
const pullsOf = s => (isCoffee(s) ? 2 : 3);   // coffee is filtered 2 times, tea is pulled 3 times

const STEPS = [
  ['選擇茶葉 / 咖啡', 'Pick tea leaves and/or coffee, then brew'],
  ['用茶袋拉茶 3 次', 'Pull it through the tea sock 3 times'],
  ['加入淡奶 / 煉奶 / 砂糖', 'Add evaporated milk / condensed milk / sugar'],
  ['攪拌均勻', 'Stir well'],
  ['倒入黑白淡奶杯', 'Pour into the Black & White cup'],
  ['放上杯碟', 'Set on the saucer'],
  ['上枱奉客', 'Serve']
];

// The picture on the big red button shows what it does:
// tea leaves into the pot, the tea sock, the spoon, pouring, the saucer, then the cup to serve.
const STEP_ICON = ['icon-tea-brew.jpg', 'icon-tea-pull.jpg', 'icon-tea-stir.jpg', 'icon-tea-stir.jpg', 'icon-tea-pour.jpg', 'icon-tea-saucer.jpg', 'icon-nextcup.jpg'];

// What the big red button says and does at each step.
const NEXT = [
  { act: 'brew', zh: '沖茶', en: 'Brew' },
  { act: 'pull', zh: '拉茶', en: 'Pull the tea' },
  { act: 'stir', zh: '攪拌', en: 'Stir' },
  { act: 'stir', zh: '攪拌', en: 'Stir' },
  { act: 'pour', zh: '倒入杯', en: 'Pour into cup' },
  { act: 'saucer', zh: '放杯碟', en: 'Set on saucer' },
  { act: 'serve', zh: '上枱奉客', en: 'Serve to counter' }
];


// The recipes from the drink guide (飲品 · Hong Kong Drinks).
// base: what goes in the pot. need: must be added. ok: can be added if you like.
const GUIDE = {
  milktea: { base: ['tea'], need: ['evap', 'sugar'], ok: [], card: 'recipe-milktea.jpg',
    parts: [['紅茶', 'Black tea', 70], ['淡奶', 'Evaporated milk', 20], ['砂糖', 'Sugar', 10]] },
  chaau: { base: ['tea'], need: ['cond', 'water'], ok: [], card: 'recipe-chaau.jpg',
    parts: [['紅茶', 'Black tea', 70], ['煉奶', 'Condensed milk', 10], ['熱水', 'Hot water', 20]] },
  yuenyeung: { base: ['tea', 'coffee'], need: ['evap', 'sugar'], ok: [], card: 'recipe-yuenyeung.jpg',
    parts: [['紅茶', 'Black tea', 30], ['咖啡', 'Coffee', 40], ['淡奶', 'Evaporated milk', 20], ['砂糖', 'Sugar', 10]] },
  blacktea: { base: ['tea'], need: [], ok: ['sugar'], card: null,
    parts: [['紅茶', 'Black tea', 100], ['砂糖', 'Sugar (if you like)', 0]] },
  coffee: { base: ['coffee'], need: [], ok: ['evap', 'sugar'], card: null,
    parts: [['咖啡', 'Coffee', 100], ['淡奶 / 砂糖', 'Milk or sugar (if you like)', 0]] }
};
const NAMES = { tea: ['紅茶葉', 'tea leaves'], coffee: ['咖啡粉', 'coffee'], evap: ['淡奶', 'evaporated milk'], cond: ['煉奶', 'condensed milk'], sugar: ['砂糖', 'sugar'], water: ['熱水', 'hot water'] };

const has = (s, id) => (id === 'tea' || id === 'coffee' ? s[id] : s[id] > 0);

// What the player should tap next, as a short hint.
function hintOf(s, g, step) {
  if (step === 0) {
    const miss = g.base.find(b => !s[b]);
    const extra = ['tea', 'coffee'].find(b => s[b] && !g.base.includes(b));
    if (extra) return `Take out the ${NAMES[extra][1]}: this drink does not use it.`;
    return miss ? `Tap <b>${NAMES[miss][0]}</b> ${NAMES[miss][1]}.` : `Now tap <b>Next: ${isCoffee(s) ? 'Add the grounds' : 'Brew'}</b>.`;
  }
  if (step === 1) {
    const left = pullsOf(s) - s.pulls;
    return `Tap <b>Next: ${isCoffee(s) ? 'Pour hot water through' : 'Pull the tea'}</b> ${left} more time${left === 1 ? '' : 's'}.`;
  }
  if (step === 2 && isCoffee(s)) return '咖啡沖好喇。想加淡奶或者砂糖就撳，唔加都得。Add milk or sugar if you like, then tap <b>Next: Stir</b>.';
  if (step === 2) {
    const miss = g.need.find(n => !has(s, n));
    return miss ? `Tap <b>${NAMES[miss][0]}</b> ${NAMES[miss][1]}.` : 'All in! Tap <b>Next: Stir</b>.';
  }
  return ['', '', '', '', 'Tap <b>Next: Pour into cup</b>.', 'Tap <b>Next: Set on saucer</b>.', 'Tap <b>Next: Serve</b>.'][step];
}


// Work out which drink the player made from the ingredients.
function recipeOf(s) {
  const t = s.tea, c = s.coffee, e = s.evap > 0, k = s.cond > 0;
  if (t && c && e && !k) return 'yuenyeung';
  if (t && !c && e && !k) return 'milktea';
  if (t && !c && k && !e) return 'chaau';
  if (t && !c && !e && !k) return 'blacktea';
  if (c && !t && !k) return 'coffee';
  return 'mystery';
}

// Step index 0–6. Stirring finishes steps 3 and 4 together.
function stepOf(s) {
  if (!s.brewed) return 0;
  if (s.pulls < pullsOf(s)) return 1;
  if (!s.mixed) return 2;
  if (!s.poured) return 4;
  if (!s.saucer) return 5;
  return 6;
}




// The milk tea pictures (from the milk tea animation):
// 0 boiling water, 1 tea leaves going in, 2 brewed tea, 3 pouring into the tea sock, 4 tea sock filtering into the jug,
// 5 evaporated milk going in, 6 stirring, 7 pouring into the cup, 8 the finished cup on its saucer.
const FRAME_ALT = ['A pot of boiling water on the stove', 'Tea leaves going into the pot', 'Strong brewed tea in the pot',
  'Pouring the tea into the tea sock', 'The tea sock filtering into the jug', 'Adding evaporated milk', 'Stirring the milk tea',
  'Pouring the tea into the cup', 'A finished cup on its saucer'];

// The coffee pictures (from Cherry's coffee animation):
// 0 empty cloth filter on the jug, 1 coffee grounds going in, 2 pouring hot water, 3 coffee steeping,
// 4 coffee dripping into the jug, 5 the finished glass of coffee on its saucer.
const COFFEE_ALT = ['An empty cloth coffee filter on a jug', 'Coffee grounds going into the filter', 'Pouring hot water through the filter',
  'Coffee steeping in the filter', 'Coffee dripping into the jug', 'A finished glass of coffee on its saucer'];

function coffeeFrame(s) {
  if (s.frame != null) return s.frame;
  if (!s.brewed) return 0;
  if (s.pulls === 0) return 1;
  if (!s.poured) return 4;
  return 5;
}

function frameOf(s) {
  if (s.frame != null) return s.frame; // a frame of a short animation
  if (!s.brewed) return 0;
  if (s.pulls === 0) return 2;
  if (!s.mixed) return s.evap || s.cond ? 5 : 4;
  if (!s.poured) return 6;
  return s.saucer ? 8 : 7;
}

// The counter picture (no text on top of the art).
function stage(s, step) {
  const made = recipeOf(s);
  if (isCoffee(s)) {
    const cf = coffeeFrame(s);
    return `<div class="tv-stage tea-stage coffee"><img class="tv-art tea-frame" src="${pic(`cof-f${cf}.webp`)}" alt="${COFFEE_ALT[cf]}"></div>`;
  }
  const f = frameOf(s);
  // the finished cup is drawn as milk tea; other drinks get their own colour on top
  const tint = f === 8 && made !== 'milktea' ? `<span class="tv-liquid" style="background:${drinkColour[made]}"></span>` : '';
  return `<div class="tv-stage tea-stage${isCoffee(s) ? ' coffee' : ''}">
    <img class="tv-art tea-frame" src="${pic(`tea-f${f}.webp`)}" alt="${FRAME_ALT[f]}">
    ${tint}
  </div>`;
}

export default {
  id: 'tea', en: 'Milk tea', zh: '奶茶',
  fullView: true,

  fresh() {
    return { target: null, tea: false, coffee: false, brewing: false, brewed: false, pulls: 0, pulling: false, evap: 0, cond: 0, sugar: 0, water: 0, frame: null, mixed: false, poured: false, saucer: false };
  },

  render(s, ctx) {
    // aim for the drink in the order, if there is one
    if (!s.target) {
      const o = ctx.currentOrder();
      const want = o && o.items.find(it => it.kind === 'tea');
      s.target = want ? want.recipe : 'milktea';
    }
    const step = stepOf(s);
    const made = recipeOf(s);
    const target = product(s.target);
    const g = GUIDE[s.target];
    const baseOk = ['tea', 'coffee'].every(b => s[b] === g.base.includes(b));
    const needOk = g.need.every(n => has(s, n));
    const uses = id => g.base.includes(id) || g.need.includes(id) || g.ok.includes(id);
    const flags = id => ({ need: (g.base.includes(id) || g.need.includes(id)) && !has(s, id), nope: !uses(id) && !has(s, id) });
    const ing = (act, img, zh, en, extra = {}) => choice({ act, img, zh, en, active: has(s, act), ...flags(act), ...extra });
    let controls = '';
    if (step === 0) {
      const drinks = RECIPES.map(id => {
        const p = product(id);
        const ok = isUnlocked(id);
        return `<button class="mini${id === s.target ? ' on' : ''}" data-act="target:${id}" ${ok ? '' : 'disabled'}>
          <img src="${pic(`cup-${id}.jpg`)}" alt=""><span>${p.zh}<small>${ok ? esc(p.en) : `未解鎖 · ${p.cost}`}</small></span></button>`;
      }).join('');
      controls = `<div class="wb-group"><p class="wb-label">飲品 · Drink</p><div class="mini-row">${drinks}</div></div>
        <div class="wb-group"><p class="wb-label">${isCoffee(s) ? '放入隔袋 · Into the filter' : '放入煲 · Into the pot'}</p><div class="ch-row">
          ${ing('tea', 'tile-leaves.jpg', '紅茶葉', 'Tea leaves', { on: !s.brewing })}${ing('coffee', 'tile-coffee.jpg', '咖啡粉', 'Coffee', { on: !s.brewing })}</div></div>`;
    }
    if (step === 2) {
      controls = `<div class="wb-group"><p class="wb-label">${isCoffee(s) ? '加料 · Add (optional)' : '加料 · Add (follow the recipe)'}</p><div class="ch-row">
        ${ing('evap', 'tile-evap.jpg', '淡奶', 'Evap. milk', { n: s.evap })}${ing('cond', 'tile-cond.jpg', '煉奶', 'Condensed', { n: s.cond })}
        ${ing('sugar', 'tile-sugar.jpg', '砂糖', 'Sugar', { n: s.sugar })}${ing('water', 'tile-water.jpg', '熱水', 'Hot water', { n: s.water })}</div></div>`;
    }
    const nextBase = { ...NEXT[step], ...(isCoffee(s) && COFFEE_NEXT[NEXT[step].act] ? COFFEE_NEXT[NEXT[step].act] : {}) };
    const count = step === 1 ? ` (${s.pulls}/${pullsOf(s)})` : '';
    const next = { act: nextBase.act, zh: nextBase.zh + count, en: nextBase.en + count,
      on: step === 0 ? baseOk && !s.brewing : step === 2 ? needOk : !s.pulling, img: (isCoffee(s) ? COFFEE_ICON : STEP_ICON)[step] };
    let hint = hintOf(s, g, step);
    if (step >= 3) {
      hint += made === s.target ? `<br><b class="ok">✓ ${target.zh}</b> 啱晒 Looks just right.` : '';
    }
    const card = g.card
      ? `<img class="tv-card" src="${pic(g.card)}" alt="Recipe card for ${esc(target.en)}">`
      : `<ul class="tv-parts">${g.parts.map(([zh, en, pc]) => `<li><b>${zh}</b> ${en}${pc ? ` <em>${pc}%</em>` : ''}</li>`).join('')}</ul>`;
    return bench({
      sign: 'icon-teacup.jpg', signAlt: '咖啡奶茶檔 Coffee and Milk Tea Counter', signText: ['咖啡奶茶檔', 'Coffee & Milk Tea'],
      steps: (isCoffee(s) ? COFFEE_STEPS : STEPS).map(([zh, en]) => [zh, en]), step: step === 4 ? 4 : step, picture: stage(s, step),
      want: `${target.zh} ${esc(target.en)} · ${RECIPE_HINT[s.target]}`, hint, controls, next, busy: s.brewing || s.pulling,
      more: { zh: '食譜', en: 'Recipe and how it is made', html: `${card}<img class="tv-guide-img1" src="${pic('recipe-process.jpg')}" alt="1 Brew strong tea, 2 add milk, 3 mix, 4 Hong Kong milk tea">` },
      reset: ['倒掉', 'Start again']
    });
  },

  async act(s, act, ctx) {
    if (act === 'back') { ctx.back(); return; }
    if (act === 'reset') { const t = s.target; Object.assign(s, this.fresh(), { target: t }); return; }
    if (act.startsWith('target:')) {
      // a new drink starts again, so the guide stays right
      Object.assign(s, this.fresh(), { target: act.slice(7) });
      ctx.sound('click');
      return;
    }
    // guided: an ingredient this drink does not use is not added, so you cannot make a mystery drink by mistake
    const g = GUIDE[s.target];
    const uses = id => g.base.includes(id) || g.need.includes(id) || g.ok.includes(id);
    const tp = product(s.target);
    if (['tea', 'coffee', 'evap', 'cond', 'sugar', 'water'].includes(act) && !uses(act) && !has(s, act)) {
      ctx.toast({ zh: `${tp.zh}唔使落${NAMES[act][0]}，睇睇食譜卡。`, en: `${tp.en} doesn't use ${NAMES[act][1]}. Check the recipe card.` }, 'warn');
      return;
    }
    if (act === 'tea') { s.tea = !s.tea; ctx.sound('pop'); }
    if (act === 'coffee') { s.coffee = !s.coffee; ctx.sound('pop'); }
    if (act === 'water') { s.water = Math.min(2, s.water + 1); ctx.sound('pour'); }
    if (act === 'brew' && isCoffee(s)) {
      // play: empty filter → coffee grounds go in
      s.brewing = true; ctx.sound('pop');
      for (const f of [0, 1]) { s.frame = f; ctx.redraw(); await wait(600); }
      s.frame = null; s.brewing = false; s.brewed = true;
      return;
    }
    if (act === 'pull' && isCoffee(s)) {
      // play: hot water poured in → it steeps (1st time) or drips through into the jug (2nd time)
      s.pulling = true; ctx.sound('pour');
      for (const f of [2, s.pulls === 0 ? 3 : 4]) { s.frame = f; ctx.redraw(); await wait(550); }
      s.frame = null; s.pulling = false; s.pulls += 1;
      return;
    }
    if (act === 'saucer' && isCoffee(s)) { s.saucer = true; ctx.sound('pop'); return; }
    if (act === 'brew') {
      // play: boiling water → tea leaves in → brewed tea
      s.brewing = true; ctx.sound('pour');
      for (const f of [0, 1, 2]) { s.frame = f; ctx.redraw(); await wait(550); }
      s.frame = null; s.brewing = false; s.brewed = true;
    }
    if (act === 'pull') {
      // play: pour into the tea sock → it filters into the jug
      s.pulling = true; ctx.sound('pour');
      for (const f of [3, 4]) { s.frame = f; ctx.redraw(); await wait(450); }
      s.frame = null; s.pulling = false; s.pulls += 1;
    }
    if (act === 'evap') { s.evap = Math.min(3, s.evap + 1); ctx.sound('pop'); }
    if (act === 'cond') { s.cond = Math.min(3, s.cond + 1); ctx.sound('pop'); }
    if (act === 'sugar') { s.sugar = Math.min(3, s.sugar + 1); ctx.sound('click'); }
    if (act === 'stir') { s.mixed = true; ctx.sound('click'); }
    if (act === 'pour') { s.poured = true; ctx.sound('pour'); }
    if (act === 'saucer') { s.frame = 8; ctx.redraw(); await wait(300); s.frame = null; s.saucer = true; ctx.sound('pop'); }
    if (act === 'serve') {
      const r = recipeOf(s);
      if (ctx.toCounter({ kind: 'tea', recipe: r === 'mystery' ? null : r })) {
        Object.assign(s, this.fresh());
        
        ctx.back();
      }
    }
  }
};
