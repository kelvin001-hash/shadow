import { VW, VH, clamp, lerp } from './physics.js';
import { settings } from '../systems/settings.js';

export class Camera {
  constructor() {
    this.x = VW / 2; this.y = VH / 2; this.px = this.x; this.py = this.y;
    this.zoom = 1; this.pz = 1; this.targetZoom = 1; this.baseZoom = 1;
    this.rot = 0; this.targetRot = 0; this.trauma = 0; this.look = 0;
    this.focus = null; this.bounds = { w: VW, h: VH };
    this.sx = 0; this.sy = 0; this.sr = 0; this.t = 0; this.sway = 0; this.pulse = 0;
  }
  setBounds(w, h) { this.bounds = { w, h }; }
  snap(x, y) { this.x = this.px = x; this.y = this.py = y; this.zoom = this.pz = this.targetZoom; this.clampPos(); this.px = this.x; this.py = this.y; }
  addTrauma(a) { this.trauma = Math.min(1, this.trauma + a); }
  // Cinematic framing: hold the camera on a point (or between two) until released.
  setFocus(x, y, zoom = 1, weight = 1) { this.focus = { x, y, zoom, weight }; }
  clearFocus() { this.focus = null; }
  clampPos() {
    const hw = VW / 2 / this.zoom, hh = VH / 2 / this.zoom;
    this.x = this.bounds.w <= hw * 2 ? this.bounds.w / 2 : clamp(this.x, hw, this.bounds.w - hw);
    this.y = this.bounds.h <= hh * 2 ? this.bounds.h / 2 : clamp(this.y, hh, this.bounds.h - hh);
  }
  update(dt, target, facing, vx) {
    this.px = this.x; this.py = this.y; this.pz = this.zoom; this.t += dt;
    let tx = target.x, ty = target.y - 60;
    this.look = lerp(this.look, clamp(vx, -640, 640) * 0.35, 1 - Math.exp(-dt * 2.2));
    tx += this.look;
    let tz = this.targetZoom;
    if (this.focus) { const w = this.focus.weight; tx = lerp(tx, this.focus.x, w); ty = lerp(ty, this.focus.y, w); tz = lerp(tz, this.focus.zoom, w); }
    tz += Math.sin(this.t * 0.7) * this.pulse;
    const k = 1 - Math.exp(-dt * (this.focus ? 2.2 : 4.5));
    this.x = lerp(this.x, tx, k); this.y = lerp(this.y, ty, 1 - Math.exp(-dt * 3.2));
    this.zoom = lerp(this.zoom, tz, 1 - Math.exp(-dt * 2));
    const rr = this.targetRot + Math.sin(this.t * 0.45) * this.sway;
    this.rot = lerp(this.rot, rr, 1 - Math.exp(-dt * 2));
    this.clampPos();
    this.trauma = Math.max(0, this.trauma - dt * 0.9);
  }
  prepare(alpha) {
    const s = this.trauma * this.trauma * settings.shake;
    const t = this.t * 40;
    this.sx = Math.sin(t * 1.3) * 26 * s; this.sy = Math.cos(t * 1.7) * 20 * s; this.sr = Math.sin(t * 0.9) * 0.02 * s;
    this.rx = lerp(this.px, this.x, alpha); this.ry = lerp(this.py, this.y, alpha); this.rz = lerp(this.pz, this.zoom, alpha);
  }
  apply(ctx, base = 1) {
    ctx.setTransform(base, 0, 0, base, 0, 0);
    ctx.translate(VW / 2 + this.sx, VH / 2 + this.sy);
    ctx.rotate(this.rot + this.sr);
    ctx.scale(this.rz, this.rz);
    ctx.translate(-this.rx, -this.ry);
  }
  view() { const hw = VW / 2 / this.rz + 200, hh = VH / 2 / this.rz + 200; return { x: this.rx - hw, y: this.ry - hh, w: hw * 2, h: hh * 2 }; }
}
