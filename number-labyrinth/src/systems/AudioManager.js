export class AudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.75;
    this.ambienceGain = null;
    this.ambienceStarted = false;
  }

  ensure() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.ambienceStarted) {
      this.startAmbience();
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this.syncGain();
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.syncGain();
  }

  syncGain() {
    if (this.ambienceGain && this.ctx) {
      const v = this.muted ? 0 : 0.025 * this.volume;
      this.ambienceGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.08);
    }
  }

  startAmbience() {
    if (!this.ctx || this.ambienceStarted) return;
    this.ambienceStarted = true;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 110;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.12;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 6;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = this.muted ? 0 : 0.025 * this.volume;
    osc.connect(this.ambienceGain);
    this.ambienceGain.connect(this.ctx.destination);
    osc.start();
    lfo.start();
  }

  tone(freq, dur = 0.16, type = 'triangle', peak = 0.09, delay = 0) {
    if (this.muted || this.volume <= 0) return;
    this.ensure();
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0008, t0);
    g.gain.exponentialRampToValueAtTime(peak * this.volume, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  playClick() {
    this.tone(420, 0.08, 'triangle', 0.07, 0);
  }

  playError() {
    this.tone(175, 0.18, 'sawtooth', 0.06, 0);
    this.tone(145, 0.22, 'sawtooth', 0.05, 0.1);
  }

  playSolve() {
    [440, 554.37, 659.25, 880].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.08, i * 0.08));
  }

  playDoorOpen() {
    this.tone(110, 0.45, 'sawtooth', 0.05, 0);
    this.tone(220, 0.35, 'triangle', 0.07, 0.12);
    this.tone(329.63, 0.35, 'sine', 0.07, 0.26);
  }

  playElevator() {
    this.tone(196, 0.28, 'sine', 0.06, 0);
    this.tone(293.66, 0.32, 'sine', 0.06, 0.14);
  }

  playRelic() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.28, 'sine', 0.09, i * 0.07));
  }
}
