// Game orchestrator: owns every subsystem and runs the fixed-step update / interpolated render.
import { VW, VH, clamp, approach, lerp } from './engine/physics.js';
import { GameLoop } from './engine/gameLoop.js';
import { Input } from './engine/input.js';
import { Camera } from './engine/camera.js';
import { Lighting } from './engine/lighting.js';
import { Particles } from './engine/particles.js';
import { Renderer } from './engine/renderer.js';
import { Player } from './entities/player.js';
import { Shadow } from './entities/shadow.js';
import { History } from './entities/shadowAI.js';
import { Level, loadLevelDef } from './systems/levelManager.js';
import { audio } from './systems/audioManager.js';
import { settings, keyName } from './systems/settings.js';
import * as save from './systems/saveSystem.js';
import { CATALOG, levelCounts, counts, NEED_B, NEED_C, memories } from './systems/collectibles.js';
import { state, resetLevelState } from './systems/gameState.js';
import { hud } from './ui/hud.js';
import { setFade, titleCard, showChoice, playEnding } from './ui/transitions.js';

const CHAPTERS = ['', 'CHAPTER I — THE AWAKENING', 'CHAPTER II — THE ABANDONED WORLD', 'CHAPTER III — THE HUNT', 'CHAPTER IV — THE OTHER SIDE'];

export class Game {
  constructor(canvas) {
    this.canvas = canvas; this.renderer = new Renderer(canvas); this.input = new Input(); this.cam = new Camera();
    this.lighting = new Lighting(); this.particles = new Particles(); this.player = new Player(); this.shadow = new Shadow(); this.hist = new History();
    this.level = null; this.time = 0; this.fx = { flash: 0, glitch: 0, wave: 0 }; this.noises = []; this.timers = [];
    this.paused = false; this.cutscene = false; this.fade = 1; this.fadeTarget = 0; this.fadeSpeed = 0.8; this.deadT = 0; this.finishing = false;
    this.fear = 0; this.darkness = 0; this.muffleTarget = 0; this.hold = false; this.titleArgs = null; this.scriptFocus = false; this.watchLevel = 0; this.onPause = null; this.running = false;
    this.loop = new GameLoop((dt) => this.update(dt), (a, dt) => this.render(a, dt), () => this.input.poll());
  }
  get state() { return state; }
  start() { this.running = true; this.loop.start(); }

  async load(n) {
    this.finishing = false; this.cutscene = false; resetLevelState(); state.level = n;
    const def = await loadLevelDef(n);
    this.level = new Level(def, this); const L = this.level;
    this.time = 0; this.hist.clear(); this.noises.length = 0; this.timers.length = 0; this.deadT = 0; this.fx = { flash: 0, glitch: 0, wave: 0 }; this.darkness = 0; this.fear = 0;
    this.player.reset(def.spawn.x, def.spawn.y); if (def.wake) { this.player.spawnT = 1.6; this.player.anim.rot = -1.52; } this.player.invuln = 1;
    this.lighting.quality = settings.quality; this.particles.setQuality(settings.quality);
    this.cam.setBounds(def.width, def.height); this.cam.targetZoom = this.cam.baseZoom = def.zoom || 1; this.cam.sway = def.camSway || 0; this.cam.pulse = def.camPulse || 0; this.cam.targetRot = 0; this.cam.clearFocus();
    this.cam.snap(this.player.cx, this.player.cy - 60);
    this.renderer.setLevel(L); audio.setProfile(def.audio || {});
    this.scriptFocus = false; this.resetShadow(true);
    hud.reset(); hud.title(CHAPTERS[def.chapter], `${String(n).padStart(2, '0')} · ${def.title.toUpperCase()}`); hud.objective(def.objective);
    save.setCurrent(n);
    if (L.script.init) L.script.init(this, L);
    this.fade = 1; this.fadeTarget = 0; this.fadeSpeed = 1.2;
    this.titleArgs = [CHAPTERS[def.chapter], def.title.toUpperCase(), 3400];
    if (!this.hold) titleCard(...this.titleArgs);
  }
  release() { this.hold = false; if (this.titleArgs) titleCard(...this.titleArgs); }
  resetShadow(initial) {
    const L = this.level, cfg = { ...(L.respawnShadow || L.def.shadow || { active: false }) };
    if (cfg.behind !== undefined) { cfg.x = this.player.cx - cfg.behind; }
    this.shadow.configure(cfg);
    if (cfg.behind !== undefined) this.shadow.place(cfg.x, cfg.y);
  }
  after(sec, fn) { this.timers.push({ t: sec, fn }); }
  makeNoise(x, y, l) { this.noises.push({ x, y, l, age: 0 }); }
  flash(a) { this.fx.flash = Math.max(this.fx.flash, a); }
  glitch(a) { this.fx.glitch = Math.max(this.fx.glitch, a); }
  say(t, ms) { hud.say(t, ms); }
  toast(t) { hud.toast(t); }
  objective(t) { hud.objective(t); }
  setCheckpoint(c) { state.checkpoint = { x: c.x + c.w / 2, y: c.y + c.h }; if (c.shadow) this.level.respawnShadow = c.shadow; audio.click(); hud.toast('— checkpoint —', 1400); }
  onCollect(c) {
    save.collect(c.id); const e = CATALOG[c.id]; audio.collect(); this.cam.addTrauma(0.1);
    this.particles.burst(c.x, c.y, 16, 160, 1.1, -30);
    if (e) { hud.toast(`${e.title.toUpperCase()} FOUND`); hud.say(e.text, 6500); }
    if (c.opens) { const d = this.level.doors.find((x) => x.id === c.opens); if (d) d.forced = true; }
    if (this.level.script.onCollect) this.level.script.onCollect(c, this, this.level);
  }
  setPaused(p) { this.paused = p; if (this.onPause) this.onPause(p); if (p) audio.setMuffle(0.7); else audio.setProfile(this.level.def.audio || {}); }
  restartLevel() { this.load(state.level); }
  die(cause) {
    const p = this.player; p.invuln = 0;
    if (p.kill(this, cause)) { save.addDeath(); this.deadT = 0; this.fear = 0; audio.setIntensity(0); }
  }
  respawn() {
    const L = this.level, cp = state.checkpoint || L.def.spawn, p = this.player;
    p.respawn(cp.x, cp.y); this.hist.clear(); this.noises.length = 0; this.time = Math.max(this.time, 0);
    for (const h of L.hazards) h.reset();
    for (const pl of L.platforms) if (pl.kind === 'collapse') { pl.state = 'idle'; pl.y = pl.y0; pl.active = true; }
    this.resetShadow(false); this.deadT = 0; this.darkness = 0; p.darkT = 0; audio.respawn(); this.cam.snap(p.cx, p.cy - 60);
    this.fadeTarget = 0; this.fadeSpeed = 1.4;
  }
  completeLevel() {
    if (this.finishing) return; this.finishing = true; this.cutscene = true; const n = state.level;
    if (this.level.script.onExit) { const r = this.level.script.onExit(this, this.level); if (r === false) { this.finishing = false; this.cutscene = false; return; } }
    save.completeLevel(n); audio.collect(); this.fadeTarget = 1; this.fadeSpeed = 1.2;
    setTimeout(() => { if (n >= 12) { location.href = 'index.html'; } else { this.load(n + 1); } }, 1500);
  }
  // ---- ending ----
  openEndingChoice() {
    this.cutscene = true; const mem = memories(), sym = counts().symbol;
    showChoice([
      { id: 'run', label: 'RUN', hint: 'Leave through the door. Do not look back.' },
      { id: 'remember', label: 'REMEMBER', hint: mem >= NEED_B ? 'Take the hand that is offered.' : `Locked — requires ${NEED_B} memories (you have ${mem}).`, locked: mem < NEED_B },
      { id: 'embrace', label: 'TAKE ITS PLACE', hint: sym >= NEED_C ? 'Stay in the dark so it can leave.' : `Locked — requires ${NEED_C} hidden symbols (you have ${sym}).`, locked: sym < NEED_C }
    ], (id) => this.finishGame(id));
  }
  finishGame(choice) {
    const kind = choice === 'run' ? 'A' : choice === 'remember' ? 'B' : 'C';
    save.setEnding(kind); save.completeLevel(12); this.fadeTarget = 1; this.fadeSpeed = 1.5;
    setTimeout(() => playEnding(kind, () => { location.href = 'index.html'; }), 1400);
  }

  update(dt) {
    const L = this.level; if (!L) return;
    const inp = this.input, p = this.player, sh = this.shadow;
    // fades
    this.fade = approach(this.fade, this.fadeTarget, dt * this.fadeSpeed); setFade(this.fade);
    if (inp.pressed('pause') && this.fade < 0.9 && !this.finishing) { this.setPaused(!this.paused); }
    if (this.paused || this.hold) { inp.endStep(); return; }
    this.time += dt; state.levelTime += dt;
    for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; t.t -= dt; if (t.t <= 0) { this.timers.splice(i, 1); t.fn(this); } }
    L.prepare(dt, this);
    this.lighting.build(L, p, this.time);
    p.frozen = this.cutscene;
    p.update(dt, this);
    this.hist.push({ t: this.time, x: p.cx, y: p.feetY, vx: p.vx, vy: p.vy, facing: p.facing, anim: p.animState });
    L.update(dt, this);
    sh.update(this, dt);
    // noise events age
    for (let i = this.noises.length - 1; i >= 0; i--) { this.noises[i].age += dt; if (this.noises[i].age > 0.3) this.noises.splice(i, 1); }
    // deaths
    if (!p.dead) {
      if (p.y > L.def.height + 250 || (p.gDir < 0 && p.y < -400)) this.die('fall');
      else if (sh.lethal() && sh.touches(p) && !p.hidden && p.invuln <= 0) this.die('shadow');
      if (L.inDarkZone(p) && this.lighting.lightAt(p.cx + p.facing * 70, p.cy, true) < 0.12) p.darkT += dt; else p.darkT = Math.max(0, p.darkT - dt * 1.5);
      this.darkness = clamp(p.darkT * 0.22, 0, 0.8);
      if (p.darkT > 1.4 && ((p.darkT * 3) | 0) !== (((p.darkT - dt) * 3) | 0)) audio.shadowWhisper();
      if (p.darkT > 3.6) this.die('darkness');
      if (L.exit && L.exitOpen && this.overlapExit(p)) this.completeLevel();
    } else {
      this.deadT += dt;
      if (this.deadT > 1.3 && this.fadeTarget < 1) { this.fadeTarget = 1; this.fadeSpeed = 2; }
      if (this.deadT > 1.9 && this.fade >= 0.99) this.respawn();
    }
    // effects
    this.fx.flash = Math.max(0, this.fx.flash - dt * 1.6); this.fx.glitch = Math.max(0, this.fx.glitch - dt * 1.4);
    this.fx.wave = L.def.wave ? 0.6 + Math.sin(this.time * 0.5) * 0.4 : 0;
    // camera: follow, and deliberately frame the Shadow during encounters
    if (!this.scriptFocus) {
      const dx = sh.cx - p.cx;
      if (sh.active && sh.alpha > 0.4 && Math.abs(dx) < 1100 && Math.abs(sh.cy - p.cy) < 500 && sh.ai.state !== 'COPYING' && (sh.ai.state === 'HUNTING' || sh.ai.state === 'WATCHING' || sh.ai.state === 'FOLLOWING')) this.cam.setFocus(p.cx + dx * 0.4, p.cy - 60, this.cam.baseZoom * 0.94, 0.55);
      else this.cam.clearFocus();
    }
    this.cam.targetZoom = this.cam.baseZoom * (1 - clamp(Math.abs(p.vx) - 430, 0, 210) / 210 * 0.04);
    this.cam.update(dt, { x: p.cx, y: p.cy }, p.facing, p.vx);
    // audio tension + muffle
    const tension = Math.max(sh.chase || 0, this.watchLevel * 0.6, p.darkT > 1 ? 0.5 : 0); this.watchLevel = 0;
    this.fear = lerp(this.fear, tension, 1 - Math.exp(-dt * 2)); audio.setIntensity(this.fear);
    const mz = Math.max(this.muffleTarget, L.def.audio ? (L.def.audio.muffle || 0) : 0); this.muffleTarget = 0;
    if (Math.abs(mz - (this.mt || 0)) > 0.01) { this.mt = mz; audio.setMuffle(mz); }
    audio.update(dt, this);
    this.particles.update(dt); this.particles.ambient(this.cam, dt, L.def.dust ?? 2.2);
    // HUD
    const c = levelCounts(state.level), tot = counts();
    hud.collect(`FOUND ${c.have}/${c.all}   ·   TOTAL ${tot.total}`);
    const it = L.interact; hud.prompt(it && !p.dead ? `[${keyName(settings.controls.interact[0])}]  ${it.prompt}` : '');
    inp.endStep();
  }
  overlapExit(p) { const e = this.level.exit; return p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y; }
  render(a) { if (this.level) this.renderer.frame(this, a); }
}
