// Switches, plates, light sensors, doors and interaction targets.
import { overlap } from '../engine/collision.js';
import { approach } from '../engine/physics.js';
import { audio } from './audioManager.js';

export function actorRects(L, g) {
  const a = [];
  const p = g.player; if (!p.dead && !p.hidden) a.push(p);
  for (const b of L.boxes) a.push(b);
  const s = g.shadow; if (s.active && s.alpha > 0.3) a.push({ x: s.x + 8, y: s.y, w: s.w - 16, h: s.h });
  for (const h of L.hazards) if (h.type === 'echo' && h.vis > 0.5) a.push(h.weightRect);
  return a;
}

export function updatePuzzles(L, g, dt) {
  const actors = actorRects(L, g);
  for (const sw of L.switches) {
    if (sw.kind === 'plate') {
      const r = { x: sw.x, y: sw.y - 22, w: sw.w || 90, h: 24 };
      const pressed = actors.some((a) => overlap(a, r));
      sw.pressed = pressed;
      if (pressed) { if (!(sw.hold > 0) && !sw.active) audio.click(); sw.hold = sw.holdTime ?? 0.5; }
      else sw.hold = Math.max(0, (sw.hold || 0) - dt);
      sw.active = sw.hold > 0;
    } else if (sw.kind === 'sensor') {
      const lit = sw.lamp ? g.lighting.lightRoot(sw.lamp, sw.x, sw.y) > 0.22 : g.lighting.lightAt(sw.x, sw.y) > 0.4;
      sw.lit = lit; if (lit && sw.latch && !sw.latched) { sw.latched = true; audio.zap(); }
      sw.active = lit || !!sw.latched;
    } else {
      if (sw.mode === 'timed') { sw.timer = Math.max(0, (sw.timer || 0) - dt); sw.active = sw.timer > 0; sw.on = sw.active; }
      else sw.active = !!sw.on;
    }
  }
  for (const d of L.doors) {
    const src = L.switches.filter((s) => s.targets && s.targets.includes(d.id));
    let want = d.forced ? true : src.length ? (d.logic === 'or' ? src.some((s) => s.active) : src.every((s) => s.active)) : !!d.default;
    if (d.latch && want) d.latched = true;
    if (d.latched) want = true;
    const t = want ? 1 : 0;
    if (t !== d.target) { d.target = t; if (d.open !== t) audio.door(); }
    d.open = approach(d.open, d.target, dt * (d.speed || 1.6));
  }
}

export function findInteract(L, p) {
  let best = null, bd = 1e9;
  const consider = (x, y, rx, ry, prompt, use) => {
    const dx = Math.abs(p.cx - x), dy = Math.abs(p.cy - y);
    if (dx < rx && dy < ry) { const d = dx + dy; if (d < bd) { bd = d; best = { prompt, use }; } }
  };
  for (const s of L.switches) if (s.kind === 'lever' || s.kind === 'button') consider(s.x, s.y - 40, 80, 120, s.prompt || (s.kind === 'lever' ? 'Pull lever' : 'Press button'), (g) => {
    audio.click();
    if (s.mode === 'timed') s.timer = s.time || 6; else if (s.mode === 'latch') s.on = true; else s.on = !s.on;
    g.cam.addTrauma(0.05);
  });
  for (const l of L.lamps) if (l.rotatable) consider(l.px ?? l.x, l.py ?? (l.y + 100), 90, 220, 'Rotate light', (g) => { l.baseAng += l.step || Math.PI / 18; audio.click(); });
  for (const m of L.mirrors) if (m.rot) consider(m.ix ?? m.x, m.iy ?? (m.y + (m.handle || 60)), 100, 200, 'Turn mirror', (g) => { m.ang += m.step; audio.click(); });
  for (const k of L.lockers) consider(k.x + 35, k.y - 80, 55, 100, 'Hide', (g) => { g.player.hidden = true; g.player.x = k.x + 35 - g.player.w / 2; audio.creak(); g.noiseOnce = true; });
  for (const r of L.readables) consider(r.x, r.y - 60, r.rx || 90, 160, r.prompt || 'Examine', (g) => {
    if (r.text) g.say(r.text, 5000);
    if (r.opens) { const d = L.doors.find((x) => x.id === r.opens); if (d) { d.forced = true; } }
    if (r.script && L.script[r.script]) L.script[r.script](g, L, r);
    r.used = true;
  });
  return best;
}
