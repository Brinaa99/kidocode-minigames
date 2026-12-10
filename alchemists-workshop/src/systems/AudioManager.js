export class AudioManager {
  constructor() {
    this.context = null;
    this.master = null;
    this.enabled = true;
  }

  start() {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    if (!this.context) {
      this.context = new C();
      this.master = this.context.createGain();
      this.master.gain.value = this.enabled ? 0.035 : 0;
      this.master.connect(this.context.destination);

      const osc = this.context.createOscillator();
      const filter = this.context.createBiquadFilter();
      const gain = this.context.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 82;
      filter.type = 'lowpass';
      filter.frequency.value = 150;
      gain.gain.value = 0.22;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      osc.start();
    }
    if (this.context.state === 'suspended') {
      this.context.resume().catch(() => {});
    }
  }

  setEnabled(value) {
    this.enabled = value;
    if (this.master && this.context) {
      if (this.context.state === 'suspended' && value) {
        this.context.resume().catch(() => {});
      }
      this.master.gain.setTargetAtTime(value ? 0.035 : 0, this.context.currentTime, 0.08);
    }
  }

  chime(frequency = 620) {
    if (!this.enabled || !this.context) return;
    if (this.context.state === 'suspended') {
      this.context.resume().catch(() => {});
    }
    const o = this.context.createOscillator();
    const g = this.context.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(frequency, this.context.currentTime);
    o.frequency.exponentialRampToValueAtTime(frequency * 1.4, this.context.currentTime + 0.12);
    g.gain.setValueAtTime(0.16, this.context.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.context.currentTime + 0.3);
    o.connect(g);
    g.connect(this.master);
    o.start();
    o.stop(this.context.currentTime + 0.31);
  }
}
