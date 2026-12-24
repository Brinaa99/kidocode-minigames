const KEY = 'monster-mail-progress-v1';
const DEF = {
  unlockedLevel: 1,
  levels: {},
  coins: 0,
  paint: 'red',
  ownedPaints: ['red'],
  upgrades: {
    turboEngine: false,
    megaTank: false,
  },
};

export const VAN_GARAGE_ITEMS = [
  { id: 'turboEngine', kind: 'upgrade', name: 'Turbo Van Engine', cost: 35, desc: '+30% top driving speed & faster acceleration' },
  { id: 'megaTank', kind: 'upgrade', name: 'Mega Fuel Tank', cost: 35, desc: '+12 seconds extra fuel on every route' },
  { id: 'blue', kind: 'paint', name: 'Cobalt Express Paint', cost: 25, desc: 'Sleek electric blue delivery van' },
  { id: 'green', kind: 'paint', name: 'Mint Eco-Van Paint', cost: 30, desc: 'Fresh emerald green delivery van' },
  { id: 'gold', kind: 'paint', name: 'Royal Gold Van Paint', cost: 45, desc: 'Shimmering champion gold courier van' },
];

export const PAINT_TINTS = {
  red: 0xffffff,
  blue: 0x60a5fa,
  green: 0x4ade80,
  gold: 0xfacc15,
};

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
        coins: Number(parsed.coins || 0),
        paint: parsed.paint || 'red',
        ownedPaints: Array.isArray(parsed.ownedPaints) ? parsed.ownedPaints : ['red'],
        upgrades: { ...structuredClone(DEF.upgrades), ...(parsed.upgrades || {}) },
      };
    } catch {
      return structuredClone(DEF);
    }
  }

  save() { try { this.storage?.setItem(KEY, JSON.stringify(this.data)); } catch {} }
  isUnlocked(id) { return id <= this.data.unlockedLevel; }
  getRecord(id) { return this.data.levels[String(id)] || { stars: 0, completed: false }; }

  addCoins(n) {
    this.data.coins = Math.max(0, (this.data.coins || 0) + Number(n || 0));
    this.save();
    return this.data.coins;
  }

  hasUpgrade(id) { return Boolean(this.data.upgrades?.[id]); }
  ownsPaint(id) { return (this.data.ownedPaints || ['red']).includes(id); }

  buyOrEquip(id) {
    if (id === 'red' || this.ownsPaint(id)) {
      this.data.paint = id;
      this.save();
      return true;
    }
    const item = VAN_GARAGE_ITEMS.find((x) => x.id === id);
    if (!item || this.data.coins < item.cost) return false;
    if (item.kind === 'upgrade') {
      if (this.hasUpgrade(id)) return false;
      this.data.coins -= item.cost;
      this.data.upgrades[id] = true;
    } else {
      this.data.coins -= item.cost;
      this.data.ownedPaints.push(id);
      this.data.paint = id;
    }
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
