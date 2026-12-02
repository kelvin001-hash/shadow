import { R, floor, ceil, walls, plat, item, lampAt, plate, sensor, door, exitAt, cp } from './kit.js';
const W = 4200, CY = 330;
const L = (id, x, y, o = {}) => lampAt(id, x, y, { hangFrom: CY, ...o });

// LEVEL 8 — THE MIRROR ROOM: turn mirrors to bounce a beam, find the true path across the pit, fool your own reflection.
export default {
  id: 8, chapter: 3, title: 'The Mirror Room', objective: 'Bend the light to open the way', theme: 'mirror',
  width: W, height: 1080, spawn: { x: 220, y: 900 }, ambient: 0.86, fog: 0.4, dust: 3,
  audio: { wind: 0.0, buzz: 0.03, drone: 60, muffle: 0.1 },
  solids: [floor(0, 1500, 'tile'), floor(2600, 1600, 'tile'), ceil(0, W, CY), ...walls(W)],
  platforms: [
    plat(1550, 840, 110, { mat: 'metal' }), plat(1740, 790, 110, { mat: 'metal' }), plat(1865, 840, 130, { kind: 'lit', mat: 'metal' }), plat(2120, 790, 110, { mat: 'metal' }), plat(2330, 840, 110, { mat: 'metal' }),
    plat(1650, 700, 100, { kind: 'fake', mat: 'metal' }), plat(2000, 680, 110, { kind: 'fake', mat: 'metal' }), plat(2230, 720, 100, { kind: 'fake', mat: 'metal' }), plat(2470, 780, 100, { kind: 'fake', mat: 'metal' })
  ],
  lamps: [
    lampAt('b1', 150, 450, { beam: true, angle: 0, r: 1450, hang: false, floor: true }),
    lampAt('b2', 1450, 360, { beam: true, angle: 0, r: 1400, rotatable: true, step: Math.PI / 12, px: 1420, py: 830, hang: false, floor: true }),
    L('a', 900, 390), L('c', 1250, 390, { r: 380 }), L('pit', 2000, 390, { r: 900, intensity: 0.28 }), L('d', 2900, 390, { flicker: 0.5 }), L('e', 3700, 390)
  ],
  mirrors: [
    { id: 'm1', x: 600, y: 450, ang: Math.PI, step: -Math.PI / 12, ix: 520, iy: 830, handle: 450 },
    { id: 'm2', x: 600, y: 780, ang: 1.5 * Math.PI, step: Math.PI / 12, ix: 700, iy: 830, handle: 120 }
  ],
  doors: [door('d1', 1300, CY, 570), door('d3', 3380, CY, 570, { latch: true })],
  switches: [sensor('s1', 1150, 780, ['d1'], { lamp: 'b1', latch: true }), plate('PL', 2800, 900, ['d3']), plate('PR', 3910, 900, ['d3'])],
  hazards: [{ type: 'echo', delay: 0.6, mirrorX: 3400, fromX: 2650 }],
  checkpoints: [cp(1400), cp(2680)],
  collectibles: [item('L08_frag', 900, 860), item('L08_note', 3200, 860)],
  hints: [
    { x: 330, y: 640, text: 'E  —  turn a mirror. Aim the beam at the sensor.' }, { x: 1420, y: 700, text: 'Not everything that looks solid is.' },
    { x: 2850, y: 640, text: 'Every mirror shows two.' }, { x: 3600, y: 640, text: 'Stand where it stands.' }
  ],
  props: [
    { t: 'mirrorGlass', x: 300, y: 400, w: 180, h: 460 }, { t: 'mirrorGlass', x: 2700, y: 400, w: 200, h: 460, liar: true, warp: 12 }, { t: 'mirrorGlass', x: 3600, y: 400, w: 200, h: 460, liar: true, warp: 8 }, { t: 'mirrorGlass', x: 1000, y: 400, w: 150, h: 300 }
  ],
  triggers: [{ id: 'sh', x: 2640, y: 400, w: 40, h: 500 }],
  exit: exitAt(4040, 900, 280, 120),
  shadow: { active: false },
  script: {
    onTrigger(id, g) { if (id === 'sh') { g.shadow.configure({ x: 4000, y: 900, state: 'WATCHING', watchRadius: 300, aggr: 0.5, kills: false, spots: [{ x: 3950, y: 900 }, { x: 3600, y: 900 }] }); g.glitch(0.5); } }
  }
};
