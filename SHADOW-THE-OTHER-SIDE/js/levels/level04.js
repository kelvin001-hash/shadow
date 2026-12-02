import { R, floor, ceil, walls, plat, item, lampAt, lever, plate, door, exitAt, cp } from './kit.js';
const W = 4300, GYL = 1100, STAIR = 24, N = 15, SX = 1290, SW = 44;
const stairs = Array.from({ length: N }, (_, k) => R(SX + SW * k, GYL - STAIR * (k + 1), SW, STAIR * (k + 1), 'wood', { noedge: true }));
const spots = [{ x: 2400, y: 740 }, { x: 3300, y: 740 }, { x: 2900, y: 740 }, { x: 1500, y: 1100 }];

// LEVEL 4 — THE OLD HOUSE: two floors, stairs, a locked door, a pushable box and a hidden passage.
export default {
  id: 4, chapter: 2, title: 'The Old House', objective: 'Find a way up to the second floor', theme: 'house',
  width: W, height: 1300, groundY: 1100, spawn: { x: 180, y: 1100 }, ambient: 0.82, fog: 0.45, dust: 3,
  audio: { wind: 0.04, buzz: 0.0, drone: 49 },
  solids: [
    floor(0, W, 'wood', GYL), ...walls(W, 1300),
    R(0, -900, 1240, 1550, 'wood'),            // room A ceiling (bottom y=650)
    R(1240, -900, 710, 1300, 'wood'),          // stair hall ceiling (bottom y=400)
    R(1950, 740, 2350, 40, 'wood'),            // second-floor slab
    R(1950, -900, 2350, 1300, 'wood'),         // second-floor ceiling (bottom y=400)
    ...stairs
  ],
  platforms: [plat(840, 900, 230), plat(300, 1010, 200), plat(2300, 620, 200)],
  boxes: [{ x: 640, y: 1020 }, { x: 2150, y: 660 }],
  doors: [door('d1', 1240, 650, 450), door('d2', 2950, 400, 340), door('dS', 3700, 400, 340, { secret: true })],
  switches: [lever('lv1', 1000, 900, ['d1']), plate('pS', 2700, 740, ['d2'], { w: 100 })],
  readables: [{ x: 3470, y: 740, prompt: 'Examine painting', text: 'The frame is loose. Something clicks behind the wall.', opens: 'dS' }],
  checkpoints: [cp(1300, 1100), cp(2000, 740)],
  lamps: [lampAt('a', 400, 700, { hangFrom: 650 }), lampAt('b', 1600, 450, { hangFrom: 400 }), lampAt('c', 2300, 450, { hangFrom: 400 }), lampAt('d', 3300, 450, { hangFrom: 400, flicker: 0.5 }), lampAt('e', 3950, 450, { hangFrom: 400, r: 420 })],
  collectibles: [item('L04_note', 400, 950), item('L04_obj', 2400, 560), item('L04_frag', 3900, 680)],
  hints: [{ x: 640, y: 800, text: 'The lever is out of reach. Push the crate.' }, { x: 2150, y: 560, text: 'Push the crate onto the plate.' }, { x: 3470, y: 540, text: 'Something is wrong with that painting.' }],
  props: [
    { t: 'bed', x: 150, y: 1100 }, { t: 'desk', x: 400, y: 1100, w: 200 }, { t: 'shelf', x: 840, y: 1100, w: 230, h: 200 },
    { t: 'window', x: 1500, y: 560, w: 120, h: 200, shaft: true }, { t: 'curtain', x: 1480, y: 560, w: 36, h: 230 },
    { t: 'painting', x: 3400, y: 520, w: 140, h: 180 }, { t: 'chair', x: 2500, y: 740 }, { t: 'window', x: 3000, y: 480, w: 100, h: 150 },
    { t: 'frame', x: 700, y: 760, w: 60, h: 80 }
  ],
  exit: exitAt(4080, 740, 280, 120),
  shadow: { state: 'WATCHING', x: 2500, y: 740, aggr: 0.3, kills: false, spots, watchRadius: 360, hideT: 3, groundY: 740 }
};
