import { LEVELS } from '../data/levels.js';
import { REGIONS } from '../config/gameConfig.js';

export class LevelManager {
  getAllLevels() {
    return LEVELS;
  }

  getLevel(id) {
    return LEVELS.find((l) => l.id === Number(id)) || LEVELS[0];
  }

  getRegion(regionId) {
    return REGIONS.find((r) => r.id === regionId) || REGIONS[0];
  }

  getRegionForLevel(levelId) {
    const level = this.getLevel(levelId);
    return this.getRegion(level.regionId);
  }

  getNextLevelId(currentId) {
    const idx = LEVELS.findIndex((l) => l.id === Number(currentId));
    if (idx >= 0 && idx < LEVELS.length - 1) {
      return LEVELS[idx + 1].id;
    }
    return null;
  }

  getTotalLevels() {
    return LEVELS.length;
  }
}

export const levelManager = new LevelManager();
