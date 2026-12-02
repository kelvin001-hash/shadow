// Delta-time loop with fixed-step updates and interpolated rendering.
export class GameLoop {
  constructor(update, render, onFrame, step = 1 / 60) {
    this.update = update; this.render = render; this.onFrame = onFrame; this.step = step;
    this.acc = 0; this.running = false; this.last = 0; this.raf = 0;
  }
  start() {
    if (this.running) return;
    this.running = true; this.last = performance.now(); this.acc = 0;
    const f = (t) => {
      if (!this.running) return;
      let dt = (t - this.last) / 1000; this.last = t;
      if (dt > 0.25) dt = 0.25;
      this.acc += dt;
      if (this.onFrame) this.onFrame(dt);
      let n = 0;
      while (this.acc >= this.step && n < 5) { this.update(this.step); this.acc -= this.step; n++; }
      if (n === 5) this.acc = 0;
      this.render(this.acc / this.step, dt);
      this.raf = requestAnimationFrame(f);
    };
    this.raf = requestAnimationFrame(f);
  }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
}
