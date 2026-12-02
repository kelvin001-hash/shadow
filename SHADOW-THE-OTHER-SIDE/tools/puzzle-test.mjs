// Deterministic puzzle checks (light beams, mirrors, sweeping sensors, gravity zones, stairs) without needing a movement bot.
import { mkCanvas } from './stubs.mjs';
const { Game } = await import('../js/game.js');
async function make(n) { const g = new Game(mkCanvas()); await g.load(n); g.fade = 0; g.fadeTarget = 0; g.player.spawnT = 0; g.player.invuln = 0; g.cutscene = false; return g; }
const run = (g, s, keys = []) => { for (let i = 0; i < s * 60; i++) { g.input.down.clear(); keys.forEach((k) => g.input.down.add(k)); g.update(1 / 60); } };
let fails = 0; const check = (n, ok) => { console.log((ok ? '  ✓ ' : '  ✗ ') + n); if (!ok) fails++; };

console.log('L6 beam lamp -> sensor');
{ const g = await make(6), L = g.level, lamp = L.lamps.find((l) => l.id === 'beam'), s = L.switches[0];
  g.player.reset(3000, 900); run(g, 0.3); check('sensor dark at start', !s.active);
  for (let k = 1; k <= 12; k++) { lamp.baseAng += lamp.step; run(g, 0.1); if (s.active) { check(`sensor lit after ${k} rotations (needs 10)`, k === 10 || k === 9 || k === 11); break; } }
  run(g, 2); check('door d1 opens', L.doors[0].open > 0.9); }

console.log('L8 mirrors + lit platform');
{ const g = await make(8), L = g.level, s = L.switches.find((x) => x.id === 's1'), m1 = L.mirrors[0], m2 = L.mirrors[1];
  g.player.reset(300, 900); run(g, 0.3); check('s1 dark at start', !s.active);
  for (let i = 0; i < 3; i++) m1.ang += m1.step; run(g, 0.2); check('s1 still dark with only M1 turned', !s.active);
  for (let i = 0; i < 3; i++) m2.ang += m2.step; run(g, 0.3); check('s1 lit when both mirrors aligned', s.active);
  run(g, 2); check('door d1 opens', L.doors[0].open > 0.9);
  const b2 = L.lamps.find((l) => l.id === 'b2'), p3 = L.platforms.find((p) => p.kind === 'lit');
  g.player.reset(1420, 900); run(g, 0.3); check('lit platform inactive at start', !p3.active);
  for (let i = 0; i < 3; i++) b2.baseAng += b2.step; run(g, 0.3); check('lit platform solid once beam aimed', p3.active); }

console.log('L10 sweeping beam latches all three sensors');
{ const g = await make(10), L = g.level; g.player.reset(3700, 900); run(g, 30);
  const act = L.switches.filter((s) => s.kind === 'sensor').map((s) => s.latched); check(`sensors latched: ${act.join(',')}`, act.every(Boolean)); run(g, 3); check('door d3 opens', L.doors.find((d) => d.id === 'd3').open > 0.9);
  const sym = L.collectibles.find((c) => c.id === 'L10_sym'); check('hidden symbol revealed by sweeping light', !!sym.seen); }

console.log('L12 three-mirror beam');
{ const g = await make(12), L = g.level, s = L.switches.find((x) => x.id === 's1'), [m1, m2, m3] = L.mirrors; g.player.reset(2000, 900); run(g, 0.3);
  for (let i = 0; i < 3; i++) { m1.ang += m1.step; m2.ang += m2.step; m3.ang += m3.step; } run(g, 0.4); check('sensor lit with all three mirrors aligned', s.active); }

console.log('L4 stairs');
{ const g = await make(4), p = g.player, L = g.level; p.reset(1300, 1100); L.doors[0].forced = true; L.doors[0].open = 1; run(g, 0.1);
  run(g, 5, ['KeyD']); check(`player walks up the stairs onto the 2nd floor (feet y=${Math.round(p.y + p.h)}, x=${Math.round(p.cx)})`, Math.round(p.y + p.h) === 740 && p.cx > 1950); }

console.log('L11 gravity zones');
{ const g = await make(11), p = g.player; p.reset(1800, 820); run(g, 1.2, ['KeyD']); check(`inverted zone pulls you onto the underside walkway (gDir=${p.gDir}, y=${Math.round(p.y)})`, p.gDir === -1 && Math.abs(p.y - 340) < 4);
  run(g, 4, ['KeyD']); check(`leaving the zone drops you onto the next island (feet y=${Math.round(p.feetY)}, x=${Math.round(p.cx)})`, !p.dead && Math.abs(p.feetY - 860) < 4 && p.cx > 2900); }

console.log('L7 light pools repel the shadow');
{ const g = await make(7), sh = g.shadow, p = g.player; p.reset(2450, 900); sh.configure({ x: 2900, y: 900, state: 'HUNTING', aggr: 0.6, kills: true, spots: [{ x: 4200, y: 900 }] }); let closest = 9999, died = false;
  for (let i = 0; i < 60 * 12; i++) { g.input.down.clear(); g.update(1 / 60); closest = Math.min(closest, Math.abs(sh.cx - p.cx)); if (p.dead) died = true; }
  check(`shadow could not reach a player standing in the lamp pool (closest ${Math.round(closest)}px)`, !died); }

console.log('L9 full chase run with a simple bot (sprint, jump gaps, pull levers, climb the ladder)');
{ const g = await make(9), p = g.player; g.cutscene = false; let done = false, deaths = 0, frames = 0;
  for (let i = 0; i < 60 * 120 && !done; i++, frames++) {
    const L = g.level; g.input.down.clear(); g.input.down.add('KeyD'); g.input.down.add('ShiftLeft');
    if (p.dead) { if (g.deadT < 0.02) deaths++; }
    if (p.onGround && !g.level.groundAt(p.cx + 90, p.y + p.h + 12) && p.cx < 5100) { g.input.down.add('Space'); g.input.press.add('Space'); }
    if (!p.onGround && p.vy < 0 && !p.climbing) g.input.down.add('Space');
    if (L.interact && L.interact.prompt.startsWith('Pull')) g.input.press.add('KeyE');
    if (p.cx > 5170 && p.cx < 5260 && p.y + p.h > 421) { g.input.down.add('KeyW'); }
    if (g.finishing) done = true;
    g.update(1 / 60); if (g.fade >= 0.99 && p.dead) { /* respawn handled by game */ }
  }
  check(`bot reached the exit (deaths=${deaths}, t=${Math.round(frames / 60)}s)`, done); }
console.log(fails ? `\n${fails} check(s) failed` : '\nALL PUZZLE CHECKS PASSED'); process.exit(fails ? 1 : 0);
