// The Products, Decorations and Progress panels.
import { game } from './game.js';
import { $, esc } from './helpers.js';
import { allProducts, productImg, product, pic } from './catalog.js';
import { level } from './orders.js';
import { decorPreview } from './scene.js';
import { say } from './messages.js';
import { BADGES, goalTarget, clockText } from './progress.js';

const GROUPS = { drinks: '熱飲 Hot drinks', snacks: '小食 Street snacks', candies: '糖果餅乾 Sweets', bottles: '樽裝飲品 Bottled drinks' };

function buyButton(cost, owned, data) {
  if (owned) return '<span class="owned">✓ 有貨<small>In the shop</small></span>';
  const can = game.state.coins >= cost;
  return `<button class="buy${can ? ' can' : ''}" ${data} ${can ? '' : 'disabled'}>解鎖 ${cost}<small>${can ? 'Unlock' : `Need ${cost - game.state.coins} more`}</small></button>`;
}

function productsHtml() {
  const list = allProducts();
  return `<p class="hint">你有 ${game.state.coins} 個錢。解鎖新貨，客人會開始叫。You have ${game.state.coins} coins. New products start appearing in orders.</p>` + Object.entries(GROUPS).map(([g, title]) => `<h4>${title}</h4><div class="grid">${list.filter(p => p.group === g).map(p => {
    const owned = p.cost === 0 || game.state.unlocked.includes(p.id);
    return `<div class="card"><img src="${productImg(p)}" alt=""><div><b>${esc(p.zh)}</b><small>${esc(p.en)} · 賣 ${p.price} 個錢 sells for ${p.price}</small></div>${buyButton(p.cost, owned, `data-unlock="${p.id}"`)}</div>`;
  }).join('')}</div>`).join('');
}

function decorHtml() {
  return `<p class="hint">裝修舖頭，即刻見到效果。Decorations appear in the shop picture straight away.</p><div class="grid">${game.data.shop.decorations.map(d => {
    const owned = game.state.decor.includes(d.id);
    return `<div class="card"><span class="sw" aria-hidden="true">${decorPreview(d.id)}</span><div><b>${esc(d.zh)}</b><small>${esc(d.en)}</small></div>${buyButton(d.cost, owned, `data-decor="${d.id}"`)}</div>`;
  }).join('')}</div>` + peopleHtml();
}

// Regulars: unlock them, then choose who sits on the 3 stools.
export const MAX_SEATED = 3;
function peopleHtml() {
  const s = game.state;
  return `<h4>熟客 Regulars</h4><p class="hint">最多三位坐喺櫈度。Up to 3 can sit on the stools (${s.seated.length}/${MAX_SEATED}).</p>
    <div class="grid">${game.data.shop.people.map(p => {
    const owned = s.people.includes(p.id);
    const sitting = s.seated.includes(p.id);
    const btn = !owned ? buyButton(p.cost, false, `data-person="${p.id}"`)
      : `<button class="buy seat${sitting ? ' on' : ''}" data-seat="${p.id}">${sitting ? '請佢走' : '坐低'}<small>${sitting ? 'Ask to leave' : 'Sit down'}</small></button>`;
    return `<div class="card"><span class="sw person" aria-hidden="true"><img src="${pic(`person-${p.id}.webp`)}" alt=""></span><div><b>${esc(p.zh)}</b><small>${esc(p.en)}</small></div>${btn}</div>`;
  }).join('')}</div>`;
}

function progressHtml() {
  const s = game.state;
  const { cur, next } = level();
  const pct = next ? Math.round((s.served - cur.at) / (next.at - cur.at) * 100) : 100;
  const goal = goalTarget();
  const fav = Object.entries(s.made).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([id, n]) => `${esc((product(id) || { zh: '膠袋外賣' }).zh)} ×${n}`).join(' · ') || '未有 None yet';
  const badges = BADGES.map(b => {
    const got = s.badges.includes(b.id);
    return `<div class="badge${got ? ' got' : ''}"><span class="medal" aria-hidden="true">${got ? '★' : '☆'}</span>
      <div><b>${esc(b.zh)}</b><small>${esc(b.en)} · ${esc(b.desc)}</small></div><em>${got ? '✓' : `+${b.reward}`}</em></div>`;
  }).join('');
  return `<h4>今日 Today · 第${s.day}日 ${clockText()}</h4>
    <div class="goal-card">
      <p><b>今日目標：招呼 ${goal} 位客人</b><span>Daily goal: serve ${goal} customers</span></p>
      <div class="meter" role="progressbar" aria-valuenow="${s.today.served}" aria-valuemin="0" aria-valuemax="${goal}"><i style="width:${Math.min(100, s.today.served / goal * 100)}%"></i></div>
      <p class="hint">${s.today.goalDone ? '✓ 已完成！獎金已收。Done! Bonus collected.' : `仲差 ${goal - s.today.served} 位 · ${goal - s.today.served} to go. 完成有獎金 Bonus coins when done.`}</p>
      <button class="buy" id="closeBtn">收舖 · 完成今日<small>Close the shop for today</small></button>
    </div>
    <h4>名聲 Reputation</h4>
    <p><b style="font-family:var(--zh);font-size:22px">${esc(cur.zh)}</b> ${esc(cur.en)}</p>
    <div class="meter" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
    <p class="hint">${next ? `再招呼 ${next.at - s.served} 位客人升級做「${esc(next.zh)}」· ${next.at - s.served} more orders to become ${esc(next.en)}` : '最高級數！成條街都識你。Top level. The whole street knows you!'}</p>
    <div class="kv"><div><b>${s.served}</b>總客人 Orders served</div><div><b>${s.earned}</b>總收入 Coins earned</div><div><b>${s.badges.length}/${BADGES.length}</b>成就 Achievements</div><div><b>${s.day}</b>開舖日數 Days open</div></div>
    <p>最多人叫 Most ordered: ${fav}</p>
    <h4>成就 Achievements</h4><div class="badges">${badges}</div>
    <button class="danger" id="resetBtn">重新開舖<small>Start a new shop</small></button>`;
}

export function openSheet(kind, onChange) {
  const titles = { products: '貨品 Products', decor: '裝修 Decorations', progress: '進度 Progress' };
  const body = { products: productsHtml, decor: decorHtml, progress: progressHtml }[kind];
  $('#sheetTitle').textContent = titles[kind];
  $('#sheetBody').innerHTML = body();
  $('#sheetOv').hidden = false;
  $('#sheet').dataset.kind = kind;
  document.querySelectorAll('#sheetTabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.sheet === kind));
  $('#sheetBody').onclick = e => {
    const u = e.target.closest('[data-unlock]');
    const d = e.target.closest('[data-decor]');
    const s = game.state;
    if (u) {
      const p = product(u.dataset.unlock);
      if (s.coins >= p.cost) { s.coins -= p.cost; s.unlocked.push(p.id); onChange(say('bought', { name: `${p.zh} ${p.en}` })); }
    }
    const pb = e.target.closest('[data-person]');
    if (pb) {
      // unlock a regular; they sit down straight away if there is a free stool
      const p = game.data.shop.people.find(x => x.id === pb.dataset.person);
      if (s.coins >= p.cost) {
        s.coins -= p.cost; s.people.push(p.id);
        if (s.seated.length < MAX_SEATED) s.seated.push(p.id);
        onChange(say('newRegular', { name: p.zh }));
      }
    }
    const sb = e.target.closest('[data-seat]');
    if (sb) {
      const p = game.data.shop.people.find(x => x.id === sb.dataset.seat);
      if (s.seated.includes(p.id)) { s.seated = s.seated.filter(x => x !== p.id); onChange(say('goHome', { name: p.zh })); }
      else if (s.seated.length >= MAX_SEATED) onChange(say('stoolsFull'));
      else { s.seated.push(p.id); onChange(say('sitDown', { name: p.zh })); }
    }
    if (d) {
      const item = game.data.shop.decorations.find(x => x.id === d.dataset.decor);
      if (s.coins >= item.cost) { s.coins -= item.cost; s.decor.push(item.id); onChange(say('decorated', { name: `${item.zh} ${item.en}` })); }
    }
    // two taps to reset, so it does not happen by accident
    const rb = e.target.closest('#resetBtn');
    if (rb) {
      if (rb.dataset.sure) onChange(null, true);
      else { rb.dataset.sure = '1'; rb.innerHTML = '再撳一次就刪除進度<small>Tap again to delete your progress</small>'; }
    }
    if (e.target.closest('#closeBtn')) onChange('close');
  };
}

export function refreshSheet(onChange) {
  if (!$('#sheetOv').hidden) openSheet($('#sheet').dataset.kind, onChange);
}
