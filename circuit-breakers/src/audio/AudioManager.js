/**
 * Procedural retro-industrial Web Audio synthesizer + ambient factory loop.
 * Handles browser autoplay policies gracefully by unlocking on first gesture.
 */

export class AudioManager {
  constructor(progressStore) {
    this.store = progressStore;
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.ambientNodes = null;
    this.isAmbientRunning = false;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applySettings();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  applySettings() {
    if (!this.ctx || !this.masterGain) return;
    const s = this.store.getSettings();
    this.masterGain.gain.setTargetAtTime(s.muted ? 0 : s.sfxVolume, this.ctx.currentTime, 0.02);
    if (this.bgmGain) {
      this.bgmGain.gain.setTargetAtTime(s.muted ? 0 : s.bgmVolume * 0.25, this.ctx.currentTime, 0.05);
    }
  }

  startAmbient() {
    const ctx = this.ensureContext();
    if (!ctx || this.isAmbientRunning) return;
    this.isAmbientRunning = true;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;

    osc1.type = 'sawtooth';
    osc1.frequency.value = 55;
    osc2.type = 'triangle';
    osc2.frequency.value = 82.41;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.25;
    lfoGain.gain.value = 35;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(this.bgmGain);

    osc1.start();
    osc2.start();
    lfo.start();
    this.ambientNodes = { osc1, osc2, lfo };
  }

  playTone({ freq = 440, endFreq = null, type = 'square', duration = 0.08, gain = 0.14, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const s = this.store.getSettings();
    if (s.muted) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone({ freq: 620, endFreq: 420, type: 'triangle', duration: 0.045, gain: 0.12 });
  }

  playQueueAdd() {
    this.playTone({ freq: 520, endFreq: 760, type: 'square', duration: 0.06, gain: 0.08 });
  }

  playQueueRemove() {
    this.playTone({ freq: 380, endFreq: 220, type: 'triangle', duration: 0.06, gain: 0.1 });
  }

  playMove() {
    this.playTone({ freq: 190, endFreq: 260, type: 'triangle', duration: 0.09, gain: 0.12 });
  }

  playTurn() {
    this.playTone({ freq: 340, endFreq: 480, type: 'sine', duration: 0.065, gain: 0.1 });
  }

  playConveyor() {
    this.playTone({ freq: 240, endFreq: 410, type: 'sawtooth', duration: 0.12, gain: 0.07 });
  }

  playPickup() {
    this.playTone({ freq: 523.25, type: 'triangle', duration: 0.08, gain: 0.14, delay: 0 });
    this.playTone({ freq: 783.99, type: 'triangle', duration: 0.14, gain: 0.14, delay: 0.06 });
  }

  playDeliver() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone({ freq: n, type: 'triangle', duration: 0.16, gain: 0.15, delay: idx * 0.07 });
    });
  }

  playError() {
    this.playTone({ freq: 170, endFreq: 85, type: 'sawtooth', duration: 0.22, gain: 0.16 });
    this.playTone({ freq: 130, endFreq: 70, type: 'square', duration: 0.2, gain: 0.1, delay: 0.08 });
  }
}
