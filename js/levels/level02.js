import { R, floor, ceil, walls, plat, item, lampAt, door, exitAt, cp } from './kit.js';
const W = 5400, CY = 380;
const L = (id, x, y, o = {}) => lampAt(id, x, y, { hangFrom: CY, ...o });
const spots = [{ x: 3000, y: 900 }, { x: 3900, y: 900 }, { x: 4300, y: 900 }, { x: 5000, y: 900 }];
const plank = (x, o = {}) => plat(x, 900, 100, { kind: 'collapse', delay: 0.5, respawn: 4, h: 22, ...o });

// LEVEL 2 — THE LONG HALLWAY: broken floor, crouch passages, a distant watcher that later follows you.
export default {
  id: 2, chapter: 1, title: 'The Long Hallway', objective: 'Reach the end of the hallway', theme: 'hall',
  width: W, height: 1080, spawn: { x: 200, y: 900 }, ambient: 0.82, fog: 0.5, dust: 3,
  audio: { wind: 0.03, buzz: 0.04, drone: 52 },
  solids: [
    floor(0, 1000, 'wood'), floor(1240, 820, 'wood'), floor(2320, 980, 'wood'), floor(3600, 1050, 'wood'), floor(4880, 520, 'wood'),
    ceil(0, W, CY), ...walls(W),
    R(1500, -900, 480, 1690, 'concrete'),   // low ceiling #1 (headroom 110: crouch)
    R(3800, -900, 500, 1690, 'concrete')    // low ceiling #2
  ],
  platforms: [
    plank(1010), plank(1130), plank(4660), plank(4775),
    plat(2600, 770, 300), plat(3330, 900, 140, { kind: 'move', ax: 3330, ay: 900, bx: 3500, by: 900, speed: 110, mat: 'metal', h: 22 })
  ],
  checkpoints: [cp(2400), cp(3650), cp(4900)],
  lamps: [L('a', 400, 440, { flicker: 0.3 }), L('b', 1250, 440, { flicker: 0.7, r: 500 }), L('c', 2200, 440), L('d', 2900, 440, { flicker: 0.5 }), L('e', 3700, 440), L('f', 4500, 440, { flicker: 0.5 }), L('g', 5200, 440)],
  collectibles: [item('L02_note', 850, 840), item('L02_frag', 2750, 700), item('L02_obj', 4100, 855)],
  hints: [{ x: 400, y: 640, text: 'The floor is not what it was.' }, { x: 1250, y: 640, text: 'S  —  CROUCH  (low passage ahead)' }, { x: 2000, y: 640, text: 'Hold SHIFT to sprint, then jump the gap' }, { x: 4000, y: 700, text: 'It is quieter if you stay low.' }],
  props: [
    { t: 'figure', x: 1900, y: 900, range: 500, sp: 0.12, a: 0.35 }, { t: 'figure', x: 4200, y: 900, range: 300, sp: 0.1, ph: 2, a: 0.3 },
    { t: 'window', x: 700, y: 440, w: 110, h: 180, shaft: true }, { t: 'window', x: 3200, y: 440, w: 110, h: 180, shaft: true },
    { t: 'sign', x: 2700, y: 640, text: 'DO NOT LOOK BEHIND YOU' }
  ],
  triggers: [{ id: 'behind', x: 2880, y: 600, w: 40, h: 300 }],
  exit: exitAt(5180, 900, 280, 120),
  shadow: { state: 'WATCHING', x: 3000, y: 900, aggr: 0.2, kills: false, spots, watchRadius: 380, hideT: 3 },
  script: {
    onTrigger(id, g) {
      if (id !== 'behind') return;
      g.shadow.configure({ x: 2450, y: 900, state: 'FOLLOWING', aggr: 0.3, kills: false, followGap: 430, spots });
      g.glitch(0.5); g.say('It is behind you now. It moves when you are not looking.', 4500);
      g.objective('Keep moving. Do not let it close the distance.');
    }
  }
};
