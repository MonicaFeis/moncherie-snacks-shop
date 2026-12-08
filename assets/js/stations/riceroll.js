// Steamed Rice Rolls counter (腸粉檔), with its own close-up screen.
// The three process pictures (pour, steam, roll) are the buttons for the first steps.
import { pic } from '../catalog.js';
import { wait } from '../helpers.js';
import { bench, choice } from './closeup.js';

const STEPS = [
  ['倒入米漿', 'Pour the rice batter'],
  ['蒸熟腸粉', 'Steam until cooked'],
  ['取出並捲起', 'Lift and roll the rice sheet'],
  ['用剪刀剪件', 'Cut into pieces with scissors'],
  ['選擇醬汁', 'Add sauces'],
  ['完成製作', 'Finish cooking']
];
const SAUCES = [['soy', '豉油', 'Soy Sauce'], ['sweet', '甜醬', 'Sweet Sauce'], ['sesamesauce', '芝麻醬', 'Sesame Sauce'], ['sesame', '芝麻', 'Sesame Seeds']];
const CUTS = 2; // cut the roll 2 times


function stepOf(s) {
  if (!s.batter) return 0;
  if (!s.steamed) return 1;
  if (!s.rolled) return 2;
  if (s.cuts < CUTS) return 3;
  if (!s.saucesDone) return 4;
  return 5;
}

// A drawing on the tray shows each stage: batter, rice sheet, plain white rolls, cut rolls.
// The real art has sweet sauce and sesame on it, so it only shows once sweet sauce is added.
// The sauce layers, in the order they go on (from the sauce guide picture).
const LAYERS = ['soy', 'sweet', 'sesamesauce', 'sesame'];

// The rice roll pictures (from the rice roll animation):
// 0 empty steaming tray, 1 batter poured in, 2 steamed rice sheet, 3 lifting the sheet, 4 rolled up,
// 5 cutting with scissors, 6 plain rolls on the plate, 7 soy sauce on top, 8 all the sauces and sesame.
const FRAME_ALT = ['An empty steaming tray on the stove', 'Rice batter poured into the tray', 'A steamed rice sheet in the tray',
  'Lifting the rice sheet', 'The rice sheet rolled up', 'Cutting the roll with scissors', 'Plain rice rolls on a plate',
  'Rice rolls with soy sauce', 'Rice rolls with sauces and sesame seeds'];

function frameOf(s) {
  if (s.frame != null) return s.frame; // a frame of a short animation
  if (!s.batter) return 0;
  if (!s.steamed) return 1;
  if (!s.rolled) return 2;
  return s.cuts ? 5 : 4;
}

// After cutting: the rolls on the plate, filling the counter.
// Plain, then with soy sauce, then with the other sauces and sesame on top.
// A plate picture for every mix of sauces (names are the sauces in a-z order, joined with "-").
// Cherry painted one plate for each sauce, the pairs, and one with everything.
// The 3-sauce plates are made from her pair plates with her sesame seeds copied on top
// (or her everything plate with the seeds taken off). Made with tools/cutout-style scripts.
const PLATES = ['soy', 'sweet', 'sesame', 'sesamesauce',
  'sesame-soy', 'sesamesauce-sweet', 'soy-sweet', 'sesamesauce-soy', 'sesame-sweet', 'sesame-sesamesauce',
  'sesame-soy-sweet', 'sesame-sesamesauce-soy', 'sesame-sesamesauce-sweet', 'sesamesauce-soy-sweet'];

function plateOf(sauces) {
  const key = [...sauces].sort().join('-');
  if (!sauces.length) return 'rr-f6.webp';
  if (sauces.length === 4) return 'rr-plate-all.webp';
  return PLATES.includes(key) ? `rr-plate-${key}.webp` : 'rr-plate-all.webp';
}

function saucedView(s) {
  const f = s.frame != null ? s.frame : 6;
  const label = s.sauces.length
    ? s.sauces.map(id => SAUCES.find(x => x[0] === id)).map(([, zh, en]) => `${zh} ${en}`).join(' + ')
    : '原味腸粉 Plain Rice Rolls';
  const src = s.frame != null ? `rr-f${f}.webp` : plateOf(s.sauces);
  return `<div class="rr-big wide"><img class="rr-frame" src="${pic(src)}" alt="${FRAME_ALT[f]}: ${label}"></div>`;
}

export default {
  id: 'riceroll', en: 'Rice rolls', zh: '腸粉',
  fullView: true,

  fresh() {
    return { batter: false, steaming: false, steamed: false, rolled: false, cuts: 0, cutting: false, frame: null, sauces: [], saucesDone: false };
  },

  render(s, ctx) {
    const step = Math.min(stepOf(s), 4); // sauces, then straight to packing
    const want = ctx.currentOrder() && ctx.currentOrder().items.find(it => it.kind === 'riceroll');
    const picture = s.cuts >= CUTS
      ? `<div class="tv-stage rr-stage sauced">${saucedView(s)}</div>`
      : `<div class="tv-stage rr-stage${s.cutting ? ' cutting' : ''}${s.steaming ? ' brewing' : ''}">
          <img class="tv-art rr-frame" src="${pic(`rr-f${frameOf(s)}.webp`)}" alt="${FRAME_ALT[frameOf(s)]}">
          <button class="rr-cut${step === 3 ? ' need' : ''}" data-act="cut" ${step === 3 ? '' : 'disabled'} aria-label="Cut the rice roll"></button>
        </div>`;
    const sauces = SAUCES.map(([id, zh, en]) => choice({ act: `sauce:${id}`, img: `rr-${id}.jpg`, zh, en, active: s.sauces.includes(id),
      need: want && want.sauces && want.sauces.includes(id) && !s.sauces.includes(id) })).join('');
    const next = [
      { act: 'batter', zh: '倒入米漿', en: 'Pour the batter', img: 'rr-p1.jpg' },
      { act: 'steam', zh: s.steaming ? `蒸緊… ${Math.round((s.progress || 0) * 100)}%` : '蒸', en: s.steaming ? 'Steaming…' : 'Steam it', img: 'rr-p2.jpg' },
      { act: 'roll', zh: '捲起', en: 'Lift and roll', img: 'rr-p3.jpg' },
      { act: 'cut', zh: `剪件 (${s.cuts}/${CUTS})`, en: `Cut (${s.cuts}/${CUTS})` },
      { act: 'serve', zh: '拎去包裝', en: 'Take to packing', img: 'bowl-riceroll.webp' }
    ][step];
    const hint = ['米漿倒落蒸盤。Pour the rice batter into the tray.', '蒸熟成一塊腸粉皮。Steam it into a soft rice sheet.',
      '剷起捲好。Lift the sheet and roll it up.', `撳較剪或者腸粉，剪 ${CUTS} 下。Tap the roll ${CUTS} times to cut it.`,
      '淋醬汁、灑芝麻。Add the sauces and toppings.'][step];
    return bench({
      sign: 'sign-riceroll.jpg', signAlt: '腸粉檔 Steamed Rice Rolls', signText: ['腸粉檔', 'Steamed Rice Rolls'],
      steps: [['倒入米漿', 'Pour the rice batter'], ['蒸熟', 'Steam until cooked'], ['捲起', 'Lift and roll'], ['剪件', 'Cut into pieces'], ['加醬', 'Add sauces and toppings']],
      step, picture, hint, next, busy: s.steaming || s.cutting || s.frame != null,
      want: want && want.sauces ? want.sauces.map(x => SAUCES.find(y => y[0] === x)).map(([, zh, en]) => `${zh} ${en}`).join(' · ') : '',
      controls: step === 4 ? `<div class="wb-group"><p class="wb-label">醬汁及配料 · Sauces (pick any)</p><div class="ch-row">${sauces}</div></div>` : ''
    });
  },

  async act(s, act, ctx) {
    if (act === 'back') { ctx.back(); return; }
    if (act === 'reset') { Object.assign(s, this.fresh()); return; }
    if (act === 'batter') { s.frame = 1; ctx.redraw(); ctx.sound('pour'); await wait(400); s.frame = null; s.batter = true; }
    if (act === 'steam') {
      s.steaming = true; ctx.sound('sizzle');
      for (let i = 1; i <= 6; i++) { s.progress = i / 6; ctx.redraw(); await wait(250); }
      s.steaming = false; s.steamed = true;
    }
    if (act === 'roll') {
      // play: lift the rice sheet → roll it up
      s.frame = 3; ctx.redraw(); ctx.sound('pop');
      await wait(650);
      s.frame = null; s.rolled = true;
    }
    if (act === 'cut') {
      s.cutting = true; ctx.redraw(); ctx.sound('click');
      await wait(300);
      s.cutting = false; s.cuts += 1;
    }
    if (act.startsWith('sauce:')) {
      const id = act.slice(6);
      const adding = !s.sauces.includes(id);
      s.sauces = adding ? [...s.sauces, id] : s.sauces.filter(x => x !== id);
      ctx.sound('pop');

    }
    if (act === 'saucesDone') { s.saucesDone = true; ctx.sound('click'); }
    if (act === 'serve') {
      // finished: the rice rolls wait on the Packaging screen
      ctx.toReady({ kind: 'riceroll', sauces: [...s.sauces] });
      Object.assign(s, this.fresh());
      ctx.open('bag');
    }
  }
};
