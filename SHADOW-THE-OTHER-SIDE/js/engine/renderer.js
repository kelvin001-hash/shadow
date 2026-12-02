// Frame composition: parallax -> world -> entities -> glow -> fog -> lighting -> post FX.
import { VW, VH, rng } from './physics.js';
import { settings } from '../systems/settings.js';
import { buildLayers, initMats, MATS, themeOf, drawProp, drawGlyph, MARG } from './environment.js';

export class Renderer {
  constructor(cv) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.scale = 1; this.layers = []; this.fogT = 0;
    initMats();
    const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    this.grain = mkc(256, 256);
    const gx = this.grain.getContext('2d'), id = gx.createImageData(256, 256), r = rng(9);
    for (let i = 0; i < id.data.length; i += 4) { const v = (r() * 255) | 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    gx.putImageData(id, 0, 0);
    this.fog = mkc(1024, 256); const fx = this.fog.getContext('2d'), fr = rng(5);
    for (let i = 0; i < 26; i++) { const x = fr() * 1024, y = 60 + fr() * 140, rr = 60 + fr() * 140, g = fx.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); fx.fillStyle = g; fx.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    this.bloom = mkc(480, 270); this.bctx = this.bloom.getContext('2d');
    this.resize(); addEventListener('resize', () => this.resize());
  }
  resize() {
    const q = settings.quality; this.scale = q === 'low' ? 0.5 : q === 'medium' ? 0.75 : 1;
    this.cv.width = Math.round(VW * this.scale); this.cv.height = Math.round(VH * this.scale);
    const k = Math.min(innerWidth / VW, innerHeight / VH);
    this.cv.style.width = Math.floor(VW * k) + 'px'; this.cv.style.height = Math.floor(VH * k) + 'px';
  }
  setLevel(L) { this.layers = buildLayers(L.def, settings.quality); this.layerKey = settings.quality; }

  frame(g, a) {
    const ctx = this.ctx, s = this.scale, L = g.level, cam = g.cam, t = g.time, view = cam.view();
    if (this.layerKey !== settings.quality) { this.resize(); this.setLevel(L); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, this.cv.width, this.cv.height);
    cam.prepare(a);
    ctx.setTransform(s, 0, 0, s, 0, 0);
    const th = themeOf(L.def), bg = ctx.createLinearGradient(0, 0, 0, VH); bg.addColorStop(0, th.bg[0]); bg.addColorStop(1, th.bg[1]); ctx.fillStyle = bg; ctx.fillRect(0, 0, VW, VH);
    cam.apply(ctx, s);
    for (const l of this.layers) if (!l.fg) this.layer(ctx, l, cam);
    for (const p of L.props) if (!p.fg && this.vis(p, view)) drawProp(ctx, p, t);
    this.mirrorGlass(ctx, L, g, t);
    this.world(ctx, L, g, t, view);
    for (const h of L.hazards) h.draw(ctx, g, t);
    g.shadow.draw(ctx, a, t); g.player.draw(ctx, a);
    g.particles.draw(ctx);
    for (const p of L.props) if (p.fg && this.vis(p, view)) drawProp(ctx, p, t);
    for (const l of this.layers) if (l.fg) this.layer(ctx, l, cam);
    g.lighting.glow(ctx);
    // fog (lit by the lighting pass that follows)
    ctx.setTransform(s, 0, 0, s, 0, 0); this.fogT += 0.016;
    const fa = (L.def.fog ?? 0.5);
    if (fa > 0) for (let i = 0; i < 2; i++) { ctx.globalAlpha = 0.5 * fa * (i ? 0.7 : 1); const off = ((this.fogT * (14 + i * 9) + cam.rx * (0.15 + i * 0.1)) % 1920); ctx.drawImage(this.fog, -off, 380 + i * 170, 1920, 620); ctx.drawImage(this.fog, 1920 - off, 380 + i * 170, 1920, 620); }
    ctx.globalAlpha = 1;
    g.lighting.render(ctx, cam, s);
    this.post(ctx, g, t);
  }
  vis(p, v) { const x = p.x, y = p.y; return x > v.x - 600 && x < v.x + v.w + 600 && y > v.y - 800 && y < v.y + v.h + 800; }
  layer(ctx, l, cam) {
    const f = l.f, x = cam.rx * (1 - f) - MARG, y = (cam.ry - VH / 2) * (1 - f) * 0.5 - 300 + (cam.ry - VH / 2) * 0 ;
    ctx.drawImage(l.cv, x, y, l.cv.width * 2, l.cv.height * 2);
  }
  world(ctx, L, g, t, v) {
    const inV = (x, y, w, h) => x + w > v.x && x < v.x + v.w && y + h > v.y && y < v.y + v.h;
    // gravity zones tint
    for (const z of L.gravZones) { ctx.fillStyle = z.g < 0 ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.02)'; ctx.fillRect(z.x, z.y, z.w, z.h); ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.setLineDash([10, 14]); ctx.strokeRect(z.x, z.y, z.w, z.h); ctx.setLineDash([]); }
    for (const z of L.darkZones) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(z.x, z.y, z.w, z.h); }
    // slopes
    for (const s of L.slopes) { ctx.fillStyle = MATS.concrete; ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.lineTo(s.x2, Math.max(s.y1, s.y2) + 40); ctx.lineTo(s.x1, Math.max(s.y1, s.y2) + 40); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke(); }
    // ladders
    for (const l of L.ladders) { ctx.strokeStyle = '#555'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(l.x + 6, l.y); ctx.lineTo(l.x + 6, l.y + l.h); ctx.moveTo(l.x + l.w - 6, l.y); ctx.lineTo(l.x + l.w - 6, l.y + l.h); ctx.stroke(); ctx.lineWidth = 3; for (let y = l.y + 14; y < l.y + l.h; y += 30) { ctx.beginPath(); ctx.moveTo(l.x + 6, y); ctx.lineTo(l.x + l.w - 6, y); ctx.stroke(); } }
    // lockers
    for (const k of L.lockers) { ctx.fillStyle = '#171717'; ctx.fillRect(k.x, k.y - 170, 70, 170); ctx.strokeStyle = '#555'; ctx.lineWidth = 3; ctx.strokeRect(k.x, k.y - 170, 70, 170); ctx.fillStyle = '#777'; for (let i = 0; i < 4; i++) ctx.fillRect(k.x + 18, k.y - 150 + i * 7, 34, 2); }
    // solids
    for (const s of L.solids) {
      if (s.hidden || !inV(s.x, s.y, s.w, s.h)) continue;
      ctx.fillStyle = MATS[s.mat || 'concrete'] || '#222'; ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(s.x, s.y, s.w, 2);
      if (!s.noedge) { const gr = ctx.createLinearGradient(0, s.y, 0, s.y + Math.min(60, s.h)); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); }
    }
    // platforms
    for (const p of L.platforms) {
      if (!inV(p.x - 40, p.y - 40, p.w + 80, p.h + 400)) continue;
      if (p.kind === 'swing' || p.chain) { ctx.strokeStyle = '#444'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x + 8, 0); ctx.lineTo(p.x + 8, p.y); ctx.moveTo(p.x + p.w - 8, 0); ctx.lineTo(p.x + p.w - 8, p.y); ctx.stroke(); }
      if ((p.kind === 'lit' || p.kind === 'dark')) ctx.globalAlpha = 0.15 + 0.85 * (p.vis || 0);
      if (p.kind === 'collapse' && p.state === 'gone') continue;
      const sh = p.kind === 'collapse' && p.state === 'shake' ? Math.sin(t * 90) * 2 : 0;
      ctx.fillStyle = MATS[p.mat || 'wood'] || '#2a2a2a'; ctx.fillRect(p.x + sh, p.y, p.w, p.h);
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(p.x + sh, p.y, p.w, 2);
      ctx.globalAlpha = 1;
    }
    // doors
    for (const d of L.doors) {
      if (d.open > 0.97) continue;
      const y = d.y - d.h * d.open;
      ctx.fillStyle = d.secret ? (MATS.concrete) : '#1d1d1d'; ctx.fillRect(d.x, y, d.w, d.h);
      if (!d.secret) { ctx.strokeStyle = '#666'; ctx.lineWidth = 3; ctx.strokeRect(d.x + 2, y + 2, d.w - 4, d.h - 4); ctx.fillStyle = 'rgba(255,255,255,0.18)'; for (let yy = y + 20; yy < y + d.h - 10; yy += 40) ctx.fillRect(d.x + 8, yy, d.w - 16, 3); }
    }
    // boxes
    for (const b of L.boxes) { ctx.fillStyle = MATS.wood; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = '#6a6a6a'; ctx.lineWidth = 3; ctx.strokeRect(b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3); ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + b.w, b.y + b.h); ctx.moveTo(b.x + b.w, b.y); ctx.lineTo(b.x, b.y + b.h); ctx.stroke(); }
    // switches
    for (const s of L.switches) {
      if (s.kind === 'plate') { const dn = s.pressed ? 6 : 0; ctx.fillStyle = '#2d2d2d'; ctx.fillRect(s.x, s.y - 14 + dn, s.w || 90, 14 - dn); ctx.fillStyle = s.active ? '#fff' : '#777'; ctx.fillRect(s.x + 4, s.y - 14 + dn, (s.w || 90) - 8, 3); }
      else if (s.kind === 'sensor') { ctx.strokeStyle = s.active ? '#fff' : '#666'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.x, s.y, 22, 0, 7); ctx.stroke(); ctx.fillStyle = s.active ? '#fff' : 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(s.x, s.y, 9 + (s.active ? Math.sin(t * 8) : 0), 0, 7); ctx.fill(); }
      else { ctx.fillStyle = '#2a2a2a'; ctx.fillRect(s.x - 22, s.y - 14, 44, 14); ctx.strokeStyle = s.active ? '#fff' : '#8a8a8a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s.x, s.y - 14); ctx.lineTo(s.x + (s.active ? 28 : -28), s.y - 58); ctx.stroke(); ctx.fillStyle = s.active ? '#fff' : '#888'; ctx.beginPath(); ctx.arc(s.x + (s.active ? 28 : -28), s.y - 58, 7, 0, 7); ctx.fill(); }
    }
    // lamps
    for (const l of L.lamps) {
      if (l.hang !== false && !l.floor) { ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(l.px ?? l.x, l.hangFrom ?? 0); ctx.lineTo(l.x, l.y - 12); ctx.stroke(); }
      if (l.rotatable) { ctx.fillStyle = '#2a2a2a'; ctx.fillRect((l.px ?? l.x) - 18, (l.py ?? l.y + 100) - 14, 36, 14); }
      ctx.fillStyle = l.on ? '#fff' : '#444'; ctx.beginPath(); ctx.arc(l.x, l.y, l.beam ? 9 : 8, 0, 7); ctx.fill();
      if (l.beam) { ctx.strokeStyle = '#999'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.x + Math.cos(l.ang) * 26, l.y + Math.sin(l.ang) * 26); ctx.stroke(); }
    }
    // long lamp shadows (playground)
    for (const l of L.lamps) if (l.castShadow && l.on) { const p = g.player, dx = p.cx - l.x; if (Math.abs(dx) > 800 || p.dead || Math.abs(p.feetY - (L.def.groundY || 900)) > 60) continue; const len = Math.min(520, 40 + Math.abs(dx) * 0.9), dir = Math.sign(dx) || 1; ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(p.cx + dir * len * 0.5, p.feetY - 3, len * 0.5 + 20, 7, 0, 0, 7); ctx.fill(); }
    // mirrors
    for (const m of L.mirrors) { const e = m.ends(); ctx.strokeStyle = '#aaa'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(e.x1, e.y1); ctx.lineTo(e.x2, e.y2); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x1 + Math.cos(m.ang) * 3, e.y1 + Math.sin(m.ang) * 3); ctx.lineTo(e.x2 + Math.cos(m.ang) * 3, e.y2 + Math.sin(m.ang) * 3); ctx.stroke(); ctx.fillStyle = '#333'; ctx.fillRect(m.x - 5, m.y, 10, m.handle || 60); }
    // checkpoints (small lantern)
    for (const c of L.checkpoints) { const x = c.x + c.w / 2, y = c.y + c.h; ctx.fillStyle = '#333'; ctx.fillRect(x - 3, y - 70, 6, 70); ctx.fillStyle = c.hit ? '#fff' : '#555'; ctx.beginPath(); ctx.arc(x, y - 78, c.hit ? 6 + Math.sin(t * 9) : 5, 0, 7); ctx.fill(); }
    // exit
    if (L.exit) { const e = L.exit; ctx.fillStyle = '#0a0a0a'; ctx.fillRect(e.x, e.y, e.w, e.h); ctx.strokeStyle = L.exitOpen ? '#fff' : '#555'; ctx.lineWidth = 4; ctx.strokeRect(e.x, e.y, e.w, e.h); if (L.exitOpen) { const gr = ctx.createLinearGradient(e.x, 0, e.x + e.w, 0); gr.addColorStop(0, 'rgba(255,255,255,0.0)'); gr.addColorStop(0.5, `rgba(255,255,255,${0.25 + Math.sin(t * 3) * 0.08})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gr; ctx.fillRect(e.x, e.y, e.w, e.h); } }
    // hints on walls
    for (const h of L.hints) { const d = Math.abs(g.player.cx - h.x); const al = Math.max(0, Math.min(1, (h.r || 520) / 520 - d / 700 + 0.2)); if (al <= 0.02) continue; ctx.globalAlpha = al * 0.65; ctx.fillStyle = '#fff'; ctx.font = '26px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.fillText(h.text, h.x, h.y); ctx.globalAlpha = 1; }
    for (const r of L.readables) if (r.glyph) drawGlyph(ctx, r.glyph, r.x, r.y - 80, 34, 0.5);
    // collectibles
    for (const c of L.collectibles) { if (c.got) continue; const a = c.reveal ? (c.vis ? 1 : 0) : 1; if (a <= 0) continue; this.collectible(ctx, c, t, a); }
  }
  collectible(ctx, c, t, a) {
    const ty = c.cat ? c.cat.type : 'fragment', y = c.y + Math.sin(t * 2 + c.x) * 6;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(c.x, y);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 46); g.addColorStop(0, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-46, -46, 92, 92);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    if (ty === 'fragment') { ctx.rotate(t); ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(9, 0); ctx.lineTo(0, 14); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill(); }
    else if (ty === 'note') { ctx.rotate(-0.12); ctx.fillRect(-12, -15, 24, 30); ctx.fillStyle = '#000'; for (let i = 0; i < 4; i++) ctx.fillRect(-8, -10 + i * 6, 16, 1.5); }
    else if (ty === 'symbol') drawGlyph(ctx, c.id, 0, 0, 16, 1);
    else { ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.stroke(); ctx.fillRect(-2, -18, 4, 8); }
    ctx.restore();
  }
  mirrorGlass(ctx, L, g, t) {
    for (const p of L.props) {
      if (p.t !== 'mirrorGlass') continue;
      ctx.save(); ctx.fillStyle = '#242424'; ctx.fillRect(p.x - 6, p.y - 6, p.w + 12, p.h + 12);
      ctx.beginPath(); ctx.rect(p.x, p.y, p.w, p.h); ctx.clip();
      const gr = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y + p.h); gr.addColorStop(0, '#4a4a4a'); gr.addColorStop(1, '#161616'); ctx.fillStyle = gr; ctx.fillRect(p.x, p.y, p.w, p.h);
      const pl = g.player; const rel = pl.cx - (p.x + p.w / 2);
      if (Math.abs(rel) < p.w * 1.2) {
        ctx.globalAlpha = 0.5; const wob = Math.sin(t * 3 + p.x) * (p.warp ?? 6);
        ctx.translate(p.x + p.w / 2 + rel * -1 + wob, 0); ctx.scale(1, 1);
        pl.anim.draw(ctx, 0, p.y + p.h - 6, { near: '#cfcfcf', far: '#7a7a7a', rim: null, eye: null, scarf: null }, { facing: -pl.facing, gDir: 1 });
        if (p.liar && Math.sin(t * 0.6 + p.x) > 0.7) { ctx.globalAlpha = 0.9; g.shadow.anim.draw(ctx, 40, p.y + p.h - 6, { near: '#000', far: '#000', rim: 'rgba(255,255,255,0.4)', eye: '#fff' }, { facing: 1, gDir: 1, distort: 1 }); }
      }
      ctx.restore();
    }
  }
  post(ctx, g, t) {
    const W = this.cv.width, H = this.cv.height, q = settings.quality, fx = g.fx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (fx.wave > 0.01) { const step = 28; for (let y = 0; y < H; y += step) { const o = Math.sin(t * 3 + y * 0.02) * 14 * fx.wave; ctx.drawImage(this.cv, 0, y, W, step, o, y, W, step); } }
    if (fx.glitch > 0.01) for (let i = 0; i < 3; i++) { const y = Math.random() * H, h = 10 + Math.random() * 50, o = (Math.random() - 0.5) * 90 * fx.glitch; ctx.drawImage(this.cv, 0, y, W, h, o, y, W, h); }
    if (q !== 'low') { this.bctx.drawImage(this.cv, 0, 0, 480, 270); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.17 + fx.flash * 0.2; ctx.drawImage(this.bloom, 0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.98); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${0.78 + g.fear * 0.15})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (settings.grain > 0 && q !== 'low') { ctx.globalAlpha = settings.grain * 0.2; ctx.globalCompositeOperation = 'overlay'; ctx.save(); ctx.translate(-((Math.random() * 256) | 0), -((Math.random() * 256) | 0)); ctx.fillStyle = ctx.createPattern(this.grain, 'repeat'); ctx.fillRect(0, 0, W + 256, H + 256); ctx.restore(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    if (fx.flash > 0.01) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, fx.flash)})`; ctx.fillRect(0, 0, W, H); }
    if (g.darkness > 0.01) { ctx.fillStyle = `rgba(0,0,0,${Math.min(0.85, g.darkness)})`; ctx.fillRect(0, 0, W, H); }
  }
}
