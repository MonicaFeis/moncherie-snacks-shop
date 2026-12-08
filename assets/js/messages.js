// All the short messages the shop says, in Hong Kong Cantonese and English.
// Keep them short and friendly. Use {n}, {name} etc. for values.
export const MSG = {
  newOrderFirst: ['手上張單未搞掂，慢慢嚟！', 'Finish this order first. No rush!'],
  ringFirst: ['未有客喎，撳鐘叫客先。', 'No customer yet. Ring the bell first.'],
  notYet: ['仲差 {n} 樣，睇睇張單。', '{n} more to go. Check the order ticket.'],
  allReady: ['齊晒！撳出餐枱上菜。', 'All ready! Tap the serving counter.'],
  rightItem: ['啱晒！呢樣係客人要嘅。', 'Spot on! That is on the order.'],
  extraItem: ['客人冇叫呢樣喎，可以撳 × 拎走。', 'The customer did not order this. Tap × to take it off.'],
  counterFull: ['出餐枱放滿喇，上咗菜先。', 'The counter is full. Serve or remove something first.'],
  trayFull: ['訂單盤滿喇，少啲先。', 'The tray is full. Take a bit less.'],
  locked: ['{name} 未解鎖，去「貨品」用 {cost} 個錢解鎖。', '{name} is locked. Unlock it in Products for {cost} coins.'],
  bought: ['新貨到！{name}', 'New in the shop: {name}'],
  decorated: ['舖頭靚咗！{name}', 'Looking good: {name}'],
  newRegular: ['{name}嚟咗做熟客！', '{name} is a regular now!'],
  sitDown: ['{name}坐低咗。', '{name} sits down.'],
  goHome: ['{name}返屋企喇。', '{name} heads home.'],
  stoolsFull: ['三張櫈都坐滿喇，請一位走先。', 'All 3 stools are taken. Ask someone to leave first.'],
  goal: ['今日目標達成！獎你 {n} 個錢', 'Daily goal done! Bonus {n} coins'],
  badge: ['成就解鎖：{name}', 'Achievement: {name}'],
  closing: ['夠鐘收舖喇！', 'Closing time!'],
  packed: ['包好喇，放咗上出餐枱。', 'Packed and on the serving counter.'],
  packMore: ['包好一份！仲有嘢等緊包。', 'One packed! More items are waiting.'],
  onCounter: ['放咗上出餐枱。', 'On the serving counter.'],
  newShop: ['新舖開張，大吉利是！', 'A brand new shop. Good luck!']
};

// Fill in {n}, {name} and so on.
export function say(key, vals = {}) {
  const [zh, en] = MSG[key];
  const fill = t => t.replace(/\{(\w+)\}/g, (m, k) => (vals[k] !== undefined ? vals[k] : m));
  return { zh: fill(zh), en: fill(en) };
}
