/**
 * Persistence manager for unlocked levels, star ratings, high scores, and user settings.
 * Safe in non-browser Node environments where localStorage may not exist.
 */

const STORAGE_KEY = 'circuit_breakers_save_v1';

const DEFAULT_SAVE = {
  unlockedLevelId: 1,
  levels: {
    1: { stars: 0, bestScore: 0, bestCommands: null, completed: false },
  },
  settings: {
    muted: false,
    sfxVolume: 0.75,
    bgmVolume: 0.4,
    speed: 'normal', // 'normal' | 'fast'
    showCoordinates: true,
  },
};

function cloneDefaults() {
  return JSON.parse(JSON.stringify(DEFAULT_SAVE));
}

export class ProgressStore {
  constructor(storage = typeof window !== 'undefined' ? window.localStorage : null) {
    this.storage = storage;
    this.data = this.load();
  }

  load() {
    if (!this.storage) return cloneDefaults();
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaults();
      const parsed = JSON.parse(raw);
      return {
        ...cloneDefaults(),
        ...parsed,
        levels: {
          ...DEFAULT_SAVE.levels,
          ...(parsed.levels || {}),
        },
        settings: {
          ...DEFAULT_SAVE.settings,
          ...(parsed.settings || {}),
        },
      };
    } catch {
      return cloneDefaults();
    }
  }

  save() {
    if (!this.storage) return;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota / privacy mode failures
    }
  }

  getSettings() {
    return { ...this.data.settings };
  }

  updateSettings(patch) {
    this.data.settings = { ...this.data.settings, ...patch };
    this.save();
    return this.getSettings();
  }

  isLevelUnlocked(levelId) {
    return levelId <= this.data.unlockedLevelId;
  }

  getLevelRecord(levelId) {
    return (
      this.data.levels[levelId] || {
        stars: 0,
        bestScore: 0,
        bestCommands: null,
        completed: false,
      }
    );
  }

  getTotalStars() {
    return Object.values(this.data.levels).reduce((sum, rec) => sum + (rec.stars || 0), 0);
  }

  recordVictory(levelId, { stars, score, commandCount }) {
    const prev = this.getLevelRecord(levelId);
    this.data.levels[levelId] = {
      stars: Math.max(prev.stars || 0, stars),
      bestScore: Math.max(prev.bestScore || 0, score),
      bestCommands:
        prev.bestCommands === null ? commandCount : Math.min(prev.bestCommands, commandCount),
      completed: true,
    };
    this.save();
    return this.data.levels[levelId];
  }

  resetAll() {
    this.data = cloneDefaults();
    this.save();
    return this.data;
  }
}
