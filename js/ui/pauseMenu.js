import { buildSettings } from './menu.js';
const $ = (id) => document.getElementById(id);
export function initPause(game) {
  const root = $('pause'), main = $('pauseMain'), set = $('pauseSettings');
  const show = () => { root.classList.remove('hidden'); main.classList.remove('hidden'); set.classList.add('hidden'); };
  const hide = () => root.classList.add('hidden');
  game.onPause = (p) => (p ? show() : hide());
  $('btnResume').onclick = () => game.setPaused(false);
  $('btnRestart').onclick = () => { game.setPaused(false); game.restartLevel(); };
  $('btnSettings').onclick = () => { main.classList.add('hidden'); set.classList.remove('hidden'); buildSettings($('pauseSettingsBody'), game.input); };
  $('btnSettingsBack').onclick = () => { set.classList.add('hidden'); main.classList.remove('hidden'); };
  $('btnMenu').onclick = () => { location.href = 'index.html'; };
}
