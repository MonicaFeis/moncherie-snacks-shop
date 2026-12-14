// Small helpers used by many files.

export const $ = (sel, root = document) => root.querySelector(sel);
// After a hand game, the hand already played the animation, so the station's own animation runs faster.
export const speed = { fast: false };
// speed.fast: a hand game already showed the animation, so the step does not wait.
export const wait = ms => new Promise(r => setTimeout(r, speed.fast ? 0 : ms));

// Make text safe before we put it inside HTML.
export function esc(v) {
  return String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let toastTimer;
// A short message slip. msg is plain text, or { zh, en } for both languages.
// type: 'info' (default), 'good', 'warn' or 'star' (achievements).
export function toast(msg, type = 'info') {
  const t = $('#toast');
  t.className = `toast ${type}`;
  if (typeof msg === 'string') t.textContent = msg;
  else t.innerHTML = `<b>${esc(msg.zh)}</b><span>${esc(msg.en)}</span>`;
  void t.offsetWidth;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), type === 'star' ? 3400 : 2600);
}

// Fly a small picture from one element to another (for sweets, bottles and coins).
export function fly(fromEl, toEl, img, size = 54) {
  if (!fromEl || !toEl || matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
  const a = fromEl.getBoundingClientRect();
  const b = toEl.getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'flyer';
  f.style.cssText = `width:${size}px;height:${size}px;left:${a.left + a.width / 2 - size / 2}px;top:${a.top + a.height / 2 - size / 2}px;background-image:url(${img})`;
  document.body.append(f);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const anim = f.animate([
    { transform: 'translate(0,0) scale(1)' },
    { transform: `translate(${dx / 2}px, ${dy / 2 - 80}px) scale(1.1)`, offset: .5 },
    { transform: `translate(${dx}px, ${dy}px) scale(.6)`, opacity: .9 }
  ], { duration: 650, easing: 'ease-in-out' });
  return anim.finished.then(() => f.remove(), () => f.remove());
}

// Show "+12" floating up from an element.
export function plus(el, text) {
  const r = el.getBoundingClientRect();
  const p = document.createElement('div');
  p.className = 'plus';
  p.textContent = text;
  p.style.left = `${r.left + r.width / 2 - 20}px`;
  p.style.top = `${r.top}px`;
  document.body.append(p);
  setTimeout(() => p.remove(), 1300);
}
