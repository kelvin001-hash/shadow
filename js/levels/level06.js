import { R, floor, ceil, walls, plat, item, lampAt, sensor, lever, door, exitAt, cp } from './kit.js';
const W = 5800, CY = 420;
const plank = (x) => plat(x, 900, 100, { kind: 'collapse', delay: 0.45, respawn: 4, h: 22, mat: 'metal' });

// LEVEL 6 — THE UNDERGROUND: collapsing bridge, a deadly dark zone, a beam-and-sensor puzzle, and the Crawler.
export default {
  id: 6, chapter: 2, title: 'The Underground', objective: 'Find the way through the dark', theme: 'underground',
  width: W, height: 1080, spawn: { x: 200, y: 900 }, ambient: 0.95, fog: 0.4, dust: 2, flashlight: true,
  audio: { wind: 0.04, buzz: 0.02, drone: 44, muffle: 0.2 },
  solids: [floor(0, 1500, 'concrete'), floor(2300, 2700, 'concrete'), floor(5300, 500, 'concrete'), ceil(0, W, CY, 'brick'), ...walls(W), R(3560, -900, 1000, 1690, 'brick')],
  platforms: [...[1520, 1640, 1760, 1880, 2000, 2120].map(plank), plat(5020, 900, 150, { kind: 'move', ax: 5020, ay: 900, bx: 5170, by: 900, speed: 90, mat: 'metal', h: 22 })],
  darkZones: [{ x: 2300, y: 420, w: 1200, h: 480 }],
  lamps: [
    lampAt('a', 400, 470, { hangFrom: CY, flicker: 0.5, r: 500 }), lampAt('b', 1300, 470, { hangFrom: CY, r: 450 }), lampAt('e', 4700, 470, { hangFrom: CY, r: 450 }), lampAt('f', 5450, 470, { hangFrom: CY, r: 500, flicker: 0.4 }),
    lampAt('beam', 2700, 700, { beam: true, angle: -Math.PI / 2, r: 900, rotatable: true, step: Math.PI / 18, px: 2650, py: 830, hang: false, floor: true })
  ],
  doors: [door('d1', 3440, CY, 480)],
  switches: [sensor('s1', 3300, 806, ['d1'], { lamp: 'beam', latch: true })],
  hazards: [{ type: 'crawler', x: 3900, y: 900, x1: 3580, x2: 4540, lair: 4200, sight: 520, speed: 190, hideTime: 4 }],
  checkpoints: [cp(1400), cp(3520), cp(4630)],
  collectibles: [item('L06_note', 1150, 850), item('L06_frag', 2900, 860)],
  hints: [{ x: 300, y: 640, text: 'F  —  FLASHLIGHT' }, { x: 1350, y: 640, text: 'Do not stop on the planks.' }, { x: 2500, y: 600, text: 'The dark here is not empty. Keep your light up.' }, { x: 2650, y: 700, text: 'Turn the lamp with E. Find the sensor.' }, { x: 3620, y: 700, text: 'Something in the walls hates the light.' }],
  props: [{ t: 'pipe', x: 0, y: 460, w: 3400 }, { t: 'pipe', x: 3400, y: 480, w: 2400 }, { t: 'frame', x: 4170, y: 850, w: 60, h: 36 }, { t: 'sign', x: 2900, y: 560, text: 'SECTION 6 — NO LIGHT BEYOND THIS POINT' }],
  exit: exitAt(5600, 900, 280, 120),
  shadow: { state: 'WATCHING', x: 3050, y: 900, aggr: 0.4, kills: false, spots: [{ x: 3100, y: 900 }, { x: 2600, y: 900 }, { x: 5000, y: 900 }], watchRadius: 360, hideT: 3 }
};
