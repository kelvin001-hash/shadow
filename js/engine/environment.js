// Procedural environment art: parallax layer generation, materials, props and glyphs.
import { rng } from './physics.js';

export const MARG = 1500;
const THEMES = {
  room: { bg: ['#262626', '#0d0d0d'], far: 'panels', mid: 'windows', near: 'beams', fg: 'webs' },
  hall: { bg: ['#222', '#0b0b0b'], far: 'arches', mid: 'doors', near: 'columns', fg: 'cords' },
  house: { bg: ['#242424', '#0e0e0e'], far: 'stripes', mid: 'frames', near: 'posts', fg: 'curtain' },
  playground: { bg: ['#3a3a3a', '#0f0f0f'], far: 'moon', mid: 'trees', near: 'fence', fg: 'grass' },
  underground: { bg: ['#1c1c1c', '#070707'], far: 'brickarch', mid: 'pipes', near: 'columns', fg: 'cords' },
  hospital: { bg: ['#2a2a2a', '#0d0d0d'], far: 'ward', mid: 'fluor', near: 'columns', fg: 'stripes2' },
  mirror: { bg: ['#303030', '#0c0c0c'], far: 'frames', mid: 'mirrorpanels', near: 'columns', fg: 'shards' },
  school: { bg: ['#262626', '#0b0b0b'], far: 'windows', mid: 'lockers', near: 'columns', fg: 'webs' },
  void: { bg: ['#202020', '#000'], far: 'stars', mid: 'rings', near: 'shards', fg: 'streaks' }
};
export const themeOf = (d) => THEMES[d.theme] || THEMES.room;

const M = {
  panels(c, r, x0, x1, gy, col) { for (let x = x0; x < x1; x += 160 + r() * 120) { c.fillStyle = col; c.fillRect(x, gy - 760, 150 + r() * 50, 760); c.fillStyle = 'rgba(255,255,255,0.03)'; c.fillRect(x + 8, gy - 740, 4, 740); } },
  windows(c, r, x0, x1, gy, col) { for (let x = x0; x < x1; x += 380 + r() * 400) { const w = 120 + r() * 60, h = 220; const y = gy - 620; c.fillStyle = '#4a4a4a'; c.fillRect(x, y, w, h); c.fillStyle = '#0a0a0a'; c.fillRect(x + 6, y + 6, w - 12, h - 12); c.fillStyle = '#4a4a4a'; c.fillRect(x + w / 2 - 3, y, 6, h); c.fillRect(x, y + h / 2 - 3, w, 6); const g = c.createLinearGradient(x, y + h, x + 200, gy); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x + 6, y + h - 6); c.lineTo(x + w - 6, y + h - 6); c.lineTo(x + w + 330, gy); c.lineTo(x + 140, gy); c.fill(); } },
  beams(c, r, x0, x1, gy, col) { c.fillStyle = col; for (let x = x0; x < x1; x += 500 + r() * 300) c.fillRect(x, gy - 900, 36, 900); c.fillRect(x0, gy - 780, x1 - x0, 26); },
  webs(c, r, x0, x1, gy, col) { c.strokeStyle = 'rgba(255,255,255,0.05)'; c.lineWidth = 1.2; for (let x = x0; x < x1; x += 600 + r() * 600) { for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(x, gy - 920); c.quadraticCurveTo(x + 40 + k * 22, gy - 880 + k * 12, x + 130 + k * 16, gy - 790 - k * 8); c.stroke(); } } },
  arches(c, r, x0, x1, gy, col) { c.fillStyle = col; for (let x = x0; x < x1; x += 420) { c.beginPath(); c.moveTo(x, gy); c.lineTo(x, gy - 520); c.arc(x + 100, gy - 520, 100, Math.PI, 0); c.lineTo(x + 200, gy); c.lineTo(x + 170, gy); c.lineTo(x + 170, gy - 520); c.arc(x + 100, gy - 520, 70, 0, Math.PI, true); c.lineTo(x + 30, gy); c.fill(); } },
  doors(c, r, x0, x1, gy, col) { for (let x = x0; x < x1; x += 360 + r() * 260) { c.fillStyle = '#101010'; c.fillRect(x, gy - 330, 110, 330); c.strokeStyle = '#555'; c.lineWidth = 5; c.strokeRect(x, gy - 330, 110, 330); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x + 80, gy - 160, 8, 8); } },
  columns(c, r, x0, x1, gy, col) { c.fillStyle = col; for (let x = x0; x < x1; x += 520 + r() * 260) { c.fillRect(x, gy - 1000, 70, 1000); c.fillRect(x - 14, gy - 1000, 98, 22); c.fillRect(x - 14, gy - 40, 98, 40); } },
  cords(c, r, x0, x1, gy, col) { c.strokeStyle = 'rgba(0,0,0,0.9)'; c.lineWidth = 3; for (let x = x0; x < x1; x += 280 + r() * 380) { c.beginPath(); c.moveTo(x, gy - 1000); c.lineTo(x + (r() - 0.5) * 20, gy - 520 - r() * 280); c.stroke(); } },
  stripes(c, r, x0, x1, gy, col) { c.fillStyle = col; for (let x = x0; x < x1; x += 70) c.fillRect(x, gy - 800, 28, 800); },
  frames(c, r, x0, x1, gy, col) { for (let x = x0; x < x1; x += 300 + r() * 300) { const y = gy - 560 - r() * 120, w = 90 + r() * 90, h = 110 + r() * 80; c.strokeStyle = '#555'; c.lineWidth = 6; c.strokeRect(x, y, w, h); c.fillStyle = '#0c0c0c'; c.fillRect(x + 3, y + 3, w - 6, h - 6); c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(x + 8, y + 8, w * 0.4, h * 0.3); } },
  posts(c, r, x0, x1, gy, col) { c.fillStyle = col; for (let x = x0; x < x1; x += 90) { c.fillRect(x, gy - 130, 10, 130); } c.fillRect(x0, gy - 140, x1 - x0, 12); },
  curtain(c, r, x0, x1, gy, col) { c.fillStyle = 'rgba(0,0,0,0.85)'; for (let x = x0; x < x1; x += 900 + r() * 900) { c.beginPath(); c.moveTo(x, gy - 1000); c.lineTo(x + 160, gy - 1000); c.quadraticCurveTo(x + 90, gy - 500, x + 130, gy); c.lineTo(x, gy); c.fill(); } },
  moon(c, r, x0, x1, gy) { const mx = (x0 + x1) / 2 - 600, g = c.createRadialGradient(mx, gy - 760, 20, mx, gy - 760, 260); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.2, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(mx - 300, gy - 1060, 600, 600); c.fillStyle = '#e8e8e8'; c.beginPath(); c.arc(mx, gy - 760, 62, 0, 7); c.fill(); c.fillStyle = '#1b1b1b'; c.beginPath(); c.moveTo(x0, gy); for (let x = x0; x <= x1; x += 60) c.lineTo(x, gy - 120 - Math.sin(x * 0.0021) * 80 - r() * 30); c.lineTo(x1, gy); c.fill(); },
  trees(c, r, x0, x1, gy, col) { c.strokeStyle = col; c.lineCap = 'round'; const br = (x, y, a, l, w, d) => { if (d > 5 || l < 12) return; const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); br(nx, ny, a - 0.4 - r() * 0.3, l * 0.72, w * 0.7, d + 1); br(nx, ny, a + 0.4 + r() * 0.3, l * 0.7, w * 0.7, d + 1); }; for (let x = x0; x < x1; x += 380 + r() * 420) br(x, gy, -Math.PI / 2 + (r() - 0.5) * 0.2, 150 + r() * 90, 16, 0); },
  fence(c, r, x0, x1, gy, col) { c.fillStyle = col; for (let x = x0; x < x1; x += 46) { c.beginPath(); c.moveTo(x, gy); c.lineTo(x, gy - 150 - (r() < 0.12 ? 40 : 0)); c.lineTo(x + 12, gy - 168); c.lineTo(x + 22, gy - 150); c.lineTo(x + 22, gy); c.fill(); } c.fillRect(x0, gy - 110, x1 - x0, 8); },
  grass(c, r, x0, x1, gy, col) { c.strokeStyle = 'rgba(0,0,0,0.9)'; c.lineWidth = 2; for (let x = x0; x < x1; x += 16 + r() * 18) { c.beginPath(); c.moveTo(x, gy + 6); c.quadraticCurveTo(x + 6, gy - 30, x + 14 + r() * 14, gy - 50 - r() * 40); c.stroke(); } },
  brickarch(c, r, x0, x1, gy, col) { c.fillStyle = col; for (let x = x0; x < x1; x += 300) { c.beginPath(); c.moveTo(x, gy); c.lineTo(x, gy - 400); c.arc(x + 150, gy - 400, 150, Math.PI, 0); c.lineTo(x + 300, gy); c.lineTo(x + 270, gy); c.lineTo(x + 270, gy - 400); c.arc(x + 150, gy - 400, 120, 0, Math.PI, true); c.lineTo(x + 30, gy); c.fill(); } },
  pipes(c, r, x0, x1, gy, col) { for (let k = 0; k < 3; k++) { const y = gy - 760 + k * 70; c.fillStyle = col; c.fillRect(x0, y, x1 - x0, 22); c.fillStyle = 'rgba(255,255,255,0.07)'; c.fillRect(x0, y + 3, x1 - x0, 4); for (let x = x0; x < x1; x += 220 + r() * 200) { c.fillStyle = '#444'; c.fillRect(x, y - 6, 16, 34); } } },
  ward(c, r, x0, x1, gy, col) { for (let x = x0; x < x1; x += 440 + r() * 240) { c.fillStyle = '#111'; c.fillRect(x, gy - 360, 130, 360); c.strokeStyle = '#4c4c4c'; c.lineWidth = 6; c.strokeRect(x, gy - 360, 130, 360); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x + 35, gy - 320, 60, 90); } },
  fluor(c, r, x0, x1, gy, col) { for (let x = x0; x < x1; x += 480 + r() * 240) { c.fillStyle = '#555'; c.fillRect(x, gy - 700, 140, 10); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x + 6, gy - 692, 128, 5); c.strokeStyle = '#333'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 20, gy - 1000); c.lineTo(x + 20, gy - 700); c.moveTo(x + 120, gy - 1000); c.lineTo(x + 120, gy - 700); c.stroke(); } },
  stripes2(c, r, x0, x1, gy) { c.fillStyle = 'rgba(0,0,0,0.5)'; for (let x = x0; x < x1; x += 700 + r() * 500) c.fillRect(x, gy - 1000, 22, 1000); },
  mirrorpanels(c, r, x0, x1, gy) { for (let x = x0; x < x1; x += 330 + r() * 120) { const y = gy - 640; c.fillStyle = '#383838'; c.fillRect(x - 8, y - 8, 196, 436); const g = c.createLinearGradient(x, y, x + 180, y + 420); g.addColorStop(0, '#777'); g.addColorStop(0.5, '#222'); g.addColorStop(1, '#666'); c.fillStyle = g; c.fillRect(x, y, 180, 420); c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.moveTo(x + 30, y); c.lineTo(x + 70, y); c.lineTo(x + 10, y + 420); c.lineTo(x - 10, y + 420); c.fill(); } },
  shards(c, r, x0, x1, gy, col) { c.fillStyle = 'rgba(0,0,0,0.75)'; for (let x = x0; x < x1; x += 400 + r() * 500) { c.beginPath(); const y = gy - 200 - r() * 700, s = 30 + r() * 70; c.moveTo(x, y); c.lineTo(x + s, y + s * 1.6); c.lineTo(x - s * 0.4, y + s * 2.2); c.fill(); } },
  lockers(c, r, x0, x1, gy, col) { for (let x = x0; x < x1; x += 56) { c.fillStyle = col; c.fillRect(x, gy - 330, 52, 330); c.strokeStyle = '#444'; c.lineWidth = 2; c.strokeRect(x, gy - 330, 52, 330); c.fillStyle = '#555'; for (let k = 0; k < 4; k++) c.fillRect(x + 14, gy - 300 + k * 6, 24, 2); } },
  stars(c, r, x0, x1, gy) { for (let i = 0; i < (x1 - x0) / 12; i++) { c.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.5})`; const s = r() < 0.05 ? 3 : 1.5; c.fillRect(x0 + r() * (x1 - x0), gy - 1600 + r() * 2400, s, s); } },
  rings(c, r, x0, x1, gy) { c.strokeStyle = 'rgba(255,255,255,0.08)'; for (let x = x0; x < x1; x += 500 + r() * 500) { c.lineWidth = 2 + r() * 8; c.beginPath(); c.ellipse(x, gy - 400 - r() * 700, 80 + r() * 200, 30 + r() * 120, r() * 3, 0, 7); c.stroke(); } },
  streaks(c, r, x0, x1, gy) { c.fillStyle = 'rgba(255,255,255,0.025)'; for (let x = x0; x < x1; x += 120 + r() * 300) c.fillRect(x, gy - 1400, 3 + r() * 6, 2200); }
};

export function buildLayers(def, quality) {
  if (typeof document === 'undefined') return [];
  const th = themeOf(def), out = [], gy = def.groundY || 900;
  const spec = [['far', 0.25, '#2e2e2e'], ['mid', 0.5, '#252525'], ['near', 0.78, '#161616']];
  if (quality === 'low') spec.splice(2, 1);
  spec.push(['fg', 1.18, '#000']);
  spec.forEach(([k, f, col], i) => {
    const wPx = def.width * Math.max(1, f) + MARG * 2, hPx = def.height + 1100, cv = document.createElement('canvas');
    cv.width = Math.ceil(wPx / 2); cv.height = Math.ceil(hPx / 2);
    const c = cv.getContext('2d'); c.scale(0.5, 0.5); c.translate(MARG, 300);
    const fn = M[th[k]]; const r = rng(def.id * 977 + i * 131 + 7);
    if (fn) fn(c, r, -MARG, wPx - MARG, gy, col);
    out.push({ cv, f, fg: k === 'fg' });
  });
  return out;
}

export const MATS = {};
export function initMats() {
  if (typeof document === 'undefined' || MATS.ready) return;
  const mk = (fn, s = 96) => { const c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'); fn(x, s); return x.createPattern(c, 'repeat'); };
  const r = rng(42);
  MATS.concrete = mk((x, s) => { x.fillStyle = '#262626'; x.fillRect(0, 0, s, s); for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.03 + r() * 0.06})`; x.fillRect(r() * s, r() * s, 1 + r() * 3, 1 + r() * 3); } });
  MATS.wood = mk((x, s) => { x.fillStyle = '#2b2927'; x.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 24) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(i, 0, 2, s); } for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,255,255,0.04)'; x.fillRect(r() * s, r() * s, 1, 10 + r() * 20); } });
  MATS.tile = mk((x, s) => { x.fillStyle = '#2d2d2d'; x.fillRect(0, 0, s, s); x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 2; x.strokeRect(1, 1, s / 2 - 1, s / 2 - 1); x.strokeRect(s / 2 + 1, s / 2 + 1, s / 2 - 2, s / 2 - 2); x.strokeRect(s / 2 + 1, 1, s / 2 - 2, s / 2 - 1); x.strokeRect(1, s / 2 + 1, s / 2 - 1, s / 2 - 2); });
  MATS.metal = mk((x, s) => { x.fillStyle = '#1e1f20'; x.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 12) { x.fillStyle = 'rgba(255,255,255,0.05)'; x.fillRect(0, i, s, 2); } x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(6, 6, 4, 4); x.fillRect(s - 10, s - 10, 4, 4); });
  MATS.dirt = mk((x, s) => { x.fillStyle = '#1d1c1b'; x.fillRect(0, 0, s, s); for (let i = 0; i < 220; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.05})`; x.fillRect(r() * s, r() * s, 2, 2); } });
  MATS.brick = mk((x, s) => { x.fillStyle = '#242424'; x.fillRect(0, 0, s, s); x.fillStyle = 'rgba(0,0,0,0.5)'; for (let y = 0; y < s; y += 24) { x.fillRect(0, y, s, 2); for (let k = 0; k < 2; k++) x.fillRect(((y / 24) % 2 ? 24 : 0) + k * 48, y, 2, 24); } });
  MATS.void = '#070707'; MATS.door = '#1f1f1f'; MATS.glass = '#2a2a2a'; MATS.ready = true;
}

export function drawGlyph(c, id, x, y, s, a = 1) {
  c.save(); c.translate(x, y); c.globalAlpha *= a; c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round';
  const k = id ? parseInt(String(id).slice(1, 3), 10) || 0 : 0;
  switch (k) {
    case 3: c.strokeRect(-s * 0.5, -s, s, s * 1.4); c.beginPath(); c.arc(0, -s, s * 0.5, Math.PI, 0); c.stroke(); break;
    case 5: c.beginPath(); c.arc(0, 0, s * 0.8, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, s * 0.4, 0, 7); c.fill(); break;
    case 7: c.beginPath(); c.moveTo(0, s * 0.8); c.lineTo(0, -s * 0.2); c.stroke(); c.beginPath(); c.moveTo(0, -s * 0.2); c.quadraticCurveTo(s * 0.5, -s * 0.8, 0, -s * 1.3); c.quadraticCurveTo(-s * 0.5, -s * 0.8, 0, -s * 0.2); c.fill(); break;
    case 9: c.beginPath(); c.moveTo(-s, s * 0.4); c.lineTo(-s * 0.15, -s * 0.2); c.moveTo(s, s * 0.4); c.lineTo(s * 0.15, -s * 0.2); c.stroke(); break;
    case 10: c.strokeRect(-s * 0.4, -s * 0.2, s * 0.8, s * 0.5); c.beginPath(); c.moveTo(-s * 0.4, -s * 0.2); c.lineTo(-s * 0.4, -s); c.moveTo(-s * 0.3, s * 0.3); c.lineTo(-s * 0.3, s); c.moveTo(s * 0.3, s * 0.3); c.lineTo(s * 0.3, s); c.stroke(); break;
    case 11: c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(-s + i * s * 0.5, -s * 0.8 + i * s * 0.35); c.lineTo(-s + i * s * 0.5 + s * 0.5, -s * 0.8 + i * s * 0.35); c.lineTo(-s + i * s * 0.5 + s * 0.5, -s * 0.8 + (i + 1) * s * 0.35); } c.stroke(); break;
    default: c.beginPath(); c.moveTo(-s, 0); c.lineTo(0, -s); c.lineTo(s, 0); c.lineTo(0, s); c.closePath(); c.stroke(); c.beginPath(); c.arc(0, 0, s * 0.25, 0, 7); c.fill();
  }
  c.restore();
}

// Props: floor props use x=centre,y=floor. Wall props use x,y=top-left unless noted.
export function drawProp(c, p, t) {
  c.save();
  const f = '#1c1c1c', e = '#4a4a4a';
  switch (p.t) {
    case 'bed': c.fillStyle = f; c.fillRect(p.x - 90, p.y - 60, 180, 14); c.fillRect(p.x - 90, p.y - 90, 12, 90); c.fillRect(p.x + 78, p.y - 60, 12, 60); c.fillStyle = '#323232'; c.fillRect(p.x - 78, p.y - 84, 150, 26); c.fillStyle = '#444'; c.fillRect(p.x - 74, p.y - 98, 46, 16); break;
    case 'hbed': c.fillStyle = '#2a2a2a'; c.fillRect(p.x - 90, p.y - 70, 180, 8); c.fillStyle = '#3c3c3c'; c.fillRect(p.x - 84, p.y - 86, 168, 16); c.strokeStyle = e; c.lineWidth = 4; c.strokeRect(p.x - 90, p.y - 100, 180, 48); c.beginPath(); c.moveTo(p.x - 80, p.y - 52); c.lineTo(p.x - 80, p.y); c.moveTo(p.x + 80, p.y - 52); c.lineTo(p.x + 80, p.y); c.stroke(); break;
    case 'desk': c.fillStyle = f; c.fillRect(p.x - p.w / 2, p.y - 90, p.w, 12); c.fillRect(p.x - p.w / 2 + 8, p.y - 78, 10, 78); c.fillRect(p.x + p.w / 2 - 18, p.y - 78, 10, 78); break;
    case 'chair': c.fillStyle = f; c.fillRect(p.x - 24, p.y - 48, 48, 8); c.fillRect(p.x - 24, p.y - 40, 6, 40); c.fillRect(p.x + 18, p.y - 40, 6, 40); c.fillRect(p.x - (p.flip ? -18 : 24), p.y - 110, 6, 70); break;
    case 'window': { c.fillStyle = e; c.fillRect(p.x, p.y, p.w, p.h); c.fillStyle = '#080808'; c.fillRect(p.x + 8, p.y + 8, p.w - 16, p.h - 16); c.fillStyle = e; c.fillRect(p.x + p.w / 2 - 4, p.y, 8, p.h); c.fillRect(p.x, p.y + p.h / 2 - 4, p.w, 8); if (p.shaft) { const g = c.createLinearGradient(p.x, p.y + p.h, p.x + 100, p.y + p.h + 500); g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(p.x + 8, p.y + p.h); c.lineTo(p.x + p.w - 8, p.y + p.h); c.lineTo(p.x + p.w + 220, p.y + p.h + 500); c.lineTo(p.x + 120, p.y + p.h + 500); c.fill(); } break; }
    case 'curtain': { c.fillStyle = '#0e0e0e'; const sw = Math.sin(t * 0.9 + p.x) * 14; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + p.w, p.y); c.quadraticCurveTo(p.x + p.w + sw, p.y + p.h * 0.5, p.x + p.w * 0.8 + sw * 1.4, p.y + p.h); c.lineTo(p.x + p.w * 0.1 + sw, p.y + p.h); c.quadraticCurveTo(p.x + sw, p.y + p.h * 0.5, p.x, p.y); c.fill(); break; }
    case 'swing': { const a = Math.sin(t * (p.sp || 0.9) + (p.ph || 0)) * (p.amp || 0.28), len = p.len || 300; c.strokeStyle = '#3b3b3b'; c.lineWidth = 10; c.beginPath(); c.moveTo(p.x - 130, p.y); c.lineTo(p.x - 60, p.y - len - 40); c.lineTo(p.x + 60, p.y - len - 40); c.lineTo(p.x + 130, p.y); c.moveTo(p.x - 60, p.y - len - 40); c.lineTo(p.x + 60, p.y - len - 40); c.stroke(); if (!p.noseat) { c.save(); c.translate(p.x, p.y - len - 40); c.rotate(a); c.strokeStyle = '#555'; c.lineWidth = 3; c.beginPath(); c.moveTo(-26, 0); c.lineTo(-26, len); c.moveTo(26, 0); c.lineTo(26, len); c.stroke(); c.fillStyle = '#222'; c.fillRect(-34, len, 68, 8); c.restore(); } break; }
    case 'seesaw': { c.fillStyle = '#333'; c.beginPath(); c.moveTo(p.x, p.y - 50); c.lineTo(p.x - 34, p.y); c.lineTo(p.x + 34, p.y); c.fill(); break; }
    case 'tree': { c.strokeStyle = '#111'; c.lineCap = 'round'; const br = (x, y, a, l, w, d) => { if (d > 4) return; const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); br(nx, ny, a - 0.5, l * 0.7, w * 0.65, d + 1); br(nx, ny, a + 0.45, l * 0.72, w * 0.65, d + 1); }; br(p.x, p.y, -Math.PI / 2, p.s || 120, 18, 0); break; }
    case 'pipe': c.fillStyle = '#242424'; c.fillRect(p.x, p.y, p.w, 18); c.fillStyle = 'rgba(255,255,255,0.1)'; c.fillRect(p.x, p.y + 3, p.w, 3); for (let x = p.x + 60; x < p.x + p.w; x += 180) { c.fillStyle = '#333'; c.fillRect(x, p.y - 4, 14, 26); } break;
    case 'locker': c.fillStyle = '#1b1b1b'; c.fillRect(p.x, p.y - 170, 70, 170); c.strokeStyle = e; c.lineWidth = 3; c.strokeRect(p.x, p.y - 170, 70, 170); c.fillStyle = '#666'; for (let k = 0; k < 4; k++) c.fillRect(p.x + 18, p.y - 150 + k * 7, 34, 2); break;
    case 'monitor': c.fillStyle = '#161616'; c.fillRect(p.x - 40, p.y - 130, 80, 60); c.fillStyle = '#222'; c.fillRect(p.x - 6, p.y - 70, 12, 70); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 70; i += 3) { const yy = p.y - 100 + (i % 21 === 9 ? -18 : i % 21 === 12 ? 12 : 0); i ? c.lineTo(p.x - 35 + i, yy) : c.moveTo(p.x - 35, yy); } c.stroke(); break;
    case 'lamppost': c.fillStyle = '#242424'; c.fillRect(p.x - 6, p.y - p.h, 12, p.h); c.fillRect(p.x - 6, p.y - p.h, 50, 8); c.fillStyle = '#fff'; c.fillRect(p.x + 30, p.y - p.h + 8, 20, 8); break;
    case 'shelf': c.fillStyle = '#1b1b1b'; c.fillRect(p.x, p.y - p.h, 12, p.h); c.fillRect(p.x + p.w - 12, p.y - p.h, 12, p.h); for (let k = 0; k < 4; k++) { c.fillRect(p.x, p.y - p.h + k * (p.h / 4), p.w, 8); c.fillStyle = '#2b2b2b'; for (let b = 0; b < p.w - 30; b += 18) c.fillRect(p.x + 16 + b, p.y - p.h + k * (p.h / 4) - 40, 12, 40); c.fillStyle = '#1b1b1b'; } break;
    case 'painting': c.fillStyle = '#4a4a4a'; c.fillRect(p.x, p.y, p.w, p.h); c.fillStyle = '#0b0b0b'; c.fillRect(p.x + 6, p.y + 6, p.w - 12, p.h - 12); c.fillStyle = 'rgba(255,255,255,0.2)'; c.beginPath(); c.arc(p.x + p.w / 2, p.y + p.h * 0.4, p.h * 0.18, 0, 7); c.fill(); c.fillRect(p.x + p.w * 0.35, p.y + p.h * 0.58, p.w * 0.3, p.h * 0.3); break;
    case 'board': c.fillStyle = '#4a4a4a'; c.fillRect(p.x, p.y, p.w, p.h); c.fillStyle = '#0e0e0e'; c.fillRect(p.x + 6, p.y + 6, p.w - 12, p.h - 12); c.fillStyle = 'rgba(255,255,255,0.35)'; c.font = '20px "Courier New", monospace'; c.fillText(p.text || '', p.x + 24, p.y + p.h / 2); break;
    case 'symbol': drawGlyph(c, p.id, p.x, p.y, p.s || 40, p.a ?? 0.35); break;
    case 'figure': { const x = p.x + Math.sin(t * (p.sp || 0.15) + (p.ph || 0)) * (p.range || 300); c.globalAlpha *= p.a ?? 0.5; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, p.y - 300, 14, 22, 0, 0, 7); c.fill(); c.fillRect(x - 7, p.y - 280, 14, 130); c.strokeStyle = '#000'; c.lineWidth = 6; c.beginPath(); c.moveTo(x - 6, p.y - 270); c.lineTo(x - 26, p.y - 130); c.moveTo(x + 6, p.y - 270); c.lineTo(x + 26, p.y - 130); c.moveTo(x - 4, p.y - 150); c.lineTo(x - 12, p.y); c.moveTo(x + 4, p.y - 150); c.lineTo(x + 12, p.y); c.stroke(); break; }
    case 'chain': c.strokeStyle = '#333'; c.lineWidth = 3; c.setLineDash([8, 5]); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + Math.sin(t + p.x) * 6, p.y + p.h); c.stroke(); break;
    case 'bars': c.fillStyle = '#2a2a2a'; for (let x = p.x; x < p.x + p.w; x += 26) c.fillRect(x, p.y, 8, p.h); break;
    case 'sign': c.fillStyle = 'rgba(255,255,255,0.4)'; c.font = '24px "Courier New", monospace'; c.textAlign = 'center'; c.fillText(p.text, p.x, p.y); break;
    case 'stair': c.fillStyle = '#171717'; c.fillRect(p.x, p.y, p.w, p.h); break;
    case 'dais': c.fillStyle = '#202020'; c.fillRect(p.x, p.y, p.w, p.h); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(p.x, p.y, p.w, 3); break;
    case 'frame': c.strokeStyle = '#555'; c.lineWidth = 8; c.strokeRect(p.x, p.y, p.w, p.h); break;
    case 'crate': c.fillStyle = '#1a1a1a'; c.fillRect(p.x, p.y - p.h, p.w, p.h); c.strokeStyle = '#444'; c.lineWidth = 3; c.strokeRect(p.x, p.y - p.h, p.w, p.h); break;
    default: break;
  }
  c.restore();
}
