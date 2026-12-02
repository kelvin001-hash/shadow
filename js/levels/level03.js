import { R, floor, ceil, walls, plat, item, lampAt, plate, door, exitAt, cp } from './kit.js';
const W = 3700, CY = 380;
const L = (id, x, y, o = {}) => lampAt(id, x, y, { hangFrom: CY, ...o });

// LEVEL 3 — SOMETHING MOVES: introduces "The Other You". The Shadow repeats everything you do, 3 seconds late.
export default {
  id: 3, chapter: 1, title: 'Something Moves', objective: 'Use your shadow. Stand where it must stand.', theme: 'room',
  width: W, height: 1080, spawn: { x: 200, y: 900 }, ambient: 0.8, fog: 0.4, dust: 3,
  audio: { wind: 0.0, buzz: 0.05, drone: 58 },
  solids: [floor(0, W, 'tile'), ceil(0, W, CY), ...walls(W)],
  platforms: [plat(650, 800, 200), plat(3000, 740, 170, { mat: 'metal' })],
  doors: [door('d1', 1150, CY, 520, { speed: 2.2 }), door('d2', 2400, CY, 520, { latch: true }), door('d3', 3400, CY, 520, { latch: true })],
  switches: [
    plate('pA', 340, 900, ['d1'], { holdTime: 1.5 }),
    plate('p1', 1450, 900, ['d2']), plate('p2', 2000, 900, ['d2']),
    plate('pF', 2750, 900, ['d3']), plate('pG', 3030, 740, ['d3'], { w: 100 })
  ],
  checkpoints: [cp(1250), cp(2480)],
  lamps: [L('a', 500, 440), L('b', 1300, 440, { flicker: 0.4 }), L('c', 1900, 440), L('d', 2600, 440, { flicker: 0.6 }), L('e', 3200, 440)],
  collectibles: [item('L03_frag', 750, 730), item('L03_sym', 3080, 690)],
  hints: [
    { x: 300, y: 640, text: 'It copies you. Three seconds late.' }, { x: 900, y: 640, text: 'Wait for it. Let it open the way.' },
    { x: 1700, y: 640, text: 'Two weights. One of them is yours.' }, { x: 2900, y: 600, text: 'It jumps when you jumped.' }
  ],
  props: [{ t: 'window', x: 1500, y: 440, w: 120, h: 180, shaft: true }, { t: 'desk', x: 750, y: 900, w: 200 }, { t: 'symbol', id: 'L03', x: 3150, y: 560, s: 36, a: 0.3 }, { t: 'sign', x: 2200, y: 560, text: 'WHERE YOU STOOD' }],
  exit: exitAt(3520, 900, 280, 120),
  shadow: { state: 'COPYING', x: 120, y: 900, delay: 3, inacc: 0, kills: false, aggr: 0.2 }
};
