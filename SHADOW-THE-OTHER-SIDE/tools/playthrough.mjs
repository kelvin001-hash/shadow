// Scripted playthroughs: a small "player bot" drives the real game loop through the key puzzles of selected levels.
//   node tools/playthrough.mjs
import { mkCanvas } from './stubs.mjs';
const { Game } = await import('../js/game.js');
const which = process.argv.slice(2).map(Number);

async function make(n) { const g = new Game(mkCanvas()); await g.load(n); g.fade = 0; g.fadeTarget = 0; g.player.spawnT = 0; g.player.invuln = 0; g.cutscene = false; return g; }
const step = (g, keys = [], press = []) => { const i = g.input; i.down.clear(); keys.forEach((k) => i.down.add(k)); press.forEach((k) => i.press.add(k)); g.update(1 / 60); };
// walk to x using simple reflexes (jump on wall / gap). returns true when reached.
function goTo(g, x, o = {}) {
  let stuck = 0, lastX = g.player.x;
  for (let f = 0; f < (o.frames || 900); f++) {
    const p = g.player, dx = x - p.cx; if (Math.abs(dx) < (o.tol || 18)) { step(g); return true; }
    if (p.dead) return false;
    const dir = dx > 0 ? 'KeyD' : 'KeyA', keys = [dir]; if (o.sprint) keys.push('ShiftLeft'); if (o.crouch) keys.push('KeyS');
    const press = []; const ahead = p.cx + (dx > 0 ? 1 : -1) * (o.look || 70);
    const gap = p.onGround && !g.level.groundAt(ahead, p.y + p.h + 12) && !o.noGap;
    if (o.jumpGap !== false && gap || (stuck > 8 && p.onGround && !o.crouch)) { press.push('Space'); keys.push('Space'); }
    if (!p.onGround && p.vy < 0) keys.push('Space');
    stuck = Math.abs(p.x - lastX) < 0.2 ? stuck + 1 : 0; lastX = p.x;
    step(g, keys, press);
  }
  return false;
}
const wait = (g, s, keys = []) => { for (let i = 0; i < s * 60; i++) step(g, keys); };
const interact = (g) => step(g, [], ['KeyE']);
const jump = (g, dir, frames = 45) => { step(g, [dir, 'Space'], ['Space']); for (let i = 0; i < frames; i++) step(g, [dir, 'Space']); };
let fails = 0; const check = (name, ok) => { console.log((ok ? '  ✓ ' : '  ✗ ') + name); if (!ok) fails++; };

if (!which.length || which.includes(0)) {
  console.log('Movement metrics');
  const g = await make(2); const p = g.player;
  p.reset(300, 900); let top = 900; step(g); step(g, ['Space'], ['Space']); for (let i = 0; i < 60; i++) { step(g, ['Space']); top = Math.min(top, p.y + p.h); }
  check(`full jump height ≈ 177 (got ${Math.round(900 - top)})`, 900 - top > 160 && 900 - top < 195);
  p.reset(300, 900); step(g); step(g, ['Space'], ['Space']); step(g); step(g); let top2 = 900; for (let i = 0; i < 60; i++) { step(g, []); top2 = Math.min(top2, p.y + p.h); }
  check(`short hop is lower (${Math.round(900 - top2)} < ${Math.round(900 - top)})`, 900 - top2 < 900 - top);
}

if (!which.length || which.includes(1)) {
  console.log('Level 1 — push the box, climb the shelf, pull the lever, leave');
  const g = await make(1), p = g.player, L = g.level;
  goTo(g, 1050); const box = L.boxes[0];
  // push crate right until it sits near the shelf (x~1440)
  for (let i = 0; i < 700 && box.x < 1400; i++) step(g, ['KeyD']);
  check(`crate pushed to x=${Math.round(box.x)}`, box.x > 1380);
  // climb onto crate then shelf
  goTo(g, box.x + 40, { tol: 40 });
  const shelfY = 700; let reached = false;
  for (let tries = 0; tries < 8 && !reached; tries++) {
    // step back, walk toward the crate, jump onto it
    goTo(g, box.x - 120, { tol: 20 }); jump(g, 'KeyD', 40); wait(g, 0.3);
    jump(g, 'KeyD', 40); wait(g, 0.4); reached = p.y + p.h <= shelfY + 1 && p.cx > 1500;
  }
  check(`reached shelf (feet y=${Math.round(p.y + p.h)}, x=${Math.round(p.cx)})`, reached);
  goTo(g, 1990, { noGap: true, tol: 30 }); check('back on ground near lever', Math.abs(p.cx - 1990) < 60 || p.cx > 1900);
  goTo(g, 1945, { tol: 30 }); interact(g); wait(g, 1.6);
  check(`door opened (open=${L.doors[0].open.toFixed(2)})`, L.doors[0].open > 0.9);
  goTo(g, 2300, { tol: 20, frames: 120 }); wait(g, 0.3);
  check('trigger fired -> cutscene', g.cutscene === true);
  for (let i = 0; i < 360; i++) step(g); // timers
  check('exit unlocked after cutscene', L.exitOpen === true);
  goTo(g, 2540, { tol: 30 }); wait(g, 0.5);
  check('level completes at exit', g.finishing === true);
}

if (!which.length || which.includes(3)) {
  console.log('Level 3 — wait for your shadow to open each door');
  const g = await make(3), p = g.player, L = g.level;
  goTo(g, 340, { tol: 10 }); wait(g, 0.4);
  check('plate A pressed by player', L.switches[0].active === true);
  goTo(g, 1100, { tol: 12 }); // dash; door should be closed
  check(`door 1 closed when you leave the plate (x=${Math.round(p.cx)})`, p.cx < 1150);
  // wait for the shadow to walk over plate A
  let opened = false; for (let i = 0; i < 60 * 8 && !opened; i++) { step(g); if (L.doors[0].open > 0.5) opened = true; }
  check(`shadow opened door 1 for you (open=${L.doors[0].open.toFixed(2)})`, opened);
  goTo(g, 1300, { tol: 20, noGap: true }); check('passed door 1', p.cx > 1250);
  // puzzle 2: stand on P1, then P2, wait
  goTo(g, 1495, { tol: 20 }); wait(g, 1.0); goTo(g, 2045, { tol: 20 }); wait(g, 4.5);
  check(`door 2 latched open (open=${L.doors[1].open.toFixed(2)})`, L.doors[1].open > 0.9);
  goTo(g, 2500, { tol: 30 });
  // puzzle 3: jump on platform G, drop, stand on F
  goTo(g, 2950, { tol: 20 }); let onG = false; for (let t = 0; t < 6 && !onG; t++) { jump(g, 'KeyD', 40); wait(g, 0.2); onG = p.y + p.h <= 741; if (!onG) goTo(g, 2930, { tol: 25 }); }
  check(`jumped onto platform G (feet y=${Math.round(p.y + p.h)})`, onG);
  wait(g, 1.2); goTo(g, 2790, { tol: 25, noGap: true }); wait(g, 5);
  check(`door 3 latched open (open=${L.doors[2].open.toFixed(2)}) — shadow copied the jump`, L.doors[2].open > 0.9);
}

if (!which.length || which.includes(2)) {
  console.log('Level 2 — planks, crouch passages, gaps');
  const g = await make(2), p = g.player;
  goTo(g, 1260, { sprint: true, noGap: true, tol: 25 }); check(`crossed collapsing planks (x=${Math.round(p.cx)}, dead=${p.dead})`, !p.dead && p.cx > 1240);
  goTo(g, 1480, { tol: 25 }); goTo(g, 1990, { crouch: true, tol: 25, noGap: true }); check(`crawled under low ceiling (x=${Math.round(p.cx)})`, !p.dead && p.cx > 1960);
  goTo(g, 2150, { sprint: true, tol: 30, noGap: true });
  let ok = false; for (let t = 0; t < 4 && !ok; t++) { if (p.dead) break; step(g, ['KeyD', 'ShiftLeft', 'Space'], ['Space']); for (let i = 0; i < 90; i++) step(g, ['KeyD', 'ShiftLeft', 'Space']); ok = p.cx > 2330 && !p.dead; }
  check(`sprint-jumped the 260px gap (x=${Math.round(p.cx)})`, ok);
}
console.log(fails ? `\n${fails} check(s) failed` : '\nALL PLAYTHROUGH CHECKS PASSED');
process.exit(fails ? 1 : 0);
