// Curry Fish Balls counter (咖哩魚蛋檔).
// Put fish balls into the pot → add curry sauce → simmer until hot → take them to packing.
// Extra chilli is chosen here (a bubble on the picture). Packing (bowl or stick) happens on the Packaging screen.
import { pic } from '../catalog.js';
import { wait } from '../helpers.js';
import { bench } from './closeup.js';

const STEPS = [['放入魚蛋', 'Put fish balls into the pot'], ['加入咖喱汁', 'Add curry sauce'], ['煮至入味', 'Simmer until hot'], ['加辣油？', 'Add chilli oil?']];
const SIMMER = 3; // taps on "Simmer" until the fish balls are golden

// Cherry's fish ball animation, 9 pictures:
// 0 boiling water, 1 fish balls going in, 2 fish balls in the water, 3 boiling, 4 curry sauce poured in,
// 5 fish balls in the curry, 6 stirring with the ladle, 7 scooping them out.
// (Picture 8, the paper bowl, is not used: the player packs the bowl on the Packaging screen.)
const ALT = ['A steel pot of boiling water on a gas flame', 'Fish balls going into the pot', 'Fish balls in the boiling water',
  'Fish balls boiling', 'Pouring curry sauce into the pot', 'Fish balls in the curry sauce', 'Stirring the curry with a ladle',
  'Scooping the fish balls out', 'A paper bowl of curry fish balls'];
const F = n => `fb-r${n}.webp`;

// Which picture to show now.
function frameOf(s) {
  if (s.frame != null) return s.frame;   // a picture of a short animation
  if (!s.balls) return 0;
  if (!s.curry) return 3;
  return 5;   // fish balls in the curry, no ladle: the player stirs with the painted ladle
}

function stepOf(s) {
  if (!s.balls) return 0;
  if (!s.curry) return 1;
  if (s.simmer < SIMMER) return 2;
  return 3;
}

export default {
  id: 'fishball', en: 'Fish balls', zh: '咖喱魚蛋',
  fullView: true,

  fresh() {
    return { pcs: 5, spicy: null, wantChilli: false, frame: null, balls: false, adding: false, curry: false, simmer: 0, simmering: false };
  },

  render(s, ctx) {
    const step = stepOf(s);
    const f = frameOf(s);
    // stir step: Cherry's stirring pictures (the ladle is in the picture and turns with the finger)
    const stirring = s.curry && s.simmer < SIMMER && s.frame == null;
    const want = ctx.currentOrder() && ctx.currentOrder().items.find(it => it.kind === 'fishball');
    const picture = `<div class="tv-stage fb-stage${s.simmering ? ' simmering' : ''}">
      ${step === 3 && s.spicy ? `<img class="tv-art fb-new" src="${pic('fb-chilli-scene.webp')}" alt="Chilli oil spooned onto the curry fish balls">`
        : `<img class="tv-art fb-new" src="${pic(stirring ? 'fb-stir0.webp' : F(f))}" alt="${stirring ? 'Stirring the curry fish balls with a ladle' : ALT[f]}">`}
    </div>`;
    const next = [
      { act: 'balls', zh: '放入魚蛋', en: 'Put in the fish balls', img: 'fish-one.webp', game: { type: 'drag', at: [45, 55], frames: [F(0), F(1), F(2)] } },
      { act: 'curry', zh: '加咖喱汁', en: 'Add curry sauce', img: 'fish-g2.jpg', game: { type: 'pour', tool: 'ladle', at: [45, 55], tip: ['拎起勺，向左傾倒咖喱', 'Pick up the ladle and tilt it to pour'], frames: [F(3), F(5)] } },
      { act: 'simmer', zh: `煮 (${s.simmer}/${SIMMER})`, en: `Simmer (${s.simmer}/${SIMMER})`, img: 'fish-g3.jpg', game: { type: 'stir', at: [62, 48], loop: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => `fb-stir${n}.webp`) } },
      // chilli oil: after "yes", tilt the spoon to drizzle it on. After "no", go to packing.
      s.wantChilli && s.spicy === null
        ? { act: 'chilli:pour', zh: '加辣油', en: 'Add chilli oil', img: 'chilli-spoon.jpg',
          game: { type: 'pour', tool: 'chilli', at: [45, 60], tip: ['拎起匙羹，傾斜淋辣油', 'Tilt the spoon to drizzle the chilli oil'], frames: [F(5)] } }
        : { act: 'toPack', zh: '拎去包裝', en: 'Take to packing', img: 'bowl-fishball.webp', on: s.spicy !== null }
    ][step];
    const hint = ['將魚蛋放落煲。Put the fish balls into the pot.', '淋上咖喱汁。Pour in the curry sauce.',
      `再撳 ${SIMMER - s.simmer} 次，魚蛋就金黃入味。${SIMMER - s.simmer} more and they turn golden.`,
      '客人要辣就加辣油，唔要就唔加，再拎去包裝。Add chilli oil if the customer wants it spicy, then take them to packing.'][step];
    return bench({
      sign: 'sign-fish.jpg', signAlt: '咖哩魚蛋檔 Curry Fish Balls', signText: ['咖哩魚蛋檔', 'Curry Fish Balls'], ready: step === 3 ? ['咖喱魚蛋 煮好啦！', 'Curry fish balls are ready!'] : null,
      // extra chilli: a bubble on the picture, before packing
      // add chilli oil or not: two big buttons on the picture (one must be picked before packing)
      picks: step === 3 && !(s.wantChilli && s.spicy === null) ? [{ act: 'chilli:yes', img: 'chilli-spoon.jpg', zh: '加辣油', en: 'Add chilli oil', active: s.spicy === true },
        { act: 'chilli:no', zh: '唔加辣油', en: 'No chilli oil', active: s.spicy === false }] : null, picksWide: true, steps: STEPS, step, picture, hint,
      want: want ? `${want.spicy ? '辣' : '唔辣'}${want.serve ? `，${want.serve === 'cup' ? '紙碗' : '串'}` : ''} · ${want.spicy ? 'spicy' : 'not spicy'}${want.serve ? `, ${want.serve === 'cup' ? 'paper bowl' : 'on a stick'}` : ''}` : '',
      next, busy: s.simmering || s.adding || s.frame != null
    });
  },

  async act(s, act, ctx) {
    if (act === 'back') { ctx.back(); return; }
    if (act === 'reset') { Object.assign(s, this.fresh()); return; }
    if (act === 'balls') {
      // play: the fish balls go into the boiling water
      s.adding = true; ctx.sound('pop');
      for (const fr of [1, 2]) { s.frame = fr; ctx.redraw(); await wait(500); }
      s.frame = null; s.adding = false; s.balls = true;
    }
    if (act === 'curry') {
      // play: the curry sauce is poured in
      ctx.sound('pour');
      for (const fr of [4, 5]) { s.frame = fr; ctx.redraw(); await wait(500); }
      s.frame = null; s.curry = true;
    }
    if (act === 'simmer') {
      s.simmering = true; ctx.redraw(); ctx.sound('sizzle');
      await wait(600);
      s.frame = null; s.simmering = false; s.simmer += 1;
    }
    if (act === 'chilli:yes') { s.wantChilli = true; s.spicy = null; ctx.sound('click'); return; }   // next: pour it on
    if (act === 'chilli:pour') { s.spicy = true; ctx.sound('pour'); return; }
    if (act === 'chilli:no') { s.spicy = false; s.wantChilli = false; ctx.sound('click'); return; }
    if (act === 'toPack') {
      // cooked: the fish balls wait on the Packaging screen (the bowl is chosen there)
      ctx.toReady({ kind: 'fishball', pcs: s.pcs, spicy: !!s.spicy });
      Object.assign(s, this.fresh());
      ctx.sound('click');
      ctx.open('bag');
    }
  }
};
