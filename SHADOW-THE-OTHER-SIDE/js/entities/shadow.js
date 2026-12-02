import { RigAnimator } from './playerAnimation.js';
import { ShadowAI, S } from './shadowAI.js';
import { overlap } from '../engine/collision.js';

const STYLE = { near: '#000', far: '#030303', rim: 'rgba(210,210,210,0.22)', eye: '#fff', scarf: null };

export class Shadow {
  constructor() {
    this.w = 54; this.h = 210; this.x = -500; this.y = 0; this.px = 0; this.py = 0; this.vx = 0; this.vy = 0; this.facing = 1;
    this.alpha = 0; this.active = false; this.ghost = false; this.onGround = false; this.gDir = 1; this.cfg = {};
    this.anim = new RigAnimator('shadow'); this.ai = new ShadowAI(this); this.animState = 'idle'; this.speed = 0; this.glitchT = 0; this.chase = 0; this.litNow = 0;
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  place(fx, fy) { this.x = fx - this.w / 2; this.y = fy - this.h; this.px = this.x; this.py = this.y; this.vx = 0; this.vy = 0; }
  // Level scripts call this: configure({x,y,state,aggr,delay,inacc,kills,patrol,spots,...})
  configure(c) {
    this.cfg = { aggr: 0.2, kills: false, ...c };
    this.ai.reset(); this.ghost = false; this.active = c.active !== false;
    this.alpha = c.visible === false ? 0 : (c.state === 'AMBUSHING' ? 0 : 1);
    if (c.x !== undefined) this.place(c.x, c.y);
    this.ai.home = c.home || (c.state === S.COPYING ? S.COPYING : c.state || S.WATCHING);
    if (c.state) this.ai.set(c.state, { force: true, home: this.ai.home });
    if (c.hideT) this.ai.hideT = c.hideT;
  }
  setState(s, o) { this.active = true; this.ai.set(s, o); }
  get hurtbox() { return { x: this.x + 10, y: this.y + 24, w: this.w - 20, h: this.h - 40 }; }
  lethal() {
    if (!this.active || this.alpha < 0.6) return false;
    const st = this.ai.state, c = this.cfg;
    if (st === S.COPYING) return !!c.copyKills;
    if (!c.kills) return false;
    return st === S.HUNTING || st === S.PATROLLING || st === S.SEARCHING || (st === S.FOLLOWING && !!c.followKills);
  }
  touches(p) { return overlap(this.hurtbox, p); }
  update(g, dt) {
    this.px = this.x; this.py = this.y;
    this.ai.update(g, dt);
    this.anim.update(dt, { state: this.animState, speed: this.speed, facing: this.facing, stretch: this.animState === 'lunge' || this.animState === 'stretch' ? 1.5 : 1 });
  }
  draw(ctx, a, t) {
    if (!this.active || this.alpha < 0.02) return;
    const x = this.px + (this.x - this.px) * a + this.w / 2, y = this.py + (this.y - this.py) * a + this.h;
    const ag = this.cfg.aggr || 0;
    ctx.save();
    this.anim.draw(ctx, x, y, STYLE, { facing: this.facing, gDir: 1, alpha: this.alpha * (0.88 + 0.12 * Math.sin(t * 9)), distort: 0.25 + ag * 0.75, glitch: this.glitchT > 0 ? 1 : (this.ai.state === S.COPYING && (this.cfg.inacc || 0) > 0.5 ? 0.35 : 0), armStretch: this.animState === 'stretch' || this.animState === 'lunge' ? 1 : 0, vx: this.vx });
    ctx.restore();
  }
}
