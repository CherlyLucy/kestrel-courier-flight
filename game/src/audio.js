// Synthesized WebAudio: engine hum tied to throttle, wind, chimes and stingers.
// Everything is generated — no audio files, no network. Starts on a user gesture.
export class SoundBank {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(ctx.destination);
    // Engine: two detuned saws through a lowpass, pitch/gain follow throttle.
    this.engineOsc = ctx.createOscillator(); this.engineOsc.type = 'sawtooth';
    this.engineOsc2 = ctx.createOscillator(); this.engineOsc2.type = 'square';
    this.engineFilter = ctx.createBiquadFilter(); this.engineFilter.type = 'lowpass'; this.engineFilter.frequency.value = 420;
    this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0;
    this.engineOsc.connect(this.engineFilter); this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain); this.engineGain.connect(this.master);
    this.engineOsc.start(); this.engineOsc2.start();
    // Wind: looped filtered noise, gain follows airspeed and storm.
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; data[i] = last * 3.2; }
    this.windSrc = ctx.createBufferSource(); this.windSrc.buffer = buf; this.windSrc.loop = true;
    this.windFilter = ctx.createBiquadFilter(); this.windFilter.type = 'bandpass'; this.windFilter.frequency.value = 650;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0;
    this.windSrc.connect(this.windFilter); this.windFilter.connect(this.windGain); this.windGain.connect(this.master);
    this.windSrc.start();
  }
  update(throttle, speed, inStorm, running) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rpm = running ? 52 + throttle * 88 : 0;
    this.engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(rpm * 1.5 + 3, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(300 + throttle * 900, t, 0.1);
    this.engineGain.gain.setTargetAtTime(this.muted || !running ? 0 : 0.028 + throttle * 0.075, t, 0.1);
    this.windGain.gain.setTargetAtTime(this.muted || !running ? 0 : Math.min(0.16, speed / 700 + (inStorm ? 0.07 : 0)), t, 0.15);
    this.windFilter.frequency.setTargetAtTime(480 + speed * 6 + (inStorm ? 300 : 0), t, 0.2);
  }
  tone(freq, dur, type = 'sine', gain = 0.16, when = 0, slide = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  event(name) {
    if (!this.ctx) return;
    if (name === 'ring') { this.tone(880, 0.16, 'sine', 0.16); this.tone(1318, 0.24, 'sine', 0.14, 0.08); }
    else if (name === 'drop') this.tone(620, 0.5, 'sine', 0.1, 0, -380);
    else if (name === 'dropHit') { [659, 880, 1174].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.16, i * 0.09)); }
    else if (name === 'dropMiss') this.tone(220, 0.35, 'triangle', 0.13, 0, -90);
    else if (name === 'birdHit' || name === 'touchdown') this.tone(120, 0.22, 'square', 0.14, 0, -50);
    else if (name === 'takeoff') { this.tone(523, 0.18, 'triangle', 0.12); this.tone(784, 0.26, 'triangle', 0.12, 0.1); }
    else if (name === 'landed') { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.17, i * 0.13)); }
    else if (name === 'crash') { this.tone(160, 0.8, 'sawtooth', 0.2, 0, -120); this.tone(70, 0.9, 'square', 0.16, 0.05, -40); }
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
