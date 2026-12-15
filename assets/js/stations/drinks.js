// Bottled Drinks Counter (樽裝飲品檔): tap a bottle to take it out, then take the tray to packing.
import { shelfStation } from './shelf.js';

export default shelfStation({
  id: 'drinks', zh: '飲品', en: 'Drinks', type: 'drink',
  ids: ['vitasoy', 'kowloon', 'schweppes', 'sprite', 'cola', 'fanta', 'chrysanthemum'],
  // where each bottle stands in the fridge picture (pixels of drink-stage, 1120 × 532)
  stage: [1120, 532],
  spots: {
    vitasoy: [43, 8, 125, 465], kowloon: [178, 8, 135, 465], schweppes: [318, 8, 135, 465], sprite: [463, 8, 130, 465],
    cola: [603, 8, 135, 465], fanta: [743, 8, 135, 465], chrysanthemum: [888, 8, 135, 465]
  },
  art: 'drink-stage.webp', artAlt: 'A cold drinks fridge with seven glass bottles on ice',
  sign: 'sign-drinks.jpg', signAlt: '樽裝飲品檔 Bottled Drinks Counter', signText: ['樽裝飲品檔', 'Bottled Drinks'], chip: 'dchip-',
  steps: [['揀飲品', 'Take the drinks'], ['睇清楚訂單盤', 'Check the tray']],
  wanted: 'wantedDrinks',
  // a name tag under each bottle, with a short English name that fits under it
  tags: { vitasoy: 'Vitasoy', kowloon: 'Kowloon Milk', schweppes: 'Schweppes', sprite: 'Sprite', cola: 'Coca-Cola', fanta: 'Fanta', chrysanthemum: 'Flower Tea' }
});
