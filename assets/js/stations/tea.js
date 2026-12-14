// Coffee and Milk Tea counter (咖啡奶茶檔).
// It uses the shared station frame: the picture, one step at a time, and a Next button.
// The drink is chosen first; ingredients the drink does not use cannot be added.
import { product, isUnlocked, pic } from '../catalog.js';
import { wait, esc } from '../helpers.js';
import { bench, choice } from './closeup.js';

const RECIPES = ['milktea', 'chaau', 'yuenyeung', 'blacktea', 'coffee'];

// the recipe line in Chinese (for the 食譜 Recipe line at the bottom)
const RECIPE_ZH = { milktea: '茶 + 淡奶 + 糖', chaau: '茶 + 煉奶 + 熱水', yuenyeung: '茶 + 咖啡 + 淡奶 + 糖', blacktea: '淨茶（糖隨意）', coffee: '咖啡（淡奶隨意）' };
const RECIPE_HINT = {
  milktea: 'tea + evaporated milk + sugar',
  chaau: 'tea + condensed milk + hot water',
  yuenyeung: 'tea + coffee + evaporated milk + sugar',
  blacktea: 'just tea (sugar if you like)',
  coffee: 'coffee (evaporated milk if you like)'
};

// Each drink is made in the cup, like Cherry's cooking animations:
// grounds or leaves into the cloth filter → hot water through it → milk / sugar into the cup →
// pour the tea or coffee into the cup → stir → serve.
const isCoffee = s => s.target === 'coffee';
const pullsOf = s => (isCoffee(s) ? 2 : 3);   // pull the filter up: 3 times for tea, 2 times for coffee

const STEPS = [
  ['落茶葉入茶袋', 'Put the tea leaves in the tea sock'],
  ['沖熱水', 'Pour in the hot water'],
  ['拉起茶袋 3 次', 'Pull the tea sock up 3 times'],
  ['倒茶入杯', 'Pour the tea into the cup'],
  ['加奶 / 糖，再攪勻', 'Add milk or sugar, then stir'],
  ['上枱奉客', 'Serve']
];
const COFFEE_STEPS = [
  ['放咖啡粉入隔袋', 'Put the coffee grounds in the filter'],
  ['沖熱水', 'Pour in the hot water'],
  ['拉起隔袋 2 次', 'Pull the filter up 2 times'],
  ['倒咖啡入杯', 'Pour the coffee into the cup'],
  ['加淡奶 / 砂糖（隨意），再攪勻', 'Milk or sugar if you like, then stir'],
  ['上枱奉客', 'Serve']
];

// The picture on the big red button shows what it does.
const STEP_ICON = ['icon-tea-brew.jpg', 'icon-tea-pull.jpg', 'icon-tea-pull.jpg', 'icon-tea-pour.jpg', 'icon-tea-stir.jpg', 'serve-cup.webp'];
const COFFEE_ICON = ['icon-cof-grounds.jpg', 'icon-cof-water.jpg', 'icon-cof-water.jpg', 'icon-cof-cup.jpg', 'icon-tea-stir.jpg', 'serve-cup.webp'];

// What the big red button says and does at each step.
const NEXT = [
  { act: 'brew', zh: '落茶葉', en: 'Add the tea leaves' },
  { act: 'hot', zh: '沖熱水', en: 'Pour the hot water' },
  { act: 'lift', zh: '拉起茶袋', en: 'Pull up the tea sock' },
  { act: 'pour', zh: '倒茶入杯', en: 'Pour into the cup' },
  { act: 'stir', zh: '攪拌', en: 'Stir' },
  { act: 'serve', zh: '上枱奉客', en: 'Serve to counter' }
];
const COFFEE_NEXT = { brew: { zh: '落咖啡粉', en: 'Add the grounds' }, lift: { zh: '拉起隔袋', en: 'Pull up the filter' }, pour: { zh: '倒咖啡入杯', en: 'Pour into the cup' } };

// Cherry's three drink animations, 9 pictures each:
// milk = milk tea (sugar, then evaporated milk), cond = 茶走 (condensed milk), cof = coffee.
// 0 empty cup, 1 leaves or grounds into the cloth filter, 2 hot water, 3 dripping into the jug,
// then the add-ins, pouring into the cup, stirring and the finished cup (8).
const setOf = s => (isCoffee(s) ? 'cof' : s.target === 'chaau' ? 'cond' : 'milk');
const img = (set, n) => `drink-${set}-f${n}.webp`;
const POUR = { milk: 6, cond: 6, cof: 5 };   // the picture where the drink is poured into the cup
// the cup after an add-in goes in. All the milk pictures use the Black & White cans,
// so they look the same as the tiles (the Carnation can picture is not used).
const ADD_PIC = { sugar: img('milk', 4), evap: img('cof', 4), cond: img('cond', 5) };
// The add-in pictures for a cup that already has tea in it (none yet: waiting for Cherry's new pictures).
// The ADD_PIC pictures above show an empty cup, so they are not used any more.
const ADD_INTO_TEA = { sugar: 'add-sugar-tea.webp', cond: 'add-cond-tea.webp', evap: 'add-evap-tea.webp', water: 'add-water-tea.webp' };

// The hand game for each step (see gestures.js).
const POUR_TIP = ['拎起壺，向左傾倒入杯', 'Tilt the jug to pour into the cup'];
function gameOf(s, step) {
  const set = setOf(s);
  if (step === 0) {
    // drag the next thing still to go in (鴛鴦 needs the tea leaves and then the coffee)
    const first = leftToDrop(s)[0] || (isCoffee(s) ? 'coffee' : 'tea');
    const from = (s.drop || []).length ? 1 : 0;
    return { type: 'drag', img: first === 'coffee' ? 'coffee-cut.webp' : 'leaves-cut.webp', at: [46, 40], frames: [img(set, from), img(set, 1)] };
  }
  if (step === 1) return { type: 'pour', tool: 'hotpot', at: [46, 52], tip: ['拎起熱水壺，向左傾倒', 'Tilt the pot to pour hot water'], frames: [img(set, 1), img(set, 2)] };
  // the cloth filter is pulled up out of the jug, so the tea can be poured
  // pull the cloth filter up out of the jug (3 times for tea, 2 for coffee), so the tea gets strong and smooth
  if (step === 2) return { type: 'swipeup', tip: isCoffee(s) ? ['向上拉起隔袋', 'Swipe up to pull up the filter'] : ['向上拉起茶袋', 'Swipe up to pull up the tea sock'], frames: [img(set, 2), img(set, 3)] };
  // Cherry's steel jug full of tea or coffee pours into the cup
  // first the tea (or coffee) goes into the empty cup
  if (step === 3) return { type: 'pour', tool: isCoffee(s) ? 'jug-coffee' : s.target === 'blacktea' ? 'jug-black' : 'jug-tea', at: [36, 62], tip: POUR_TIP, frames: [img(set, 0), img(set, POUR[set])] };
  // then milk / sugar: the spoon only comes out when everything the recipe needs is in (so the order is clear)
  if (step === 4 && !GUIDE[s.target].need.every(n => has(s, n))) return null;
  // coffee / black tea need nothing: the spoon waits until milk or sugar goes in, or "nothing" is picked
  if (step === 4 && !GUIDE[s.target].need.length && !s.plain && !['evap', 'cond', 'sugar'].some(n => has(s, n))) return null;
  // stir with the painted coffee spoon on a cup with no spoon in the picture (so there are not two spoons)
  // Cherry's stirring pictures: the spoon in the cup turns with the finger, so it really stirs
  if (step === 4) return { type: 'stir', at: [50, 40], loop: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => `drink-stir${n}.webp`) };
  return null;
}

// What is chosen for the filter but not put in yet: tea leaves first, then coffee.
const leftToDrop = s => ['tea', 'coffee'].filter(b => s[b] && !(s.drop || []).includes(b));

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
    if (miss) return `Tap <b>${NAMES[miss][0]}</b> ${NAMES[miss][1]}.`;
    const left = leftToDrop(s);
    if (left.length > 1) return 'Put the <b>tea leaves</b> in the filter first, then the <b>coffee</b>.';
    if (left[0] === 'coffee' && !isCoffee(s)) return 'Now put the <b>coffee</b> in the filter too.';
    return `Now put it in the filter: <b>${isCoffee(s) ? 'Add the grounds' : 'Add the tea leaves'}</b>.`;
  }
  if (step === 1) return 'Pour the hot water into the filter.';
  if (step === 2) {
    const left = pullsOf(s) - s.pulls;
    return `Pull the ${isCoffee(s) ? 'filter' : 'tea sock'} up ${left} more time${left === 1 ? '' : 's'}.`;
  }
  if (step === 3) return `Tilt the jug to pour the ${isCoffee(s) ? 'coffee' : 'tea'} into the cup.`;
  if (step === 4 && isCoffee(s)) return '想加淡奶或者砂糖就撳，唔加都得。Milk or sugar if you like, then <b>stir</b>.';
  if (step === 4) {
    const miss = g.need.find(n => !has(s, n));
    return miss ? `Into the cup: tap <b>${NAMES[miss][0]}</b> ${NAMES[miss][1]}.` : 'All in the cup! Now <b>stir</b> it well.';
  }
  return ['', '', '', '', '', 'Tap <b>Serve</b>.'][step];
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

// Step index 0–5.
function stepOf(s) {
  if (!s.brewed) return 0;
  if (!s.hot) return 1;
  if (s.pulls < pullsOf(s)) return 2;
  if (!s.poured) return 3;
  if (!s.mixed) return 4;
  return 5;
}

const ALT = ['An empty Black & White cup on its saucer', 'Tea leaves going into the cloth filter', 'Pouring hot water through the filter',
  'The tea dripping into the steel jug', 'Adding to the cup', 'Adding to the cup', 'Pouring the tea into the cup', 'Stirring the drink', 'The finished drink'];

// Which picture to show now.
function frameOf(s, step) {
  if (s.frame) return s.frame;   // a picture of a short animation
  const set = setOf(s);
  if (step === 0) return img(set, (s.drop || []).length ? 1 : 0);
  if (step === 1) return img(set, 1);
  if (step === 2) return img(set, s.pulls ? 3 : 2);
  if (step === 3) return img(set, 0);              // the empty cup
  if (step === 4 && gameOf(s, 4)) return 'drink-stir0.webp';   // ready to stir: the cup with the spoon in it
  if (step === 4) return s.target === 'blacktea' ? 'scene-blacktea.webp' : img(set, 8);   // the drink in the cup, no spoon in the picture
  if (recipeOf(s) !== s.target) return 'mystery-scene.webp';   // the wrong mix: Cherry's rainbow mystery drink
  return s.target === 'blacktea' ? 'scene-blacktea.webp' : img(set, 8);   // Cherry's black tea on the counter (no milk)
}

// The counter picture (no text on top of the art).
function stage(s, step) {
  const src = frameOf(s, step);
  if (src === 'scene-blacktea.webp') {
    return `<div class="tv-stage tea-stage"><img class="tv-art tea-frame drink" src="${pic(src)}" alt="A hot cup of black tea on the counter"></div>`;
  }
  if (src === 'mystery-scene.webp') {
    return `<div class="tv-stage tea-stage"><img class="tv-art tea-frame drink" src="${pic(src)}" alt="A rainbow mystery drink in a Black and White cup"></div>`;
  }
  if (src.startsWith('add-') || src.startsWith('drink-stir')) {
    return `<div class="tv-stage tea-stage"><img class="tv-art tea-frame drink" src="${pic(src)}" alt="Adding to the cup of tea"></div>`;
  }
  const n = Number(src.match(/f(\d)/)[1]);
  return `<div class="tv-stage tea-stage${isCoffee(s) ? ' coffee' : ''}"><img class="tv-art tea-frame drink" src="${pic(src)}" alt="${ALT[n]}"></div>`;
}

export default {
  id: 'tea', en: 'Milk tea', zh: '奶茶',
  fullView: true,

  fresh() {
    return { target: null, tea: false, coffee: false, brewing: false, brewed: false, pulls: 0, pulling: false, evap: 0, cond: 0, sugar: 0, water: 0, last: null, drop: [], hot: false, plain: false, frame: null, mixed: false, poured: false };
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
        // Cherry's painted cup, in the colour of the drink
        const cup = id === 'blacktea' ? 'blacktea-cup.webp' : `cup-${id}.webp`;
        return `<button class="mini drinkcard${id === s.target ? ' on' : ''}" data-act="target:${id}" ${ok ? '' : 'disabled'}>
          <img src="${pic(cup)}" alt=""><span>${p.zh}<small>${ok ? esc(p.en) : `未解鎖 · ${p.cost}`}</small></span></button>`;
      }).join('');
      controls = `<div class="wb-group"><p class="wb-label ribbon">飲品 · Drink</p><div class="mini-row drinks">${drinks}</div></div>
        <div class="wb-group"><p class="wb-label ribbon">${isCoffee(s) ? '放入隔袋 · Into the filter' : '放入茶袋 · Into the tea sock'}</p><div class="ch-row">
          ${ing('tea', 'tile-leaves.jpg', '紅茶葉', 'Tea leaves', { on: !s.brewing })}${ing('coffee', 'tile-coffee.jpg', '咖啡粉', 'Coffee', { on: !s.brewing })}</div></div>`;
    }
    // step 4: milk, condensed milk and sugar are bubbles on the picture (see picks below)
    let nextBase = { ...NEXT[step], ...(isCoffee(s) && COFFEE_NEXT[NEXT[step].act] ? COFFEE_NEXT[NEXT[step].act] : {}) };
    // 鴛鴦: put the tea leaves in first, then the coffee (the last one starts the brew)
    const left = leftToDrop(s);
    if (step === 0 && left.length > 1) {
      nextBase = left[0] === 'tea' ? { act: 'drop:tea', zh: '落茶葉', en: 'Add the tea leaves' } : { act: 'drop:coffee', zh: '落咖啡粉', en: 'Add the grounds' };
    } else if (step === 0 && left[0] === 'coffee' && !isCoffee(s)) {
      nextBase = { act: 'brew', zh: '落咖啡粉', en: 'Add the grounds' };
    }
    const count = step === 2 ? ` (${s.pulls}/${pullsOf(s)})` : '';
    const next = { act: nextBase.act, zh: nextBase.zh + count, en: nextBase.en + count,
      on: step === 0 ? (s.tea || s.coffee) && !s.brewing : step === 4 ? needOk && !s.frame : !s.pulling && !s.frame, img: (isCoffee(s) ? COFFEE_ICON : STEP_ICON)[step],
      game: gameOf(s, step) };
    let hint = hintOf(s, g, step);
    if (step >= 5 && made === s.target) hint = '';   // the green "ready" banner says it
    else if (step >= 5) {
      hint += made === s.target ? `<br><b class="ok">✓ ${target.zh}</b> 啱晒 Looks just right.`
        : '<br><b class="warn">咦？</b> 呢杯好似唔係… Hmm, this looks like a mystery drink!';
    }
    const card = g.card
      ? `<img class="tv-card" src="${pic(g.card)}" alt="Recipe card for ${esc(target.en)}">`
      : `<ul class="tv-parts">${g.parts.map(([zh, en, pc]) => `<li><b>${zh}</b> ${en}${pc ? ` <em>${pc}%</em>` : ''}</li>`).join('')}</ul>`;
    return bench({
      sign: 'icon-teacup.jpg', signAlt: '咖啡奶茶檔 Coffee and Milk Tea Counter', signText: ['咖啡奶茶檔', 'Coffee & Milk Tea'],
      steps: (isCoffee(s) ? COFFEE_STEPS : STEPS).map(([zh, en], i) => (i === 0 && s.target === 'yuenyeung' ? ['落茶葉同咖啡粉', 'Put in the tea leaves and coffee'] : [zh, en])), step, picture: stage(s, step),
      want: `${target.zh} ${esc(target.en)} · ${RECIPE_HINT[s.target]}`, hint, controls, next, busy: s.brewing || s.pulling || !!s.frame,
      more: { zh: '食譜', en: 'Recipe and how it is made', html: `${card}<img class="tv-guide-img1" src="${pic('recipe-process.jpg')}" alt="1 Brew strong tea, 2 add milk, 3 mix, 4 Hong Kong milk tea">` },
      reset: ['重做', 'Reset'], banner: true,
      recipe: [`${target.zh}：${RECIPE_ZH[s.target]}`, `${target.en}: ${RECIPE_HINT[s.target]}`],
      // milk, condensed milk and sugar as round bubbles on the picture (the only place to add them;
      // the wrong one still goes in, so a mystery drink can happen). Hot water only for drinks that use it.
      picks: step === 4 ? ['evap', 'cond', 'sugar', 'water'].filter(id => id !== 'water' || g.need.includes(id) || g.ok.includes(id))
        .map(id => ({ act: id, img: `tile-${id}.jpg`, zh: NAMES[id][0], en: NAMES[id][1], active: has(s, id), on: !s.frame }))
        .concat(g.need.length ? [] : [{ act: 'plain', zh: '唔加', en: 'Nothing', active: !!s.plain, on: !s.frame }]) : null,
      track: step === 2 ? { n: pullsOf(s), done: s.pulls, img: isCoffee(s) ? 'icon-cof-water.jpg' : 'icon-tea-pull.jpg' } : null,
      ready: step === 5 && made === s.target ? [`${target.zh} 整好啦！`, `${target.en} is ready!`] : null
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
    // An ingredient this drink does not use is still added (you are free to try!),
    // but you get a friendly warning: the drink may turn into a mystery drink.
    const g = GUIDE[s.target];
    const uses = id => g.base.includes(id) || g.need.includes(id) || g.ok.includes(id);
    const tp = product(s.target);
    if (['tea', 'coffee', 'evap', 'cond', 'sugar', 'water'].includes(act) && !uses(act) && !has(s, act)) {
      ctx.toast({ zh: `${tp.zh}唔使落${NAMES[act][0]}… 小心變神秘飲品！`, en: `${tp.en} doesn't use ${NAMES[act][1]}… it may become a mystery drink!` }, 'warn');
    }
    if (act === 'tea') { s.tea = !s.tea; s.drop = []; ctx.sound('pop'); }
    if (act === 'coffee') { s.coffee = !s.coffee; s.drop = []; ctx.sound('pop'); }
    if (act.startsWith('drop:')) {
      // one of two things goes into the filter (for 鴛鴦); the other one is next
      s.drop = [...(s.drop || []), act.slice(5)]; ctx.sound('pop');
      return;
    }
    const set = setOf(s);
    if (act === 'brew') {
      // play: the leaves or grounds go into the cloth filter
      s.brewing = true; ctx.sound('pop');
      for (const f of (s.drop || []).length ? [1] : [0, 1]) { s.frame = img(set, f); ctx.redraw(); await wait(550); }
      s.frame = null; s.brewing = false; s.brewed = true;
      return;
    }
    if (act === 'hot') {
      // play: the hot water is poured into the filter
      s.pulling = true; ctx.sound('pour');
      s.frame = img(set, 2); ctx.redraw(); await wait(500);
      s.frame = null; s.pulling = false; s.hot = true;
      return;
    }
    // add-ins go straight into the cup; the picture shows the last one
    if (act === 'plain') { s.plain = !s.plain; ctx.sound('click'); }
    if (act === 'evap') { s.evap = Math.min(3, s.evap + 1); s.last = 'evap'; ctx.sound('pour'); }
    if (act === 'cond') { s.cond = Math.min(3, s.cond + 1); s.last = 'cond'; ctx.sound('pour'); }
    if (act === 'sugar') { s.sugar = Math.min(3, s.sugar + 1); s.last = 'sugar'; ctx.sound('click'); }
    // (the old add-in pictures show an empty cup, so they wait for Cherry's new "into the tea" pictures)
    if (['evap', 'cond', 'sugar', 'water'].includes(act) && ADD_INTO_TEA[act]) {
      // play: a short look at the milk or sugar going in, then back to the cup of tea
      s.frame = ADD_INTO_TEA[act]; ctx.redraw();
      await wait(650);
      s.frame = null;
    }
    if (act === 'water') { s.water = Math.min(2, s.water + 1); ctx.sound('pour'); }
    if (act === 'lift') {
      // play: the filter is pulled up and the tea drips into the jug
      s.pulling = true; ctx.sound('pour');
      s.frame = img(set, 3); ctx.redraw(); await wait(450);
      s.frame = null; s.pulling = false; s.pulls += 1;
      return;
    }
    if (act === 'pour') {
      s.frame = img(set, POUR[set]); ctx.redraw(); ctx.sound('pour');
      await wait(500);
      s.frame = null; s.poured = true;
    }
    if (act === 'stir') {
      ctx.sound('click');
      await wait(500);
      s.frame = null; s.mixed = true;
    }
    if (act === 'serve') {
      // not the drink we chose: it becomes a mystery drink. The customer tastes it,
      // says something funny and we lose a few coins. Then we make it again.
      if (recipeOf(s) !== s.target) {
        ctx.mystery();
        Object.assign(s, this.fresh(), { target: s.target });
        return;
      }
      if (ctx.toCounter({ kind: 'tea', recipe: s.target })) {
        Object.assign(s, this.fresh());
        ctx.back();
      }
    }
  }
};
