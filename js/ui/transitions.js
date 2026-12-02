// Screen fades, title cards, the final choice and the three cinematic endings.
const $ = (id) => document.getElementById(id);
export function setFade(a) { const e = $('fade'); if (e) e.style.opacity = String(a); }
export function titleCard(line1, line2, ms = 3200) {
  const e = $('titleCard'); if (!e) return;
  e.innerHTML = `<div class="tc1">${line1}</div><div class="tc2">${line2}</div>`; e.classList.add('show');
  setTimeout(() => e.classList.remove('show'), ms);
}
export function showChoice(options, cb) {
  const root = $('choice'); if (!root) return;
  root.innerHTML = '<div class="choice-q">What do you do?</div>';
  options.forEach((o) => {
    const b = document.createElement('button'); b.className = 'btn' + (o.locked ? ' locked' : ''); b.textContent = o.label; b.disabled = !!o.locked;
    const h = document.createElement('div'); h.className = 'hint'; h.textContent = o.hint || '';
    b.onclick = () => { root.classList.remove('show'); cb(o.id); };
    const w = document.createElement('div'); w.className = 'copt'; w.append(b, h); root.append(w);
  });
  root.classList.add('show');
}

const FIG = (x, y, s = 1, op = 1) => `<g transform="translate(${x},${y}) scale(${s})" opacity="${op}"><circle cx="0" cy="-150" r="14" fill="#ddd"/><rect x="-9" y="-134" width="18" height="70" rx="8" fill="#ddd"/><rect x="-6" y="-66" width="6" height="66" fill="#ddd"/><rect x="2" y="-66" width="6" height="66" fill="#ddd"/><rect x="-24" y="-130" width="8" height="60" rx="4" fill="#ddd"/><rect x="16" y="-130" width="8" height="60" rx="4" fill="#ddd"/></g>`;
const SHD = (x, y, s = 1, op = 1) => `<g transform="translate(${x},${y}) scale(${s})" opacity="${op}"><ellipse cx="0" cy="-205" rx="11" ry="19" fill="#000" stroke="#555"/><rect x="-8" y="-186" width="16" height="100" rx="7" fill="#000" stroke="#555"/><rect x="-6" y="-90" width="6" height="90" fill="#000"/><rect x="2" y="-90" width="6" height="90" fill="#000"/><rect x="-32" y="-180" width="7" height="130" rx="3" fill="#000" stroke="#444"/><rect x="26" y="-180" width="7" height="130" rx="3" fill="#000" stroke="#444"/><rect x="-6" y="-210" width="5" height="2" fill="#fff"/><rect x="3" y="-210" width="5" height="2" fill="#fff"/></g>`;
const SCENES = {
  A: { title: 'ENDING A — ESCAPE', scene: `<rect width="800" height="400" fill="#101010"/><rect x="330" y="80" width="140" height="300" fill="#f2f2f2" opacity=".9"/>${FIG(400, 380, 0.9)}${SHD(110, 380, 1, 0.5)}`,
    lines: ['The door opens onto a morning you do not recognise.', 'You run. You do not look back.', 'Behind you, something stands very still.', 'You are free. You are safe.', 'You will never know what you left in the dark.'] },
  B: { title: 'ENDING B — THE TRUTH', scene: `<rect width="800" height="400" fill="#0b0b0b"/><rect x="0" y="380" width="800" height="20" fill="#222"/>${FIG(360, 380, 1)}${SHD(440, 380, 1, 0.95)}<circle cx="400" cy="200" r="150" fill="#fff" opacity=".05"/>`,
    lines: ['You remember.', 'Hide and seek. The old school. A voice counting to one hundred.', 'You hid. You never came out. And the one who stayed in the dark was you.', 'The Shadow was never chasing. It was waiting to be found.', 'You take its hand. For the first time in years, the dark is quiet.'] },
  C: { title: 'ENDING C — THE OTHER SIDE', scene: `<rect width="800" height="400" fill="#050505"/><rect x="0" y="380" width="800" height="20" fill="#1a1a1a"/>${SHD(400, 380, 1.1, 1)}${FIG(520, 380, 0.9, 0.35)}<circle cx="400" cy="190" r="190" fill="#fff" opacity=".07"/>`,
    lines: ['There is a door. There has always been a door.', 'You step aside. You tell the shadow to go.', 'It walks into the light. It does not look back.', 'You sit down in the dark, where it used to be.', 'Someone, somewhere, begins to count to one hundred.'] }
};
export function playEnding(kind, done) {
  const e = $('ending'); if (!e) { done && done(); return; }
  const sc = SCENES[kind] || SCENES.A; let i = 0;
  e.innerHTML = `<svg viewBox="0 0 800 400" class="escene">${sc.scene}</svg><div class="etitle">${sc.title}</div><div class="eline"></div><div class="eskip">Press ENTER to continue</div>`;
  e.classList.add('show'); const line = e.querySelector('.eline'); let timer = 0;
  const next = () => {
    if (i >= sc.lines.length) { end(); return; }
    line.classList.remove('in'); void line.offsetWidth; line.textContent = sc.lines[i++]; line.classList.add('in'); timer = setTimeout(next, 4800);
  };
  const key = (ev) => { if (ev.code === 'Enter' || ev.code === 'Space') { clearTimeout(timer); next(); } };
  const end = () => { clearTimeout(timer); removeEventListener('keydown', key); e.classList.remove('show'); done && done(); };
  addEventListener('keydown', key); next();
}
