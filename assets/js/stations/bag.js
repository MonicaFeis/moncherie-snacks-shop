// Packaging & Takeaway (包裝及外賣): the separate packing screen.
// 1 The package: only the ones that fit are shown, and if only one fits it is picked automatically.
// 2 Check what is inside, then finish the takeaway.
// Cooked food waits here ("ready to pack") and goes in a paper bowl or on a stick.
// Sweets and drinks come from the order tray and go in the plastic bag.
// The zoomed-in view shows what is inside; tap anything there to take it out again.
import { product, candyImg, bottleImg, pic, SERVE_NAME, siumaiStick } from '../catalog.js';
import { wait, esc } from '../helpers.js';
import { bench, choice } from './closeup.js';

const PACKAGES = [
  { id: 'bag', zh: '膠袋', en: 'Plastic Bag', img: 'pk-bag.jpg', unit: ['袋', 'Bag(s)'], allows: ['drinks', 'candies'] },
  { id: 'bowl', zh: '紙碗', en: 'Paper Bowl', img: 'pk-bowl.jpg', unit: ['碗', 'Bowl(s)'], allows: ['fishball', 'siumai', 'riceroll'] },
  { id: 'stick', zh: '串', en: 'On a stick', img: 'pk-stick.jpg', unit: ['串', 'Stick(s)'], allows: ['fishball', 'siumai'] }
];

const ITEMS = [
  { id: 'fishball', zh: '咖喱魚蛋', en: 'Curry Fish Balls', img: 'pk-fishball.jpg', station: 'fishball' },
  { id: 'siumai', zh: '魚肉燒賣', en: 'Fish Siu Mai', img: 'pk-siumai.jpg', station: 'siumai' },
  { id: 'riceroll', zh: '腸粉', en: 'Steamed Rice Rolls', img: 'pk-riceroll.jpg', station: 'riceroll' },
  { id: 'drinks', zh: '樽裝飲品', en: 'Bottled Drinks', img: 'pk-drinks.jpg', station: 'drinks' },
  { id: 'candies', zh: '糖果', en: 'Candies', img: 'pk-candies.jpg', station: 'candy' }
];

const SERVE_OF = { bowl: 'cup', stick: 'skewer', bag: 'bag' };

// Bowl pictures: one for each food, and one for each mix of foods in the same bowl.
// The name is the foods in a fixed order, e.g. bowl-fishball-siumai.
const BOWL_ORDER = ['fishball', 'riceroll', 'siumai'];
function bowlImg(kinds) {
  const k = BOWL_ORDER.filter(x => kinds.includes(x));
  return pic(`bowl-${k.join('-')}.webp`);
}

// Cherry's clear plastic lid for the paper bowl. Tap it to put it on the bowl.
const LID = pic('lid.webp');

// Bowl: all the chosen food shares one bowl. Stick: one skewer for each food.
// Each food in the bowl has its own small "take out" button under the picture.
function potsHtml(s, inside) {
  if (!inside.length) return '<span class="pk-empty">入面未有嘢。喺下面揀食物放入去。<br>Nothing inside yet. Tap the food below to put it in.</span>';
  const qty = s.qty > 1 ? `<b class="pk-x">×${s.qty}</b>` : '';
  const take = x => `data-act="out:${x.key}" aria-label="Take out ${esc(x.label)}" title="Take out ${esc(x.label)}"`;
  if (s.pkg === 'bowl') {
    const kinds = [...new Set(inside.map(x => x.kind))];
    return `<div class="pk-pot bowl"><img src="${bowlImg(kinds)}" alt="A paper bowl with ${esc(inside.map(x => x.label).join(', '))}">${qty}</div>
      <div class="pk-outs">${inside.map(x => `<button class="pk-out" ${take(x)}>× ${esc(product(x.kind).zh)}</button>`).join('')}</div>`;
  }
  // fish balls with extra chilli (chosen at the fish ball counter) get the skewer with chilli sauce on top
  const stickImg = x => (x.kind === 'fishball' && x.spicy ? 'stick-fishball-chilli.webp' : x.kind === 'siumai' ? siumaiStick(x.sauces) : `stick-${x.kind}.webp`);
  return inside.map(x => `<button class="pk-pot stick" ${take(x)}><img src="${pic(stickImg(x))}" alt="${esc(x.label)} on a stick">${qty}</button>`).join('');
}

// How many of each item are waiting to be packed.
function counts(ctx) {
  const ready = ctx.ready();
  const tray = ctx.tray().items;
  return {
    fishball: ready.filter(r => r.kind === 'fishball').length,
    siumai: ready.filter(r => r.kind === 'siumai').length,
    riceroll: ready.filter(r => r.kind === 'riceroll').length,
    drinks: tray.filter(i => i.type === 'drink').length,
    candies: tray.filter(i => i.type === 'candy').length
  };
}


// Which packages fit what is waiting. Each food has its own packaging rules:
//   fish balls and fish siu mai: paper bowl or bamboo stick (the player chooses)
//   rice rolls: paper bowl only
//   bottled drinks and sweets: plastic bag only
// Food is packed first. The plastic bag is only for drinks and sweets, so it comes after the food.
function validPkgs(c) {
  if (c.fishball || c.siumai) return ['bowl', 'stick'];
  if (c.riceroll) return ['bowl'];
  return ['bag'];
}

// What will go into the package, as small pictures for the zoomed-in view.
function insideList(s, ctx) {
  const pkg = PACKAGES.find(p => p.id === s.pkg);
  if (!pkg) return [];
  const list = [];
  ctx.ready().forEach((r, i) => {
    if (s.off.includes(`ready:${i}`) || !pkg.allows.includes(r.kind)) return;
    list.push({ key: `ready:${i}`, kind: r.kind, sauces: r.sauces || [], spicy: !!r.spicy, img: pic(ITEMS.find(x => x.id === r.kind).img), label: product(r.kind).en, food: true });
  });
  if (s.pkg === 'bag') {
    ctx.tray().items.forEach((t, i) => {
      list.push({ key: `tray:${i}`, img: t.type === 'drink' ? bottleImg(t.id) : candyImg(t.id), label: product(t.id).en, bottle: t.type === 'drink' });
    });
  }
  return list;
}

export default {
  id: 'bag', en: 'Packing', zh: '包裝',
  fullView: true,

  fresh() { return { pkg: null, off: [], qty: 1, tying: false, items: [], tied: false }; },

  render(s, ctx) {
    const c = counts(ctx);
    const food = c.fishball + c.siumai + c.riceroll;
    // only the packages that fit what is waiting. If there is just one, it is picked for the player.
    const valid = validPkgs(c);
    if (!valid.includes(s.pkg)) s.pkg = valid[0];
    const auto = valid.length === 1;
    const pkg = PACKAGES.find(p => p.id === s.pkg);
    const inside = insideList(s, ctx);
    const foodsInside = inside.filter(x => x.food).length;
    // things waiting that do not fit this package
    // food that waits but does not fit this package (for example rice rolls when the stick is chosen)
    const leftKinds = Object.keys(c).filter(k => c[k] && !pkg.allows.includes(k));
    const nextId = leftKinds.length ? validPkgs(Object.fromEntries(leftKinds.map(k => [k, c[k]])))[0] : null;
    const other = nextId ? { p: PACKAGES.find(p => p.id === nextId) } : null;
    const step = !inside.length ? 0 : 1;
    const zoom = `<div class="pk-zoom${s.pkg === 'bag' ? ' bagview' : ''}${s.tying ? ' tying' : ''}">
      <div class="pk-zoombox">
        ${s.pkg === 'bag' ? `<img class="pk-zbag" src="${pic('bag.webp')}" alt="">
        <div class="pk-inside">${inside.length
          ? inside.map(x => `<button class="pk-in${x.bottle ? ' btl' : ''}" data-act="out:${x.key}" title="Take out ${esc(x.label)}" aria-label="Take out ${esc(x.label)}" style="background-image:url(${x.img})"></button>`).join('')
          : '<span class="pk-empty">袋仲係空嘅。The bag is empty.</span>'}</div>
        <img class="pk-zbag front" src="${pic('bag.webp')}" alt="">
        ${s.tying ? '<span class="tie"></span>' : ''}` : `<div class="pk-pots">${potsHtml(s, inside)}</div>`}
        ${s.pkg === 'bowl' && inside.length ? `<span class="pk-arrow" aria-hidden="true"></span><img class="pk-lid${s.tying ? ' on' : ''}" src="${LID}" alt="A clear plastic lid">` : ''}
      </div></div>`;
    // the stick says what goes on it: fish balls, siu mai, or both
    const stickName = c.siumai && !c.fishball ? { zh: '燒賣串', en: 'Siu mai on a stick', src: pic('stick-siumai.webp') }
      : c.fishball && !c.siumai ? { zh: '魚蛋串', en: 'Fish balls on a stick', src: pic('stick-fishball.webp') }
      : { zh: '竹籤串', en: 'On sticks', src: null };
    // show only the packages that fit. When there is no other choice, the one card says it was given automatically.
    const pkgs = PACKAGES.filter(p => valid.includes(p.id)).map(p => {
      const name = p.id === 'stick' ? stickName : { zh: p.zh, en: p.en, src: null };
      return choice({ act: auto ? 'none' : `pkg:${p.id}`, img: p.img, src: name.src || undefined, zh: name.zh,
        en: auto ? `${name.en} · 自動 Auto` : name.en, active: s.pkg === p.id, on: true });
    }).join('');
    const qtyHtml = '';  // one portion per package (no quantity choice)
    const nothing = !food && !ctx.tray().items.length;
    // the food waiting to be packed: tap to put it in the package, tap again to take it out.
    // So food you took out can always go back in.
    const ready = ctx.ready();
    // only the food that fits this package is shown (rice rolls do not go on a stick)
    const foodTiles = ITEMS.filter(it => c[it.id] && ['fishball', 'siumai', 'riceroll'].includes(it.id) && pkg.allows.includes(it.id)).map(it => {
      const keys = ready.map((r, i) => (r.kind === it.id ? `ready:${i}` : null)).filter(Boolean);
      const nIn = keys.filter(k => !s.off.includes(k)).length;
      const fits = pkg.allows.includes(it.id);
      return choice({ act: `item:${it.id}`, img: it.img, zh: it.zh,
        en: nIn ? '已放入 · In' : '撳放入 · Tap to put in',
        active: fits && nIn > 0, on: fits, n: keys.length });
    }).join('');
    // the bag can hold sweets and drinks together: buttons to fetch more
    const addMore = s.pkg === 'bag' ? `<div class="wb-group"><p class="wb-label">加入袋 · Add to the bag</p><div class="ch-row">
      ${choice({ act: 'goto:candy', img: 'pk-candies.jpg', zh: '糖果', en: ctx.bagNeeds().candy ? '仲要 · still needed' : 'Sweets', need: ctx.bagNeeds().candy })}
      ${choice({ act: 'goto:drinks', img: 'pk-drinks.jpg', zh: '飲品', en: ctx.bagNeeds().drink ? '仲要 · still needed' : 'Drinks', need: ctx.bagNeeds().drink })}</div></div>` : '';
    const foodGroup = foodTiles ? `<div class="wb-group"><p class="wb-label">等緊包裝 · Waiting to pack</p><div class="ch-row">${foodTiles}</div></div>` : '';
    return bench({
      sign: 'sign-pack.jpg', signAlt: '包裝及外賣 Packaging and Takeaway', signText: ['包裝及外賣', 'Packaging & Takeaway'],
      steps: auto ? [['放入', 'Put it in'], ['完成外賣', 'Check and finish']] : [['揀包裝', 'Choose a package'], ['完成外賣', 'Check and finish']], step, picture: zoom,
      hint: nothing ? '未有嘢等包裝。先去整嘢食。Nothing to pack yet. Make something first.'
        : [!auto ? '揀紙碗定竹籤串。Choose a paper bowl or a stick.' : '',
          other ? `跟住用${other.p.zh}。Next: the ${other.p.en.toLowerCase()}.` : ''].filter(Boolean).join('<br>'),
      controls: `<div class="wb-group"><p class="wb-label">包裝 · Package</p><div class="ch-row${auto ? ' one' : ''}">${pkgs}</div></div>${addMore}${foodGroup}${qtyHtml}`,
      next: { act: 'finish', zh: '完成包裝', en: 'Finish packing', on: inside.length > 0, img: s.pkg === 'bag' ? 'pk-bag.jpg' : s.pkg === 'stick' ? 'pk-stick.jpg' : 'pk-bowl.jpg',
        // the hand game (one tap is enough): tie the bag, put the lid on the bowl, or wrap the stick in paper
        game: { type: 'tap', taps: 1, at: s.pkg === 'bowl' ? [76, 62] : [50, 50],
          tip: s.pkg === 'bag' ? ['撳一下綁好個袋', 'Tap to tie the bag'] : s.pkg === 'stick' ? ['撳一下包好紙', 'Tap to wrap it'] : ['撳一下蓋好碗', 'Tap to put the lid on'] } },
      resetAct: 'redo', reset: ['重新包裝', 'Redo packing'], busy: s.tying,
      keepNext: true, titleIcon: 'sign-pack.jpg'   // the Finish button stays (tapping the picture also finishes)
    });
  },

  async act(s, act, ctx) {
    const ready = ctx.ready();
    const tray = ctx.tray();
    if (act === 'back') { ctx.back(); return; }
    if (act === 'none') return;   // the only package was picked automatically
    if (act.startsWith('pkg:')) {
      const id = act.slice(4);
      if (!validPkgs(counts(ctx)).includes(id)) return;   // a package that does not fit cannot be chosen
      s.pkg = id; s.qty = 1; ctx.sound('pop'); return;
    }
    if (act.startsWith('goto:')) { ctx.open(act.slice(5)); return; }
    if (act.startsWith('item:')) {
      // tap an item to put it in, or take all of it out again
      const id = act.slice(5);
      if (id === 'drinks' || id === 'candies') { ctx.open(id === 'drinks' ? 'drinks' : 'candy'); return; }
      const keys = ready.map((r, i) => (r.kind === id ? `ready:${i}` : null)).filter(Boolean);
      const anyIn = keys.some(k => !s.off.includes(k));
      s.off = anyIn ? [...new Set([...s.off, ...keys])] : s.off.filter(k => !keys.includes(k));
      ctx.sound('click');
      return;
    }
    if (act.startsWith('out:')) {
      // redo: take one thing out of the package
      const key = act.slice(4);
      if (key.startsWith('ready:')) s.off.push(key);
      else tray.items.splice(Number(key.slice(5)), 1); // sweets and drinks go back to their counters
      ctx.sound('click');
      return;
    }
    if (act === 'redo') { s.off = ready.map((r, i) => `ready:${i}`); tray.items.length = 0; ctx.sound('click'); ctx.toast({ zh: '清空咗，再包過！', en: 'Emptied. Pack it again!' }); return; }
    if (act === 'finish' && s.pkg === 'bag') {
      // do not close a bag that is still missing what the customer asked for
      const need = ctx.bagNeeds();
      if (need.candy || need.drink) {
        ctx.toast(need.drink ? { zh: '仲未攞飲品，先去雪櫃攞。', en: 'The drinks are not in yet. Get them from the fridge first.' }
          : { zh: '仲未揀糖，先去糖果樽。', en: 'The sweets are not in yet. Get them from the jars first.' }, 'warn');
        return;
      }
    }
    if (act === 'finish') {
      const inside = insideList(s, ctx);
      const foodIdx = inside.filter(x => x.food).map(x => Number(x.key.slice(6)));
      const foods = foodIdx.map(i => ({ ...ready[i], serve: SERVE_OF[s.pkg], ...(ready[i].kind === 'fishball' ? { spicy: !!ready[i].spicy } : {}) }));
      const dishes = [];
      if (s.pkg === 'bag') {
        const candies = [...new Set(tray.items.filter(i => i.type === 'candy').map(i => i.id))];
        const drinks = {};
        tray.items.filter(i => i.type === 'drink').forEach(i => { drinks[i.id] = (drinks[i.id] || 0) + 1; });
        dishes.push({ kind: 'bag', candies, drinks, foods });
      } else {
        // bowl: the foods share one bowl. stick: one skewer for each food. Both repeat for each portion.
        for (let n = 0; n < s.qty; n++) {
          if (s.pkg === 'bowl' && foods.length > 1) dishes.push({ kind: 'bowl', foods: foods.map(f => ({ ...f })) });
          else foods.forEach(f => dishes.push({ ...f }));
          if (s.pkg === 'bowl' && new Set(foods.map(f => f.kind)).size === 3) ctx.countMixBowl();
        }
      }
      if (ctx.spaceLeft() < dishes.length) { ctx.toast(ctx.say('counterFull'), 'warn'); return; }
      s.tying = true; ctx.redraw(); ctx.sound('tie');
      await wait(600);
      s.tying = false;
      dishes.forEach(d => ctx.toCounter(d));
      // remove what was packed
      ctx.removeReady(foodIdx);
      if (s.pkg === 'bag') tray.items.length = 0;
      Object.assign(s, this.fresh());
      // stay here if something is still waiting to be packed
      const left = counts(ctx);
      if (Object.values(left).some(n => n > 0)) {
        ctx.toast(ctx.say('packMore'), 'good');
      } else {
        ctx.toast(ctx.say('packed'), 'good');
        ctx.back();
      }
    }
  }
};
