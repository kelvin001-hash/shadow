// Entry point for every page (menu / game / level select / credits).
import { audio } from './systems/audioManager.js';

const page = document.body.dataset.page;
(async () => {
  try {
    if (page === 'menu') { (await import('./ui/menu.js')).initMainMenu(); }
    else if (page === 'levels') { (await import('./ui/menu.js')).initLevelSelect(); }
    else if (page === 'game') {
      const { Game } = await import('./game.js');
      const { initPause } = await import('./ui/pauseMenu.js');
      const q = new URLSearchParams(location.search), n = Math.max(1, Math.min(12, parseInt(q.get('level'), 10) || 1));
      const game = new Game(document.getElementById('c')); window.__game = game; initPause(game);
      const begin = document.getElementById('begin');
      game.hold = true;
      await game.load(n);
      game.start();
      const go = () => { audio.init(); begin.classList.add('hidden'); game.fadeTarget = 0; game.release(); };
      begin.addEventListener('click', go); addEventListener('keydown', function f(e) { if (!begin.classList.contains('hidden') && (e.code === 'Enter' || e.code === 'Space')) { go(); removeEventListener('keydown', f); } });
      document.getElementById('hudMenu').onclick = () => game.setPaused(true);
    }
  } catch (e) {
    console.error(e); const el = document.getElementById('fatal'); if (el) { el.textContent = 'Failed to start: ' + e.message + ' — open the game through a local server (VS Code Live Server), not by double-clicking the file.'; el.classList.remove('hidden'); }
  }
})();
