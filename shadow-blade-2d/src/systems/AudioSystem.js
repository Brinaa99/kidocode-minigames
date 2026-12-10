export class AudioSystem {
  constructor(store) {
    this.store = store;
    this.ctx = null;
    this.master = null;
  }

  ensure() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.store.isMuted() ? 0 : 0.25;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  syncMute() {
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(this.store.isMuted() ? 0 : 0.25, this.ctx.currentTime, 0.02);
  }

  tone({ freq = 440, end = null, type = 'triangle', dur = 0.1, vol = 0.2, delay = 0 }) {
    const ctx = this.ensure();
    if (!ctx || this.store.isMuted()) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (end !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, end), t + dur);
    }
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  playJump(isDouble = false) {
    this.tone({ freq: isDouble ? 420 : 310, end: isDouble ? 720 : 560, type: 'square', dur: 0.12, vol: 0.14 });
  }

  playDash() {
    this.tone({ freq: 620, end: 220, type: 'sawtooth', dur: 0.11, vol: 0.14 });
  }

  playSpring() {
    this.tone({ freq: 260, end: 880, type: 'triangle', dur: 0.22, vol: 0.2 });
  }

  playCoin() {
    this.tone({ freq: 880, type: 'square', dur: 0.07, vol: 0.12 });
    this.tone({ freq: 1175, type: 'square', dur: 0.11, vol: 0.12, delay: 0.05 });
  }

  playGem() {
    this.tone({ freq: 659, type: 'triangle', dur: 0.08, vol: 0.18 });
    this.tone({ freq: 988, type: 'triangle', dur: 0.09, vol: 0.18, delay: 0.06 });
    this.tone({ freq: 1318, type: 'triangle', dur: 0.14, vol: 0.18, delay: 0.12 });
  }

  playStomp() {
    this.tone({ freq: 220, end: 490, type: 'square', dur: 0.12, vol: 0.18 });
  }

  playKey() {
    this.tone({ freq: 523, type: 'triangle', dur: 0.1, vol: 0.18 });
    this.tone({ freq: 659, type: 'triangle', dur: 0.1, vol: 0.18, delay: 0.08 });
    this.tone({ freq: 784, type: 'triangle', dur: 0.16, vol: 0.2, delay: 0.16 });
  }

  playHurt() {
    this.tone({ freq: 210, end: 75, type: 'sawtooth', dur: 0.2, vol: 0.22 });
  }

  playWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone({ freq: f, type: 'triangle', dur: 0.16, vol: 0.2, delay: i * 0.08 });
    });
  }
}
