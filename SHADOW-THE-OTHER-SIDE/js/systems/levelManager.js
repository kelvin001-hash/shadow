// Runtime level: owns mutable copies of level data, builds the collision lists and updates world objects.
import { overlap, moveBody, anyOverlap, slopeY } from '../engine/collision.js';
import { approach, stepGravity } from '../engine/physics.js';
import { createHazard } from '../entities/hazards.js';
import { updatePuzzles, findInteract } from './puzzleManager.js';
import { audio } from './audioManager.js';
import { hasItem } from './saveSystem.js';
import { CATALOG } from './collectibles.js';

export async function loadLevelDef(n) {
  const m = await import(`../levels/level${String(n).padStart(2, '0')}.js`);
  return m.default;
}

class Mirror {
  constructor(d) { Object.assign(this, { len: 130, ang: 0, rot: true, step: Math.PI / 12 }, d); }
  ends() { const tx = -Math.sin(this.ang) * this.len / 2, ty = Math.cos(this.ang) * this.len / 2; return { x1: this.x - tx, y1: this.y - ty, x2: this.x + tx, y2: this.y + ty }; }
}
const C = (a) => (a || []).map((o) => ({ ...o }));

export class Level {
  constructor(def, g) {
    this.def = def; this.g = g; this.time = 0; this.script = def.script || {};
    this.solids = C(def.solids);
    this.platforms = C(def.platforms).map((p) => ({ kind: 'static', active: true, dx: 0, dy: 0, ox: p.x, oy: p.y, y0: p.y, state: 'idle', t: 0, ...p }));
    this.doors = C(def.doors).map((d) => ({ open: 0, target: 0, latched: false, forced: false, ...d }));
    this.switches = C(def.switches).map((s) => ({ active: false, on: false, kind: 'lever', ...s }));
    this.boxes = C(def.boxes).map((b) => ({ w: 80, h: 80, vx: 0, vy: 0, onGround: false, gDir: 1, mat: 'wood', sx: b.x, sy: b.y, ...b }));
    this.lamps = C(def.lamps).map((l) => ({ on: true, intensity: 1, r: 520, baseAng: l.angle || 0, ang: l.angle || 0, ...l }));
    this.mirrors = (def.mirrors || []).map((m) => new Mirror(m));
    this.ladders = C(def.ladders); this.slopes = C(def.slopes); this.checkpoints = C(def.checkpoints).map((c) => ({ ...c, hit: false }));
    this.collectibles = C(def.collectibles).map((c) => ({ got: hasItem(c.id), cat: CATALOG[c.id], ...c }));
    this.props = C(def.props); this.hints = C(def.hints); this.lockers = C(def.lockers); this.readables = C(def.readables);
    this.triggers = C(def.triggers).map((t) => ({ fired: false, ...t }));
    this.gravZones = def.gravZones || []; this.darkZones = def.darkZones || []; this.muffleZones = def.muffleZones || [];
    this.hazards = (def.hazards || []).map(createHazard).filter(Boolean);
    this.exit = def.exit ? { ...def.exit } : null; this.exitOpen = def.exit ? def.exit.open !== false : false;
    this.ambient = def.ambient ?? 0.8;
    this.solidList = []; this.platList = []; this.interact = null; this.mirrorsActive = false;
    this.buildLists();
  }
  get lighting() { return this.g.lighting; }
  buildLists() {
    const a = this.solids.slice();
    for (const d of this.doors) if (d.open < 0.95) { d.rect = d.rect || { mat: 'door' }; Object.assign(d.rect, { x: d.x, y: d.y - d.h * d.open, w: d.w, h: d.h }); a.push(d.rect); }
    for (const b of this.boxes) a.push(b);
    this.solidList = a; this.platList = this.platforms.filter((p) => p.active);
  }
  boxHitsBox() { return false; }
  gravityAt(x, y) { for (const z of this.gravZones) if (x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h) return z; return { g: 1 }; }
  ladderAt(p) { const cx = p.x + p.w / 2; for (const l of this.ladders) if (cx > l.x - 10 && cx < l.x + l.w + 10 && p.y + p.h > l.y && p.y < l.y + l.h) return l; return null; }
  groundAt(x, y) {
    for (const s of this.solidList) if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return true;
    for (const p of this.platList) if (x >= p.x && x <= p.x + p.w && y >= p.y - 4 && y <= p.y + p.h + 8) return true;
    for (const sl of this.slopes) if (x >= sl.x1 && x <= sl.x2 && y >= slopeY(sl, x) - 4) return true;
    return false;
  }
  findInteract(p) { return findInteract(this, p); }
  // step 1: move platforms/doors/lamps, carry riders, rebuild collision lists
  prepare(dt, g) {
    this.time += dt; const t = this.time, p = g.player;
    for (const pl of this.platforms) {
      pl.ox = pl.x; pl.oy = pl.y;
      if (pl.kind === 'move' || pl.kind === 'swing') {
        const len = Math.hypot(pl.bx - pl.ax, pl.by - pl.ay) || 1, u = 0.5 - 0.5 * Math.cos(t * Math.PI * (pl.speed || 100) / len + (pl.phase || 0));
        pl.x = pl.ax + (pl.bx - pl.ax) * u; pl.y = pl.ay + (pl.by - pl.ay) * u;
      } else if (pl.kind === 'collapse') {
        if (pl.state === 'idle') { pl.active = true; if (p.ground === pl) { pl.state = 'shake'; pl.t = 0; } }
        else if (pl.state === 'shake') { pl.t += dt; if (pl.t > (pl.delay || 0.55)) { pl.state = 'fall'; pl.t = 0; pl.active = false; audio.knock(); g.particles.burst(pl.x + pl.w / 2, pl.y, 14, 160, 0.8, 700); } }
        else if (pl.state === 'fall') { pl.t += dt; pl.y += 700 * pl.t * dt; if (pl.t > 3.5) { pl.state = 'gone'; pl.t = 0; } }
        else if (pl.state === 'gone') { pl.t += dt; if (pl.t > (pl.respawn || 3)) { pl.state = 'idle'; pl.y = pl.y0; } }
      } else if (pl.kind === 'lit') { pl.active = this.lighting.lightAt(pl.x + pl.w / 2, pl.y - 10, true) > 0.3; pl.vis = approach(pl.vis || 0, pl.active ? 1 : 0, dt * 3); }
      else if (pl.kind === 'dark') { pl.active = this.lighting.lightAt(pl.x + pl.w / 2, pl.y - 10, true) < 0.18; pl.vis = approach(pl.vis || 0, pl.active ? 1 : 0, dt * 3); }
      else if (pl.kind === 'fake') pl.active = false;
      pl.dx = pl.x - pl.ox; pl.dy = pl.y - pl.oy;
      if ((pl.dx || pl.dy) && pl.active) {
        if (p.ground === pl && !p.dead) { p.x += pl.dx; p.y += pl.dy; }
        for (const b of this.boxes) if (b.ground === pl) { b.x += pl.dx; b.y += pl.dy; }
        const s = g.shadow; if (s.active && !s.ghost && s.ground === pl) { s.x += pl.dx; s.y += pl.dy; }
      }
    }
    for (const l of this.lamps) {
      let ang = l.baseAng; if (l.swing) ang += Math.sin(t * (l.swingSpeed || 1.2) + (l.phase || 0)) * l.swing; l.ang = ang;
      if (l.blink) { l.bt = (l.bt ?? 0) - dt; if (l.bt <= 0) { l.on = !l.on; const r = l.on ? l.blink.on : l.blink.off; l.bt = r[0] + Math.random() * (r[1] - r[0]); } }
    }
    this.buildLists();
  }
  // step 2: after the player has moved
  update(dt, g) {
    for (const b of this.boxes) {
      stepGravity(b, dt); b.vx = 0;
      moveBody(b, dt, this.solidList, this.platList, this.slopes, { ignore: b });
      if (b.y > this.def.height + 300) { b.x = b.sx; b.y = b.sy; b.vy = 0; }
    }
    updatePuzzles(this, g, dt);
    this.buildLists();
    const p = g.player;
    for (const h of this.hazards) h.update(g, dt);
    // collectibles
    for (const c of this.collectibles) {
      if (c.got) continue;
      if (c.reveal && g.lighting.lightAt(c.x, c.y, true) > 0.22) c.seen = true; const vis = !c.reveal || c.seen; c.vis = vis;
      if (vis && !p.dead && Math.abs(p.cx - c.x) < 50 && Math.abs(p.cy - c.y) < 90) { c.got = true; g.onCollect(c); }
    }
    for (const c of this.checkpoints) if (!c.hit && !p.dead && overlap(c, p)) { c.hit = true; g.setCheckpoint(c); }
    for (const t of this.triggers) if (!t.fired && !p.dead && overlap(t, p)) { if (t.once !== false) t.fired = true; if (this.script.onTrigger) this.script.onTrigger(t.id, g, this); }
    for (const z of this.muffleZones) if (p.cx > z.x && p.cx < z.x + z.w) { g.muffleTarget = z.muffle; }
    this.interact = p.dead || p.hidden ? null : this.findInteract(p);
    if (this.script.update) this.script.update(g, this, dt);
  }
  inDarkZone(p) { return this.darkZones.some((z) => overlap(z, p)); }
}
