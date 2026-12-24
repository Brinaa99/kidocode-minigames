const KEY = 'carnival-quest-progress-v1';
const DEF = {
  unlockedLevel: 1,
  levels: {},
  cash: 0,
  upgrades: {
    goldenLights: false,
    balloonArch: false,
    expressTill: false,
    grandFireworks: false,
  },
};

export const FAIRGROUND_UPGRADES = [
  { id: 'goldenLights', name: 'Golden Fairy Canopy', cost: 25, desc: 'Hang warm glowing lantern festoons across the entire twilight sky' },
  { id: 'balloonArch', name: 'VIP Balloon Arches', cost: 30, desc: 'Decorate the promenade with festive balloon bouquets & extra guests' },
  { id: 'expressTill', name: 'Express Brass Till', cost: 35, desc: '+8 seconds extra guest patience at every carnival booth' },
  { id: 'grandFireworks', name: 'Grand Fireworks Finale', cost: 40, desc: 'Triple firework bursts & +RM 5 bonus tip per happy guest!' },
];

export class ProgressManager {
  constructor(storage = null) {
    this.storage = storage || (typeof window !== 'undefined' ? window.localStorage : null);
    this.data = this.load();
  }
  load() {
    try {
      const r = this.storage?.getItem(KEY);
      if (!r) return structuredClone(DEF);
      const parsed = JSON.parse(r);
      return {
        ...structuredClone(DEF),
        ...parsed,
        levels: parsed.levels || {},
        cash: Number(parsed.cash || 0),
        upgrades: { ...structuredClone(DEF.upgrades), ...(parsed.upgrades || {}) },
      };
    } catch { return structuredClone(DEF); }
  }
  save() { try { this.storage?.setItem(KEY, JSON.stringify(this.data)); } catch {} }
  isUnlocked(id) { return id <= this.data.unlockedLevel; }
  getRecord(id) { return this.data.levels[String(id)] || { stars: 0, completed: false }; }
  addCash(rm) { this.data.cash = Math.max(0, (this.data.cash || 0) + Number(rm || 0)); this.save(); return this.data.cash; }
  hasUpgrade(id) { return Boolean(this.data.upgrades?.[id]); }
  buyUpgrade(id) {
    const item = FAIRGROUND_UPGRADES.find((x) => x.id === id);
    if (!item || this.hasUpgrade(id) || this.data.cash < item.cost) return false;
    this.data.cash -= item.cost;
    this.data.upgrades[id] = true;
    this.save();
    return true;
  }
  recordCompletion(id, { stars, totalLevels = 8 }) {
    const p = this.getRecord(id);
    this.data.levels[String(id)] = { stars: Math.max(p.stars, stars), completed: true };
    if (id >= this.data.unlockedLevel && id < totalLevels) this.data.unlockedLevel = id + 1;
    this.save();
  }
  getTotalStars() { return Object.values(this.data.levels).reduce((a, r) => a + (r.stars || 0), 0); }
  resetAll() { this.data = structuredClone(DEF); this.save(); }
}
