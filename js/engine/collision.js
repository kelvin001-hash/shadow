// AABB collision, ray tests and body movement (solids, one-way platforms, slopes).
export const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export function anyOverlap(b, solids, ignore) {
  for (let i = 0; i < solids.length; i++) { const s = solids[i]; if (s !== ignore && overlap(b, s)) return s; }
  return null;
}

export function rayRect(ox, oy, dx, dy, r) {
  let t0 = 0, t1 = Infinity;
  if (Math.abs(dx) < 1e-9) { if (ox < r.x || ox > r.x + r.w) return Infinity; }
  else { let a = (r.x - ox) / dx, b = (r.x + r.w - ox) / dx; if (a > b) { const t = a; a = b; b = t; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
  if (Math.abs(dy) < 1e-9) { if (oy < r.y || oy > r.y + r.h) return Infinity; }
  else { let a = (r.y - oy) / dy, b = (r.y + r.h - oy) / dy; if (a > b) { const t = a; a = b; b = t; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
  return t0 <= t1 ? t0 : Infinity;
}

export function raySegment(ox, oy, dx, dy, x1, y1, x2, y2) {
  const sx = x2 - x1, sy = y2 - y1, den = dx * sy - dy * sx;
  if (Math.abs(den) < 1e-9) return Infinity;
  const t = ((x1 - ox) * sy - (y1 - oy) * sx) / den;
  const u = ((x1 - ox) * dy - (y1 - oy) * dx) / den;
  return t >= 0 && u >= 0 && u <= 1 ? t : Infinity;
}

export function slopeY(sl, x) { return sl.y1 + (sl.y2 - sl.y1) * ((x - sl.x1) / (sl.x2 - sl.x1)); }

// Moves a body (x,y,w,h,vx,vy,gDir) with axis-separated resolution.
// Sets onGround / ground / slope on the body and returns {hitX,hitCeil,landed}.
export function moveBody(b, dt, solids, plats, slopes, o = {}) {
  const g = b.gDir || 1;
  const res = { hitX: false, hitCeil: false, landed: false };
  const wasGround = b.onGround;
  b.onGround = false; b.ground = null; b.slope = null;
  b.x += b.vx * dt;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (s === o.ignore || !overlap(b, s)) continue;
    if (o.stepUp && g === 1 && wasGround) {
      const lift = b.y + b.h - s.y;
      if (lift > 0 && lift <= o.stepUp) {
        b.y -= lift;
        if (!anyOverlap(b, solids, o.ignore)) continue;
        b.y += lift;
      }
    }
    if (b.vx > 0 || (b.vx === 0 && b.x + b.w / 2 < s.x + s.w / 2)) b.x = s.x - b.w; else b.x = s.x + s.w;
    res.hitX = true; b.vx = 0;
  }
  const prevBottom = b.y + b.h;
  b.y += b.vy * dt;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (s === o.ignore || !overlap(b, s)) continue;
    const d = b.vy * g;
    if (d >= 0) { b.y = g === 1 ? s.y - b.h : s.y + s.h; b.onGround = true; b.ground = s; res.landed = true; }
    else { b.y = g === 1 ? s.y + s.h : s.y - b.h; res.hitCeil = true; }
    b.vy = 0;
  }
  if (g === 1 && b.vy >= 0 && !(b.dropT > 0)) {
    for (let i = 0; i < plats.length; i++) {
      const p = plats[i];
      if (p.active === false || !overlap(b, p)) continue;
      if (prevBottom <= p.y + 8 + Math.abs(p.dy || 0)) { b.y = p.y - b.h; b.vy = 0; b.onGround = true; b.ground = p; res.landed = true; }
    }
    for (let i = 0; i < slopes.length; i++) {
      const sl = slopes[i], cx = b.x + b.w / 2;
      if (cx < sl.x1 || cx > sl.x2) continue;
      const sy = slopeY(sl, cx), feet = b.y + b.h;
      if (feet >= sy - 6 && feet <= sy + Math.max(34, b.vy * dt + 12)) { b.y = sy - b.h; b.vy = 0; b.onGround = true; b.ground = sl; b.slope = sl; res.landed = true; }
    }
  }
  return res;
}
