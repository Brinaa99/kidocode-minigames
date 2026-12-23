const STORAGE_KEY = 'bubble-bay-rescue-progress-v1';

const DEFAULT_PROGRESS = {
  unlockedLevel: 1,
  levels: {}, // { [levelId]: { stars, bestPearls, rescued, completed } }
  totalRescued: 0,
};

export class ProgressManager {
  constructor(storage = null) {
    this.storage = storage || (typeof window !== 'undefined' ? window.localStorage : null);
    this.data = this.load();
  }

  load() {
    try {
      const raw = this.storage?.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_PROGRESS);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_PROGRESS),
        ...parsed,
        levels: parsed.levels || {},
      };
    } catch {
      return structuredClone(DEFAULT_PROGRESS);
    }
  }

  save() {
    try {
      this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota / private mode errors gracefully
    }
  }

  isUnlocked(levelId) {
    return levelId <= this.data.unlockedLevel;
  }

  getLevelRecord(levelId) {
    return this.data.levels[String(levelId)] || {
      stars: 0,
      bestPearls: 0,
      rescued: 0,
      completed: false,
    };
  }

  recordCompletion(levelId, { stars, pearls, rescued, totalLevels = 12 }) {
    const key = String(levelId);
    const prev = this.getLevelRecord(levelId);
    this.data.levels[key] = {
      stars: Math.max(prev.stars, stars),
      bestPearls: Math.max(prev.bestPearls, pearls),
      rescued: Math.max(prev.rescued, rescued),
      completed: true,
    };
    if (levelId >= this.data.unlockedLevel && levelId < totalLevels) {
      this.data.unlockedLevel = levelId + 1;
    }
    this.data.totalRescued = Object.values(this.data.levels).reduce(
      (acc, r) => acc + (r.rescued || 0),
      0
    );
    this.save();
  }

  getTotalStars() {
    return Object.values(this.data.levels).reduce((acc, r) => acc + (r.stars || 0), 0);
  }

  resetAll() {
    this.data = structuredClone(DEFAULT_PROGRESS);
    this.save();
  }
}
