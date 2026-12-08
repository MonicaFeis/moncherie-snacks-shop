// The one frame that every station uses, so they all look and work the same:
//
//   ← back     [station sign]                     ↺ start again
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

// o = { sign, signAlt, steps: [[zh, en]], step, picture, hint, controls, next: { act, zh, en, on, img },
//       want, more: { zh, en, html }, reset: [zh, en], busy }
export function bench(o) {
  const n = o.steps.length;
  const step = Math.min(o.step, n - 1);
  const [zh, en] = o.steps[step];
  const dots = o.steps.map(([z, e], i) =>
    `<li class="${i < step ? 'done' : i === step ? 'now' : ''}" title="${esc(`${z} ${e}`)}"><i>${i < step ? '' : i + 1}</i>${i === step ? `<span>${z}</span>` : ''}</li>`).join('');
  const nx = o.next;
  const reset = o.reset || ['重新', 'Start again'];
  return `<div class="wb">
    <div class="wb-head">
      <button class="wb-btn" data-act="back" aria-label="Back to the shop">←<span>返回<small>Back</small></span></button>
      ${o.signText ? `<span class="wb-signtext"><img src="${pic(o.sign)}" alt=""><span><b>${o.signText[0]}</b><small>${o.signText[1]}</small></span></span>`
        : `<img class="wb-sign" src="${pic(o.sign)}" alt="${esc(o.signAlt)}">`}
      <button class="wb-btn ghost" data-act="${o.resetAct || 'reset'}">↺<span>${reset[0]}<small>${reset[1]}</small></span></button>
    </div>
    <ol class="wb-dots" aria-label="Step ${step + 1} of ${n}">${dots}</ol>
    <div class="wb-body">
      <div class="wb-pic">${o.picture}</div>
      <div class="wb-panel">
        ${o.want ? `<p class="wb-want"><b>客人要</b> ${o.want}</p>` : ''}
        <p class="wb-count">第 ${step + 1} 步 · Step ${step + 1} of ${n}</p>
        <h3 class="wb-say">${zh}<span>${en}</span></h3>
        ${o.hint ? `<p class="wb-hint">${o.hint}</p>` : ''}
        ${o.controls ? `<div class="wb-controls">${o.controls}</div>` : ''}
        ${nx ? `<button class="wb-next" data-act="${nx.act}" ${nx.on !== false && !o.busy ? '' : 'disabled'}>
          ${nx.img ? `<img src="${pic(nx.img)}" alt="">` : ''}<span><b>${nx.zh}</b><small>${nx.en}</small></span><i aria-hidden="true">›</i></button>` : ''}
        ${o.more ? `<details class="wb-more"><summary>${o.more.zh} <span>${o.more.en}</span></summary>${o.more.html}</details>` : ''}
      </div>
    </div>
  </div>`;
}

// A choice tile with a picture (ingredients, sauces, sizes, packages).
export function choice({ act, img, zh, en, on = true, active = false, need = false, nope = false, n = 0, src }) {
  return `<button class="ch${active ? ' on' : ''}${need && on ? ' need' : ''}${nope && on ? ' nope' : ''}" data-act="${act}" ${on ? '' : 'disabled'} aria-pressed="${active}">
    <img src="${src || pic(img)}" alt=""><b>${zh}</b><span>${en}</span>${n > 1 ? `<i class="cnt">×${n}</i>` : ''}</button>`;
}


// The packing names: the packing screen says bowl / stick, orders say cup / skewer.
export const PACK_TO_SERVE = { bowl: 'cup', stick: 'skewer' };
export const SERVE_TO_PACK = { cup: 'bowl', skewer: 'stick' };
