// Minimal monochrome HUD (DOM overlay).
const $ = (id) => document.getElementById(id);
let cache = {}, subT = 0, toastT = 0;
function setText(id, v) { if (cache[id] === v) return; cache[id] = v; const e = $(id); if (e) e.textContent = v; }
export const hud = {
  title(chapter, title) { setText('hudChapter', chapter); setText('hudTitle', title); },
  objective(t) { setText('hudObj', t ? 'OBJECTIVE — ' + t : ''); },
  collect(t) { setText('hudCol', t); },
  prompt(t) { const e = $('prompt'); if (!e) return; setText('prompt', t || ''); e.classList.toggle('show', !!t); },
  say(text, ms = 4000) { const e = $('subtitle'); if (!e) return; e.textContent = text; e.classList.add('show'); clearTimeout(subT); subT = setTimeout(() => e.classList.remove('show'), ms); },
  toast(text, ms = 2600) { const e = $('toast'); if (!e) return; e.textContent = text; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), ms); },
  reset() { cache = {}; }
};
