// Save and load progress with localStorage.
// If localStorage is not available (private mode), the game still works, it just does not save.
const KEY = 'moncherie-snacks-shop-v1';

export function freshState() {
  return { coins: 0, served: 0, earned: 0, unlocked: [], decor: [], people: [], seated: [], made: {}, sound: true };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...freshState(), ...JSON.parse(raw) };
  } catch (e) { /* no saved game, start fresh */ }
  return freshState();
}

export function saveState(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
}

export function clearState() {
  try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
}
