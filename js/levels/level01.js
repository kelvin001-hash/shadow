import { R, floor, ceil, walls, plat, item, lampAt, lever, door, exitAt } from './kit.js';
import { audio } from '../systems/audioManager.js';
const W = 2700, CY = 380;
const L = (id, x, y, o = {}) => lampAt(id, x, y, { hangFrom: CY, ...o });

// LEVEL 1 — THE EMPTY ROOM: wake up, learn to move / jump / push / interact. The Shadow stands in the doorway.
export default {
  id: 1, chapter: 1, title: 'The Empty Room', objective: 'Find a way out of the room', theme: 'room',
  width: W, height: 1080, spawn: { x: 260, y: 900 }, wake: true, ambient: 0.8, fog: 0.35, dust: 3,
  audio: { wind: 0.0, buzz: 0.02, drone: 55 },
  solids: [floor(0, W, 'wood'), ceil(0, W, CY), ...walls(W), R(720, 820, 80, 80, 'wood')],
  platforms: [plat(900, 820, 200), plat(1500, 700, 300)],
  boxes: [{ x: 1150, y: 820 }],
  doors: [door('d1', 2160, CY, 520)],
  switches: [lever('lv1', 1950, 900, ['d1'])],
  lamps: [L('a', 700, 440, { flicker: 0.6, r: 640 }), L('b', 1700, 440, { r: 640 }), L('c', 2330, 440, { flicker: 0.4, r: 520 })],
  collectibles: [item('L01_frag', 1650, 640), item('L01_note', 1000, 760)],
  hints: [{ x: 330, y: 560, text: 'A / D  —  MOVE' }, { x: 720, y: 640, text: 'SPACE  —  JUMP (hold for height)' }, { x: 1180, y: 620, text: 'Walk into the crate to push it' }, { x: 1950, y: 640, text: 'E  —  INTERACT' }],
  props: [
    { t: 'bed', x: 150, y: 900 }, { t: 'window', x: 540, y: 440, w: 140, h: 200, shaft: true }, { t: 'curtain', x: 520, y: 440, w: 40, h: 240 },
    { t: 'desk', x: 1000, y: 900, w: 200 }, { t: 'shelf', x: 1500, y: 900, w: 300, h: 200 }, { t: 'chair', x: 1250, y: 900 },
    { t: 'symbol', id: 'L01', x: 2040, y: 640, s: 44, a: 0.5 }, { t: 'frame', x: 2300, y: 500, w: 70, h: 90 }
  ],
  exit: exitAt(2480, 900, 280, 110, { open: false }),
  triggers: [{ id: 'shadowDoor', x: 2230, y: 400, w: 60, h: 500 }],
  shadow: { active: false },
  script: {
    onTrigger(id, g, Lv) {
      if (id !== 'shadowDoor') return;
      g.cutscene = true; g.scriptFocus = true; g.cam.setFocus(2480, 700, 1.12, 1);
      g.shadow.configure({ x: 2545, y: 900, state: 'WATCHING', watchRadius: 5, aggr: 0.1, kills: false }); g.shadow.facing = -1;
      audio.shadowWhisper(); g.glitch(0.6); g.say('Someone is standing in the doorway.', 3200);
      g.after(3.8, () => { g.shadow.ai.set('HIDING', { after: 'WATCHING' }); g.shadow.glitchT = 1; });
      g.after(5.2, () => { g.shadow.active = false; g.scriptFocus = false; g.cam.clearFocus(); g.cutscene = false; Lv.exitOpen = true; g.objective('Leave the room'); });
    }
  }
};
