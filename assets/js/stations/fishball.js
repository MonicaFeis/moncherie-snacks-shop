// Curry Fish Balls counter (咖哩魚蛋檔).
// Put fish balls into the pot → add curry sauce → simmer until hot → take them to packing.
// Packing (bowl or stick) and the optional extra chilli happen on the Packaging screen.
import { pic } from '../catalog.js';
import { wait } from '../helpers.js';
import { bench } from './closeup.js';

const STEPS = [['放入魚蛋', 'Put fish balls into the pot'], ['加入咖喱汁', 'Add curry sauce'], ['煮至入味', 'Simmer until hot'], ['拎去包裝', 'Take them to packing']];
const SIMMER = 3; // taps on "Simmer" until the fish balls are golden

// Where the fish balls land in the pot picture (in %). The first ones go in the middle.
const SPOTS = [[43, 48], [52, 41], [54, 53], [37, 38], [35, 56], [27, 44], [44, 66], [58, 66]];

// The fish balls in the pot before the curry goes in. "fly" makes them drop in one by one.
function ballsLayer(n, fly) {
  return SPOTS.slice(0, n).map(([x, y], i) => `<img class="fb-one${fly ? ' fly' : ''}" src="${pic('fish-one.webp')}" alt=""
    style="--x:${x}%;--y:${y}%;--d:${(i * 0.13).toFixed(2)}s">`).join('');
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
    return { pcs: 5, balls: false, adding: false, curry: false, simmer: 0, simmering: false };
  },

  render(s, ctx) {
    const step = stepOf(s);
    // the art shows cooked fish balls; these layers hide them until each step is done
    const cover = !s.balls ? 'empty' : !s.curry ? 'raw' : '';
    const fade = s.curry ? 1 - s.simmer / SIMMER : 0;
    const want = ctx.currentOrder() && ctx.currentOrder().items.find(it => it.kind === 'fishball');
    const picture = `<div class="tv-stage fb-stage${s.simmering ? ' simmering' : ''}">
      <img class="tv-art" src="${pic('fish-stage.webp')}" alt="A steel pot of curry fish balls on a gas flame">
      ${cover ? `<span class="fb-cover ${cover}"></span>` : ''}
      ${s.adding || (s.balls && !s.curry) ? ballsLayer(s.pcs, s.adding) : ''}
      ${s.curry && fade > 0 ? `<span class="fb-pale" style="opacity:${(fade * .75).toFixed(2)}"></span>` : ''}
      ${step === 3 ? '<span class="tv-ready">✓ 入味 Ready</span>' : ''}
    </div>`;
    const next = [
      { act: 'balls', zh: '放入魚蛋', en: 'Put in the fish balls', img: 'fish-one.webp' },
      { act: 'curry', zh: '加咖喱汁', en: 'Add curry sauce', img: 'fish-g2.jpg' },
      { act: 'simmer', zh: `煮 (${s.simmer}/${SIMMER})`, en: `Simmer (${s.simmer}/${SIMMER})`, img: 'fish-g3.jpg' },
      { act: 'toPack', zh: '拎去包裝', en: 'Take to packing', img: 'bowl-fishball.webp' }
    ][step];
    const hint = ['將魚蛋放落煲。Put the fish balls into the pot.', '淋上咖喱汁。Pour in the curry sauce.',
      `再撳 ${SIMMER - s.simmer} 次，魚蛋就金黃入味。${SIMMER - s.simmer} more and they turn golden.`,
      '包裝時可以揀紙碗或者串，再加辣醬。Choose a bowl or a stick, and extra chilli, when you pack.'][step];
    return bench({
      sign: 'sign-fish.jpg', signAlt: '咖哩魚蛋檔 Curry Fish Balls', signText: ['咖哩魚蛋檔', 'Curry Fish Balls'], steps: STEPS, step, picture, hint,
      want: want ? `${want.spicy ? '辣' : '唔辣'}${want.serve ? `，${want.serve === 'cup' ? '紙碗' : '串'}` : ''} · ${want.spicy ? 'spicy' : 'not spicy'}${want.serve ? `, ${want.serve === 'cup' ? 'paper bowl' : 'on a stick'}` : ''}` : '',
      next, busy: s.simmering || s.adding
    });
  },

  async act(s, act, ctx) {
    if (act === 'back') { ctx.back(); return; }
    if (act === 'reset') { Object.assign(s, this.fresh()); return; }
    if (act === 'balls') {
      // the fish balls drop into the empty pot one by one
      s.adding = true; ctx.redraw(); ctx.sound('pop');
      await wait(400 + s.pcs * 130);
      s.adding = false; s.balls = true;
    }
    if (act === 'curry') { s.curry = true; ctx.sound('pour'); }
    if (act === 'simmer') {
      s.simmering = true; ctx.redraw(); ctx.sound('sizzle');
      await wait(700);
      s.simmering = false; s.simmer += 1;
    }
    if (act === 'toPack') {
      // cooked: the fish balls wait on the Packaging screen
      ctx.toReady({ kind: 'fishball', pcs: s.pcs });
      Object.assign(s, this.fresh());
      ctx.sound('click');
      ctx.open('bag');
    }
  }
};
