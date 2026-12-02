// Secondary threats: Crawler, Watcher, Hands, Echo + falling Debris. Each has a clear counter-strategy.
import { clamp, approach, rand, stepGravity } from '../engine/physics.js';
import { overlap, moveBody } from '../engine/collision.js';
import { RigAnimator } from './playerAnimation.js';
import { audio } from '../systems/audioManager.js';
import { S } from './shadowAI.js';

// THE CRAWLER - low creature in narrow spaces. Counter: keep a light on it (it flees from light).
class Crawler {
  constructor(d) { this.d = d; this.type = 'crawler'; this.w = 96; this.h = 46; this.reset(); }
  reset() { this.x = this.d.x; this.y = this.d.y - this.h; this.vx = 0; this.dir = -1; this.mode = 'lurk'; this.ph = 0; this.fear = 0; this.hid = 0; }
  update(g, dt) {
    const pl = g.player, d = this.d, cx = this.x + this.w / 2;
    if (this.hid > 0) { this.hid -= dt; return; }
    const lit = Math.max(g.lighting.lightAt(cx, this.y + 20, true), g.lighting.src.reduce((m, s) => (s.flash ? Math.max(m, g.lighting.lightFrom(s, cx, this.y + 20)) : m), 0));
    const near = Math.abs(pl.cx - cx) < (d.sight || 520) && Math.abs(pl.cy - this.y) < 200 && !pl.hidden && !pl.dead;
    if (lit > 0.25) this.fear = 0.6; else this.fear = Math.max(0, this.fear - dt);
    let tv = 0;
    if (this.fear > 0) { tv = d.lair !== undefined ? Math.sign(d.lair - cx) * 230 : (Math.sign(cx - pl.cx) || 1) * 230; this.mode = 'flee'; if (d.lair !== undefined && Math.abs(d.lair - cx) < 24) { this.hid = d.hideTime || 4; this.vx = 0; return; } }
    else if (near) { tv = Math.sign(pl.cx - cx) * (d.speed || 190); this.mode = 'hunt'; }
    else { this.mode = 'lurk'; tv = Math.sin(g.time * 0.6) * 40; }
    this.vx = approach(this.vx, tv, 1800 * dt); this.x = clamp(this.x + this.vx * dt, d.x1, d.x2 - this.w);
    if (Math.abs(this.vx) > 5) this.dir = Math.sign(this.vx);
    this.ph += dt * (4 + Math.abs(this.vx) * 0.03);
    if (!pl.dead && overlap({ x: this.x + 8, y: this.y, w: this.w - 16, h: this.h }, pl)) pl.kill(g, 'crawler');
  }
  draw(ctx, g, t) {
    if (this.hid > 0) return;
    const x = this.x + this.w / 2, y = this.y + this.h;
    ctx.save(); ctx.translate(x, y); ctx.scale(this.dir, 1);
    ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const o = (i - 2.5) * 14, a = Math.sin(this.ph + i * 1.3) * 9; ctx.beginPath(); ctx.moveTo(o, -22); ctx.lineTo(o + a + 10, -10 + Math.abs(a) * -0.4); ctx.lineTo(o + a * 1.4 + 14, 0); ctx.stroke(); }
    ctx.fillStyle = '#000'; ctx.strokeStyle = 'rgba(220,220,220,0.25)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, -26, 44, 17, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(36, -22 + Math.sin(this.ph) * 2, 14, 10, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(40, -26, 5, 2); ctx.fillRect(48, -25, 4, 2);
    ctx.restore();
  }
}

// THE WATCHER - stationary. Gets aware when you move upright in its sight. Counter: crouch-sneak or look away.
class Watcher {
  constructor(d) { this.d = d; this.type = 'watcher'; this.reset(); }
  reset() { this.aw = 0; this.cool = 0; }
  update(g, dt) {
    const pl = g.player, d = this.d, dx = pl.cx - d.x, near = Math.abs(dx) < (d.r || 520) && !pl.hidden && !pl.dead;
    const facing = pl.facing === -Math.sign(dx) || Math.abs(dx) < 80;
    const loud = !pl.crouching && Math.abs(pl.vx) > 60;
    if (this.cool > 0) this.cool -= dt;
    if (near && facing && loud && this.cool <= 0) this.aw = clamp(this.aw + dt * 0.55, 0, 1);
    else this.aw = clamp(this.aw - dt * (near ? 0.4 : 0.8), 0, 1);
    if (this.aw >= 1) {
      this.aw = 0.3; this.cool = 7; audio.shadowShriek(); g.cam.addTrauma(0.7); g.flash(0.6); g.glitch(0.8);
      if (g.shadow.active && g.shadow.cfg.kills) g.shadow.setState(S.HUNTING, { burst: 1 });
      else if (g.shadow.active) { g.shadow.setState(S.SEARCHING); g.shadow.ai.lastKnown = pl.cx; }
    }
    g.watchLevel = Math.max(g.watchLevel || 0, this.aw);
  }
  draw(ctx, g, t) {
    const d = this.d, x = d.x, y = d.y, open = this.aw;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#000'; ctx.strokeStyle = 'rgba(200,200,200,0.2)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-26, -200, -8, -250); ctx.lineTo(8, -250); ctx.quadraticCurveTo(26, -200, 34, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -262, 15, 24, 0, 0, 7); ctx.fill(); ctx.stroke();
    const h = 1 + open * 7;
    ctx.fillStyle = `rgba(255,255,255,${0.15 + open * 0.85})`; ctx.fillRect(-9, -268, 6, h); ctx.fillRect(3, -268, 6, h);
    ctx.restore();
  }
}

// THE HANDS - shadow hands rise from a surface while you linger. Counter: keep moving (or stand in strong light).
class Hands {
  constructor(d) { this.d = d; this.type = 'hands'; this.reset(); }
  reset() { this.grow = 0; }
  update(g, dt) {
    const pl = g.player, d = this.d, zone = { x: d.x, y: d.y - 260, w: d.w, h: 290 };
    const inZone = overlap(zone, pl) && !pl.dead;
    const moving = Math.abs(pl.vx) > 120 || !pl.onGround;
    const lit = g.lighting.lightAt(pl.cx, pl.cy, true) > 0.55;
    if (inZone && !moving && !lit) this.grow = clamp(this.grow + dt / 1.1, 0, 1); else this.grow = clamp(this.grow - dt * (inZone && moving ? 0.4 : 1.2), 0, 1);
    if (this.grow >= 1 && inZone) pl.kill(g, 'hands');
  }
  draw(ctx, g, t) {
    const d = this.d, n = Math.max(3, (d.w / 70) | 0), gr = this.grow;
    ctx.save(); ctx.strokeStyle = '#000'; ctx.lineCap = 'round'; ctx.fillStyle = '#000';
    const idle = 0.12 + Math.sin(t * 1.5) * 0.04, k = Math.max(gr, idle * (d.alwaysVisible ? 1 : 0));
    if (k > 0.02) for (let i = 0; i < n; i++) {
      const px = d.x + (i + 0.5) * d.w / n, hgt = (60 + (i % 3) * 30) * (0.3 + k * 1.2), sw = Math.sin(t * 2 + i * 1.7) * 14;
      ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(px, d.y + 4); ctx.quadraticCurveTo(px + sw, d.y - hgt * 0.5, px + sw * 1.6, d.y - hgt); ctx.stroke();
      ctx.lineWidth = 2.2; for (let f = 0; f < 5; f++) { const a = -Math.PI / 2 + (f - 2) * 0.42 + Math.sin(t * 3 + f) * 0.12; ctx.beginPath(); ctx.moveTo(px + sw * 1.6, d.y - hgt); ctx.lineTo(px + sw * 1.6 + Math.cos(a) * 30, d.y - hgt + Math.sin(a) * 30); ctx.stroke(); }
    }
    ctx.restore();
  }
}

// THE ECHO - a delayed, optionally mirrored copy of the protagonist (puzzle partner, or hostile when flagged).
class Echo {
  constructor(d) { this.d = d; this.type = 'echo'; this.anim = new RigAnimator('human'); this.reset(); }
  reset() { this.x = -999; this.y = 0; this.w = 46; this.h = 150; this.vis = 0; this.facing = 1; this.st = 'idle'; this.sp = 0; }
  get weightRect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
  update(g, dt) {
    const d = this.d, smp = g.time > d.delay && !(d.fromX && g.player.cx < d.fromX) ? g.hist.sample(g.time - d.delay) : null;
    if (!smp) { this.vis = 0; return; }
    const mir = d.mirrorX !== undefined;
    this.x = (mir ? 2 * d.mirrorX - smp.x : smp.x + (d.offsetX || 0)) - this.w / 2; this.y = smp.y - this.h; this.facing = mir ? -smp.facing : smp.facing;
    this.st = smp.anim === 'death' ? 'idle' : smp.anim; this.sp = Math.abs(smp.vx); this.vis = approach(this.vis, 1, dt);
    this.anim.update(dt, { state: this.st, speed: this.sp, facing: this.facing });
    if (d.hostile && !g.player.dead && g.player.invuln <= 0 && overlap({ x: this.x + 8, y: this.y + 10, w: this.w - 16, h: this.h - 20 }, g.player)) g.player.kill(g, 'echo');
  }
  draw(ctx, g, t) {
    if (this.vis <= 0) return;
    ctx.save(); ctx.globalAlpha = 0.75 * this.vis * (0.85 + 0.15 * Math.sin(t * 11));
    this.anim.draw(ctx, this.x + this.w / 2, this.y + this.h, { near: '#2a2a2a', far: '#141414', rim: 'rgba(255,255,255,0.7)', eye: '#fff', scarf: null }, { facing: this.facing, gDir: 1, distort: 0.5, glitch: 0.5 });
    ctx.restore();
  }
}

// Falling debris with a rumble warning. Trigger by zone or on an interval.
class Debris {
  constructor(d) { this.d = d; this.type = 'debris'; this.reset(); }
  reset() { this.x = this.d.x; this.y = this.d.y; this.w = this.d.w || 90; this.h = this.d.h || 90; this.vy = 0; this.mode = 'wait'; this.t = this.d.offset || 0; }
  update(g, dt) {
    const d = this.d, pl = g.player;
    if (this.mode === 'wait') {
      this.t += dt;
      const trig = d.trigger ? overlap(d.trigger, pl) : (this.t > (d.interval || 4));
      if (trig) { this.mode = 'warn'; this.t = 0; }
    } else if (this.mode === 'warn') {
      this.t += dt; if (((this.t * 20) | 0) % 3 === 0) g.particles.emit(this.x + this.w / 2, this.y + this.h, { sx: this.w / 2, vy: 30, life: 0.8, size: 2, a: 0.5 });
      if (this.t > 0.7) { this.mode = 'fall'; audio.knock(); }
    } else if (this.mode === 'fall') {
      this.vy += 2200 * dt; this.y += this.vy * dt;
      if (!pl.dead && overlap({ x: this.x + 6, y: this.y, w: this.w - 12, h: this.h }, pl)) pl.kill(g, 'debris');
      const hit = g.level.solidList.find((s) => overlap({ x: this.x, y: this.y, w: this.w, h: this.h }, s)) || (this.y > g.level.def.height + 200 ? {} : null);
      if (hit) { g.particles.burst(this.x + this.w / 2, Math.min(this.y + this.h, g.level.def.height), 24, 260, 0.9, 900); g.cam.addTrauma(0.35); audio.land(0.9, 'concrete'); this.mode = d.interval ? 'rest' : 'done'; this.t = 0; }
    } else if (this.mode === 'rest') { this.t += dt; if (this.t > 1.2) { this.x = d.x; this.y = d.y; this.vy = 0; this.mode = 'wait'; this.t = 0; } }
  }
  draw(ctx) {
    if (this.mode === 'done' || this.mode === 'rest') return;
    ctx.save(); ctx.translate(this.x + (this.mode === 'warn' ? Math.sin(this.t * 90) * 2 : 0), this.y);
    ctx.fillStyle = '#1b1b1b'; ctx.strokeStyle = '#6a6a6a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(this.w * 0.3, 0); ctx.lineTo(this.w * 0.8, 8); ctx.lineTo(this.w, this.h * 0.6); ctx.lineTo(this.w * 0.6, this.h); ctx.lineTo(this.w * 0.1, this.h * 0.8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
}

export function createHazard(d) {
  switch (d.type) {
    case 'crawler': return new Crawler(d);
    case 'watcher': return new Watcher(d);
    case 'hands': return new Hands(d);
    case 'echo': return new Echo(d);
    case 'debris': return new Debris(d);
    default: return null;
  }
}
