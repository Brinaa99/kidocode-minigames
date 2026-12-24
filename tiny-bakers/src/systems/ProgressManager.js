const KEY = 'tiny-bakers-progress-v1';
const DEFAULT = {
  unlockedLevel: 1,
  levels: {},
  coins: 0,
  upgrades: {
    turboOven: false,
    speedBoots: false,
    cozyTea: false,
    herbPlanters: false,
    goldenAwning: false,
  },
};

export const BAKERY_SHOP_ITEMS = [
  { id: 'speedBoots', name: 'Swift Chef Boots', cost: 30, desc: 'Run 30% faster around the kitchen', kind: 'upgrade' },
  { id: 'turboOven', name: 'Turbo Brick Oven', cost: 35, desc: 'Bakes trays in half the time!', kind: 'upgrade' },
  { id: 'cozyTea', name: 'Cozy Tea Kettle', cost: 40, desc: '+10s customer patience & kettle on counter', kind: 'upgrade' },
  { id: 'herbPlanters', name: 'Herb Planters', cost: 25, desc: 'Decorates the bakery with fresh pixel herbs', kind: 'decor' },
  { id: 'goldenAwning', name: 'Royal Gold Awning', cost: 50, desc: 'Upgrades the bakery window to gold stripes', kind: 'decor' },
];

export class ProgressManager {
  constructor(storage = null) {
    this.storage = storage || (typeof window !== 'undefined' ? window.localStorage : null);
    this.data = this.load();
  }

  load() {
    try {
      const raw = this.storage?.getItem(KEY);
      if (!raw) return structuredClone(DEFAULT);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT),
        ...parsed,
        levels: parsed.levels || {},
        coins: Number(parsed.coins || 0),
        upgrades: { ...structuredClone(DEFAULT.upgrades), ...(parsed.upgrades || {}) },
      };
    } catch {
      return structuredClone(DEFAULT);
    }
  }

  save() {
    try {
      this.storage?.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // ignore
    }
  }

  isUnlocked(id) {
    return id <= this.data.unlockedLevel;
  }

  getRecord(id) {
    return this.data.levels[String(id)] || { stars: 0, completed: false };
  }

  addCoins(amount) {
    this.data.coins = Math.max(0, (this.data.coins || 0) + Number(amount || 0));
    this.save();
    return this.data.coins;
  }

  hasUpgrade(id) {
    return Boolean(this.data.upgrades?.[id]);
  }

  buyUpgrade(id) {
    const item = BAKERY_SHOP_ITEMS.find((x) => x.id === id);
    if (!item || this.hasUpgrade(id) || this.data.coins < item.cost) return false;
    this.data.coins -= item.cost;
    this.data.upgrades[id] = true;
    this.save();
    return true;
  }

  recordCompletion(id, { stars, totalLevels = 8 }) {
    const prev = this.getRecord(id);
    this.data.levels[String(id)] = {
      stars: Math.max(prev.stars, stars),
      completed: true,
    };
    if (id >= this.data.unlockedLevel && id < totalLevels) {
      this.data.unlockedLevel = id + 1;
    }
    this.save();
  }

  getTotalStars() {
    return Object.values(this.data.levels).reduce((acc, r) => acc + (r.stars || 0), 0);
  }

  resetAll() {
    this.data = structuredClone(DEFAULT);
    this.save();
  }
}
