// Sunset Strikers — sound: tiny WebAudio synth for kicks, whistles, crowd.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.crowdGain = null;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        const g = this.ctx.createGain();
        g.gain.value = 0.05;
        g.connect(this.ctx.destination);
        this.crowdGain = g;
      } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  kick() { this.tone(140, 0.12, 'triangle', 0.5, 55); }
  pass() { this.tone(220, 0.08, 'triangle', 0.25, 130); }
  bounce() { this.tone(90, 0.07, 'sine', 0.2, 60); }
  whistle(long) {
    this.tone(2350, long ? 0.7 : 0.25, 'square', 0.12);
    if (long) setTimeout(() => this.tone(2350, 0.5, 'square', 0.12), 250);
  }

  cheer() {
    if (!this.ctx || this.muted) return;
    const dur = 1.6;
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) * 0.6;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    const g = this.ctx.createGain();
    g.gain.value = 0.5;
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start();
    this.tone(523, 0.5, 'sine', 0.08, 784);
  }
}
