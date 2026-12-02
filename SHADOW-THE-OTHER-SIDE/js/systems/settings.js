const KEY = 'shadow_settings_v1';
export const DEFAULT_CONTROLS = {
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], jump: ['Space'], sprint: ['ShiftLeft', 'ShiftRight'],
  crouch: ['KeyS', 'ArrowDown'], interact: ['KeyE'], up: ['KeyW', 'ArrowUp'], pause: ['Escape'], light: ['KeyF']
};
const defaults = { master: 0.8, music: 0.6, sfx: 0.8, shake: 1, grain: 0.6, quality: 'high' };
function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
  return { ...defaults, ...(s || {}), controls: { ...JSON.parse(JSON.stringify(DEFAULT_CONTROLS)), ...((s && s.controls) || {}) } };
}
export const settings = load();
export function saveSettings() { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) { /* storage unavailable */ } }
export function resetControls() { settings.controls = JSON.parse(JSON.stringify(DEFAULT_CONTROLS)); saveSettings(); }
export const ACTION_LABELS = { left: 'Move left', right: 'Move right', jump: 'Jump', sprint: 'Sprint', crouch: 'Crouch', interact: 'Interact', up: 'Climb / Up', pause: 'Pause', light: 'Flashlight' };
export function keyName(code) {
  const m = { Space: 'SPACE', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ShiftLeft: 'L-SHIFT', ShiftRight: 'R-SHIFT', Escape: 'ESC', Enter: 'ENTER' };
  return m[code] || String(code || '').replace(/^Key/, '').replace(/^Digit/, '');
}
