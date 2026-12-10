export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambienceGain = null;
    this.startedAmbience = false;
  }

  ensure() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.startedAmbience) {
      this.startForestAmbience();
    }
  }

  setMuted(mute) {
    this.muted = Boolean(mute);
    if (this.ambienceGain && this.ctx) {
      this.ambienceGain.gain.setTargetAtTime(this.muted ? 0 : 0.035, this.ctx.currentTime, 0.1);
    }
  }

  startForestAmbience() {
    if (!this.ctx || this.startedAmbience) return;
    this.startedAmbience = true;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 1.8;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.7;

    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = this.muted ? 0 : 0.035;

    noise.connect(filter);
    filter.connect(this.ambienceGain);
    this.ambienceGain.connect(this.ctx.destination);
    noise.start();
  }

  tone(freq, dur = 0.14, type = 'sine', vol = 0.08, delay = 0) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playCollect() {
    this.tone(523.25, 0.1, 'triangle', 0.07, 0);
    this.tone(659.25, 0.13, 'triangle', 0.07, 0.06);
  }

  playPlant() {
    this.tone(330, 0.12, 'sine', 0.08, 0);
    this.tone(440, 0.14, 'triangle', 0.07, 0.07);
    this.tone(587.33, 0.18, 'triangle', 0.06, 0.14);
  }

  playWaterClean() {
    this.tone(440, 0.15, 'sine', 0.07, 0);
    this.tone(554.37, 0.18, 'sine', 0.07, 0.09);
    this.tone(659.25, 0.24, 'sine', 0.07, 0.18);
  }

  playWarn() {
    this.tone(220, 0.16, 'sawtooth', 0.05, 0);
    this.tone(185, 0.2, 'sawtooth', 0.05, 0.12);
  }

  playJournal() {
    this.tone(587.33, 0.12, 'triangle', 0.06, 0);
    this.tone(880, 0.2, 'sine', 0.07, 0.08);
  }

  playComplete() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.tone(f, 0.24, 'triangle', 0.08, idx * 0.09);
    });
  }
}
