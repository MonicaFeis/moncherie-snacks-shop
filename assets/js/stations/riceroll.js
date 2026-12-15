// Steamed Rice Rolls counter (腸粉檔), with its own close-up screen.
// Pour the batter (it steams by itself) → roll → cut → sauces.
import { pic } from '../catalog.js';
import { wait } from '../helpers.js';
import { bench } from './closeup.js';

const STEPS = [
  ['倒入米漿', 'Pour the rice batter'],
  ['取出並捲起', 'Lift and roll the rice sheet'],
  ['用剪刀剪件', 'Cut into pieces with scissors'],
  ['選擇醬汁', 'Add sauces'],
  ['完成製作', 'Finish cooking']
];
const SAUCES = [['soy', '豉油', 'Soy Sauce'], ['sweet', '甜醬', 'Sweet Sauce'], ['sesamesauce', '芝麻醬', 'Sesame Sauce'], ['sesame', '芝麻', 'Sesame Seeds']];
const CUTS = 2; // cut the roll 2 times


function stepOf(s) {
  if (!s.batter) return 0;   // the batter steams by itself once poured (no separate steam step)
  if (!s.rolled) return 1;
  if (s.cuts < CUTS) return 2;
  if (!s.saucesDone) return 3;
  return 4;
}

// A drawing on the tray shows each stage: batter, rice sheet, plain white rolls, cut rolls.
// The real art has sweet sauce and sesame on it, so it only shows once sweet sauce is added.
// The sauce layers, in the order they go on (from the sauce guide picture).
const LAYERS = ['soy', 'sweet', 'sesamesauce', 'sesame'];

// Cherry's rice roll animation, 9 pictures:
// 0 empty steaming tray, 1 batter poured in, 2 steamed rice sheet, 3 rolled up, 4 cutting with scissors,
// 5 plain rolls on the plate, 6 soy sauce going on, 7 sweet sauce going on, 8 sesame sauce going on.
const FRAME_ALT = ['An empty steaming tray on the stove', 'Rice batter poured into the tray', 'A steamed rice sheet in the tray',
  'The rice sheet rolled up', 'Cutting the roll with scissors', 'Plain rice rolls on a plate',
  'Pouring soy sauce on the rice rolls', 'Pouring sweet sauce on the rice rolls', 'Pouring sesame sauce on the rice rolls'];
const F = n => `rr-r${n}.webp`;

function frameOf(s) {
  if (s.frame != null) return s.frame; // a frame of a short animation
  if (!s.batter) return 0;
  if (!s.rolled) return 2;
  return s.cuts ? 4 : 3;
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
  if (!sauces.length) return F(5);
  if (sauces.length === 4) return 'rr-plate-all.webp';
  return PLATES.includes(key) ? `rr-plate-${key}.webp` : 'rr-plate-all.webp';
}

function saucedView(s) {
  const f = s.frame != null ? s.frame : 5;
  const label = s.sauces.length
    ? s.sauces.map(id => SAUCES.find(x => x[0] === id)).map(([, zh, en]) => `${zh} ${en}`).join(' + ')
    : '原味腸粉 Plain Rice Rolls';
  const src = s.frame != null ? F(f) : plateOf(s.sauces);
  return `<div class="rr-big wide"><img class="rr-frame" src="${pic(src)}" alt="${FRAME_ALT[f]}: ${label}"></div>`;
}

export default {
  id: 'riceroll', en: 'Rice rolls', zh: '腸粉',
  fullView: true,

  fresh() {
    return { batter: false, steaming: false, steamed: false, rolled: false, cuts: 0, cutting: false, frame: null, sauces: [], pouring: null, saucesDone: false };
  },

  render(s, ctx) {
    const step = Math.min(stepOf(s), 3); // sauces, then straight to packing
    const want = ctx.currentOrder() && ctx.currentOrder().items.find(it => it.kind === 'riceroll');
    const picture = s.cuts >= CUTS
      ? `<div class="tv-stage rr-stage sauced">${saucedView(s)}</div>`
      : `<div class="tv-stage rr-stage${s.cutting ? ' cutting' : ''}${s.steaming ? ' brewing' : ''}">
          <img class="tv-art rr-frame" src="${pic(F(frameOf(s)))}" alt="${FRAME_ALT[frameOf(s)]}">
          <button class="rr-cut${step === 2 ? ' need' : ''}" data-act="cut" ${step === 2 ? '' : 'disabled'} aria-label="Cut the rice roll"></button>
        </div>`;
    const next = [
      { act: 'batter', zh: '倒入米漿', en: 'Pour the batter', img: 'rr-p1.jpg', game: { type: 'pour', at: [45, 55], tip: ['拎起壺，向左傾倒米漿', 'Tilt the jug to pour the batter'], frames: [F(0), F(1), F(2)] } },
      { act: 'roll', zh: '捲起', en: 'Lift and roll', img: 'rr-p3.jpg', game: { type: 'swipeup', frames: [F(2), F(3)] } },
      { act: 'cut', zh: `剪件 (${s.cuts}/${CUTS})`, en: `Cut (${s.cuts}/${CUTS})`, game: { type: 'cut', line: s.cuts ? 62 : 38, frames: [F(3), F(4)] } },
      // a sauce was picked: tilt its little bowl to pour it over the rolls (the plate picture changes as you pour)
      s.pouring
        ? { act: 'sauce:pour', zh: `加${SAUCES.find(x => x[0] === s.pouring)[1]}`, en: `Add ${SAUCES.find(x => x[0] === s.pouring)[2].toLowerCase()}`, img: `rr-${s.pouring}.jpg`,
          game: { type: 'pour', tool: `rr-${s.pouring}`, at: [48, 62],
            tip: s.pouring === 'sesame' ? ['拎起碗，傾斜灑芝麻', 'Tilt the bowl to sprinkle the sesame'] : ['拎起碗，傾斜淋醬', 'Tilt the bowl to pour the sauce'],
            frames: [plateOf(s.sauces), plateOf([...s.sauces, s.pouring])] } }
        : { act: 'serve', zh: '拎去包裝', en: 'Take to packing', img: 'bowl-riceroll.webp' }
    ][step];
    const hint = ['米漿倒落蒸盤，蒸熟成腸粉皮。Pour the batter; it steams into a soft rice sheet.',
      '剷起捲好。Lift the sheet and roll it up.', `沿虛線向下劃，剪 ${CUTS} 下。Swipe down the line to cut it ${CUTS} times.`,
      '淋醬汁、灑芝麻。Add the sauces and toppings.'][step];
    return bench({
      sign: 'sign-riceroll.jpg', signAlt: '腸粉檔 Steamed Rice Rolls', signText: ['腸粉檔', 'Steamed Rice Rolls'], ready: step === 3 ? ['腸粉 整好啦！', 'Rice rolls are ready!'] : null,
      steps: [['倒入米漿', 'Pour the rice batter'], ['捲起', 'Lift and roll'], ['剪件', 'Cut into pieces'], ['加醬', 'Add sauces and toppings']],
      step, picture, hint, next, busy: s.steaming || s.cutting || s.frame != null,
      want: want && want.sauces ? want.sauces.map(x => SAUCES.find(y => y[0] === x)).map(([, zh, en]) => `${zh} ${en}`).join(' · ') : '',
      // (the sauces are bubbles on the picture, so no list in the panel)
      // the sauces as round bubbles on the picture too
      picks: step === 3 && !s.pouring ? SAUCES.map(([id, zh, en]) => ({ act: `sauce:${id}`, img: `rr-${id}.jpg`, zh, en, active: s.sauces.includes(id), on: s.frame == null })) : null
    });
  },

  async act(s, act, ctx) {
    if (act === 'back') { ctx.back(); return; }
    if (act === 'reset') { Object.assign(s, this.fresh()); return; }
    if (act === 'batter') {
      // play: the batter is poured, then it steams into a rice sheet
      s.frame = 1; ctx.redraw(); ctx.sound('pour');
      await wait(450);
      s.frame = 2; ctx.redraw(); ctx.sound('sizzle');
      await wait(450);
      s.frame = null; s.batter = true; s.steamed = true;
    }
    if (act === 'roll') {
      // play: the rice sheet is rolled up
      s.frame = 3; ctx.redraw(); ctx.sound('pop');
      await wait(500);
      s.frame = null; s.rolled = true;
    }
    if (act === 'cut') {
      s.cutting = true; ctx.redraw(); ctx.sound('click');
      await wait(300);
      s.cutting = false; s.cuts += 1;
    }
    if (act.startsWith('sauce:')) {
      const id = act.slice(6);
      if (id === 'pour') {
        // the pour game is done: the sauce is on the rolls
        s.sauces = [...s.sauces, s.pouring];
        s.pouring = null;
        ctx.sound('pop');
        return;
      }
      if (s.sauces.includes(id)) {
        // tap a sauce that is already on to take it off again
        s.sauces = s.sauces.filter(x => x !== id);
        ctx.sound('click');
        return;
      }
      // a new sauce: next the player pours it with the hand game
      s.pouring = id;
      ctx.sound('click');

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
