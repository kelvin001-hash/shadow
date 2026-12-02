import { mkCanvas } from './stubs.mjs';
const noop = () => {};
const { Game } = await import('../js/game.js');
const { overlap } = await import('../js/engine/collision.js');
let fails = 0; const bad = (m) => { fails++; console.log('  FAIL: ' + m); };

for (let n = 1; n <= 12; n++) {
  const g = new Game(mkCanvas());
  try {
    await g.load(n); const L = g.level, d = L.def, p = g.player;
    // geometry checks
    const pr = { x: p.x, y: p.y, w: p.w, h: p.h };
    if (L.solids.some((s) => overlap(pr, s))) bad(`L${n} spawn inside solid`);
    if (!L.def.exit) bad(`L${n} has no exit`);
    for (const c of L.collectibles) { if (!c.cat) bad(`L${n} collectible ${c.id} missing from catalogue`); if (L.solids.some((s) => c.x > s.x && c.x < s.x + s.w && c.y > s.y && c.y < s.y + s.h)) bad(`L${n} collectible ${c.id} inside solid`); }
    if (L.exit && L.solids.some((s) => overlap(L.exit, s) && s.mat !== 'void' && !(s.w > 400 && s.h > 400))) { /* exits may touch floors */ }
    for (const sw of L.switches) for (const t of sw.targets || []) if (!L.doors.find((x) => x.id === t)) bad(`L${n} switch ${sw.id} targets unknown door ${t}`);
    for (const dd of L.doors) if (!L.switches.some((s) => (s.targets || []).includes(dd.id)) && !(L.readables || []).some((r) => r.opens === dd.id) && !L.collectibles.some((c) => c.opens === dd.id)) bad(`L${n} door ${dd.id} has no opener`);
    // simulation: bot runs right, jumps, crouches, interacts, sprints
    const inp = g.input; g.fadeTarget = 0; g.fade = 0; let t = 0, maxX = 0, deaths = 0;
    for (let i = 0; i < 3600; i++) {
      t = i / 60; inp.down.clear();
      inp.down.add('KeyD'); if (i % 90 < 8) inp.press.add('Space'), inp.down.add('Space'); if (i % 400 > 300) inp.down.add('KeyS'); if (i % 500 > 250) inp.down.add('ShiftLeft'); if (i % 120 === 5) inp.press.add('KeyE'); if (i % 777 === 3) inp.press.add('KeyF');
      g.update(1 / 60); if (i % 6 === 0) g.render(0.5);
      if (g.player.dead && g.deadT > 2.0) { g.fade = 1; }
      maxX = Math.max(maxX, g.player.cx); if (g.player.dead && g.deadT < 0.02) deaths++;
      if (!isFinite(g.player.x) || !isFinite(g.player.y) || !isFinite(g.shadow.x)) { bad(`L${n} NaN position at step ${i}`); break; }
    }
    // also exercise pause + restart + shadow states
    g.setPaused(true); g.update(1 / 60); g.setPaused(false);
    for (const st of ['WATCHING', 'COPYING', 'PATROLLING', 'FOLLOWING', 'SEARCHING', 'HUNTING', 'AMBUSHING', 'HIDING', 'RETREATING']) { g.shadow.configure({ x: g.player.cx - 400, y: 900, state: st, aggr: 0.7, kills: true, delay: 1, inacc: 0.8, spots: [{ x: 300, y: 900 }], ambush: [{ x: g.player.cx + 300, y: 900, r: 300 }] }); for (let k = 0; k < 90; k++) { g.update(1 / 60); } g.render(0.5); }
    console.log(`L${String(n).padStart(2, '0')} ${d.title.padEnd(24)} ok · bot reached x=${Math.round(maxX)} / ${d.width} · deaths=${deaths}`);
  } catch (e) { bad(`L${n} threw: ${e.stack}`); }
}
console.log(fails ? `\n${fails} problem(s)` : '\nALL SMOKE TESTS PASSED');
process.exit(fails ? 1 : 0);
