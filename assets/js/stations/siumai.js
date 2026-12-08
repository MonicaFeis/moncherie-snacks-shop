// Fish Siu Mai counter (魚肉燒賣檔).
// Take the siu mai → place them in the bamboo steamer → steam until hot →
// soy sauce goes on by default, chilli oil is extra (like the rice roll sauces) → packing.
import { pic } from '../catalog.js';
import { wait } from '../helpers.js';
import { bench, choice } from './closeup.js';

const STEPS = [['取出燒賣', 'Take the fish siu mai'], ['放入蒸籠', 'Place them in the steamer'], ['蒸熟', 'Steam until hot'], ['加醬', 'Add sauce']];
const STEAM = 3; // taps on "Steam" until hot

// Sauces on top of the siu mai, like the rice rolls.
// Soy sauce is on by default (tap to take it off). Chilli oil is extra.
const SAUCES = [['soy', '豉油', 'Soy sauce', 'rr-soy.jpg'], ['chilli', '辣椒油', 'Chilli oil', 'sm-chilli.jpg']];

// Where the 7 siu mai sit inside the steamer picture (in %), so the flying ones land in the right place.
const SPOTS = [[34, 35], [51, 31], [67, 33], [31, 52], [51, 47], [66, 52], [44, 63]];

// The plate of siu mai, drawn with the sauce on top: both sauces, soy sauce, chilli oil, or plain.
function plateImg(sauces) {
  if (sauces.includes('soy') && sauces.includes('chilli')) return 'sm-plate-both.webp';
  if (sauces.includes('soy')) return 'sm-plate-soy.webp';
  if (sauces.includes('chilli')) return 'sm-plate-chilli.webp';
  return 'sm-f6.webp';
}

// The steaming pictures (from the siu mai animation):
// 0 empty steamer, 1-2 siu mai placed, 3 lid going on, 4 lid closed, 5 steaming, 6 finished plate.
const FRAME_ALT = ['An empty bamboo steamer on the stove', 'Siu mai placed in the steamer', 'Siu mai placed in the steamer',
  'Putting the lid on the steamer', 'The steamer with its lid on', 'The steamer full of steam', 'A plate of hot fish siu mai'];

function frameOf(s) {
  if (s.frame != null) return s.frame; // a frame of a short animation
  if (!s.placed) return 0;
  return [2, 4, 5, 6][Math.min(s.steam, 3)];
}

function stepOf(s) {
  if (!s.taken) return 0;
  if (!s.placed) return 1;
  if (s.steam < STEAM) return 2;
  return 3;
}

export default {
  id: 'siumai', en: 'Siu mai', zh: '燒賣',
  fullView: true,

  fresh() {
    return { pcs: 5, frame: null, taken: false, placed: false, placing: false, steam: 0, steaming: false, sauces: ['soy'] };
  },

  render(s, ctx) {
    const step = stepOf(s);
    const f = frameOf(s);
    const want = ctx.currentOrder() && ctx.currentOrder().items.find(it => it.kind === 'siumai');
    const picture = `<div class="tv-stage sm-stage${s.steaming ? ' simmering' : ''}">
      <img class="tv-art sm-frame" src="${pic(f === 6 ? plateImg(s.sauces) : `sm-f${f}.webp`)}" alt="${FRAME_ALT[f]}">
      ${s.taken && !s.placed && !s.placing ? `<img class="sm-one" src="${pic('sm-one.webp')}" alt="A fish siu mai, ready to go in the steamer">` : ''}
      ${s.placing ? SPOTS.map(([x, y], i) => `<img class="sm-fly" src="${pic('sm-one.webp')}" alt="" style="--x:${x}%;--y:${y}%;--d:${i * 0.12}s">`).join('') : ''}
      ${step === 3 ? '<span class="tv-ready">✓ 熱辣辣 Hot</span>' : ''}
    </div>`;
    const next = [
      { act: 'take', zh: '取出燒賣', en: 'Take the siu mai', img: 'sm-one.webp' },
      { act: 'place', zh: '放入蒸籠', en: 'Place in the steamer', img: 'sm-g2.jpg' },
      { act: 'steam', zh: `蒸 (${s.steam}/${STEAM})`, en: `Steam (${s.steam}/${STEAM})`, img: 'sm-g3.jpg' },
      { act: 'toPack', zh: '拎去包裝', en: 'Take to packing', img: 'bowl-siumai.webp' }
    ][step];
    const hint = ['由雪櫃拎出魚肉燒賣。Take the siu mai out.', '放入竹蒸籠。Put them in the bamboo steamer.',
      ['冚蓋。Put the lid on.', '蒸緊，見到煙喇。Steaming now.', '最後一下！One last time!'][Math.min(s.steam, 2)],
      '豉油已經加咗，想要辣椒油就撳。Soy sauce is on. Tap chilli oil if wanted.'][step];
    return bench({
      sign: 'sign-siumai.jpg', signAlt: '魚肉燒賣檔 Fish Siu Mai', signText: ['魚肉燒賣檔', 'Fish Siu Mai'], steps: STEPS, step, picture, hint,
      want: want ? [want.serve ? `${want.serve === 'cup' ? '紙碗' : '串'} · ${want.serve === 'cup' ? 'paper bowl' : 'on a stick'}` : '',
        want.sauces ? (want.sauces.length ? want.sauces.map(id => SAUCES.find(x => x[0] === id)[1]).join('、') + ' · ' + want.sauces.map(id => SAUCES.find(x => x[0] === id)[2].toLowerCase()).join(' + ') : '唔要醬 · no sauce') : ''].filter(Boolean).join(' · ') : '',
      controls: step === 3 ? `<div class="wb-group"><p class="wb-label">醬汁 · Sauce (soy sauce is on, chilli oil is extra)</p><div class="ch-row">${SAUCES.map(([id, zh, en, img]) =>
        choice({ act: `sauce:${id}`, img, zh, en, active: s.sauces.includes(id) })).join('')}</div></div>` : '',
      next, busy: s.steaming || s.placing || s.frame != null
    });
  },

  async act(s, act, ctx) {
    if (act === 'back') { ctx.back(); return; }
    if (act === 'reset') { Object.assign(s, this.fresh()); return; }
    if (act === 'take') { s.taken = true; ctx.sound('pop'); }
    if (act === 'place') {
      // play: the siu mai fly one by one into the empty steamer, then they sit in it
      s.placing = true; s.frame = 0; ctx.redraw(); ctx.sound('pop');
      await wait(1500);
      s.placing = false; s.frame = null; s.placed = true;
    }
    if (act.startsWith('sauce:')) {
      const id = act.slice(6);
      s.sauces = s.sauces.includes(id) ? s.sauces.filter(x => x !== id) : [...s.sauces, id];
      ctx.sound('pop');
    }
    if (act === 'steam') {
      // 1st tap: the lid goes on. 2nd: steam rises. 3rd: done, onto the plate.
      s.steaming = true; ctx.sound('sizzle');
      const play = [[3, 4], [5], [5, 6]][Math.min(s.steam, 2)];
      for (const fr of play) { s.frame = fr; ctx.redraw(); await wait(600); }
      s.frame = null; s.steaming = false; s.steam += 1;
    }
    if (act === 'toPack') {
      // steamed: the siu mai wait on the Packaging screen
      ctx.toReady({ kind: 'siumai', pcs: s.pcs, sauces: [...s.sauces].sort() });
      Object.assign(s, this.fresh());
      ctx.sound('click');
      ctx.open('bag');
    }
  }
};
