// State-machine brain for the Shadow + the player-history recorder that powers "The Other You".
import { PHYS, clamp, rand, approach, stepGravity } from '../engine/physics.js';
import { moveBody, rayRect } from '../engine/collision.js';
import { audio } from '../systems/audioManager.js';

export const S = { WATCHING: 'WATCHING', COPYING: 'COPYING', PATROLLING: 'PATROLLING', FOLLOWING: 'FOLLOWING', SEARCHING: 'SEARCHING', HUNTING: 'HUNTING', AMBUSHING: 'AMBUSHING', HIDING: 'HIDING', RETREATING: 'RETREATING' };

export class History {
  constructor() { this.a = []; }
  clear() { this.a.length = 0; }
  push(s) { this.a.push(s); if (this.a.length > 1500) this.a.splice(0, 300); }
  sample(t) {
    const a = this.a; if (!a.length) return null;
    if (t <= a[0].t) return a[0];
    for (let i = a.length - 1; i >= 0; i--) if (a[i].t <= t) return a[i];
    return a[0];
  }
}

export class ShadowAI {
  constructor(sh) { this.sh = sh; this.reset(); }
  reset() {
    this.state = S.WATCHING; this.t = 0; this.timer = 0; this.after = null; this.home = S.WATCHING; this.lastKnown = null;
    this.phase = 0; this.hideT = 2.5; this.lostT = 0; this.nextBreak = 6; this.burst = 0; this.pauseT = 0; this.patDir = 1; this.amb = null; this.seenHunt = false; this.freeze = false;
  }
  set(s, o = {}) {
    if (this.state === s && !o.force) return;
    this.state = s; this.t = 0; this.phase = 0; Object.assign(this, { timer: 0, after: null, phaseT: 0 }, o);
    const sh = this.sh; sh.ghost = s === S.COPYING; sh.glitchT = 0.4;
    if (s === S.HUNTING && !this.seenHunt) { this.seenHunt = true; audio.shadowWhisper(); }
  }
  detectRange(g) {
    const pl = g.player, a = this.sh.cfg.aggr || 0;
    let r = 420 + a * 380;
    if (g.lighting.lightAt(pl.cx, pl.cy, false) > 0.45) r *= 1.5;
    if (pl.crouching) r *= 0.5; if (pl.hidden) r = 0;
    return r;
  }
  canSee(g) {
    const sh = this.sh, pl = g.player; if (pl.hidden || pl.dead) return false;
    const dx = pl.cx - sh.cx, dy = pl.cy - sh.cy, d = Math.hypot(dx, dy);
    if (d > this.detectRange(g)) return false;
    for (const o of g.level.solidList) if (rayRect(sh.cx, sh.cy - 20, dx, dy - 20 + 20, o) < 0.98) return false;
    return true;
  }
  move(dir, speed, dt, g, canJump) {
    const sh = this.sh;
    if (dir !== 0) { sh.facing = dir; sh.vx = approach(sh.vx, dir * speed, 2600 * dt); } else sh.vx = approach(sh.vx, 0, 2200 * dt);
    if (canJump && sh.onGround && dir !== 0) {
      const ahead = sh.cx + dir * 56;
      if (sh.blockedX || (!g.level.groundAt(ahead, sh.y + sh.h + 14) && Math.abs(g.player.cx - sh.cx) > 160)) { sh.vy = -980; sh.onGround = false; }
      else if (g.player.y + g.player.h < sh.y + sh.h - 120 && Math.abs(g.player.cx - sh.cx) < 260 && sh.onGround) sh.vy = -1000;
    }
  }
  relocate(g) {
    const sh = this.sh, pl = g.player, spots = sh.cfg.spots || [];
    let best = null, bd = -1;
    const cand = spots.filter((p) => (sh.cfg.behindOnly ? p.x < pl.cx - 600 : Math.abs(p.x - pl.cx) > 650)).sort(() => Math.random() - 0.5);
    if (cand.length) best = cand[0];
    else for (const p of spots) { const d = sh.cfg.behindOnly ? pl.cx - p.x : Math.abs(p.x - pl.cx); if (d > bd) { bd = d; best = p; } }
    if (!best) { const dir = Math.random() < 0.5 ? -1 : 1; best = { x: clamp(pl.cx + dir * 900, 80, g.level.def.width - 80), y: sh.cfg.groundY || sh.y + sh.h }; }
    sh.place(best.x, best.y);
  }
  update(g, dt) {
    const sh = this.sh, pl = g.player, L = g.level, cfg = sh.cfg, aggr = cfg.aggr || 0;
    this.t += dt; sh.glitchT = Math.max(0, (sh.glitchT || 0) - dt);
    if (!sh.active) { sh.alpha = 0; return; }
    const dx = pl.cx - sh.cx, dist = Math.abs(dx), faceP = Math.sign(dx) || sh.facing;
    let anim = 'idle', speed = 0;
    if (this.timer > 0) { this.timer -= dt; if (this.timer <= 0 && this.after) this.set(this.after); }
    // reaction to bright light (not while copying)
    const lit = L.lighting.lightAt(sh.cx, sh.cy - 40, true);
    sh.litNow = lit;
    if (lit > 0.6 && !cfg.lightImmune && [S.HUNTING, S.PATROLLING, S.FOLLOWING, S.SEARCHING].includes(this.state)) this.set(S.RETREATING, { after: S.HIDING });
    // sound reaction
    if ([S.WATCHING, S.PATROLLING, S.FOLLOWING].includes(this.state) && cfg.hears !== false) {
      for (const n of g.noises) if (n.age < 0.1 && Math.hypot(n.x - sh.cx, n.y - sh.cy) < n.l * 750 * (0.5 + aggr)) { this.lastKnown = n.x; if (this.state !== S.FOLLOWING) this.set(S.SEARCHING); break; }
    }
    const huntSpeed = (300 + aggr * 280) * (this.burst > 0 ? 1.25 : 1) * (cfg.speedMul || 1);
    switch (this.state) {
      case S.WATCHING: {
        sh.alpha = approach(sh.alpha, 1, dt * 2); sh.facing = faceP; sh.vx = approach(sh.vx, 0, 2000 * dt);
        anim = (this.t % 7) > 5 ? 'tilt' : 'idle';
        if (dist < (cfg.watchRadius || 340) * (1 - aggr * 0.3) && sh.alpha > 0.5) this.set(S.HIDING, { after: this.home === S.COPYING ? S.WATCHING : this.home });
        if (cfg.huntOnSee && this.canSee(g)) this.set(S.HUNTING);
        break; }
      case S.COPYING: {
        sh.ghost = true; sh.alpha = approach(sh.alpha, 1, dt * 1.5);
        const inacc = cfg.inacc || 0;
        const d = (cfg.delay || 3) + inacc * 0.9 * Math.sin(g.time * 0.9);
        const smp = g.time > d ? g.hist.sample(g.time - d) : null;
        if (!smp) { anim = 'idle'; sh.facing = faceP; break; }
        const mir = cfg.mirrorX !== undefined;
        const nx = (mir ? 2 * cfg.mirrorX - smp.x : smp.x + (cfg.offsetX || 0)) + inacc * (Math.sin(g.time * 0.8) * 70 + Math.sin(g.time * 2.3) * 20);
        sh.x = nx - sh.w / 2; sh.y = smp.y - sh.h + (cfg.offsetY || 0); sh.facing = mir ? -smp.facing : smp.facing; sh.vx = smp.vx * (mir ? -1 : 1);
        const m = smp.anim; speed = Math.abs(smp.vx);
        anim = m === 'crouch' || m === 'sneak' ? 'walk' : m === 'sprint' ? (inacc > 0.5 ? 'crawl' : 'run') : m === 'jump' || m === 'fall' ? 'stretch' : m === 'idle' ? 'idle' : m;
        if (!POSEOK.has(anim)) anim = speed > 30 ? 'walk' : 'idle';
        if (inacc > 0.4 && (this.t * 0.7 + inacc * 9) % 5 < 0.6) anim = 'tilt';
        if (inacc > 0.45) { this.nextBreak -= dt; if (this.nextBreak <= 0) { this.nextBreak = rand(7, 12) / (0.5 + inacc); sh.glitchT = 0.6; this.set(inacc > 0.8 ? S.FOLLOWING : S.WATCHING, { after: S.COPYING, timer: rand(3, 5), home: S.COPYING }); } }
        break; }
      case S.PATROLLING: {
        sh.alpha = approach(sh.alpha, 1, dt * 2);
        const pat = cfg.patrol || [sh.cx - 300, sh.cx + 300], goal = this.patDir > 0 ? pat[1] : pat[0];
        if (this.pauseT > 0) { this.pauseT -= dt; this.move(0, 0, dt, g); anim = 'tilt'; }
        else { this.move(Math.sign(goal - sh.cx), 120 + aggr * 60, dt, g); speed = Math.abs(sh.vx); anim = 'walk'; if (Math.abs(goal - sh.cx) < 20) { this.patDir *= -1; this.pauseT = 1.5; } }
        if (this.canSee(g)) { this.lastKnown = pl.cx; this.set(S.HUNTING); }
        break; }
      case S.FOLLOWING: {
        sh.alpha = approach(sh.alpha, 1, dt * 2);
        const gap = cfg.followGap || 380, away = Math.sign(sh.cx - pl.cx) || 1, looking = pl.facing === away && dist < 1000;
        sh.facing = faceP;
        if (looking) { this.move(0, 0, dt, g); anim = 'tilt'; }
        else if (dist > gap) { this.move(faceP, 210 + aggr * 120, dt, g, true); speed = Math.abs(sh.vx); anim = speed > 260 ? 'run' : 'walk'; }
        else if (dist < gap * 0.8) { this.move(-faceP, 80, dt, g); speed = Math.abs(sh.vx); anim = 'walk'; }
        else this.move(0, 0, dt, g);
        if (cfg.followHunts && !looking && dist < gap * 0.9 && aggr > 0.5) this.set(S.HUNTING);
        break; }
      case S.SEARCHING: {
        sh.alpha = approach(sh.alpha, 1, dt * 2);
        const tx = this.lastKnown ?? pl.cx, ddx = tx - sh.cx;
        if (Math.abs(ddx) > 30 && this.phase === 0) { this.move(Math.sign(ddx), 150 + aggr * 90, dt, g, true); speed = Math.abs(sh.vx); anim = speed > 200 ? 'run' : 'walk'; }
        else { this.phase = 1; if (!this.phaseT) this.phaseT = this.t; this.move(0, 0, dt, g); anim = (this.t * 1.5) % 3 < 1.5 ? 'tilt' : 'idle'; sh.facing = (Math.sin(this.t * 1.2) > 0) ? 1 : -1; if (this.t > this.phaseT + 4.5) this.set(this.home === S.COPYING ? S.WATCHING : this.home); }
        if (this.canSee(g)) this.set(S.HUNTING);
        break; }
      case S.HUNTING: {
        sh.alpha = approach(sh.alpha, 1, dt * 3); this.burst = Math.max(0, this.burst - dt);
        const see = this.canSee(g); if (see) { this.lastKnown = pl.cx; this.lostT = 0; } else this.lostT += dt;
        const rel = cfg.relentless, tx = (see || rel) ? pl.cx : (this.lastKnown ?? pl.cx), ddx = tx - sh.cx;
        this.move(Math.abs(ddx) > 12 ? Math.sign(ddx) : 0, huntSpeed, dt, g, true); speed = Math.abs(sh.vx);
        anim = Math.abs(ddx) < 150 && see && dist < 170 ? 'lunge' : speed > 400 ? 'crawl' : speed > 250 ? 'sprint' : 'run';
        if (anim === 'sprint' && aggr > 0.55) anim = 'crawl';
        if (!see && !rel && this.lostT > 5) { this.phaseT = 0; this.set(S.SEARCHING); }
        this.blockT = sh.blockedX ? (this.blockT || 0) + dt : 0;
        if (this.blockT > 1.2) { const pr = { x: sh.x + sh.facing * 40, y: sh.y, w: sh.w, h: sh.h }; const dr = L.doors.find((d) => d.rect && d.open < 0.9 && pr.x < d.x + d.w && pr.x + pr.w > d.x && pr.y < d.y + d.h && pr.y + pr.h > d.y); if (dr) { dr.forced = true; audio.knock(); g.cam.addTrauma(0.5); this.blockT = 0; } }
        if (pl.hidden && Math.abs(ddx) < 60) { this.phaseT = 0; this.set(S.SEARCHING); }
        break; }
      case S.AMBUSHING: {
        const a = this.amb || cfg.ambush && cfg.ambush[0];
        if (!a) { this.set(S.WATCHING); break; }
        if (this.t < 0.05) { sh.place(a.x, a.y); sh.alpha = 0; }
        sh.alpha = 0; sh.vx = 0;
        if (Math.abs(pl.cx - a.x) < (a.r || 320) && !pl.hidden) { sh.alpha = 1; sh.glitchT = 0.8; this.burst = 1.4; audio.shadowShriek(); g.cam.addTrauma(0.55); g.flash(0.5); this.set(S.HUNTING); }
        break; }
      case S.HIDING: {
        if (this.phase === 0) { sh.alpha = approach(sh.alpha, 0, dt * 2.2); sh.vx = approach(sh.vx, 0, 2000 * dt); if (sh.alpha <= 0.01) { this.relocate(g); this.phase = 1; this.t = 0; } }
        else if (this.phase === 1) { sh.alpha = 0; if (this.t > this.hideT) { this.phase = 2; } }
        else { sh.alpha = approach(sh.alpha, 1, dt * 1.6); sh.facing = faceP; if (sh.alpha >= 1) this.set(this.after || S.WATCHING); }
        break; }
      case S.RETREATING: {
        sh.alpha = approach(sh.alpha, 0, dt * 0.9); this.move(-faceP, 300, dt, g); speed = Math.abs(sh.vx); anim = 'crawl';
        if (sh.alpha < 0.05 || this.t > 2.5) this.set(this.after || S.HIDING, { after: this.home === S.COPYING ? S.WATCHING : this.home });
        break; }
    }
    // crawling shadows are shorter (fit narrow passages)
    { const want = anim === 'crawl' ? 110 : 210; if (sh.h !== want && !sh.ghost) { if (want < sh.h) { sh.y += sh.h - want; sh.h = want; } else { const t2 = { x: sh.x, y: sh.y - (want - sh.h), w: sh.w, h: want }; if (!L.solidList.some((o) => t2.x < o.x + o.w && t2.x + t2.w > o.x && t2.y < o.y + o.h && t2.y + t2.h > o.y)) { sh.y = t2.y; sh.h = want; } } } else if (sh.ghost && sh.h !== 210) { sh.y += sh.h - 210; sh.h = 210; } }
    // physics (the Shadow is a ghost while copying)
    if (!sh.ghost) {
      stepGravity(sh, dt);
      const r = moveBody(sh, dt, L.solidList, L.platList, L.slopes, { stepUp: 30 });
      sh.blockedX = r.hitX;
      if (sh.y > L.def.height + 400) this.relocate(g);
    } else { sh.onGround = true; }
    sh.animState = anim; sh.speed = speed;
    // proximity-based tension
    sh.chase = (this.state === S.HUNTING && sh.alpha > 0.5) ? clamp(1.1 - dist / 1200, 0.25, 1) : 0;
  }
}
const POSEOK = new Set(['idle', 'walk', 'run', 'sprint', 'crawl', 'tilt', 'stretch', 'lunge', 'look', 'turn', 'land', 'hurt', 'push', 'pull', 'interact', 'climb']);
