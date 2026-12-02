import { R, floor, ceil, walls, plat, lampAt, lever, door, exitAt, cp } from './kit.js';
const W = 5800, CY = 250;
const spots = [300, 1000, 1900, 2400, 3000, 4300, 4800].map((x) => ({ x, y: 900 }));
const sh = (b) => ({ state: 'HUNTING', behind: b, y: 900, aggr: 0.55, speedMul: 0.92, kills: true, relentless: true, behindOnly: true, spots });
const plank = (x) => plat(x, 900, 100, { kind: 'collapse', delay: 0.4, respawn: 5, h: 22, mat: 'metal' });

// LEVEL 9 — NO ESCAPE: relentless chase. Timed doors, falling debris, a collapsing bridge, and a ladder it cannot climb.
export default {
  id: 9, chapter: 3, title: 'No Escape', objective: 'RUN.', theme: 'underground',
  width: W, height: 1080, spawn: { x: 1250, y: 900 }, ambient: 0.8, fog: 0.5, dust: 4,
  audio: { wind: 0.02, buzz: 0.06, drone: 62 },
  solids: [floor(0, 1500, 'concrete'), floor(1740, 1610, 'concrete'), floor(4050, 1750, 'concrete'), ceil(0, W, CY, 'brick'), ...walls(W), R(5290, 420, 510, 800, 'concrete')],
  platforms: [...[0, 1, 2, 3, 4, 5].map((k) => plank(3370 + 120 * k)), plat(5180, 420, 150, { mat: 'metal' })],
  ladders: [{ x: 5200, y: 420, w: 50, h: 480 }],
  doors: [door('d1', 2150, CY, 650, { speed: 2.4 }), door('d2', 4650, CY, 650, { speed: 2.4 })],
  switches: [lever('lv1', 1950, 900, ['d1'], { mode: 'timed', time: 6, prompt: 'Pull lever (timed)' }), lever('lv2', 4400, 900, ['d2'], { mode: 'timed', time: 5, prompt: 'Pull lever (timed)' })],
  hazards: [
    { type: 'debris', x: 2600, y: 262, w: 110, h: 110, interval: 3.2, offset: 0 },
    { type: 'debris', x: 2850, y: 262, w: 110, h: 110, interval: 3.2, offset: 1.1 },
    { type: 'debris', x: 3100, y: 262, w: 110, h: 110, interval: 3.2, offset: 2.2 }
  ],
  checkpoints: [cp(1780, 900, 220, { shadow: sh(650) }), cp(3380, 900, 220, { shadow: sh(650) }), cp(4100, 900, 220, { shadow: sh(700) }), cp(4720, 900, 220, { shadow: sh(500) })],
  lamps: [lampAt('a', 1000, 310, { hangFrom: CY, flicker: 0.6 }), lampAt('b', 2200, 310, { hangFrom: CY, flicker: 0.5 }), lampAt('c', 3300, 310, { hangFrom: CY, flicker: 0.7 }), lampAt('d', 4400, 310, { hangFrom: CY }), lampAt('e', 5300, 310, { hangFrom: CY, r: 650 })],
  collectibles: [{ id: 'L09_frag', x: 2400, y: 850 }, { id: 'L09_sym', x: 4300, y: 850 }],
  hints: [{ x: 1300, y: 640, text: 'SHIFT — sprint. Do not stop.' }, { x: 2000, y: 700, text: 'The lever is timed.' }, { x: 5100, y: 640, text: 'It cannot climb.' }],
  props: [{ t: 'pipe', x: 0, y: 300, w: 5800 }, { t: 'sign', x: 2500, y: 560, text: 'WATCH THE CEILING' }],
  exit: exitAt(5500, 420, 170, 120),
  shadow: sh(950),
  script: { init(g) { g.say('It is coming. Do not stop.', 3500); } }
};
