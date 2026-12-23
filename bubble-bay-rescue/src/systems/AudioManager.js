const AUDIO_KEY = 'bubble-bay-rescue-audio-v1';

const DEFAULT_SETTINGS = {
  bgmVolume: 0.45,
  sfxVolume: 0.7,
  muted: false,
};

const BGM_PATHS = {
  bgm_menu: 'assets/audio/bgm/menu.mp3',
  bgm_explore: 'assets/audio/bgm/explore.mp3',
  bgm_caves: 'assets/audio/bgm/watery_cave.ogg',
};

export class AudioManager {
  constructor() {
    this.settings = this.loadSettings();
    this.scene = null;
    this.currentBgmKey = null;
    this.currentBgm = null;
    this.bgmElements = new Map();
    this.unlocked = false;
    this.lastPlayedAt = new Map();
    this.audioCtx = null;
  }

  loadSettings() {
    try {
      const raw = window.localStorage.getItem(AUDIO_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings() {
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
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx && !this.audioCtx) {
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx?.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
    } catch {
      // ignore
    }
    if (this.scene?.sound?.context?.state === 'suspended') {
      this.scene.sound.context.resume().catch(() => {});
    }
    if (this.currentBgmKey && (!this.currentBgm || !this.currentBgm.isPlaying)) {
      this.playBgm(this.currentBgmKey);
    }
  }

  setBgmVolume(vol) {
    this.settings.bgmVolume = Math.max(0, Math.min(1, Number(vol)));
    this.saveSettings();
    this.applyVolumes();
  }

  setSfxVolume(vol) {
    this.settings.sfxVolume = Math.max(0, Math.min(1, Number(vol)));
    this.saveSettings();
  }

  toggleMute() {
    this.settings.muted = !this.settings.muted;
    this.saveSettings();
    this.applyVolumes();
    return this.settings.muted;
  }

  setMuted(muted) {
    this.settings.muted = Boolean(muted);
    this.saveSettings();
    this.applyVolumes();
  }

  applyVolumes() {
    if (this.currentBgm) {
      this.currentBgm.volume = this.settings.muted ? 0 : this.settings.bgmVolume;
    }
  }

  playBgm(key) {
    this.currentBgmKey = key;
    if (!this.unlocked) return;
    if (this.currentBgm && this.currentBgm.dataset?.bgmKey === key && !this.currentBgm.paused) {
      this.applyVolumes();
      return;
    }
    this.stopBgm();
    const src = BGM_PATHS[key];
    if (!src) return;
    try {
      let el = this.bgmElements.get(key);
      if (!el) {
        el = new Audio(src);
        el.loop = true;
        el.preload = 'auto';
        el.dataset.bgmKey = key;
        this.bgmElements.set(key, el);
      }
      el.currentTime = 0;
      el.volume = this.settings.muted ? 0 : this.settings.bgmVolume;
      el.play().catch(() => {});
      this.currentBgm = el;
    } catch {
      this.currentBgm = null;
    }
  }

  stopBgm() {
    if (this.currentBgm) {
      try {
        this.currentBgm.pause();
      } catch {
        // ignore
      }
      this.currentBgm = null;
    }
  }

  playSfx(name, { throttleMs = 60, rate = 1.0, combo = 0 } = {}) {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    const now = performance.now();
    const prev = this.lastPlayedAt.get(name) || 0;
    if (now - prev < throttleMs) return;
    this.lastPlayedAt.set(name, now);

    // Use rich musical Web Audio synthesis first for playful underwater marimba/bubble feel!
    if (this.unlocked && this.audioCtx && this.audioCtx.state === 'running') {
      if (this.playMusicalUnderwaterSfx(name, combo)) return;
    }

    const key = `sfx_${name}`;
    if (this.unlocked && this.scene?.sound && this.scene.cache.audio.exists(key)) {
      try {
        this.scene.sound.play(key, {
          volume: this.settings.sfxVolume * 0.75,
          rate,
        });
        return;
      } catch {
        // fallback
      }
    }
    this.playSynthFallback(name);
  }

  playMusicalUnderwaterSfx(name, combo = 0) {
    // Pentatonic marimba scale (C5, D5, E5, G5, A5, C6, D6, E6)
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    switch (name) {
      case 'pearl': {
        const freq = scale[combo % scale.length];
        this.playTone(freq, 0.16, 0, 'triangle', 0.24);
        this.playTone(freq * 1.5, 0.12, 0.04, 'sine', 0.12);
        return true;
      }
      case 'bubble': {
        const base = 360 + (combo % 6) * 55;
        this.playTone(base, 0.09, 0, 'sine', 0.22, base * 2.1);
        return true;
      }
      case 'swim': {
        this.playTone(170, 0.08, 0, 'sine', 0.07, 250);
        return true;
      }
      case 'gate': {
        [392.0, 493.88, 587.33, 783.99].forEach((f, i) => {
          this.playTone(f, 0.2, i * 0.06, 'triangle', 0.19);
        });
        return true;
      }
      case 'rescue': {
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
          this.playTone(f, 0.24, i * 0.07, 'triangle', 0.22);
        });
        return true;
      }
      case 'correct': {
        this.playTone(587.33, 0.14, 0, 'triangle', 0.22);
        this.playTone(880.0, 0.22, 0.09, 'triangle', 0.24);
        return true;
      }
      case 'wrong': {
        // Soft friendly boing (never harsh buzz)
        this.playTone(290, 0.14, 0, 'sine', 0.16, 220);
        this.playTone(220, 0.16, 0.09, 'sine', 0.14, 195);
        return true;
      }
      case 'click': {
        this.playTone(640, 0.06, 0, 'triangle', 0.15, 760);
        return true;
      }
      default:
        return false;
    }
  }

  playVictoryJingle() {
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    this.playSfx('complete', { throttleMs: 250 });
    // Cheerful marimba arpeggio (C5-E5-G5-C6)
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.19, i * 0.11, 'triangle', 0.22);
    });
  }

  playSynthFallback(name) {
    switch (name) {
      case 'bubble':
        this.playTone(540, 0.09, 0, 'sine', 0.18, 920);
        break;
      case 'pearl':
        this.playTone(680, 0.12, 0, 'triangle', 0.2, 1020);
        break;
      case 'swim':
        this.playTone(220, 0.08, 0, 'sine', 0.08, 310);
        break;
      case 'correct':
        this.playTone(523, 0.11, 0, 'triangle', 0.2);
        this.playTone(784, 0.16, 0.1, 'triangle', 0.22);
        break;
      case 'wrong':
        this.playTone(280, 0.14, 0, 'sine', 0.16, 220);
        break;
      case 'rescue':
        this.playTone(587, 0.11, 0, 'triangle', 0.2);
        this.playTone(740, 0.11, 0.09, 'triangle', 0.2);
        this.playTone(880, 0.2, 0.18, 'triangle', 0.22);
        break;
      case 'gate':
        this.playTone(330, 0.18, 0, 'triangle', 0.18, 520);
        break;
      default:
        this.playTone(480, 0.07, 0, 'sine', 0.12);
    }
  }

  playTone(freq, duration, delay = 0, type = 'sine', gainPeak = 0.15, slideTo = null) {
    try {
      if (!this.audioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === 'suspended') return;
      const t0 = this.audioCtx.currentTime + delay;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
      }
      const peak = gainPeak * this.settings.sfxVolume;
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(peak, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch {
      // ignore
    }
  }
}

export const audioManager = new AudioManager();
