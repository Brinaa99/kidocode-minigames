const STORAGE_KEY = 'skyhop_heroes_save_v1';

const DEFAULTS = {
  unlockedStage: 1,
  suitId: 'green',
  muted: false,
  stages: {
    1: { stars: 0, bestScore: 0 },
    2: { stars: 0, bestScore: 0 },
    3: { stars: 0, bestScore: 0 },
  },
};

export class ProgressStore {
  constructor(storage = typeof window !== 'undefined' ? window.localStorage : null) {
    this.storage = storage;
    this.data = this.load();
  }

  load() {
    if (!this.storage) return structuredClone(DEFAULTS);
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULTS);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULTS),
        ...parsed,
        stages: { ...structuredClone(DEFAULTS.stages), ...(parsed.stages || {}) },
      };
    } catch {
      return structuredClone(DEFAULTS);
    }
  }

  save() {
    if (!this.storage) return;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // ignore storage failure
    }
  }

  getSuitId() {
    return this.data.suitId || 'green';
  }

  setSuitId(suitId) {
    this.data.suitId = suitId;
    this.save();
  }

  isMuted() {
    return Boolean(this.data.muted);
  }

  setMuted(muted) {
    this.data.muted = Boolean(muted);
    this.save();
  }

  isUnlocked(stageId) {
    return stageId <= this.data.unlockedStage;
  }

  getStageRecord(stageId) {
    return this.data.stages[stageId] || { stars: 0, bestScore: 0 };
  }

  recordVictory(stageId, { stars, totalScore }) {
    const prev = this.getStageRecord(stageId);
    this.data.stages[stageId] = {
      stars: Math.max(prev.stars || 0, stars),
      bestScore: Math.max(prev.bestScore || 0, totalScore),
    };
    if (stageId >= this.data.unlockedStage && stageId < 3) {
      this.data.unlockedStage = stageId + 1;
    }
    this.save();
  }
}
