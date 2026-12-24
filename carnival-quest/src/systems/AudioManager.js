const AUDIO_KEY = 'carnival-quest-audio-v1';
const BGM_PATHS = {
  bgm_menu: 'assets/audio/bgm/park_menu.mp3',
  bgm_play: 'assets/audio/bgm/park_play.ogg',
};

export class AudioManager {
  constructor() {
    this.settings = this.load();
    this.scene = null; this.currentBgm = null; this.currentBgmKey = null;
    this.bgmElements = new Map(); this.unlocked = false; this.lastPlayed = new Map();
    this.ctx = null;
  }
  load() { try { const r = window.localStorage.getItem(AUDIO_KEY); return r ? { bgmVolume: 0.4, sfxVolume: 0.72, muted: false, ...JSON.parse(r) } : { bgmVolume: 0.4, sfxVolume: 0.72, muted: false }; } catch { return { bgmVolume: 0.4, sfxVolume: 0.72, muted: false }; } }
  save() { try { window.localStorage.setItem(AUDIO_KEY, JSON.stringify(this.settings)); } catch {} }
  attachScene(scene) { this.scene = scene; this.applyVolumes(); }
  ensureCtx() {
    if (this.scene?.sound?.context) return this.scene.sound.context;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    return this.ctx;
  }
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    const c = this.ensureCtx();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
    if (this.currentBgmKey) this.playBgm(this.currentBgmKey);
  }
  setBgmVolume(v) { this.settings.bgmVolume = Math.max(0, Math.min(1, Number(v))); this.save(); this.applyVolumes(); }
  setSfxVolume(v) { this.settings.sfxVolume = Math.max(0, Math.min(1, Number(v))); this.save(); }
  toggleMute() { this.settings.muted = !this.settings.muted; this.save(); this.applyVolumes(); return this.settings.muted; }
  applyVolumes() { if (this.currentBgm) this.currentBgm.volume = this.settings.muted ? 0 : this.settings.bgmVolume; }
  playBgm(key) {
    this.currentBgmKey = key;
    if (!this.unlocked) return;
    if (this.currentBgm && this.currentBgm.dataset?.k === key && !this.currentBgm.paused) { this.applyVolumes(); return; }
    if (this.currentBgm) { this.currentBgm.pause(); this.currentBgm = null; }
    const src = BGM_PATHS[key]; if (!src) return;
    let el = this.bgmElements.get(key);
    if (!el) { el = new Audio(src); el.loop = true; el.dataset.k = key; this.bgmElements.set(key, el); }
    el.volume = this.settings.muted ? 0 : this.settings.bgmVolume;
    el.play().catch(() => {});
    this.currentBgm = el;
  }
  playSfx(name, { throttleMs = 60, rate = 1.0 } = {}) {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const now = performance.now();
    if (now - (this.lastPlayed.get(name) || 0) < throttleMs) return;
    this.lastPlayed.set(name, now);
    const key = `sfx_${name}`;
    if (this.unlocked && this.scene?.sound && this.scene.cache.audio.exists(key)) {
      try { this.scene.sound.play(key, { volume: this.settings.sfxVolume * 0.85, rate }); } catch {}
    }
  }
  /** Crisp Malaysian coin metallic clink or RM banknote crisp snap */
  playCoinClink(isNote = false) {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isNote ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isNote ? 620 : 1320, t);
      osc.frequency.exponentialRampToValueAtTime(isNote ? 360 : 1980, t + 0.09);
      gain.gain.setValueAtTime(0.14 * this.settings.sfxVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.12);
    } catch {}
  }
  /** Vintage brass fairground cash register KA-CHING! bell */
  playRegisterBell() {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      [1568, 2093].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + idx * 0.06);
        gain.gain.setValueAtTime(0.16 * this.settings.sfxVolume, t + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.06 + 0.32);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(t + idx * 0.06); osc.stop(t + idx * 0.06 + 0.34);
      });
    } catch {}
  }
  /** Twilight firework pop burst */
  playFirework() {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.18);
      gain.gain.setValueAtTime(0.15 * this.settings.sfxVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.22);
    } catch {}
  }
  playVictory() { this.playSfx('complete', { throttleMs: 250 }); }
}

export const audioManager = new AudioManager();
