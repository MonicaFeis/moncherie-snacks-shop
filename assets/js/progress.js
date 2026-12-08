// Shop day, clock, daily goal and achievements.
// There is no timer: the clock only moves when you serve a customer.
import { game } from './game.js';

export const OPEN_MIN = 7 * 60;      // the shop opens at 07:00
export const CLOSE_MIN = 19 * 60;    // and closes at 19:00
export const STEP_MIN = 30;          // each customer takes half an hour of shop time (24 customers a day)

// Make sure older saves have the new fields.
export function upgradeState(s) {
  s.day ||= 1;
  s.clock ??= OPEN_MIN;
  s.today ||= { served: 0, coins: 0, made: {}, goalDone: false, badges: [] };
  s.badges ||= [];
  s.people ||= [];   // regulars the player has unlocked
  s.seated ||= [];   // who sits on the stools now (3 at most)
  return s;
}

export function clockText(min = game.state.clock) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Daily goal: serve a few more customers each day, up to 8.
export function goalTarget() {
  return Math.min(8, 3 + game.state.day);
}

export const BADGES = [
  { id: 'first', zh: '開張大吉', en: 'First customer', desc: 'Serve your first order', reward: 5, test: s => s.served >= 1 },
  { id: 'tea5', zh: '奶茶師傅', en: 'Milk tea master', desc: 'Make 5 Hong Kong milk teas', reward: 10, test: s => (s.made.milktea || 0) >= 5 },
  { id: 'fish5', zh: '魚蛋達人', en: 'Fish ball expert', desc: 'Serve curry fish balls 5 times', reward: 10, test: s => (s.made.fishball || 0) >= 5 },
  { id: 'roll5', zh: '腸粉王', en: 'Rice roll king', desc: 'Serve rice rolls 5 times', reward: 10, test: s => (s.made.riceroll || 0) >= 5 },
  { id: 'sweet5', zh: '糖果舖主', en: 'Sweet shop keeper', desc: 'Pack 5 bags of sweets or drinks', reward: 10, test: s => (s.made.bag || 0) >= 5 },
  { id: 'regular', zh: '街坊熟客', en: 'Neighbourhood favourite', desc: 'Serve 15 orders', reward: 20, test: s => s.served >= 15 },
  { id: 'unlock3', zh: '貨如輪轉', en: 'Well stocked', desc: 'Unlock 3 new products', reward: 15, test: s => s.unlocked.length >= 3 },
  { id: 'decor2', zh: '靚靚舖頭', en: 'Pretty shop', desc: 'Buy 2 decorations', reward: 10, test: s => s.decor.length >= 2 },
  { id: 'mix', zh: '三拼高手', en: 'Mixed bowl master', desc: 'Pack siu mai, fish balls and rice rolls in one bowl', reward: 15, test: s => (s.mixBowls || 0) >= 1 },
  { id: 'day3', zh: '老字號', en: 'Old trusted shop', desc: 'Open the shop for 3 days', reward: 20, test: s => s.day >= 3 }
];

// Check for new achievements; returns the ones just earned (and pays their reward).
export function checkBadges() {
  const s = game.state;
  const earned = BADGES.filter(b => !s.badges.includes(b.id) && b.test(s));
  earned.forEach(b => {
    s.badges.push(b.id);
    s.today.badges.push(b.id);
    s.coins += b.reward;
    s.earned += b.reward;
  });
  return earned;
}

// After an order is served: move the clock, count it for today, check the goal.
// Returns { goalBonus, closing }.
export function afterServe(price, order) {
  const s = game.state;
  s.clock = Math.min(CLOSE_MIN, s.clock + STEP_MIN);
  s.today.served += 1;
  s.today.coins += price;
  order.items.forEach(it => {
    const key = it.kind === 'tea' ? it.recipe : it.kind;
    s.today.made[key] = (s.today.made[key] || 0) + 1;
  });
  let goalBonus = 0;
  if (!s.today.goalDone && s.today.served >= goalTarget()) {
    s.today.goalDone = true;
    goalBonus = 10 + s.day * 2;
    s.coins += goalBonus;
    s.earned += goalBonus;
    s.today.coins += goalBonus;
  }
  return { goalBonus, closing: s.clock >= CLOSE_MIN };
}

// Start the next day.
export function nextDay() {
  const s = game.state;
  s.day += 1;
  s.clock = OPEN_MIN;
  s.today = { served: 0, coins: 0, made: {}, goalDone: false, badges: [] };
}
