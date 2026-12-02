// Articulated 2-bone-IK rig shared by the protagonist and the Shadow.
// Pose parameters are blended exponentially so states never snap.
import { lerp } from '../engine/physics.js';

export const PROPS = {
  human: { thigh: 36, shin: 36, torso: 50, neck: 7, head: 12, upper: 27, fore: 25, limb: 8, sh: 15, hip: 9 },
  shadow: { thigh: 54, shin: 58, torso: 74, neck: 20, head: 13, upper: 62, fore: 72, limb: 6, sh: 12, hip: 7 }
};
const base = { hip: 0.97, lean: 0.03, stride: 0, lift: 0, swing: 0.08, raise: 0, fwd: 0, tuck: 0, crawl: 0, tilt: 0, look: 0 };
const mk = (o) => ({ ...base, ...o });
export const POSES = {
  idle: mk({}),
  walk: mk({ hip: 0.94, lean: 0.1, stride: 0.26, lift: 0.12, swing: 0.55 }),
  run: mk({ hip: 0.88, lean: 0.24, stride: 0.42, lift: 0.24, swing: 0.95 }),
  sprint: mk({ hip: 0.82, lean: 0.4, stride: 0.55, lift: 0.34, swing: 1.15 }),
  jump: mk({ hip: 0.86, lean: 0.12, swing: 0.3, raise: 1, tuck: 0.65 }),
  fall: mk({ hip: 0.95, lean: 0.05, swing: 0.3, raise: 1.2, tuck: 0.25 }),
  land: mk({ hip: 0.6, lean: 0.42, swing: 0.2, raise: 0.1 }),
  crouch: mk({ hip: 0.55, lean: 0.38, swing: 0.1 }),
  sneak: mk({ hip: 0.56, lean: 0.42, stride: 0.16, lift: 0.06, swing: 0.15 }),
  climb: mk({ hip: 0.9, lean: 0.05, stride: 0.2, lift: 0.15, swing: 0, raise: 1.1 }),
  push: mk({ hip: 0.85, lean: 0.45, stride: 0.16, lift: 0.06, fwd: 1, swing: 0 }),
  pull: mk({ hip: 0.8, lean: -0.25, stride: 0.16, lift: 0.06, fwd: 1, swing: 0 }),
  interact: mk({ lean: 0.12, fwd: 0.8, swing: 0 }),
  look: mk({ look: 1, lean: 0.02 }),
  turn: mk({ look: 1.4, lean: -0.05 }),
  hurt: mk({ hip: 0.75, lean: -0.35, raise: 0.6, swing: 0.2 }),
  death: mk({ hip: 0.6, lean: -0.2, raise: 0.4 }),
  respawn: mk({ hip: 0.5, lean: 0.3 }),
  // shadow-only
  crawl: mk({ hip: 0.42, lean: 1.3, stride: 0.3, lift: 0.2, swing: 1, crawl: 1 }),
  tilt: mk({ tilt: 0.7, look: 0.6 }),
  stretch: mk({ lean: 0.2, fwd: 1, swing: 0 }),
  lunge: mk({ hip: 0.7, lean: 0.55, fwd: 1, stride: 0.5, lift: 0.3, swing: 0 })
};

function ik(ax, ay, l1, l2, tx, ty, bend) {
  const dx = tx - ax, dy = ty - ay;
  let d = Math.hypot(dx, dy);
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const a = Math.atan2(dy, dx), c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const ang = Math.acos(Math.max(-1, Math.min(1, c))), k = a + bend * ang;
  return { x: ax + Math.cos(k) * l1, y: ay + Math.sin(k) * l1, tx: ax + Math.cos(a) * d, ty: ay + Math.sin(a) * d };
}

function seg(ctx, pts, w, col, rim) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = w + 3; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke(); }
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
}

export class RigAnimator {
  constructor(kind = 'human') {
    this.kind = kind; this.P = PROPS[kind]; this.p = { ...POSES.idle }; this.phase = 0; this.rot = 0; this.t = Math.random() * 10;
    this.scarf = Array.from({ length: 8 }, () => ({ x: 0, y: 0 })); this.scarfInit = false; this.state = 'idle'; this.stretch = 1;
  }
  update(dt, a) {
    this.t += dt; this.state = a.state;
    const T = POSES[a.state] || POSES.idle, k = 1 - Math.exp(-dt * (a.state === 'land' ? 24 : a.state === 'crawl' ? 9 : 12));
    for (const key in this.p) this.p[key] = lerp(this.p[key], T[key], k);
    const L = this.P.thigh + this.P.shin, s = Math.max(this.p.stride * L, 6);
    this.phase += dt * Math.PI * Math.max(a.speed || 0, 0) / (2 * s);
    const rt = a.state === 'death' ? -1.52 * a.facing : a.state === 'respawn' ? -1.52 * a.facing * Math.min(1, Math.max(0, (a.spawnT || 0) / 1.1)) : 0;
    this.rot = lerp(this.rot, rt, 1 - Math.exp(-dt * (a.state === 'death' ? 7 : 4)));
    this.stretch = lerp(this.stretch, a.stretch || 1, 1 - Math.exp(-dt * 6));
  }
  // x = body centre, footY = contact y (or top when gravity is inverted)
  draw(ctx, x, footY, style, o) {
    const f = o.facing || 1;
    ctx.save(); ctx.translate(x, footY); if (o.gDir < 0) ctx.scale(1, -1);
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    const passes = o.glitch > 0.01 ? 2 : 1;
    for (let i = 0; i < passes; i++) {
      ctx.save();
      if (i === 1) { ctx.translate((Math.random() - 0.5) * 16 * o.glitch, (Math.random() - 0.5) * 6 * o.glitch); ctx.globalAlpha *= 0.4; }
      ctx.rotate(this.rot); this.body(ctx, f, style, o); ctx.restore();
    }
    ctx.restore();
    if (style.scarf && !(o.gDir < 0)) this.drawScarf(ctx, x, footY, f, style, o);
  }
  body(ctx, f, st, o) {
    const P = this.P, p = this.p, L = P.thigh + P.shin, t = this.t, d = o.distort || 0, ph = this.phase;
    const moving = p.stride > 0.05;
    const bob = Math.abs(Math.sin(ph)) * p.lift * L * 0.3;
    const hip = { x: 0, y: -(p.hip * L) + bob + (p.crawl ? 0 : 0) };
    const breathe = Math.sin(t * 2.2) * (moving ? 0.4 : 1.4);
    const tl = P.torso * (1 + d * 0.06 * Math.sin(t * 1.3)) + breathe * 0.4;
    const lean = p.lean, tx = f * Math.sin(lean), ty = -Math.cos(lean);
    const sh = { x: hip.x + tx * tl + d * Math.sin(t * 2.1) * 5, y: hip.y + ty * tl + breathe * 0.6 };
    const ha = lean * 0.55 + p.tilt * f * 0.6 * Math.sin(Math.min(1, p.tilt) * 1.5 + 1.2) * 0.5;
    const hl = P.neck + P.head * (this.kind === 'shadow' ? 1.3 : 1);
    const head = { x: sh.x + f * Math.sin(ha) * hl + f * p.look * 4 * Math.sin(t * 0.8 + 1) + d * Math.sin(t * 3.7) * 4, y: sh.y - Math.cos(ha) * hl + d * Math.cos(t * 2.9) * 3 };
    const legs = [], arms = [];
    for (let i = 0; i < 2; i++) {
      const lph = ph + i * Math.PI;
      let gx = f * p.stride * L * Math.cos(lph) + (i ? 5 : -5) * f * (1 - p.tuck), gy = -p.lift * L * Math.max(0, -Math.sin(lph));
      const tuckX = f * (i ? 15 : -4), tuckY = -L * 0.55 * (1 - p.tuck * 0.0) * 0 - L * (0.22 + 0.22 * (1 - p.tuck));
      const fx = lerp(gx, tuckX + hip.x, p.tuck), fy = lerp(gy, hip.y + L * (1 - p.tuck * 0.55) * 0.92 - 0, p.tuck) + 0 * tuckY;
      const hx = hip.x + (i ? 2 : -2), kn = ik(hx, hip.y, P.thigh, P.shin, fx, fy, -f);
      legs.push({ hip: { x: hx, y: hip.y }, knee: kn, foot: { x: kn.tx, y: kn.ty } });
      const aph = ph + i * Math.PI + Math.PI, AL = P.upper + P.fore;
      let hxT = sh.x + f * Math.sin(aph) * p.swing * AL * 0.6, hyT = sh.y + AL * 0.92 - Math.abs(Math.sin(aph)) * 2;
      const rx = sh.x + f * AL * 0.55, ry = sh.y - AL * 0.75 + i * 8 + (this.state === 'climb' ? Math.sin(aph) * 18 : 0);
      hxT = lerp(hxT, rx, Math.min(1.2, p.raise)); hyT = lerp(hyT, ry, Math.min(1.2, p.raise));
      hxT = lerp(hxT, sh.x + f * AL * 0.95, p.fwd); hyT = lerp(hyT, sh.y + AL * 0.15, p.fwd);
      const cx = hip.x + f * (L * 0.95 + Math.sin(aph) * L * 0.25 * (i ? -1 : 1)), cy = -Math.max(0, Math.sin(aph + i)) * 10;
      hxT = lerp(hxT, cx, p.crawl); hyT = lerp(hyT, cy, p.crawl);
      if (o.armStretch) { hxT += f * o.armStretch * 60; hyT -= o.armStretch * 10; }
      const el = ik(sh.x, sh.y, P.upper, P.fore * this.stretch, hxT, hyT, f);
      arms.push({ sh: { x: sh.x, y: sh.y }, elbow: el, hand: { x: el.tx, y: el.ty }, ang: Math.atan2(el.ty - el.y, el.tx - el.x) });
    }
    const near = st.near, far = st.far, rim = st.rim, W = P.limb;
    // far limbs
    seg(ctx, [legs[1].hip, legs[1].knee, legs[1].foot], W * 1.1, far, rim); this.foot(ctx, legs[1].foot, f, W, far, rim);
    seg(ctx, [arms[1].sh, arms[1].elbow, arms[1].hand], W * 0.8, far, rim); this.hand(ctx, arms[1], W, far, st, t);
    // torso
    const nx = -ty, ny = tx, hw = P.hip, sw = P.sh * (this.kind === 'shadow' ? 0.8 : 1);
    ctx.fillStyle = near; ctx.strokeStyle = rim || near; ctx.lineJoin = 'round'; ctx.lineWidth = rim ? 3 : 2;
    ctx.beginPath(); ctx.moveTo(hip.x - nx * hw, hip.y - ny * hw); ctx.lineTo(hip.x + nx * hw, hip.y + ny * hw); ctx.lineTo(sh.x + nx * sw, sh.y + ny * sw); ctx.lineTo(sh.x - nx * sw, sh.y - ny * sw); ctx.closePath();
    if (rim) ctx.stroke(); ctx.fill();
    ctx.strokeStyle = near; ctx.lineWidth = P.neck * 1.1; ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(head.x, head.y + P.head * 0.6); ctx.stroke();
    // head
    ctx.save(); ctx.translate(head.x, head.y); ctx.rotate(ha * f * 0.5 + p.tilt * f * 0.45);
    const rx = P.head * (this.kind === 'shadow' ? 0.82 : 1), ry = P.head * (this.kind === 'shadow' ? 1.45 + d * 0.15 * Math.sin(t * 2) : 1.1);
    ctx.fillStyle = near; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 7); if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = 2; ctx.stroke(); } ctx.fill();
    if (st.eye) { ctx.fillStyle = st.eye; const ex = f * rx * 0.35; ctx.fillRect(ex - 1, -ry * 0.18, rx * 0.55 * f, 2.4); ctx.fillRect(ex + f * rx * 0.62 - 1, -ry * 0.18, rx * 0.38 * f, 2.4); }
    ctx.restore();
    // near limbs
    seg(ctx, [legs[0].hip, legs[0].knee, legs[0].foot], W * 1.15, near, rim); this.foot(ctx, legs[0].foot, f, W, near, rim);
    seg(ctx, [arms[0].sh, arms[0].elbow, arms[0].hand], W * 0.85, near, rim); this.hand(ctx, arms[0], W, near, st, t);
    this.neckW = { x: sh.x, y: sh.y - 2 };
  }
  foot(ctx, ft, f, W, col, rim) { seg(ctx, [ft, { x: ft.x + f * W * 1.5, y: ft.y + 1 }], W * 0.9, col, rim); }
  hand(ctx, arm, W, col, st, t) {
    if (this.kind === 'shadow') {
      ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineWidth = 2.2;
      for (let k = 0; k < 5; k++) {
        const a = arm.ang + (k - 2) * 0.28 + Math.sin(t * 2 + k) * 0.18, len = 26 + (k % 3) * 8, hx = arm.hand.x, hy = arm.hand.y;
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx + Math.cos(a) * len * 0.5, hy + Math.sin(a) * len * 0.5 + 4, hx + Math.cos(a + 0.35) * len, hy + Math.sin(a + 0.35) * len + 8); ctx.stroke();
      }
    } else { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(arm.hand.x, arm.hand.y, W * 0.62, 0, 7); ctx.fill(); }
  }
  drawScarf(ctx, x, footY, f, st, o) {
    const n = this.neckW; if (!n) return;
    const nx = x + n.x, ny = footY + n.y, S = this.scarf;
    if (!this.scarfInit) { for (const s of S) { s.x = nx; s.y = ny; } this.scarfInit = true; }
    S[0].x = nx; S[0].y = ny;
    for (let i = 1; i < S.length; i++) {
      const tx = S[i - 1].x - f * 7 + Math.sin(this.t * 3 + i) * 1.2 - (o.vx || 0) * 0.012, ty = S[i - 1].y + 4 + Math.sin(this.t * 2 + i) * 1.5;
      S[i].x += (tx - S[i].x) * 0.45; S[i].y += (ty - S[i].y) * 0.45;
    }
    ctx.save(); ctx.strokeStyle = st.scarf; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 1; i < S.length; i++) { ctx.lineWidth = 7 - i * 0.6; ctx.beginPath(); ctx.moveTo(S[i - 1].x, S[i - 1].y); ctx.lineTo(S[i].x, S[i].y); ctx.stroke(); }
    ctx.restore();
  }
}
