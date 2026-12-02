import { R, floor, ceil, walls, plat, item, lampAt, plate, sensor, door, exitAt, cp } from './kit.js';
const W = 5200, CY = 380;
const L = (id, x, y, o = {}) => lampAt(id, x, y, { hangFrom: CY, ...o });

// LEVEL 12 — THE OTHER SIDE: a three-weight door (box + you + your shadow), a three-mirror beam while your shadow
// kills on contact, and finally the truth — then the choice that decides the ending.
export default {
  id: 12, chapter: 4, title: 'The Other Side', objective: 'Stand where it will stand.', theme: 'house',
  width: W, height: 1080, spawn: { x: 120, y: 900 }, ambient: 0.84, fog: 0.5, dust: 3,
  audio: { wind: 0.02, buzz: 0.03, drone: 41 },
  solids: [floor(0, W, 'wood'), ceil(0, W, CY), ...walls(W), R(4450, 860, 400, 40, 'concrete')],
  platforms: [plat(1380, 740, 130, { mat: 'metal' })],
  boxes: [{ x: 250, y: 820 }],
  doors: [door('d1', 1550, CY, 520, { latch: true }), door('d2', 3150, CY, 520, { latch: true })],
  switches: [
    plate('PA', 500, 900, ['d1'], { w: 130 }), plate('PC', 900, 900, ['d1'], { w: 130 }), plate('PB', 1250, 900, ['d1'], { w: 130 }),
    sensor('s1', 2800, 410, ['d2'], { lamp: 'b', latch: true })
  ],
  lamps: [
    lampAt('b', 1800, 450, { beam: true, angle: 0, r: 1800, hang: false, floor: true }),
    L('a', 600, 440), L('c', 1250, 440, { flicker: 0.5 }), L('d', 2000, 440, { r: 400 }), L('e', 2600, 440, { flicker: 0.6 }), L('f', 3500, 440, { flicker: 0.3 }), L('g', 4300, 440), L('h', 4700, 440, { r: 700, intensity: 1.3 })
  ],
  mirrors: [
    { id: 'm1', x: 2200, y: 450, ang: Math.PI, step: -Math.PI / 12, ix: 2120, iy: 830, handle: 450 },
    { id: 'm2', x: 2200, y: 780, ang: 1.5 * Math.PI, step: Math.PI / 12, ix: 2320, iy: 830, handle: 120 },
    { id: 'm3', x: 2800, y: 780, ang: Math.PI, step: Math.PI / 12, ix: 2800, iy: 830, handle: 120 }
  ],
  hazards: [{ type: 'hands', x: 3600, y: 900, w: 350 }],
  checkpoints: [cp(1700), cp(3250)],
  collectibles: [item('L12_frag', 1440, 680), item('L12_note', 4150, 860)],
  hints: [{ x: 500, y: 640, text: 'Three weights hold the door.' }, { x: 900, y: 640, text: 'It stands where you stood.' }, { x: 2300, y: 640, text: 'Do not stand still. It will arrive.' }],
  props: [{ t: 'bed', x: 80, y: 900 }, { t: 'window', x: 700, y: 440, w: 120, h: 190, shaft: true }, { t: 'dais', x: 4450, y: 860, w: 400, h: 8 }, { t: 'symbol', id: 'L12', x: 4650, y: 560, s: 50, a: 0.35 }, { t: 'chair', x: 4850, y: 860 }],
  triggers: [{ id: 'room2', x: 1680, y: 300, w: 30, h: 600 }, { id: 'room3', x: 3290, y: 300, w: 30, h: 600 }, { id: 'final', x: 4250, y: 300, w: 40, h: 600 }],
  exit: exitAt(5050, 900, 260, 100, { open: false }),
  shadow: { state: 'COPYING', x: 60, y: 900, delay: 2.5, inacc: 0.3, kills: false, aggr: 0.3 },
  script: {
    onTrigger(id, g, Lv) {
      if (id === 'room2') { g.shadow.configure({ x: 1500, y: 900, state: 'COPYING', delay: 3.5, inacc: 0.6, kills: false, copyKills: true, aggr: 0.7 }); g.objective('Break the pattern. Do not let it find you standing still.'); g.glitch(0.7); g.say('It is learning. Keep moving.', 3500); }
      if (id === 'room3') { g.shadow.configure({ x: 4650, y: 860, state: 'WATCHING', watchRadius: 5, aggr: 0.3, kills: false }); g.shadow.facing = -1; g.objective('Face it.'); }
      if (id === 'final') {
        g.cutscene = true; g.scriptFocus = true; g.cam.setFocus(4500, 700, 1.15, 1);
        g.say('You came back.', 3000);
        g.after(3.4, () => g.say('I stayed where you left me.', 3400));
        g.after(7.2, () => g.say('You were never being chased. You were being followed home.', 4200));
        g.after(11.8, () => g.openEndingChoice());
      }
    }
  }
};
