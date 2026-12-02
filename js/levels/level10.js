import { R, floor, ceil, walls, plat, item, lampAt, lever, sensor, door, exitAt } from './kit.js';
const W = 6400, CY = 380;
const L = (id, x, y, o = {}) => lampAt(id, x, y, { hangFrom: CY, ...o });

// LEVEL 10 — THE FORGOTTEN SCHOOL: hide in lockers while the Shadow patrols; a sweeping light in the dark assembly hall.
export default {
  id: 10, chapter: 4, title: 'The Forgotten School', objective: 'Get through the school. Hide when you must.', theme: 'school',
  width: W, height: 1080, spawn: { x: 220, y: 900 }, ambient: 0.84, fog: 0.5, dust: 3,
  audio: { wind: 0.02, buzz: 0.04, drone: 48 },
  solids: [floor(0, W, 'wood'), ceil(0, W, CY), ...walls(W)],
  platforms: [plat(400, 820, 120), plat(700, 820, 120), plat(1000, 820, 120)],
  lockers: [250, 1250, 1700, 2400, 3000, 5650].map((x) => ({ x, y: 900 })),
  doors: [door('d1', 1450, CY, 520), door('d2', 3300, CY, 520), door('d3', 5300, CY, 520, { latch: true })],
  switches: [
    lever('lv1', 1040, 820, ['d1']), lever('lv2', 3150, 900, ['d2']),
    sensor('s1', 3800, 880, ['d3'], { lamp: 'sw', latch: true }), sensor('s2', 4300, 890, ['d3'], { lamp: 'sw', latch: true }), sensor('s3', 4800, 880, ['d3'], { lamp: 'sw', latch: true })
  ],
  lamps: [
    L('a', 600, 440), L('b', 1300, 440, { flicker: 0.5 }), L('c', 1900, 440, { flicker: 0.8 }), L('d', 2600, 440), L('e', 3100, 440, { flicker: 0.4 }), L('f', 3500, 440, { r: 300, intensity: 0.5 }),
    L('sw', 4300, 430, { beam: true, angle: Math.PI / 2, swing: 1.3, swingSpeed: 0.5, r: 1000 }),
    L('g', 5500, 440), L('h', 6100, 440, { flicker: 0.5 })
  ],
  checkpoints: [{ x: 1480, y: 700, w: 40, h: 200 }, { x: 3330, y: 700, w: 40, h: 200 }, { x: 5330, y: 700, w: 40, h: 200 }],
  collectibles: [item('L10_note', 760, 760), item('L10_frag', 1060, 760), item('L10_sym', 3560, 820, { reveal: true }), item('L10_obj', 6000, 860)],
  readables: [{ x: 300, y: 900, text: 'Scratched under the desk: "COUNT TO ONE HUNDRED. DO NOT COME OUT."', prompt: 'Read' }, { x: 2200, y: 900, text: 'A locker door, scratched from the inside. Many times.', prompt: 'Examine' }],
  hints: [{ x: 1700, y: 640, text: 'E  —  hide in a locker' }, { x: 4300, y: 600, text: 'The light sweeps. Wait for it.' }],
  props: [
    { t: 'board', x: 250, y: 440, w: 280, h: 140, text: 'HIDE AND SEEK' }, { t: 'desk', x: 460, y: 900, w: 120 }, { t: 'desk', x: 760, y: 900, w: 120 }, { t: 'desk', x: 1060, y: 900, w: 120 },
    { t: 'board', x: 2000, y: 440, w: 260, h: 130, text: 'I AM STILL COUNTING' }, { t: 'bars', x: 2900, y: 440, w: 160, h: 200 }, { t: 'symbol', id: 'L10', x: 3560, y: 820, s: 28, a: 0.4 },
    { t: 'chair', x: 6000, y: 900 }, { t: 'board', x: 5500, y: 440, w: 280, h: 130, text: 'WHO IS HIDING?' }
  ],
  triggers: [{ id: 'chase', x: 5600, y: 300, w: 40, h: 600 }],
  exit: exitAt(6250, 900, 280, 120),
  shadow: { state: 'PATROLLING', x: 2200, y: 900, patrol: [1750, 3050], aggr: 0.55, kills: true, home: 'PATROLLING', spots: [{ x: 2200, y: 900 }, { x: 2800, y: 900 }] },
  script: {
    onTrigger(id, g) {
      if (id !== 'chase') return;
      g.shadow.configure({ x: 5150, y: 900, state: 'HUNTING', aggr: 0.55, kills: true, home: 'WATCHING', spots: [{ x: 5000, y: 900 }] });
      g.shadow.ai.burst = 1.4; g.cam.addTrauma(0.5); g.say('It was waiting behind the door.', 3000);
    }
  }
};
