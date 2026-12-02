import { rand } from './physics.js';
// Pooled particle system (fixed array, no per-frame allocation).
const MAX = 700;
export class Particles {
  constructor() {
    this.p = Array.from({ length: MAX }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 2, a: 1, g: 0, kind: 0 }));
    this.i = 0; this.cap = MAX;
  }
  setQuality(q) { this.cap = q === 'low' ? 200 : q === 'medium' ? 420 : MAX; }
  emit(x, y, o = {}) {
    for (let n = 0; n < (o.n || 1); n++) {
      let q = null;
      for (let k = 0; k < 8; k++) { const c = this.p[this.i = (this.i + 1) % this.cap]; if (!c.on) { q = c; break; } }
      if (!q) q = this.p[this.i = (this.i + 1) % this.cap];
      q.on = true; q.x = x + rand(-(o.sx || 0), o.sx || 0); q.y = y + rand(-(o.sy || 0), o.sy || 0);
      q.vx = (o.vx || 0) + rand(-(o.rv || 0), o.rv || 0); q.vy = (o.vy || 0) + rand(-(o.rv || 0), o.rv || 0);
      q.life = q.max = (o.life || 1) * rand(0.7, 1.2); q.size = o.size || 2; q.a = o.a ?? 0.6; q.g = o.g || 0; q.kind = o.kind || 0;
    }
  }
  burst(x, y, n, speed, life = 0.6, g = 600) { this.emit(x, y, { n, rv: speed, life, size: 2.5, a: 0.8, g, kind: 1 }); }
  ambient(cam, dt, density) {
    this.acc = (this.acc || 0) + dt * density;
    while (this.acc > 1) {
      this.acc -= 1; const v = cam.view();
      this.emit(v.x + Math.random() * v.w, v.y + Math.random() * v.h, { vx: rand(-8, 8), vy: rand(-6, 6), life: rand(6, 11), size: rand(1, 2.4), a: rand(0.15, 0.5), kind: 0 });
    }
  }
  update(dt) {
    for (const q of this.p) {
      if (!q.on) continue;
      q.life -= dt; if (q.life <= 0) { q.on = false; continue; }
      q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.kind === 0) { q.vx += Math.sin(q.life * 1.7 + q.y * 0.01) * 6 * dt; }
    }
  }
  draw(ctx) {
    ctx.fillStyle = '#fff';
    for (const q of this.p) {
      if (!q.on) continue;
      const f = Math.min(1, q.life / q.max, (q.max - q.life) * 2 + 0.01);
      ctx.globalAlpha = Math.max(0, q.a * f);
      ctx.fillRect(q.x, q.y, q.size, q.size);
    }
    ctx.globalAlpha = 1;
  }
}
