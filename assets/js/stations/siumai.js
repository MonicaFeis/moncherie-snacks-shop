// Fish Siu Mai counter (魚肉燒賣檔).
// Place the siu mai in the bamboo steamer → lid on (it steams by itself) → lift the lid →
// take them out with tongs →
// pour the soy sauce (every plate) → chilli oil yes or no (yes: pour it with the spoon) → packing.
import { pic } from '../catalog.js';
import { wait } from '../helpers.js';
import { bench } from './closeup.js';

const STEPS = [['放入蒸籠', 'Place them in the steamer'], ['冚蓋蒸熟', 'Lid on and steam'], ['開蓋', 'Lift the lid'],
  ['夾出', 'Take them out'], ['加豉油', 'Add soy sauce'], ['加辣油？', 'Add chilli oil?']];

// Sauces on top of the siu mai, like the rice rolls.
// Soy sauce is on by default (tap to take it off). Chilli oil is extra.
const SAUCES = [['soy', '豉油', 'Soy sauce', 'rr-soy.jpg'], ['chilli', '辣椒油', 'Chilli oil', 'sm-chilli.jpg']];

// The plate of siu mai, drawn with the sauce on top: both sauces, soy sauce, chilli oil, or plain.
function plateImg(sauces) {
  if (sauces.includes('soy') && sauces.includes('chilli')) return 'sm-plate-both.webp';
  if (sauces.includes('soy')) return 'sm-plate-soy.webp';
  if (sauces.includes('chilli')) return 'sm-plate-chilli.webp';
  return 'sm-f6.webp';
}

// Cherry's siu mai animation, 9 pictures:
// 0 empty bamboo steamer, 1 a hand putting them in, 2 six siu mai in, 3 the lid going on, 4 lid on,
// 5 steaming, 6 lifting the lid, 7 hot and cooked, 8 tongs taking one out.
// After steaming, the plate with the sauce on top is shown.
const ALT = ['An empty bamboo steamer on the gas stove', 'A hand putting fish siu mai in the steamer', 'Six fish siu mai in the steamer',
  'Putting the lid on the steamer', 'The steamer with its lid on', 'Steam rising from the steamer', 'Lifting the lid off the steamer',
  'Hot fish siu mai in the steamer', 'Tongs taking a hot siu mai out'];
const F = n => `sm-r${n}.webp`;

function frameOf(s) {
  if (s.frame != null) return s.frame;   // a picture of a short animation
  if (!s.placed) return 0;
  if (!s.lid) return 2;
  if (!s.steamed) return 4;
  if (!s.opened) return 5;
  return 7;
}

function stepOf(s) {
  if (!s.placed) return 0;
  if (!s.lid || !s.steamed) return 1;   // the steam plays by itself after the lid goes on
  if (!s.opened) return 2;
  if (!s.taken) return 3;
  if (!s.sauces.includes('soy')) return 4;   // soy sauce always goes on
  return 5;                                   // chilli oil or not, then packing
}

export default {
  id: 'siumai', en: 'Siu mai', zh: '燒賣',
  fullView: true,

  fresh() {
    return { pcs: 5, frame: null, placed: false, placing: false, lid: false, steamed: false, steaming: false, opened: false, taken: false, sauces: [], chilliChosen: false, wantChilli: false };
  },

  render(s, ctx) {
    const step = stepOf(s);
    const f = frameOf(s);
    const want = ctx.currentOrder() && ctx.currentOrder().items.find(it => it.kind === 'siumai');
    const done = step >= 4 && s.frame == null;
    // Cherry's sauce pictures: soy sauce pouring on the plate, then chilli oil on top (if the customer wants it)
    const spicy = s.chilliChosen && s.sauces.includes('chilli');
    const scene = step >= 5 ? (spicy ? 'sm-chilli-scene.webp' : 'sm-soy-scene.webp') : '';
    const sceneAlt = spicy ? 'Chilli oil spooned onto the siu mai' : 'Soy sauce poured over the siu mai';
    const picture = `<div class="tv-stage sm-stage${s.steaming ? ' simmering' : ''}">
      ${done ? `<img class="tv-art sm-frame" src="${pic(scene || plateImg(s.sauces))}" alt="${scene ? sceneAlt : 'A plate of hot fish siu mai'}">`
        : `<img class="tv-art sm-frame sm-new" src="${pic(F(f))}" alt="${ALT[f]}">`}
    </div>`;
    const next = [
      { act: 'place', zh: '放入蒸籠', en: 'Place in the steamer', img: 'sm-g2.jpg', game: { type: 'drag', img: 'sm-one.webp', at: [50, 42], frames: [F(0), F(1), F(2)] } },
      s.lid ? { act: 'wait', zh: '蒸緊…', en: 'Steaming…', img: 'sm-g3.jpg', on: false }
        : { act: 'lid', zh: '冚蓋', en: 'Put the lid on', img: 'sm-g3.jpg', game: { type: 'swipedown', tip: ['向下掃，冚蓋', 'Swipe down to put the lid on'], frames: [F(2), F(3), F(4)] } },
      { act: 'open', zh: '開蓋', en: 'Lift the lid', img: 'sm-g3.jpg', game: { type: 'swipeup', tip: ['向上掃，開蓋', 'Swipe up to lift the lid'], frames: [F(5), F(6), F(7)] } },
      { act: 'take', zh: '夾出', en: 'Take them out', img: 'sm-one.webp', game: { type: 'tap', taps: 1, at: [70, 45], tip: ['撳一下，用夾夾出', 'Tap to take them out with tongs'], frames: [F(7), F(8)] } },
      // pour the soy sauce yourself: tilt the bottle over the siu mai
      { act: 'sauce:soy', zh: '加豉油', en: 'Add soy sauce', img: 'soy-bottle.jpg',
        game: { type: 'pour', tool: 'soy', at: [46, 60], tip: ['拎起豉油樽，傾斜淋落去', 'Tilt the bottle to pour the soy sauce'], frames: [plateImg([]), plateImg(['soy'])] } },
      // chilli oil: after "yes", tilt the spoon to drizzle it on. After "no", go to packing.
      s.wantChilli && !s.chilliChosen
        ? { act: 'chilli:pour', zh: '加辣油', en: 'Add chilli oil', img: 'chilli-spoon.jpg',
          game: { type: 'pour', tool: 'chilli', at: [46, 60], tip: ['拎起匙羹，傾斜淋辣油', 'Tilt the spoon to drizzle the chilli oil'], frames: [plateImg(['soy']), plateImg(['soy', 'chilli'])] } }
        : { act: 'toPack', zh: '拎去包裝', en: 'Take to packing', img: 'bowl-siumai.webp', on: s.chilliChosen }
    ][step];
    const hint = ['放入竹蒸籠。Put them in the bamboo steamer.',
      s.lid ? '蒸緊，等一陣就熟。Steaming, just wait a moment.' : '冚好個蓋就會蒸。Put the lid on and it steams.',
      '熟喇！打開個蓋。Cooked! Lift the lid.', '用夾夾出嚟。Take them out with the tongs.',
      '每碟都要加豉油。Every plate gets soy sauce.',
      '客人要辣就加辣油，唔要就唔加，再拎去包裝。Add chilli oil if the customer wants it, then take them to packing.'][step];
    return bench({
      sign: 'sign-siumai.jpg', signAlt: '魚肉燒賣檔 Fish Siu Mai', signText: ['魚肉燒賣檔', 'Fish Siu Mai'], ready: step === 5 && s.chilliChosen ? ['魚肉燒賣 整好啦！', 'Fish siu mai are ready!'] : null, steps: STEPS, step, picture, hint,
      want: want ? [want.serve ? `${want.serve === 'cup' ? '紙碗' : '串'} · ${want.serve === 'cup' ? 'paper bowl' : 'on a stick'}` : '',
        want.sauces ? (want.sauces.length ? want.sauces.map(id => SAUCES.find(x => x[0] === id)[1]).join('、') + ' · ' + want.sauces.map(id => SAUCES.find(x => x[0] === id)[2].toLowerCase()).join(' + ') : '唔要醬 · no sauce') : ''].filter(Boolean).join(' · ') : '',
      // big buttons on the picture: first "add soy sauce", then "add chilli oil?" yes or no
      picks: step === 5 && !s.wantChilli ? [{ act: 'chilli:yes', img: 'chilli-spoon.jpg', zh: '加辣油', en: 'Add chilli oil', active: s.chilliChosen && s.sauces.includes('chilli') },
          { act: 'chilli:no', zh: '唔加辣油', en: 'No chilli oil', active: s.chilliChosen && !s.sauces.includes('chilli') }] : null,
      picksWide: true,
      next, busy: s.steaming || s.placing || s.frame != null
    });
  },

  // The steaming plays by itself after the lid goes on: steam rises for a moment.
  // It stops if the counter is reset.
  async autoSteam(s, ctx) {
    const run = s.run = (s.run || 0) + 1;
    const nap = ms => new Promise(r => setTimeout(r, ms));   // not wait(): this must not be sped up
    s.steaming = true; ctx.sound('sizzle');
    for (const fr of [4, 5]) {
      if (s.run !== run) return;
      s.frame = fr; ctx.redraw();
      await nap(900);
    }
    if (s.run !== run) return;
    s.frame = null; s.steaming = false; s.steamed = true;
    ctx.redraw();
  },

  async act(s, act, ctx) {
    if (act === 'back') { ctx.back(); return; }
    if (act === 'reset') { s.run = (s.run || 0) + 1; Object.assign(s, this.fresh()); return; }
    if (act === 'place') {
      // play: the hand puts the siu mai in the steamer
      s.placing = true; s.frame = 1; ctx.redraw(); ctx.sound('pop');
      await wait(500);
      s.frame = 2; ctx.redraw();
      await wait(400);
      s.placing = false; s.frame = null; s.placed = true;
    }
    if (act === 'sauce:soy') { if (!s.sauces.includes('soy')) s.sauces = [...s.sauces, 'soy']; ctx.sound('pour'); }
    if (act === 'chilli:yes') { s.wantChilli = true; ctx.sound('click'); }   // next: pour it on with the spoon
    if (act === 'chilli:pour') { s.chilliChosen = true; if (!s.sauces.includes('chilli')) s.sauces = [...s.sauces, 'chilli']; ctx.sound('pour'); }
    if (act === 'chilli:no') { s.chilliChosen = true; s.wantChilli = false; s.sauces = s.sauces.filter(x => x !== 'chilli'); ctx.sound('click'); }
    if (act === 'lid') {
      s.lid = true; ctx.sound('pop');
      // the steam starts after this step is drawn (so it always plays, even after the hand game)
      setTimeout(() => this.autoSteam(s, ctx), 0);
    }
    if (act === 'open') { s.frame = 6; ctx.redraw(); ctx.sound('pop'); await wait(450); s.frame = null; s.opened = true; }
    if (act === 'take') { s.frame = 8; ctx.redraw(); ctx.sound('pop'); await wait(450); s.frame = null; s.taken = true; }
    if (act === 'toPack') {
      // steamed: the siu mai wait on the Packaging screen
      ctx.toReady({ kind: 'siumai', pcs: s.pcs, sauces: [...s.sauces].sort() });
      Object.assign(s, this.fresh());
      ctx.sound('click');
      ctx.open('bag');
    }
  }
};
