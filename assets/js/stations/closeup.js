// The one frame that every station uses, so they all look and work the same:
//
//          [車記小食店 logo under the shop awning]
//   ← back     [station sign]                     ↻ reset
//   ● ● ○ ○  step dots (the current step has its name)
//   ┌──────────────────────┐  ┌──────────────────────────┐
//   │  big picture         │  │ Step 2 of 4               │
//   │                      │  │ 加入咖喱汁 Add curry sauce │
//   │                      │  │ one short hint            │
//   │                      │  │ [choices for this step]   │
//   │                      │  │ [ big Next button ]       │
//   └──────────────────────┘  └──────────────────────────┘
import { pic } from '../catalog.js';
import { esc } from '../helpers.js';
import { gameLayer } from './gestures.js';

// o = { sign, signAlt, steps: [[zh, en]], step, picture, hint, controls, next: { act, zh, en, on, img },
//       want, more: { zh, en, html }, reset: [zh, en], busy,
//       track: { n, done, img } (a row of "do it n times" pictures), ready: [zh, en] (the dish is done),
//       recipe: [zh, en] (the recipe line at the bottom), deco: picture at the top right of the panel,
//       plaque: true (the step name on a framed sign), picks: round choice bubbles on the picture,
//       keepNext: true (keep the big button even when the picture has a hand game), titleIcon: picture before the step name }
export function bench(o) {
  const n = o.steps.length;
  const step = Math.min(o.step, n - 1);
  const [zh, en] = o.steps[step];
  const dots = o.steps.map(([z, e], i) =>
    `<li class="${i < step ? 'done' : i === step ? 'now' : ''}" title="${esc(`${z} ${e}`)}"><i>${i < step ? '' : i + 1}</i></li>`).join('');
  // "do it n times" row: one small picture for each time, ticked when done
  const track = o.track ? `<ol class="wb-track" aria-label="${o.track.done} of ${o.track.n} done">${Array.from({ length: o.track.n }, (_, i) =>
    `<li class="${i < o.track.done ? 'done' : i === o.track.done ? 'now' : ''}"><img src="${pic(o.track.img)}" alt=""><b>${i < o.track.done ? '✓' : i + 1}</b></li>`).join('')}</ol>` : '';
  const nx = o.next;
  const reset = o.reset || ['重做', 'Reset'];
  // a small hand game for this step (like Cooking Mama), when the step has one and is ready
  const game = nx && nx.game && nx.on !== false && !o.busy ? { ...nx.game, act: nx.act, title: [zh, en], img: nx.game.img || (nx.game.type === 'drag' ? nx.img : '') } : null;
  return `<div class="wb">
    <div class="wb-brand"><span class="wb-awning" aria-hidden="true"></span><img class="wb-logo" src="${pic('logo.webp')}" alt="車記小食店 Moncherie Snacks Shop"></div>
    <div class="wb-head">
      <button class="wb-btn" data-act="back" aria-label="Back to the shop">←<span>返回<small>Back</small></span></button>
      ${o.signText ? `<span class="wb-signtext"><img src="${pic(o.sign)}" alt=""><span><b>${o.signText[0]}</b><small>${o.signText[1]}</small></span></span>`
        : `<img class="wb-sign" src="${pic(o.sign)}" alt="${esc(o.signAlt)}">`}
      <button class="wb-btn reset" data-act="${o.resetAct || 'reset'}">↻<span>${reset[0]}<small>${reset[1]}</small></span></button>
    </div>
    <ol class="wb-dots" aria-label="Step ${step + 1} of ${n}">${dots}</ol>
    <div class="wb-body">
      <div class="wb-pic">${o.picture}${game ? gameLayer(game) : ''}${picks(o.picks, o.picksWide)}</div>
      <div class="wb-panel">
        ${o.want ? `<p class="wb-want"><b>客人要</b> ${o.want}</p>` : ''}
        <p class="wb-count">第 ${step + 1} 步 · Step ${step + 1} of ${n}</p>
        ${o.deco ? `<img class="wb-deco" src="${pic(o.deco)}" alt="">` : ''}
        <h3 class="wb-say${o.plaque ? ' plaque' : ''}${o.banner ? ' banner' : ''}${o.titleIcon ? ' with-ico' : ''}">${o.titleIcon ? `<img class="wb-ico" src="${pic(o.titleIcon)}" alt="">` : ''}${o.plaque ? `<b>${zh}</b>` : zh}<span>${en}</span></h3>
        ${o.hint ? `<p class="wb-hint">${o.hint}</p>` : ''}
        ${track}
        ${o.ready ? `<p class="wb-ready"><img src="${pic('tick.webp')}" alt=""><span><b>${o.ready[0]}</b><small>${o.ready[1]}</small></span></p>` : ''}
        ${o.controls ? `<div class="wb-controls">${o.controls}</div>` : ''}
        ${nx ? `<button class="wb-next${game && !o.keepNext ? ' alt' : ''}${o.hideOff ? ' hide-off' : ''}" data-act="${nx.act}" ${game ? 'data-game="1"' : ''} ${nx.on !== false && !o.busy ? '' : 'disabled'}>
          ${nx.img && (!game || o.keepNext) ? `<img src="${pic(nx.img)}" alt="">` : ''}${game && !o.keepNext ? '<span>幫我做 · Do it for me</span>' : `<span><b>${nx.zh}</b><small>${nx.en}</small></span><i aria-hidden="true">›</i>`}</button>` : ''}
        ${o.recipe ? `<p class="wb-recipe"><span class="wb-book" aria-hidden="true"></span><b>食譜</b> Recipe<span class="wb-rline">${o.recipe[0]}<small>${o.recipe[1]}</small></span></p>` : ''}
        ${o.more ? `<details class="wb-more"><summary>${o.more.zh} <span>${o.more.en}</span></summary>${o.more.html}</details>` : ''}
      </div>
    </div>
  </div>`;
}

// Round picture bubbles on the left of the big picture (like Cherry's design): tap one to put it in.
// picks = [{ act, img, zh, en, on, active }]
// wide: big pill buttons in a row at the bottom (for a yes / no choice). A pick with no img shows a red ✕.
function picks(list, wide) {
  if (!list || !list.length) return '';
  return `<div class="pic-picks${wide ? ' wide' : list.length > 3 ? ' row' : ''}">${list.map(p => `<button class="pick${p.active ? ' on' : ''}" data-act="${p.act}" ${p.on === false ? 'disabled' : ''} aria-pressed="${!!p.active}">
    ${p.img ? `<img src="${pic(p.img)}" alt="">` : '<i class="pick-x" aria-hidden="true">✕</i>'}<span><b>${p.zh}</b><small>${esc(p.en)}</small></span></button>`).join('')}</div>`;
}

// A choice tile with a picture (ingredients, sauces, sizes, packages).
export function choice({ act, img, zh, en, on = true, active = false, need = false, nope = false, n = 0, src }) {
  return `<button class="ch${active ? ' on' : ''}${need && on ? ' need' : ''}${nope && on ? ' nope' : ''}" data-act="${act}" ${on ? '' : 'disabled'} aria-pressed="${active}">
    <img src="${src || pic(img)}" alt=""><b>${zh}</b><span>${en}</span>${n > 1 ? `<i class="cnt">×${n}</i>` : ''}</button>`;
}


// The packing names: the packing screen says bowl / stick, orders say cup / skewer.
export const PACK_TO_SERVE = { bowl: 'cup', stick: 'skewer' };
export const SERVE_TO_PACK = { cup: 'bowl', skewer: 'stick' };
