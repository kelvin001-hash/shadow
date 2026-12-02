import { PHYS, clamp, lerp, approach, stepGravity } from '../engine/physics.js';
import { moveBody, overlap, anyOverlap } from '../engine/collision.js';
import { RigAnimator } from './playerAnimation.js';
import { audio } from '../systems/audioManager.js';

const STYLE = { near: '#d9d9d9', far: '#8a8a8a', rim: null, eye: null, scarf: '#f0f0f0' };
export const STAND_H = 150, CROUCH_H = 92;

export class Player {
  constructor() {
    this.w = 46; this.h = STAND_H; this.anim = new RigAnimator('human'); this.reset(0, 0);
  }
  reset(fx, fy) {
    this.x = fx - this.w / 2; this.h = STAND_H; this.y = fy - this.h; this.px = this.x; this.py = this.y;
    this.vx = 0; this.vy = 0; this.gDir = 1; this.gScale = 1; this.facing = 1; this.onGround = false; this.ground = null; this.slope = null;
    this.dead = false; this.deathT = 0; this.spawnT = 0; this.hurtT = 0; this.landT = 0; this.interactT = 0; this.turnT = 0; this.idleT = 0;
    this.coyote = 0; this.buffer = 0; this.heldT = 0; this.crouching = false; this.climbing = false; this.pushing = false; this.pulling = false;
    this.stepAcc = 0; this.hidden = false; this.frozen = false; this.flashOn = true; this.dropT = 0; this.invuln = 0; this.lastVy = 0;
    this.jumpCutDone = true; this.stun = 0; this.darkT = 0; this.mat = 'concrete'; this.animState = 'idle';
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  get feetY() { return this.gDir > 0 ? this.y + this.h : this.y; }
  respawn(fx, fy) { this.reset(fx, fy); this.spawnT = 1.1; this.invuln = 1.6; }
  setHeight(h) { if (h === this.h) return; if (this.gDir > 0) this.y += this.h - h; this.h = h; }
  kill(g, cause) {
    if (this.dead || this.invuln > 0) return false;
    this.dead = true; this.deathT = 0; this.vx *= 0.3; this.vy = -300 * this.gDir; this.climbing = false; this.hidden = false; this.cause = cause;
    audio.death(); g.cam.addTrauma(0.6); g.particles.burst(this.cx, this.cy, 18, 220, 0.9, 700);
    return true;
  }
  update(dt, g) {
    const inp = g.input, L = g.level, P = PHYS;
    this.px = this.x; this.py = this.y;
    this.invuln = Math.max(0, this.invuln - dt);
    if (this.dead) {
      this.deathT += dt; this.vx *= 0.92; stepGravity(this, dt);
      moveBody(this, dt, L.solidList, L.platList, L.slopes); this.updateAnim(dt, 'death'); return;
    }
    if (this.spawnT > 0) this.spawnT -= dt;
    const locked = this.frozen || g.cutscene || this.spawnT > 0.55 || this.stun > 0;
    this.stun = Math.max(0, this.stun - dt);
    const zone = L.gravityAt(this.cx, this.cy), gd = Math.sign(zone.g) || 1, gs = Math.abs(zone.g);
    if (gd !== this.gDir) { this.gDir = gd; this.onGround = false; if (this.crouching) { this.crouching = false; this.h = STAND_H; } }
    this.gScale = gs;

    if (this.hidden) {
      if (!locked && (inp.pressed('interact') || inp.pressed('crouch'))) { this.hidden = false; audio.creak(); }
      this.vx = 0; this.vy = 0; this.updateAnim(dt, 'idle'); return;
    }

    const left = !locked && inp.isDown('left'), right = !locked && inp.isDown('right');
    const dir = (right ? 1 : 0) - (left ? 1 : 0);
    const down = !locked && inp.isDown('crouch'), up = !locked && inp.isDown('up');
    const sprint = !locked && inp.isDown('sprint');
    if (!locked && inp.pressed('jump')) this.buffer = P.buffer; else this.buffer = Math.max(0, this.buffer - dt);
    if (!locked && inp.pressed('light') && L.def.flashlight) { this.flashOn = !this.flashOn; audio.click(); }
    this.interactT = Math.max(0, this.interactT - dt); this.hurtT = Math.max(0, this.hurtT - dt); this.landT = Math.max(0, this.landT - dt); this.turnT = Math.max(0, this.turnT - dt);
    this.dropT = Math.max(0, this.dropT - dt);

    // ladders
    const lad = L.ladderAt(this);
    if (!this.climbing && lad && (up || (down && !this.onGround)) && !locked) { this.climbing = true; this.vx = 0; this.vy = 0; this.x = lad.x + lad.w / 2 - this.w / 2; this.setHeight(STAND_H); this.crouching = false; }
    if (this.climbing) {
      if (!lad) this.climbing = false;
      else if (dir !== 0 && this.y + this.h < lad.y + 44) { this.climbing = false; this.vy = -120; this.vx = dir * 200; }
      else {
        this.vy = ((down ? 1 : 0) - (up ? 1 : 0)) * P.climb; this.vx = 0;
        if (this.buffer > 0) { this.climbing = false; this.vy = -520 * this.gDir; this.vx = dir * 260 || this.facing * 200; this.buffer = 0; audio.jump(); }
        this.y += this.vy * dt;
        if (this.vy > 0) { const r = { x: this.x, y: this.y, w: this.w, h: this.h }; if (anyOverlap(r, L.solidList)) { this.y -= this.vy * dt; this.climbing = false; } }
        this.onGround = false; this.stepAcc += Math.abs(this.vy) * dt;
        if (this.stepAcc > 70) { this.stepAcc = 0; audio.step('metal', 0.2); }
        this.updateAnim(dt, 'climb'); return;
      }
    }

    // crouch (needs headroom to stand)
    if (this.gDir > 0) {
      const wantC = down && this.onGround;
      if (wantC && !this.crouching) { this.setHeight(CROUCH_H); this.crouching = true; }
      else if (!wantC && this.crouching) {
        const test = { x: this.x + 2, y: this.y + this.h - STAND_H, w: this.w - 4, h: STAND_H };
        if (!anyOverlap(test, L.solidList)) { this.setHeight(STAND_H); this.crouching = false; }
      }
    }

    // horizontal movement with momentum
    if (dir !== 0) { if (dir !== this.facing && this.onGround && Math.abs(this.vx) < 160) this.turnT = 0.12; this.facing = dir; this.heldT += dt; } else this.heldT = 0;
    const ramp = clamp((this.heldT - 0.25) / 0.6, 0, 1);
    let maxV = this.crouching ? P.sneak : sprint ? lerp(P.run, P.sprint, ramp) : lerp(P.walk, P.run, ramp);
    if (this.pushing) maxV = Math.min(maxV, 170);
    if (dir !== 0) {
      const a = (this.onGround ? P.accel : P.airAccel) * (Math.sign(this.vx) !== dir && this.vx !== 0 ? 2 : 1);
      this.vx = approach(this.vx, dir * maxV, a * dt);
    } else if (!(this.slope && this.slope.slide)) this.vx = approach(this.vx, 0, (this.onGround ? P.friction : 500) * dt);
    if (this.slope && this.slope.slide) this.vx = clamp(this.vx + Math.sign(this.slope.x2 - this.slope.x1) * Math.sign(this.slope.y2 - this.slope.y1) * 900 * dt, -720, 720);

    // jump (coyote + buffer + variable height)
    this.coyote = this.onGround ? P.coyote : Math.max(0, this.coyote - dt);
    if (this.buffer > 0 && this.coyote > 0) {
      if (this.crouching && down && L.platList.some((p) => p.active !== false && this.ground === p)) { this.dropT = 0.28; this.buffer = 0; this.coyote = 0; this.y += 2; }
      else { this.vy = -P.jump * this.gDir * Math.sqrt(Math.max(0.35, this.gScale)); this.buffer = 0; this.coyote = 0; this.onGround = false; this.jumpCutDone = false; audio.jump(); g.makeNoise(this.cx, this.cy, 0.25); }
    }
    if (!this.jumpCutDone && !inp.isDown('jump') && this.vy * this.gDir < 0) { this.vy *= P.jumpCut; this.jumpCutDone = true; }
    if (this.vy * this.gDir >= 0) this.jumpCutDone = true;
    this.lastVy = this.vy;
    stepGravity(this, dt, this.gScale);

    // push / pull boxes
    this.pushing = false; this.pulling = false;
    const holdE = !locked && inp.isDown('interact');
    if (this.onGround) for (const bx of L.boxes) {
      const sameRow = bx.y + bx.h > this.y + this.h - 30 && bx.y < this.y + this.h;
      if (!sameRow) continue;
      const gap = this.facing > 0 ? bx.x - (this.x + this.w) : this.x - (bx.x + bx.w);
      if (gap > -1 && gap < 6 && dir === this.facing && !holdE) {
        const dx = this.vx * dt * 0.72; bx.x += dx;
        if (anyOverlap(bx, L.solidList, bx) || L.boxHitsBox(bx)) { bx.x -= dx; this.vx = 0; } else { this.pushing = true; }
      } else if (gap > -1 && gap < 8 && holdE && dir === -this.facing) {
        const dx = this.vx * dt; bx.x += dx; this.pulling = true; this.vx = Math.sign(this.vx) * Math.min(Math.abs(this.vx), 150);
        if (anyOverlap(bx, L.solidList, bx)) bx.x -= dx;
      }
    }

    const wasGround = this.onGround;
    const r = moveBody(this, dt, L.solidList, L.platList, L.slopes, { stepUp: P.stepUp });
    // ledge assist
    if (r.hitX && !this.onGround && dir === this.facing && this.vy * this.gDir > -300 && this.gDir > 0) {
      const probe = { x: this.x + this.facing * 8, y: this.y, w: this.w, h: this.h };
      const s = anyOverlap(probe, L.solidList);
      if (s) { const lift = this.y + this.h - s.y; if (lift > 0 && lift < 48 && !anyOverlap({ x: probe.x, y: s.y - this.h - 1, w: this.w, h: this.h }, L.solidList)) { this.y = s.y - this.h - 1; this.x += this.facing * 10; this.vy = 0; } }
    }
    // landing
    if (this.onGround && !wasGround) {
      const v = Math.abs(this.lastVy);
      if (v > 420) {
        const pw = clamp((v - 420) / 900, 0, 1);
        this.landT = 0.1 + pw * 0.25; audio.land(pw, this.mat); g.makeNoise(this.cx, this.cy, 0.3 + pw * 0.7); g.cam.addTrauma(pw * 0.35);
        g.particles.emit(this.cx, this.feetY, { n: 4 + (pw * 8 | 0), rv: 90, vy: -30, life: 0.7, size: 2, a: 0.5, g: 50 });
        if (v > P.deathV) this.kill(g, 'fall');
        else if (v > P.stumbleV) { this.hurtT = 0.55; this.stun = 0.45; this.vx *= 0.25; audio.hurt(); g.cam.addTrauma(0.45); }
      }
    }
    if (this.onGround && this.ground && this.ground.mat) this.mat = this.ground.mat;
    // footsteps + noise
    if (this.onGround && Math.abs(this.vx) > 40) {
      this.stepAcc += Math.abs(this.vx) * dt;
      const stride = this.crouching ? 70 : 105;
      if (this.stepAcc > stride) {
        this.stepAcc = 0; const sp = Math.abs(this.vx), pw = this.crouching ? 0.06 : clamp(sp / 640, 0.15, 1);
        audio.step(this.mat, pw); g.makeNoise(this.cx, this.cy, this.crouching ? 0.05 : sp > 520 ? 0.9 : sp > 330 ? 0.55 : 0.3);
        if (!this.crouching && sp > 400) g.particles.emit(this.cx - this.facing * 10, this.feetY - 2, { rv: 20, vy: -12, life: 0.6, size: 1.6, a: 0.35 });
      }
    }
    // interact
    if (!locked && inp.pressed('interact')) {
      const it = L.findInteract(this);
      if (it) { it.use(g); this.interactT = 0.35; }
    }
    this.idleT = (Math.abs(this.vx) < 5 && this.onGround && dir === 0) ? this.idleT + dt : 0;
    // animation state
    let st = 'idle';
    const sp = Math.abs(this.vx);
    if (this.hurtT > 0) st = 'hurt';
    else if (!this.onGround) st = this.vy * this.gDir < 0 ? 'jump' : 'fall';
    else if (this.landT > 0.08) st = 'land';
    else if (this.crouching) st = sp > 20 ? 'sneak' : 'crouch';
    else if (this.pushing) st = 'push';
    else if (this.pulling) st = 'pull';
    else if (this.interactT > 0) st = 'interact';
    else if (sp > 30) st = sp > 540 ? 'sprint' : sp > 340 ? 'run' : 'walk';
    else if (this.turnT > 0) st = 'turn';
    else if (this.idleT > 5 && ((this.idleT * 0.4) % 3) < 1.2) st = 'look';
    if (this.spawnT > 0) st = 'respawn';
    this.updateAnim(dt, st);
  }
  updateAnim(dt, st) {
    this.animState = st;
    const sp = st === 'climb' ? Math.abs(this.vy) : Math.abs(this.vx);
    this.anim.update(dt, { state: st, speed: sp, facing: this.facing, spawnT: Math.max(0, this.spawnT) });
  }
  draw(ctx, alpha) {
    if (this.hidden) return;
    const x = lerpv(this.px, this.x, alpha) + this.w / 2, y = lerpv(this.py, this.y, alpha);
    const fy = this.gDir > 0 ? y + this.h : y;
    ctx.save();
    if (this.invuln > 0 && !this.dead && ((this.invuln * 14) | 0) % 2 === 0) ctx.globalAlpha = 0.6;
    ctx.shadowColor = 'rgba(255,255,255,0.55)'; ctx.shadowBlur = 10;
    this.anim.draw(ctx, x, fy, STYLE, { facing: this.facing, gDir: this.gDir, vx: this.vx });
    ctx.restore();
  }
}
const lerpv = (a, b, t) => a + (b - a) * t;
