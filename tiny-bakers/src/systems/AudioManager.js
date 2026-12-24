const AUDIO_KEY = 'tiny-bakers-audio-v1';
const BGM_PATHS = {
  bgm_menu: 'assets/audio/bgm/bakery_menu.mp3',
  bgm_play: 'assets/audio/bgm/bakery_play.mp3',
};

export class AudioManager {
  constructor() {
    this.settings = this.load();
    this.scene = null;
    this.currentBgm = null;
    this.currentBgmKey = null;
    this.bgmElements = new Map();
    this.unlocked = false;
    this.lastPlayed = new Map();
    this.audioCtx = null;
  }

  load() {
    try {
      const raw = window.localStorage.getItem(AUDIO_KEY);
      return raw
        ? { bgmVolume: 0.42, sfxVolume: 0.72, muted: false, ...JSON.parse(raw) }
        : { bgmVolume: 0.42, sfxVolume: 0.72, muted: false };
    } catch {
      return { bgmVolume: 0.42, sfxVolume: 0.72, muted: false };
    }
  }

  save() {
    try {
      window.localStorage.setItem(AUDIO_KEY, JSON.stringify(this.settings));
    } catch {
      // ignore
    }
  }

  attachScene(scene) {
    this.scene = scene;
    this.applyVolumes();
  }

  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx && !this.audioCtx) this.audioCtx = new Ctx();
      if (this.audioCtx?.state === 'suspended') this.audioCtx.resume().catch(() => {});
    } catch {
      // ignore
    }
    if (this.scene?.sound?.context?.state === 'suspended') {
      this.scene.sound.context.resume().catch(() => {});
    }
    if (this.currentBgmKey) this.playBgm(this.currentBgmKey);
  }

  setBgmVolume(v) {
    this.settings.bgmVolume = Math.max(0, Math.min(1, Number(v)));
    this.save();
    this.applyVolumes();
  }

  setSfxVolume(v) {
    this.settings.sfxVolume = Math.max(0, Math.min(1, Number(v)));
    this.save();
  }

  toggleMute() {
    this.settings.muted = !this.settings.muted;
    this.save();
    this.applyVolumes();
    return this.settings.muted;
  }

  applyVolumes() {
    if (this.currentBgm) {
      this.currentBgm.volume = this.settings.muted ? 0 : this.settings.bgmVolume;
    }
  }

  playBgm(key) {
    this.currentBgmKey = key;
    if (!this.unlocked) return;
    if (this.currentBgm && this.currentBgm.dataset?.k === key && !this.currentBgm.paused) {
      this.applyVolumes();
      return;
    }
    if (this.currentBgm) {
      this.currentBgm.pause();
      this.currentBgm = null;
    }
    const src = BGM_PATHS[key];
    if (!src) return;
    let el = this.bgmElements.get(key);
    if (!el) {
      el = new Audio(src);
      el.loop = true;
      el.dataset.k = key;
      this.bgmElements.set(key, el);
    }
    el.volume = this.settings.muted ? 0 : this.settings.bgmVolume;
    el.play().catch(() => {});
    this.currentBgm = el;
  }

  playSfx(name, { throttleMs = 55, rate = 1.0 } = {}) {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const now = performance.now();
    if (now - (this.lastPlayed.get(name) || 0) < throttleMs) return;
    this.lastPlayed.set(name, now);

    const key = `sfx_${name}`;
    if (this.unlocked && this.scene?.sound && this.scene.cache.audio.exists(key)) {
      try {
        this.scene.sound.play(key, { volume: this.settings.sfxVolume * 0.85, rate });
        return;
      } catch {
        // fallback below
      }
    }
    this.playTone(name === 'wrong' ? 240 : 620, 0.11, 0);
  }

  // Dedicated Cozy Kitchen Foley SFX
  playChop() {
    if (this.settings.muted) return;
    this.playTone(180, 0.06, 0, 'square', 0.16);
    this.playTone(420, 0.05, 0.02, 'triangle', 0.14);
  }

  playMix() {
    if (this.settings.muted) return;
    this.playSfx('bubble', { rate: 1.1 });
    this.playTone(540, 0.07, 0.03, 'sine', 0.12);
    this.playTone(680, 0.07, 0.08, 'sine', 0.12);
  }

  playOvenDing() {
    if (this.settings.muted) return;
    this.playTone(1174.66, 0.35, 0, 'sine', 0.22);
    this.playTone(2349.32, 0.22, 0.01, 'sine', 0.1);
  }

  playCoin() {
    if (this.settings.muted) return;
    this.playTone(987.77, 0.08, 0, 'triangle', 0.18);
    this.playTone(1318.51, 0.18, 0.07, 'triangle', 0.2);
  }

  playVictory() {
    this.playSfx('complete', { throttleMs: 250 });
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.playTone(f, 0.18, i * 0.1, 'triangle', 0.2));
  }

  playTone(freq, dur, delay = 0, type = 'sine', peak = 0.16) {
    try {
      if (!this.audioCtx || this.audioCtx.state === 'suspended') return;
      const t0 = this.audioCtx.currentTime + delay;
      const osc = this.audioCtx.createOscillator();
      const g = this.audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(peak * this.settings.sfxVolume, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g);
      g.connect(this.audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // ignore
    }
  }
}

export const audioManager = new AudioManager();
