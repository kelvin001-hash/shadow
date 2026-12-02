import { R, item, lampAt, exitAt, cp } from './kit.js';
const W = 5600, H = 1500;
const isl = (x, y, w) => R(x, y, w, 50, 'tile', { noedge: true });

// LEVEL 11 — THE BLACK WORLD: floating islands, low-gravity and inverted-gravity zones, grasping hands, hostile echoes.
export default {
  id: 11, chapter: 4, title: 'The Black World', objective: 'Cross the void', theme: 'void',
  width: W, height: H, spawn: { x: 260, y: 900 }, zoom: 0.9, camSway: 0.05, camPulse: 0.02, wave: true, ambient: 0.72, fog: 0.5, dust: 5,
  audio: { wind: 0.05, buzz: 0.0, drone: 38, muffle: 0.15 },
  solids: [isl(0, 900, 520), isl(780, 860, 300), isl(1280, 820, 300), isl(1650, 820, 300), R(1950, 300, 420, 40, 'tile'), R(2520, 300, 430, 40, 'tile'), isl(2900, 860, 430), isl(3500, 860, 420), isl(4060, 820, 300), isl(4500, 780, 300), isl(4950, 860, 650), R(-300, -900, 300, 3400, 'void'), R(W, -900, 300, 3400, 'void')],
  gravZones: [{ x: 400, y: 300, w: 1200, h: 1000, g: 0.4 }, { x: 1950, y: 100, w: 1000, h: 1100, g: -1 }],
  lamps: [lampAt('a', 300, 700, { hang: false, floor: true, r: 700, intensity: 0.8 }), lampAt('b', 1500, 600, { hang: false, floor: true, r: 800, intensity: 0.6 }), lampAt('c', 2450, 600, { hang: false, floor: true, r: 900, intensity: 0.7 }), lampAt('d', 3300, 700, { hang: false, floor: true, r: 800, intensity: 0.7, flicker: 0.5 }), lampAt('e', 4300, 600, { hang: false, floor: true, r: 800, intensity: 0.7 }), lampAt('f', 5200, 700, { hang: false, floor: true, r: 800, intensity: 0.8 })],
  hazards: [
    { type: 'hands', x: 3500, y: 860, w: 420 }, { type: 'hands', x: 4060, y: 820, w: 300 }, { type: 'hands', x: 4500, y: 780, w: 300 },
    { type: 'echo', delay: 1.3, hostile: true, fromX: 3450 }, { type: 'echo', delay: 2.6, hostile: true, fromX: 3450 }
  ],
  checkpoints: [cp(300, 900), cp(1800, 820), cp(3000, 860), cp(4120, 820)],
  collectibles: [item('L11_frag', 930, 790), item('L11_sym', 3100, 790)],
  hints: [{ x: 300, y: 700, text: 'Gravity is not what you remember.' }, { x: 1750, y: 660, text: 'Down is a matter of opinion.' }, { x: 3500, y: 700, text: 'Keep moving. Everything here is following you.' }],
  props: [{ t: 'figure', x: 2800, y: 900, range: 600, sp: 0.09, a: 0.22 }, { t: 'symbol', id: 'L11', x: 3100, y: 790, s: 28, a: 0.4 }],
  triggers: [{ id: 'chase', x: 5000, y: 600, w: 40, h: 400 }],
  exit: exitAt(5400, 860, 260, 120),
  shadow: { active: false },
  script: {
    onTrigger(id, g) {
      if (id !== 'chase') return;
      g.shadow.configure({ x: 4650, y: 780, state: 'HUNTING', aggr: 0.6, kills: true, home: 'WATCHING', spots: [{ x: 4700, y: 780 }] });
      g.shadow.ai.burst = 1.4; g.cam.addTrauma(0.6); g.glitch(1); g.flash(0.4);
    }
  }
};
