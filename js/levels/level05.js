import { R, floor, walls, plat, item, lampAt, exitAt, cp } from './kit.js';
const W = 5200;
const swing = (ax, bx, ph) => plat(ax, 820, 100, { kind: 'swing', ax, ay: 820, bx, by: 820, speed: 140, phase: ph, mat: 'metal', h: 16 });
const seesaw = (x, ph) => plat(x, 900, 150, { kind: 'move', ax: x, ay: 900, bx: x, by: 700, speed: 80, phase: ph, mat: 'wood', h: 18 });
const spots = [{ x: 3900, y: 900 }, { x: 4400, y: 900 }, { x: 4800, y: 900 }, { x: 1700, y: 900 }];

// LEVEL 5 — THE PLAYGROUND: swinging platforms, a seesaw, a jungle-gym climb and a slide. Long lamp shadows.
export default {
  id: 5, chapter: 2, title: 'The Playground', objective: 'Cross the playground', theme: 'playground',
  width: W, height: 1080, spawn: { x: 220, y: 900 }, ambient: 0.74, fog: 0.55, dust: 2,
  audio: { wind: 0.09, buzz: 0, drone: 50 },
  solids: [floor(0, 720, 'dirt'), floor(1480, 520, 'dirt'), floor(2640, 700, 'dirt'), floor(3800, 1400, 'dirt'), ...walls(W)],
  platforms: [
    swing(830, 1110, 0), swing(1090, 1370, Math.PI), seesaw(2060, 0), seesaw(2400, Math.PI),
    plat(2800, 780, 150), plat(3010, 660, 150), plat(2800, 540, 150), plat(3010, 420, 330)
  ],
  slopes: [{ x1: 3340, y1: 420, x2: 3800, y2: 900, slide: true }],
  checkpoints: [cp(1550), cp(2700), cp(3860)],
  lamps: [lampAt('p1', 1740, 712, { floor: true, hang: false, r: 700, castShadow: true }), lampAt('p2', 3940, 712, { floor: true, hang: false, r: 700, castShadow: true }), lampAt('p3', 4600, 712, { floor: true, hang: false, r: 700, castShadow: true, flicker: 0.4 }), lampAt('m', 1000, 300, { hang: false, r: 900, intensity: 0.35 }), lampAt('m2', 2300, 300, { hang: false, r: 900, intensity: 0.35 }), lampAt('m3', 3100, 300, { hang: false, r: 900, intensity: 0.35 })],
  collectibles: [item('L05_obj', 2870, 480), item('L05_frag', 3200, 360), item('L05_sym', 4400, 760, { reveal: true })],
  hints: [{ x: 300, y: 700, text: 'Time the swings.' }, { x: 1700, y: 700, text: 'One goes up as the other goes down.' }, { x: 2750, y: 400, text: 'Climb.' }],
  props: [
    { t: 'lamppost', x: 1700, y: 900, h: 200 }, { t: 'lamppost', x: 3900, y: 900, h: 200 }, { t: 'lamppost', x: 4560, y: 900, h: 200 },
    { t: 'swing', x: 900, y: 900, len: 300, noseat: true }, { t: 'swing', x: 1250, y: 900, len: 300, noseat: true },
    { t: 'seesaw', x: 2135, y: 900 }, { t: 'seesaw', x: 2475, y: 900 }, { t: 'swing', x: 4300, y: 900, len: 280, sp: 0.8, amp: 0.35 },
    { t: 'tree', x: 400, y: 900, s: 150 }, { t: 'tree', x: 1900, y: 900, s: 130 }, { t: 'tree', x: 5000, y: 900, s: 170 },
    { t: 'symbol', id: 'L05', x: 4400, y: 760, s: 30, a: 0.4 }, { t: 'figure', x: 3000, y: 900, range: 700, sp: 0.1, a: 0.28 }
  ],
  triggers: [{ id: 'amb', x: 4500, y: 400, w: 40, h: 500 }],
  exit: exitAt(5030, 900, 260, 120),
  shadow: { state: 'WATCHING', x: 1700, y: 900, aggr: 0.25, kills: false, spots, watchRadius: 380, hideT: 3 },
  script: {
    onTrigger(id, g) { if (id === 'amb') g.shadow.configure({ x: 4900, y: 900, state: 'AMBUSHING', ambush: [{ x: 4900, y: 900, r: 380 }], aggr: 0.3, kills: false, spots }); },
    update(g) { const a = g.shadow.ai; if (a.state === 'HUNTING' && a.t > 3 && !g.shadow.cfg.kills) a.set('HIDING', { after: 'WATCHING' }); }
  }
};
