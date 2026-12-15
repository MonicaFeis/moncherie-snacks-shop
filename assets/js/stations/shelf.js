// The candy jars and the drinks fridge work the same way, so they share this code:
// tap a jar or a bottle in the picture → one scoop or one bottle flies into the order tray.
// Tap something in the tray to put it back. Then take the tray to packing.
import { product, isUnlocked, candyImg, bottleImg, pic } from '../catalog.js';
import { fly, esc } from '../helpers.js';
import { bench } from './closeup.js';

const MAX_TRAY = 9;

// cfg = { id, zh, en, type: 'candy' | 'drink', ids, stage: [w, h], spots, art, artAlt, sign, signAlt, chip, steps, wanted }
export function shelfStation(cfg) {
  const place = r => `left:${r[0] / cfg.stage[0] * 100}%;top:${r[1] / cfg.stage[1] * 100}%;width:${r[2] / cfg.stage[0] * 100}%;height:${r[3] / cfg.stage[1] * 100}%`;
  const img = id => (cfg.type === 'drink' ? bottleImg(id) : candyImg(id));
  const mine = items => items.map((t, i) => ({ ...t, i })).filter(t => t.type === cfg.type);

  return {
    id: cfg.id, en: cfg.en, zh: cfg.zh,
    fullView: true,

    fresh() { return { adding: false }; },

    render(s, ctx) {
      const tray = ctx.tray().items;
      const here = mine(tray);
      const want = ctx[cfg.wanted]();
      const count = id => here.filter(t => t.id === id).length;
      const spots = cfg.ids.map(id => {
        const p = product(id);
        const ok = isUnlocked(id);
        const n = count(id);
        return `<button class="cc-jar${cfg.type === 'drink' ? ' dk-bottle' : ''}${n ? ' on' : ''}${ok ? '' : ' locked'}${want.includes(id) && !n ? ' need' : ''}"
          data-act="add:${id}" style="${place(cfg.spots[id])}" aria-label="${esc(`${p.zh} ${p.en}`)}${ok ? '' : ' (locked)'}">${n ? `<i>${n}</i>` : ''}</button>`;
      }).join('');
      // name tags on the ice under each bottle (Chinese and a short English name),
      // because not every bottle shows its name in English. The candy jars have both names painted on.
      const tags = cfg.tags ? cfg.ids.map(id => {
        const p = product(id);
        const r = cfg.spots[id];
        return `<span class="dk-tag${count(id) ? ' on' : ''}${isUnlocked(id) ? '' : ' locked'}" aria-hidden="true"
          style="left:${(r[0] - 6) / cfg.stage[0] * 100}%;width:${(r[2] + 12) / cfg.stage[0] * 100}%"><b>${p.zh}</b>${esc(cfg.tags[id] || p.en)}</span>`;
      }).join('') : '';
      const picture = `<div class="tv-stage cc-stage">
        <img class="tv-art" src="${pic(cfg.art)}" alt="${esc(cfg.artAlt)}">${spots}${tags}</div>`;
      // the order tray: one short row. It only shows what was picked (tap one to put it back).
      // The picture is the menu, so there is no second list of buttons under it.
      const picked = here.map(t => `<button class="tray-it${t.type === 'drink' ? ' btl' : ''}" data-act="out:${t.i}" style="background-image:url(${img(t.id)})"
            aria-label="Put back ${esc(product(t.id).en)}" title="Put back ${esc(product(t.id).en)}"></button>`).join('');
      const tip = cfg.type === 'drink' ? '撳雪櫃入面嘅飲品 · Tap a bottle in the fridge' : '撳糖果樽，一下一羹 · Tap a jar, one scoop each tap';
      const step = here.length ? 1 : 0;
      // the same bag can hold sweets AND drinks: if the customer still wants the other kind,
      // the big button goes to the other counter first, then to packing
      const other = cfg.type === 'drink' ? 'candy' : 'drink';
      const otherNeeded = ctx.bagNeeds()[other];
      const mineNeeded = ctx.bagNeeds()[cfg.type];
      const next = otherNeeded && !mineNeeded
        ? (other === 'drink' ? { act: 'other', zh: '下一步：攞飲品', en: 'Next: get the drinks', on: true, img: 'pk-drinks.jpg' }
          : { act: 'other', zh: '下一步：揀糖', en: 'Next: get the sweets', on: true, img: 'pk-candies.jpg' })
        : { act: 'done', zh: '拎去包裝', en: 'Take to packing', on: tray.length > 0, img: 'pk-bag.jpg' };
      const otherBtn = `<button class="wb-link" data-act="other">${other === 'drink' ? '＋ 加飲品 Add drinks to this bag' : '＋ 加糖果 Add sweets to this bag'}</button>`;
      return bench({
        sign: cfg.sign, signAlt: cfg.signAlt, signText: cfg.signText, steps: cfg.steps, step, picture,
        want: want.length ? want.map(id => product(id).zh).join('、') : '',
        hint: '',
        controls: `<div class="tray3"><span class="tray3-label"><b>訂單盤</b>Tray</span>
            <div class="tray3-items" id="ccTray">${picked || `<span class="tray3-tip">${tip}</span>`}</div>
            <span class="tray3-n">${here.length}/${MAX_TRAY}</span></div>
          ${here.length ? '<p class="tray3-help">撳盤入面嘅嘢可以放返 · Tap an item to put it back</p>' : ''}${otherBtn}`,
        plaque: true,
        next,
        resetAct: 'clear', reset: ['清空', 'Clear tray'], busy: s.adding
      });
    },

    async act(s, act, ctx, btn) {
      const bag = ctx.tray();
      if (act === 'back') { ctx.back(); return; }
      if (act === 'clear') { bag.items = bag.items.filter(t => t.type !== cfg.type); return; }
      if (act.startsWith('out:')) { bag.items.splice(Number(act.slice(4)), 1); ctx.sound('click'); return; }
      if (act.startsWith('add:')) {
        const id = act.slice(4);
        const p = product(id);
        if (!isUnlocked(id)) { ctx.toast(ctx.say('locked', { name: `${p.zh} ${p.en}`, cost: p.cost }), 'warn'); return; }
        if (bag.items.length >= MAX_TRAY) { ctx.toast(ctx.say('trayFull'), 'warn'); return; }
        s.adding = true;
        ctx.sound(cfg.type === 'drink' ? 'click' : 'pop');
        const from = document.querySelector(`.cc-jar[data-act="add:${id}"]`) || btn;
        if (from) from.classList.add('lift');
        await fly(from, document.getElementById('ccTray'), img(id), 44);
        if (from) from.classList.remove('lift');
        bag.items.push({ type: cfg.type, id });
        s.adding = false;
        return;
      }
      if (act === 'other') { ctx.open(cfg.type === 'drink' ? 'candy' : 'drinks'); return; }
      if (act === 'done') ctx.open('bag');
    }
  };
}
