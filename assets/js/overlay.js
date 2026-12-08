// The opening screen and the closing-time summary.
import { game } from './game.js';
import { $, esc } from './helpers.js';
import { pic, product } from './catalog.js';
import { clockText, goalTarget, BADGES } from './progress.js';

function show(html, onClick) {
  const ov = $('#overlay');
  $('#ovCard').innerHTML = html;
  ov.hidden = false;
  ov.onclick = e => {
    const b = e.target.closest('[data-ov]');
    if (b) onClick(b.dataset.ov);
  };
  const first = ov.querySelector('[data-ov]');
  if (first) first.focus();
}

export function hide() { $('#overlay').hidden = true; }

// The opening screen: the illustrated how-to card. Its drawn 開舖 button is the real button.
export function showIntro(onOpen) {
  const s = game.state;
  const back = s.served > 0;
  show(`<div class="ov-intro">
      <img src="${pic('intro.webp')}" alt="車記小食店 Moncherie Snacks Shop. A little 1980s Hong Kong snack shop. Take your time, no one is rushing you. 1 Ring the bell to get a customer. 2 Make each item on the order ticket. 3 Pack it, then tap the serving counter.">
      <button class="ov-open" data-ov="open" aria-label="${back ? '繼續開舖 Continue' : '開舖 Open the shop'}"></button>
    </div>
    ${back ? `<p class="ov-save">歡迎返嚟！第 ${s.day} 日 · ${clockText()} · ${s.coins} 個錢<span>Welcome back! Day ${s.day} · ${clockText()} · ${s.coins} coins saved</span></p>` : ''}`,
  () => { hide(); onOpen(); });
}

// The closing-time summary for the day.
export function showSummary(onNext) {
  const s = game.state;
  const t = s.today;
  const best = Object.entries(t.made).sort((a, b) => b[1] - a[1])[0];
  const bestName = best ? (product(best[0]) ? `${product(best[0]).zh} ${product(best[0]).en}` : '膠袋外賣 Takeaway bags') : '—';
  const badges = t.badges.map(id => BADGES.find(b => b.id === id)).filter(Boolean);
  show(`<div class="ov-body summary">
      <p class="ov-stamp">收舖</p>
      <h1 id="ovTitle"><span>第 ${s.day} 日 收舖喇！</span>Day ${s.day} is done</h1>
      <div class="ov-stats">
        <div><b>${t.served}</b><span>客人 Customers</span></div>
        <div><b>+${t.coins}</b><span>今日收入 Coins today</span></div>
        <div><b>${t.goalDone ? '✓' : `${t.served}/${goalTarget()}`}</b><span>今日目標 Daily goal</span></div>
      </div>
      <p class="ov-best">最受歡迎 Best seller: <b>${esc(bestName)}</b></p>
      ${badges.length ? `<p class="ov-best">新成就 New achievements: ${badges.map(b => `<b>${esc(b.zh)}</b> ${esc(b.en)}`).join(' · ')}</p>` : ''}
      <p class="ov-lead">多謝今日嘅街坊！聽日再嚟。<br><span>Thank you, neighbours! See you tomorrow.</span></p>
      <button class="ov-btn" data-ov="next">聽日再開舖<small>Open tomorrow</small></button>
    </div>`, () => { hide(); onNext(); });
}
