// The shared game object. Every module reads and changes this one object.
export const game = {
  data: null,      // products, orders and shop layout from the JSON files
  state: null,     // saved progress (coins, unlocks, decorations, stats)
  order: null,     // the active order, or null
  counter: [],     // dishes waiting on the serving counter
  ready: [],       // cooked food waiting on the Packaging screen
  current: null,   // id of the open station
  st: {},          // working state for each station
  busy: false,     // true while an animation is playing
};

// A tiny event helper, so modules can ask for a redraw without importing each other.
const hooks = {};
export function on(name, fn) { (hooks[name] ||= []).push(fn); }
export function emit(name, ...args) { (hooks[name] || []).forEach(fn => fn(...args)); }
