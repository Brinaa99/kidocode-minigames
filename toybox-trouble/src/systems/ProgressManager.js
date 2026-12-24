const KEY = 'toybox-trouble-progress-v1';
const DEF = {
  unlockedLevel: 1,
  levels: {},
  bolts: 0,
  upgrades: {
    fastGantry: false,
    slowBelt: false,
    steamBonus: false,
  },
};

export const FACTORY_UPGRADES = [
  { id: 'fastGantry', name: 'High-Torque Gantry', cost: 35, desc: '+35% faster mechanical crane movement' },
  { id: 'slowBelt', name: 'Belt Regulator', cost: 35, desc: '+8 seconds extra conveyor timer per part' },
  { id: 'steamBonus', name: 'Brass Steam Whistle', cost: 30, desc: '+5 bonus Bolts on every precision streak!' },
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
        bolts: Number(parsed.bolts || 0),
        upgrades: { ...structuredClone(DEF.upgrades), ...(parsed.upgrades || {}) },
      };
    } catch { return structuredClone(DEF); }
  }
  save() { try { this.storage?.setItem(KEY, JSON.stringify(this.data)); } catch {} }
  isUnlocked(id) { return id <= this.data.unlockedLevel; }
  getRecord(id) { return this.data.levels[String(id)] || { stars: 0, completed: false }; }
  addBolts(n) { this.data.bolts = Math.max(0, (this.data.bolts || 0) + Number(n || 0)); this.save(); return this.data.bolts; }
  hasUpgrade(id) { return Boolean(this.data.upgrades?.[id]); }
  buyUpgrade(id) {
    const item = FACTORY_UPGRADES.find((x) => x.id === id);
    if (!item || this.hasUpgrade(id) || this.data.bolts < item.cost) return false;
    this.data.bolts -= item.cost;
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
