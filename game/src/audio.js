// Sound, synthesized live with WebAudio — no audio files anywhere.
// Everything is guarded: no context is created until the player first
// interacts, and staged screenshots stay silent.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastThud = 0;
  }

  /** Call from any user gesture; creating the context needs one. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, gain, lowpass) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start(t0);
  }

  click() { this.tone(660, 0.05, 'square', 0.06); }

  place() {
    this.tone(220, 0.08, 'triangle', 0.12, 180);
    this.noise(0.05, 0.05, 1200);
  }

  thud(strength) {
    if (!this.ctx || !this.enabled) return;
    const now = performance.now();
    if (now - this.lastThud < 70) return; // don't machine-gun thuds
    this.lastThud = now;
    const g = 0.08 + strength * 0.25;
    this.tone(90 + strength * 40, 0.12, 'sine', g, 45);
    this.noise(0.06, g * 0.5, 500);
  }

  creak() {
    this.tone(180, 0.16, 'sawtooth', 0.05, 90);
  }

  snap() {
    this.noise(0.12, 0.2, 2400);
    this.tone(320, 0.1, 'square', 0.08, 120);
  }

  boom() {
    this.noise(0.7, 0.5, 900);
    this.tone(70, 0.6, 'sine', 0.4, 28);
  }

  fuse() { this.tone(1200, 0.05, 'square', 0.04); }

  chime() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.35, 'triangle', 0.14), i * 90);
    });
  }
}
