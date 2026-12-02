import { settings } from '../systems/settings.js';
const BLOCK = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
const ACTIONS = ['left', 'right', 'jump', 'sprint', 'crouch', 'interact', 'up', 'pause', 'light'];

export class Input {
  constructor() {
    this.down = new Set(); this.press = new Set(); this.rel = new Set();
    this.pad = {}; this.padPrev = {}; this.padPress = new Set();
    this.capture = null; this.enabled = true;
    addEventListener('keydown', (e) => {
      if (this.capture) { this.capture(e); e.preventDefault(); return; }
      if (this.enabled && BLOCK.has(e.code)) e.preventDefault();
      if (!e.repeat) this.press.add(e.code);
      this.down.add(e.code);
    });
    addEventListener('keyup', (e) => { this.down.delete(e.code); this.rel.add(e.code); });
    addEventListener('blur', () => this.down.clear());
  }
  poll() {
    const list = navigator.getGamepads ? navigator.getGamepads() : [];
    let p = null;
    for (const x of list || []) if (x && x.connected) { p = x; break; }
    const n = {};
    if (p) {
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0, b = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
      n.left = ax < -0.4 || b(14); n.right = ax > 0.4 || b(15); n.jump = b(0);
      n.sprint = b(5) || b(7); n.crouch = ay > 0.6 || b(1) || b(13); n.interact = b(2);
      n.up = ay < -0.5 || b(12); n.light = b(3); n.pause = b(9);
    }
    this.pad = n;
    for (const a of ACTIONS) if (n[a] && !this.padPrev[a]) this.padPress.add(a);
  }
  isDown(a) { const c = settings.controls[a] || []; return c.some((k) => this.down.has(k)) || !!this.pad[a]; }
  pressed(a) { const c = settings.controls[a] || []; return c.some((k) => this.press.has(k)) || this.padPress.has(a); }
  released(a) { const c = settings.controls[a] || []; return c.some((k) => this.rel.has(k)); }
  endStep() { this.press.clear(); this.rel.clear(); this.padPress.clear(); this.padPrev = { ...this.pad }; }
}
