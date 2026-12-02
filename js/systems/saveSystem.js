const KEY = 'shadow_save_v1';
const blank = () => ({ current: 1, unlocked: 1, completed: [], items: {}, ending: null, endings: [], deaths: 0, played: false });
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d === 'object') return { ...blank(), ...d }; } catch (e) { /* ignore */ }
  return blank();
}
let data = load();
export const getSave = () => data;
export function writeSave() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* ignore */ } }
export function newGame() { data = blank(); data.played = true; writeSave(); return data; }
export function resetAll() { data = blank(); writeSave(); }
export function hasSave() { return data.played && (data.completed.length > 0 || data.current > 1 || Object.keys(data.items).length > 0 || data.unlocked > 1); }
export function setCurrent(n) { data.current = n; data.played = true; writeSave(); }
export function unlockLevel(n) { if (n <= 12 && n > data.unlocked) data.unlocked = n; writeSave(); }
export function completeLevel(n) { if (!data.completed.includes(n)) data.completed.push(n); unlockLevel(n + 1); data.current = Math.min(12, n + 1); writeSave(); }
export function collect(id) { data.items[id] = true; writeSave(); }
export const hasItem = (id) => !!data.items[id];
export function addDeath() { data.deaths++; writeSave(); }
export function setEnding(e) { data.ending = e; if (!data.endings.includes(e)) data.endings.push(e); writeSave(); }
