// Keyboard, mouse-steer and touch input. Produces the sim's input shape each frame.
export class Input {
  constructor(canvas, onAction) {
    this.keys = new Set();
    this.mouse = { down: false, x: 0, y: 0 };
    this.touch = { pitch: 0, roll: 0, throttle: 0, drop: false };
    this.onAction = onAction;
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) this.onAction(k);
      this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('pointerdown', (e) => { this.mouse.down = true; this.mouse.x = e.clientX; this.mouse.y = e.clientY; });
    window.addEventListener('pointermove', (e) => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; });
    window.addEventListener('pointerup', () => { this.mouse.down = false; });
  }
  read(width, height) {
    const k = this.keys;
    let pitch = 0, roll = 0, throttleDelta = 0;
    // Flight-stick convention: pull (Down/S) climbs, push (Up/W) descends.
    if (k.has('arrowdown') || k.has('s')) pitch += 1;
    if (k.has('arrowup') || k.has('w')) pitch -= 1;
    if (k.has('arrowleft') || k.has('a')) roll -= 1;
    if (k.has('arrowright') || k.has('d')) roll += 1;
    if (k.has('shift')) throttleDelta += 0.85;
    if (k.has('control')) throttleDelta -= 0.85;
    if (this.mouse.down) {
      roll += Math.max(-1, Math.min(1, (this.mouse.x / width - 0.5) * 2.6));
      pitch += Math.max(-1, Math.min(1, (this.mouse.y / height - 0.52) * 2.8));
    }
    pitch += this.touch.pitch; roll += this.touch.roll; throttleDelta += this.touch.throttle;
    const drop = k.has(' ') || this.touch.drop;
    return {
      pitch: Math.max(-1, Math.min(1, pitch)),
      roll: Math.max(-1, Math.min(1, roll)),
      throttleDelta, drop, brake: k.has(' ') || k.has('b'),
    };
  }
}
