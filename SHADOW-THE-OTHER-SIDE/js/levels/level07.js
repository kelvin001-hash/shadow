import { R, floor, ceil, walls, plat, item, lampAt, lever, door, exitAt, cp } from './kit.js';
const W = 6200, CY = 380;
const pool = (id, x, o = {}) => lampAt(id, x, 712, { floor: true, hang: false, r: 440, intensity: 1.5, ...o });
const amb = (id, x) => lampAt(id, x, 440, { hangFrom: CY, r: 480, intensity: 0.5, flicker: 0.8 });
const spots = [{ x: 900, y: 900 }, { x: 2200, y: 900 }, { x: 3000, y: 900 }, { x: 4200, y: 900 }, { x: 5600, y: 900 }];

// LEVEL 7 — THE ABANDONED HOSPITAL: the Shadow hunts. It cannot enter bright light. Lamps blink — time your dashes.
export default {
  id: 7, chapter: 3, title: 'The Abandoned Hospital', objective: 'Reach the elevator. Stay in the light.', theme: 'hospital',
  width: W, height: 1080, spawn: { x: 220, y: 900 }, ambient: 0.9, fog: 0.6, dust: 3,
  audio: { wind: 0.0, buzz: 0.07, drone: 46 },
  solids: [floor(0, W, 'tile'), ceil(0, W, CY), ...walls(W)],
  platforms: [plat(2700, 700, 200, { mat: 'metal' }), plat(1150, 820, 160, { mat: 'metal' })],
  boxes: [{ x: 2150, y: 820 }],
  doors: [door('d1', 1700, CY, 520), door('d2', 3400, CY, 520), door('d3', 4900, CY, 520)],
  switches: [lever('lv1', 1450, 900, ['d1']), lever('lv2', 2840, 700, ['d2']), lever('lv3', 4560, 900, ['d3'], { mode: 'timed', time: 8, prompt: 'Pull lever (8 seconds)' })],
  lamps: [
    pool('p0', 300), pool('p1', 1500), pool('p2', 2450), pool('p3', 4500), pool('p4', 5300),
    pool('b1', 800, { blink: { on: [3, 6], off: [1.5, 3] } }), pool('b2', 1900, { blink: { on: [3, 5], off: [1.5, 3] } }), pool('b3', 3800, { blink: { on: [2.5, 5], off: [2, 3.5] } }),
    amb('a1', 600), amb('a2', 1300), amb('a3', 2000), amb('a4', 3000), amb('a5', 4200), amb('a6', 5000), amb('a7', 5800)
  ],
  hazards: [{ type: 'watcher', x: 3150, y: 900, r: 480 }],
  checkpoints: [cp(1790), cp(3500), cp(5000)],
  collectibles: [item('L07_note', 1230, 760), item('L07_frag', 2780, 640), item('L07_sym', 4000, 700, { reveal: true }), item('L07_obj', 5350, 860)],
  hints: [{ x: 500, y: 640, text: 'It cannot enter the light.' }, { x: 2150, y: 620, text: 'The lever is up there. Use the bed.' }, { x: 4500, y: 660, text: 'The lever is timed. Run.' }],
  props: [
    { t: 'hbed', x: 600, y: 900 }, { t: 'hbed', x: 1700 - 300, y: 900 }, { t: 'monitor', x: 1000, y: 900 }, { t: 'hbed', x: 3600, y: 900 }, { t: 'monitor', x: 4100, y: 900 },
    { t: 'lamppost', x: 300, y: 900, h: 200 }, { t: 'lamppost', x: 1500, y: 900, h: 200 }, { t: 'lamppost', x: 2450, y: 900, h: 200 }, { t: 'lamppost', x: 4500, y: 900, h: 200 }, { t: 'lamppost', x: 5300, y: 900, h: 200 },
    { t: 'lamppost', x: 800, y: 900, h: 200 }, { t: 'lamppost', x: 1900, y: 900, h: 200 }, { t: 'lamppost', x: 3800, y: 900, h: 200 },
    { t: 'symbol', id: 'L07', x: 4000, y: 700, s: 30, a: 0.45 }, { t: 'sign', x: 3000, y: 520, text: 'PATIENT 0 — DO NOT DISTURB' }
  ],
  exit: exitAt(6000, 900, 280, 120),
  shadow: { state: 'WATCHING', x: 3000, y: 900, aggr: 0.6, kills: true, huntOnSee: true, watchRadius: 300, spots, hideT: 2 }
};
