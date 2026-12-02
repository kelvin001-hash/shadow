// Procedural Web Audio: no audio files needed. Never starts before a user gesture.
import { settings } from './settings.js';

class AudioManager {
  constructor() { this.ctx = null; this.ok = false; this.intensity = 0; this.muffle = 0; this.beatT = 0; this.knockT = 8; this.profile = {}; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.musicG = c.createGain(); this.sfxG = c.createGain();
      this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000;
      this.musicG.connect(this.lp); this.sfxG.connect(this.lp); this.lp.connect(this.master); this.master.connect(c.destination);
      const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
      // drone
      this.droneG = c.createGain(); this.droneG.gain.value = 0.5; this.droneG.connect(this.musicG);
      this.o1 = c.createOscillator(); this.o1.type = 'sawtooth'; this.o1.frequency.value = 55;
      this.o2 = c.createOscillator(); this.o2.type = 'sine'; this.o2.frequency.value = 82.6;
      this.dF = c.createBiquadFilter(); this.dF.type = 'lowpass'; this.dF.frequency.value = 160;
      this.lfo = c.createOscillator(); this.lfo.frequency.value = 0.07; this.lfoG = c.createGain(); this.lfoG.gain.value = 60;
      this.lfo.connect(this.lfoG); this.lfoG.connect(this.dF.frequency);
      this.o1.connect(this.dF); this.o2.connect(this.dF); this.dF.connect(this.droneG);
      // tension layer
      this.tenG = c.createGain(); this.tenG.gain.value = 0; this.tenG.connect(this.musicG);
      this.o3 = c.createOscillator(); this.o3.type = 'sawtooth'; this.o3.frequency.value = 110; this.o4 = c.createOscillator(); this.o4.type = 'sawtooth'; this.o4.frequency.value = 116.5;
      const tf = c.createBiquadFilter(); tf.type = 'lowpass'; tf.frequency.value = 500; this.o3.connect(tf); this.o4.connect(tf); tf.connect(this.tenG);
      // wind
      this.windG = c.createGain(); this.windG.gain.value = 0.0; this.windG.connect(this.sfxG);
      const ws = c.createBufferSource(); ws.buffer = buf; ws.loop = true; const wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 400; wf.Q.value = 0.6;
      this.wlfo = c.createOscillator(); this.wlfo.frequency.value = 0.11; const wg = c.createGain(); wg.gain.value = 250; this.wlfo.connect(wg); wg.connect(wf.frequency);
      ws.connect(wf); wf.connect(this.windG);
      // electrical buzz
      this.buzzG = c.createGain(); this.buzzG.gain.value = 0; this.buzzG.connect(this.sfxG);
      this.ob = c.createOscillator(); this.ob.type = 'square'; this.ob.frequency.value = 100; const bf = c.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 300; this.ob.connect(bf); bf.connect(this.buzzG);
      [this.o1, this.o2, this.lfo, this.o3, this.o4, ws, this.wlfo, this.ob].forEach((o) => o.start());
      this.ok = true; this.applyVolumes(); this.setProfile({});
    } catch (e) { this.ok = false; }
  }
  applyVolumes() {
    if (!this.ok) return; const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(settings.master, t, 0.05); this.musicG.gain.setTargetAtTime(settings.music, t, 0.05); this.sfxG.gain.setTargetAtTime(settings.sfx, t, 0.05);
  }
  setProfile(p) {
    this.profile = p; if (!this.ok) return; const t = this.ctx.currentTime;
    this.windG.gain.setTargetAtTime(p.wind || 0, t, 0.8); this.buzzG.gain.setTargetAtTime(p.buzz || 0, t, 0.8);
    this.o1.frequency.setTargetAtTime(p.drone || 55, t, 1); this.o2.frequency.setTargetAtTime((p.drone || 55) * 1.5, t, 1);
    this.setMuffle(p.muffle || 0);
  }
  setMuffle(v) { this.muffle = v; if (this.ok) this.lp.frequency.setTargetAtTime(20000 * Math.pow(1 - v, 3) + 400, this.ctx.currentTime, 0.2); }
  setIntensity(v) { this.intensity = v; if (this.ok) { const t = this.ctx.currentTime; this.tenG.gain.setTargetAtTime(v * 0.18, t, 0.3); this.dF.frequency.setTargetAtTime(160 + v * 300, t, 0.3); } }
  update(dt, g) {
    if (!this.ok) return;
    this.knockT -= dt;
    if (this.knockT <= 0) { this.knockT = 9 + Math.random() * 16; if (!(g && g.paused)) this.knock(); }
    if (this.intensity > 0.25) {
      this.beatT -= dt;
      if (this.beatT <= 0) { this.beatT = 1.0 - this.intensity * 0.55; this.thump(0.5 + this.intensity * 0.4); setTimeout(() => this.thump(0.3), 140); }
    }
  }
  tone(f, dur, o = {}) {
    if (!this.ok) return; const c = this.ctx, t = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator(), g = c.createGain(); osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f * o.slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.gain || 0.2, t + (o.atk || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.bus || this.sfxG); osc.start(t); osc.stop(t + dur + 0.05);
  }
  noise(dur, o = {}) {
    if (!this.ok) return; const c = this.ctx, t = c.currentTime + (o.delay || 0);
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.value = o.freq || 800; f.Q.value = o.q || 1;
    const g = c.createGain(); g.gain.setValueAtTime(o.gain || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfxG); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  step(mat = 'concrete', power = 0.5) {
    const v = 0.05 + power * 0.18;
    if (mat === 'wood') { this.noise(0.09, { freq: 380, q: 1.2, gain: v * 1.4, type: 'lowpass' }); this.tone(90, 0.08, { gain: v, type: 'triangle' }); }
    else if (mat === 'metal') { this.noise(0.1, { freq: 2200, q: 6, gain: v }); this.tone(520, 0.12, { gain: v * 0.35, type: 'triangle' }); }
    else if (mat === 'tile') { this.noise(0.05, { freq: 1800, q: 2, gain: v * 1.1 }); }
    else if (mat === 'dirt') { this.noise(0.12, { freq: 260, q: 0.7, gain: v * 1.3, type: 'lowpass' }); }
    else { this.noise(0.06, { freq: 700, q: 1.5, gain: v * 1.2 }); }
  }
  jump() { this.noise(0.12, { freq: 500, q: 0.8, gain: 0.06 }); this.tone(180, 0.1, { gain: 0.05, slide: 1.5, type: 'triangle' }); }
  land(p = 0.5, mat = 'concrete') { this.noise(0.18, { freq: 200, q: 0.6, gain: 0.12 + p * 0.3, type: 'lowpass' }); this.step(mat, 0.4 + p); }
  door() { this.tone(70, 0.9, { type: 'sawtooth', gain: 0.07, slide: 1.7, atk: 0.2 }); this.noise(0.8, { freq: 900, q: 8, gain: 0.04 }); }
  click() { this.tone(900, 0.04, { type: 'square', gain: 0.06 }); this.tone(500, 0.06, { type: 'square', gain: 0.05, delay: 0.04 }); }
  collect() { [880, 1320, 1760].forEach((f, i) => this.tone(f, 1.2, { gain: 0.07, delay: i * 0.09 })); }
  knock() { const n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) { this.tone(95, 0.12, { gain: 0.16, delay: i * 0.28, type: 'triangle' }); this.noise(0.08, { freq: 300, gain: 0.1, delay: i * 0.28, type: 'lowpass' }); } }
  thump(v = 0.5) { this.tone(52, 0.25, { gain: v * 0.5, bus: this.musicG, slide: 0.6 }); }
  hurt() { this.noise(0.25, { freq: 250, gain: 0.3, type: 'lowpass' }); this.tone(120, 0.3, { gain: 0.1, slide: 0.5 }); }
  death() { this.noise(1.0, { freq: 120, gain: 0.35, type: 'lowpass' }); this.tone(220, 1.4, { type: 'sawtooth', gain: 0.1, slide: 0.25 }); }
  respawn() { this.tone(110, 1.5, { gain: 0.08, slide: 2.2, atk: 0.6 }); }
  shadowWhisper() { this.noise(1.2, { freq: 3200, q: 14, gain: 0.05 }); this.tone(66, 1.4, { type: 'sawtooth', gain: 0.05, slide: 0.7, atk: 0.4 }); }
  shadowShriek() { this.tone(900, 0.9, { type: 'sawtooth', gain: 0.1, slide: 0.35 }); this.tone(1300, 0.8, { type: 'square', gain: 0.05, slide: 0.3 }); this.noise(0.9, { freq: 2500, q: 2, gain: 0.15 }); }
  creak() { this.tone(240, 0.7, { type: 'sawtooth', gain: 0.025, slide: 1.4, atk: 0.2 }); }
  zap() { this.noise(0.15, { freq: 4000, q: 1, gain: 0.12 }); }
}
export const audio = new AudioManager();
