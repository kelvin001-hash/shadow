// Main menu, settings panel (with key remapping), discoveries journal and level select.
import { settings, saveSettings, resetControls, ACTION_LABELS, keyName } from '../systems/settings.js';
import { getSave, newGame, hasSave, setCurrent } from '../systems/saveSystem.js';
import { CATALOG, TOTAL, counts, TYPES } from '../systems/collectibles.js';
import { audio } from '../systems/audioManager.js';

const $ = (id) => document.getElementById(id);

export function buildSettings(root, input) {
  root.innerHTML = '';
  const slider = (label, key, min, max, step, fmt) => {
    const row = document.createElement('label'); row.className = 'row';
    const v = document.createElement('span'); v.className = 'val'; v.textContent = fmt(settings[key]);
    const inp = document.createElement('input'); inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = settings[key];
    inp.oninput = () => { settings[key] = parseFloat(inp.value); v.textContent = fmt(settings[key]); saveSettings(); audio.applyVolumes(); };
    row.append(Object.assign(document.createElement('span'), { textContent: label }), inp, v); root.append(row);
  };
  const pct = (v) => Math.round(v * 100) + '%';
  slider('Master volume', 'master', 0, 1, 0.01, pct); slider('Music volume', 'music', 0, 1, 0.01, pct); slider('Sound effects', 'sfx', 0, 1, 0.01, pct);
  slider('Screen shake', 'shake', 0, 1, 0.05, pct); slider('Film grain', 'grain', 0, 1, 0.05, pct);
  const q = document.createElement('label'); q.className = 'row'; q.innerHTML = '<span>Graphics quality</span>';
  const sel = document.createElement('select'); ['high', 'medium', 'low'].forEach((o) => { const op = document.createElement('option'); op.value = o; op.textContent = o.toUpperCase(); if (settings.quality === o) op.selected = true; sel.append(op); });
  sel.onchange = () => { settings.quality = sel.value; saveSettings(); }; q.append(sel, document.createElement('span')); root.append(q);
  const fs = document.createElement('div'); fs.className = 'row'; const fb = Object.assign(document.createElement('button'), { className: 'btn small', textContent: 'TOGGLE FULLSCREEN' });
  fb.onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); };
  fs.append(Object.assign(document.createElement('span'), { textContent: 'Fullscreen' }), fb, document.createElement('span')); root.append(fs);
  const h = document.createElement('div'); h.className = 'sub'; h.textContent = 'CONTROLS — click a key to remap'; root.append(h);
  const grid = document.createElement('div'); grid.className = 'keys';
  Object.keys(ACTION_LABELS).forEach((a) => {
    const b = document.createElement('button'); b.className = 'btn small key';
    const paint = () => { b.innerHTML = `<span>${ACTION_LABELS[a]}</span><b>${(settings.controls[a] || []).map(keyName).join(' / ')}</b>`; };
    paint();
    b.onclick = () => {
      b.innerHTML = `<span>${ACTION_LABELS[a]}</span><b>press a key…</b>`;
      const cap = (e) => { settings.controls[a] = [e.code]; saveSettings(); paint(); if (input) input.capture = null; removeEventListener('keydown', cap, true); };
      if (input) input.capture = (e) => { cap(e); }; else addEventListener('keydown', cap, { once: true, capture: true });
    };
    grid.append(b);
  });
  root.append(grid);
  const rb = Object.assign(document.createElement('button'), { className: 'btn small', textContent: 'RESET CONTROLS' }); rb.onclick = () => { resetControls(); buildSettings(root, input); }; root.append(rb);
}

export function buildJournal(root) {
  const save = getSave(), c = counts(); root.innerHTML = '';
  const head = document.createElement('div'); head.className = 'sub'; head.textContent = `DISCOVERED ${c.total} / ${TOTAL}   ·   Fragments ${c.fragment}   Notes ${c.note}   Symbols ${c.symbol}   Objects ${c.object}`; root.append(head);
  const names = { fragment: 'WHITE FRAGMENTS', note: 'MEMORY NOTES', symbol: 'HIDDEN SYMBOLS', object: 'MEMORY OBJECTS' };
  TYPES.forEach((t) => {
    const sec = document.createElement('div'); sec.className = 'jsec'; sec.innerHTML = `<h3>${names[t]}</h3>`;
    Object.entries(CATALOG).filter(([, e]) => e.type === t).forEach(([id, e]) => {
      const got = !!save.items[id], d = document.createElement('div'); d.className = 'jent' + (got ? '' : ' locked');
      d.innerHTML = got ? `<b>L${e.level} · ${e.title}</b><p>${e.text}</p>` : `<b>L${e.level} · ???</b><p>Not yet found.</p>`; sec.append(d);
    });
    root.append(sec);
  });
  if (save.endings.length) { const e = document.createElement('div'); e.className = 'sub'; e.textContent = 'ENDINGS SEEN: ' + save.endings.join(', '); root.append(e); }
}

function open(id) { document.querySelectorAll('.panel').forEach((p) => p.classList.add('hidden')); $(id).classList.remove('hidden'); $('menuMain').classList.add('hidden'); }
function back() { document.querySelectorAll('.panel').forEach((p) => p.classList.add('hidden')); $('menuMain').classList.remove('hidden'); }

export function initMainMenu() {
  const unlock = () => audio.init(); addEventListener('pointerdown', unlock, { once: true }); addEventListener('keydown', unlock, { once: true });
  const cont = $('btnContinue'); if (!hasSave()) { cont.disabled = true; cont.classList.add('locked'); }
  $('btnNew').onclick = () => { if (hasSave() && !confirm('Start a new game? Your saved progress will be erased.')) return; newGame(); setCurrent(1); location.href = 'game.html?level=1&new=1'; };
  cont.onclick = () => { location.href = 'game.html?level=' + getSave().current; };
  $('btnLevels').onclick = () => { location.href = 'levels.html'; };
  $('btnSettings').onclick = () => { open('panelSettings'); buildSettings($('settingsBody')); };
  $('btnJournal').onclick = () => { open('panelJournal'); buildJournal($('journalBody')); };
  $('btnCredits').onclick = () => { location.href = 'credits.html'; };
  document.querySelectorAll('.backBtn').forEach((b) => (b.onclick = back));
}

const CHAPTERS = [['CHAPTER I — THE AWAKENING', [1, 2, 3]], ['CHAPTER II — THE ABANDONED WORLD', [4, 5, 6]], ['CHAPTER III — THE HUNT', [7, 8, 9]], ['CHAPTER IV — THE OTHER SIDE', [10, 11, 12]]];
export const LEVEL_TITLES = ['The Empty Room', 'The Long Hallway', 'Something Moves', 'The Old House', 'The Playground', 'The Underground', 'The Abandoned Hospital', 'The Mirror Room', 'No Escape', 'The Forgotten School', 'The Black World', 'The Other Side'];
export function initLevelSelect() {
  addEventListener('pointerdown', () => audio.init(), { once: true });
  const save = getSave(), root = $('levelGrid'); root.innerHTML = '';
  CHAPTERS.forEach(([name, lv]) => {
    const h = document.createElement('h3'); h.textContent = name; root.append(h);
    const row = document.createElement('div'); row.className = 'lrow';
    lv.forEach((n) => {
      const open = n <= save.unlocked, done = save.completed.includes(n);
      const b = document.createElement('button'); b.className = 'lvl' + (open ? '' : ' locked') + (done ? ' done' : ''); b.disabled = !open;
      b.innerHTML = `<i>${String(n).padStart(2, '0')}</i><span>${LEVEL_TITLES[n - 1]}</span><em>${done ? 'COMPLETED' : open ? 'UNLOCKED' : 'LOCKED'}</em>`;
      b.onclick = () => { setCurrent(n); location.href = 'game.html?level=' + n; }; row.append(b);
    });
    root.append(row);
  });
}
