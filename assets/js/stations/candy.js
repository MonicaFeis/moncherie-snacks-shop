// Candy Counter (糖果雜貨檔): tap a jar for one scoop, then take the tray to packing.
import { shelfStation } from './shelf.js';

export default shelfStation({
  id: 'candy', zh: '糖果', en: 'Candy', type: 'candy',
  ids: ['wafer', 'iced', 'eggroll', 'fish', 'flower', 'rabbit', 'honey', 'ring'],
  // where each jar sits on the counter picture (pixels of candy-stage, 1132 × 694)
  stage: [1132, 694],
  spots: {
    wafer: [75, 62, 235, 275], iced: [320, 62, 235, 275], eggroll: [565, 62, 235, 275], fish: [815, 62, 235, 275],
    flower: [75, 332, 235, 295], rabbit: [320, 332, 235, 295], honey: [565, 332, 235, 295], ring: [815, 332, 235, 295]
  },
  art: 'candy-stage.webp', artAlt: 'Glass candy jars with red lids on a wooden shelf',
  sign: 'sign-candy.jpg', signAlt: '糖果雜貨檔 Candy Counter', signText: ['糖果雜貨檔', 'Candy Counter'], chip: 'chip-',
  steps: [['揀糖果', 'Scoop the sweets'], ['拎去包裝', 'Take them to packing']],
  wanted: 'wantedCandies'
});
