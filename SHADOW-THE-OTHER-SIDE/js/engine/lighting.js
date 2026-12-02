// Canvas-compositing lighting: omni lamps, cones, flashlight, mirror-reflected beams,
// visibility polygons (occlusion) and gameplay light queries.
import { rayRect, raySegment } from './collision.js';
import { clamp } from './physics.js';

const clampA = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Lighting {
  constructor() {
    this.cv = document.createElement('canvas'); this.cv.width = 960; this.cv.height = 540;
    this.c = this.cv.getContext('2d');
    this.src = []; this.occ = []; this.mirrors = []; this.ambient = 0.9; this.quality = 'high';
  }
  build(L, player, time) {
    this.src.length = 0; this.occ = L.solidList.filter((s) => !s.nolight); this.mirrors = L.mirrors; this.ambient = L.ambient;
    for (const lp of L.lamps) {
      if (!lp.on) continue;
      const f = lp.flicker ? 1 - lp.flicker * Math.max(0, Math.sin(time * 23 + lp.x) * Math.sin(time * 7.1 + lp.y) + Math.sin(time * 53) * 0.3) : 1;
      const s = { x: lp.x, y: lp.y, r: lp.r, ang: lp.ang || 0, spread: lp.beam ? (lp.spread || 0.09) : (lp.cone || Math.PI), i: lp.intensity * clamp(f, 0, 1), occ: lp.occlude !== false, root: lp.id, beam: !!lp.beam };
      this.src.push(s);
      if (s.beam) this.castBeam(s, 0);
    }
    if (player && !player.dead) {
      const cx = player.x + player.w / 2, cy = player.y + player.h * 0.42;
      if (L.def.flashlight && player.flashOn && !player.hidden) {
        const sway = Math.sin(time * 1.3) * 0.03;
        this.src.push({ x: cx + player.facing * 16, y: cy, r: 700, ang: (player.facing > 0 ? 0 : Math.PI) + sway, spread: 0.46, i: 1, occ: true, root: 'flash', flash: true });
      }
      this.src.push({ x: cx, y: cy, r: 150, ang: 0, spread: Math.PI, i: 0.32, occ: false, root: 'self', self: true });
    }
  }
  castBeam(s, depth) {
    if (depth > 3) return;
    const dx = Math.cos(s.ang), dy = Math.sin(s.ang);
    let best = Infinity, bm = null;
    for (const o of this.occ) { const t = rayRect(s.x, s.y, dx, dy, o); if (t < best) { best = t; bm = null; } }
    for (const m of this.mirrors) {
      const e = m.ends(), t = raySegment(s.x, s.y, dx, dy, e.x1, e.y1, e.x2, e.y2);
      if (t < best && t > 1) { best = t; bm = m; }
    }
    s.reach = Math.min(best, s.r);
    if (bm && best < s.r) {
      const nx = Math.cos(bm.ang), ny = Math.sin(bm.ang), dot = dx * nx + dy * ny;
      if (dot < 0) {
        const rx = dx - 2 * dot * nx, ry = dy - 2 * dot * ny;
        const ns = { x: s.x + dx * best + nx * 3, y: s.y + dy * best + ny * 3, r: s.r - best, ang: Math.atan2(ry, rx), spread: s.spread, i: s.i * 0.92, occ: true, root: s.root, beam: true, mirror: true };
        this.src.push(ns); this.castBeam(ns, depth + 1);
      }
    }
  }
  lightFrom(s, x, y) {
    const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy), R = s.reach !== undefined ? s.reach : s.r;
    if (d > R) return 0;
    let cone = 1;
    if (s.spread < Math.PI) {
      const a = Math.abs(clampA(Math.atan2(dy, dx) - s.ang)), sp = s.spread + (d > 1 ? 22 / d : 0.4);
      if (a > sp) return 0;
      cone = clamp((sp - a) / (sp * 0.35), 0, 1);
    }
    if (s.occ && d > 1) for (const o of this.occ) if (rayRect(s.x, s.y, dx, dy, o) < 0.97) return 0;
    return s.i * Math.pow(1 - d / R, s.beam ? 0.4 : 1.2) * cone;
  }
  lightAt(x, y, skipSelf = true) {
    let m = 0;
    for (const s of this.src) { if (skipSelf && s.self) continue; const v = this.lightFrom(s, x, y); if (v > m) m = v; }
    return Math.min(m, 1.2);
  }
  lightRoot(root, x, y) {
    let m = 0;
    for (const s of this.src) if (s.root === root) { const v = this.lightFrom(s, x, y); if (v > m) m = v; }
    return m;
  }
  polygon(s) {
    const R = s.reach !== undefined ? s.reach : s.r, pts = [];
    const cone = s.spread < Math.PI, N = s.beam ? 2 : cone ? 30 : (this.quality === 'low' ? 32 : 64);
    const a0 = cone ? s.ang - s.spread : 0, span = cone ? s.spread * 2 : Math.PI * 2;
    const near = this.occ.filter((o) => o.x < s.x + R && o.x + o.w > s.x - R && o.y < s.y + R && o.y + o.h > s.y - R);
    for (let i = 0; i <= N; i++) {
      const a = a0 + span * (i / N), dx = Math.cos(a), dy = Math.sin(a);
      let best = R;
      if (!s.beam) for (const o of near) { const t = rayRect(s.x, s.y, dx, dy, o); if (t < best) best = t; }
      pts.push(s.x + dx * best, s.y + dy * best);
    }
    return pts;
  }
  render(ctx, cam, scale) {
    const c = this.c;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, 960, 540);
    c.fillStyle = `rgba(0,0,0,${this.ambient})`; c.fillRect(0, 0, 960, 540);
    c.globalCompositeOperation = 'destination-out';
    for (const s of this.src) {
      const R = s.reach !== undefined ? s.reach : s.r;
      c.save(); cam.apply(c, 0.5);
      const pts = this.polygon(s);
      c.beginPath();
      if (s.beam && s.spread < Math.PI) { c.moveTo(s.x, s.y); c.lineTo(pts[0], pts[1]); c.lineTo(pts[2], pts[3]); }
      else { if (s.spread < Math.PI) c.moveTo(s.x, s.y); else c.moveTo(pts[0], pts[1]); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); }
      c.closePath(); c.clip();
      const g = c.createRadialGradient(s.x, s.y, R * 0.04, s.x, s.y, R);
      const k = s.beam ? 0.7 : 0.35;
      g.addColorStop(0, `rgba(0,0,0,${Math.min(1, s.i)})`); g.addColorStop(0.55, `rgba(0,0,0,${Math.min(1, s.i * (s.beam ? 0.8 : 0.45))})`);
      g.addColorStop(1, `rgba(0,0,0,${s.beam ? s.i * k * 0.4 : 0})`);
      c.fillStyle = g; c.fillRect(s.x - R, s.y - R, R * 2, R * 2);
      c.restore();
    }
    c.globalCompositeOperation = 'source-over';
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.drawImage(this.cv, 0, 0, 1920, 1080);
  }
  // additive glow + volumetric shafts (drawn in world space, before darkness)
  glow(ctx) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const s of this.src) {
      if (s.self) continue;
      const R = s.reach !== undefined ? s.reach : s.r;
      if (s.spread < Math.PI) {
        const pts = this.polygon(s);
        const g = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, R);
        g.addColorStop(0, `rgba(255,255,255,${0.13 * s.i})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(s.x, s.y);
        if (s.beam) { ctx.lineTo(pts[0], pts[1]); ctx.lineTo(pts[2], pts[3]); } else for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
        ctx.closePath(); ctx.fill();
      } else {
        const g = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, R * 0.55);
        g.addColorStop(0, `rgba(255,255,255,${0.32 * s.i})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(s.x - R, s.y - R, R * 2, R * 2);
      }
    }
    ctx.restore();
  }
}
