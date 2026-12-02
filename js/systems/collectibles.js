// Catalogue of every collectible in the game + helpers for counts used by the endings.
import { getSave } from './saveSystem.js';

const F = (n, text) => [`L${String(n).padStart(2, '0')}_frag`, { type: 'fragment', level: n, title: 'White Fragment', text }];
const N = (n, text) => [`L${String(n).padStart(2, '0')}_note`, { type: 'note', level: n, title: 'Memory Note', text }];
const S = (n, title, text) => [`L${String(n).padStart(2, '0')}_sym`, { type: 'symbol', level: n, title, text }];
const O = (n, title, text) => [`L${String(n).padStart(2, '0')}_obj`, { type: 'object', level: n, title, text }];

export const CATALOG = Object.fromEntries([
  F(1, 'A small hand in yours. Warm. You were not afraid then.'),
  F(2, 'Two sets of footprints in the snow. Only one set leads home.'),
  F(3, 'Counting to one hundred with your eyes shut. Someone laughing, far away.'),
  F(4, 'A kitchen light left on. Someone was waiting for you.'),
  F(5, 'Swings at dusk. You pushed. They flew. They never once asked you to stop.'),
  F(6, 'Cold stone. You told them it was only a game.'),
  F(7, 'White ceilings. Machines humming. A voice saying your name wrong.'),
  F(8, 'Two faces in the glass. One of them looked away first.'),
  F(9, 'Running. Always running. Something small calling out behind you.'),
  F(10, 'A classroom after dark. Two names carved into the same desk.'),
  F(11, 'The floor gave way. You did not fall. They did.'),
  F(12, 'You hid. You stayed hidden. And the dark stayed with them.'),
  N(1, 'Do not follow it. It only goes where you have already been.'),
  N(2, 'It walks when you are not looking. So look. Or do not.'),
  N(4, 'Mother kept the lights on every night. We never asked her why.'),
  N(6, 'Down here the dark is honest. Up there it pretends to be a person.'),
  N(7, 'Patient 0 does not remember. Patient 0 is not alone. Never leave Patient 0 in the dark.'),
  N(8, 'Every mirror shows two. Only one of them blinks.'),
  N(10, 'Hide and seek. Count to one hundred. Do not come out until I find you.'),
  N(12, 'You were never being chased. You were being followed home.'),
  S(3, 'The Open Door', 'A door drawn in chalk. It has no handle on either side.'),
  S(5, 'The Two Circles', 'Two circles, one inside the other. The inner one is shaded in.'),
  S(7, 'The Candle', 'A single flame. Beneath it: STAY.'),
  S(9, 'The Crossed Hands', 'Two hands reaching. Neither one touches.'),
  S(10, 'The Empty Chair', 'A chair at the back of the class. Nobody sat there for years.'),
  S(11, 'The Staircase', 'Stairs that descend into a ceiling.'),
  O(2, 'A Child\'s Mitten', 'Too small for your hand. You carry it anyway.'),
  O(4, 'A Music Box', 'It plays three notes and stops. The same three. Always.'),
  O(5, 'A Swing Chain', 'One link is worn bright, as if gripped for a very long time.'),
  O(7, 'A Wristband', 'It reads: OTHER. Not a name. A category.'),
  O(10, 'Two Initials', 'Cut into wood with a compass point. One set is twice as deep.')
]);

export const TOTAL = Object.keys(CATALOG).length;
export const TYPES = ['fragment', 'note', 'symbol', 'object'];

export function counts() {
  const items = getSave().items, c = { fragment: 0, note: 0, symbol: 0, object: 0, total: 0 };
  for (const id in items) { const e = CATALOG[id]; if (e && items[id]) { c[e.type]++; c.total++; } }
  return c;
}
export function levelCounts(n) {
  const items = getSave().items; let have = 0, all = 0;
  for (const id in CATALOG) if (CATALOG[id].level === n) { all++; if (items[id]) have++; }
  return { have, all };
}
// Ending thresholds (shown to the player in the final choice screen).
export const NEED_B = 8; // memories (fragments + notes + objects)
export const NEED_C = 4; // hidden symbols
export function memories() { const c = counts(); return c.fragment + c.note + c.object; }
