export class PlayerInteraction {
  constructor(roomBuilder) {
    this.rooms = roomBuilder;
  }

  findNearest(playerPos) {
    let best = null;
    let bestDist = Infinity;

    for (const item of this.rooms.interactables) {
      if (item.kind === 'relic') {
        if (!item.visible || item.collected) continue;
      } else if (!item.active) {
        continue;
      }

      const pos = item.dynamicPos ? item.dynamicPos() : { x: item.x, y: item.y ?? 0, z: item.z };
      const dy = Math.abs(pos.y - playerPos.y);
      if (dy > 2.2) continue;

      const d = Math.hypot(pos.x - playerPos.x, pos.z - playerPos.z);
      if (d <= item.radius && d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    return best;
  }

  findAutoCollectRelic(playerPos) {
    for (const r of this.rooms.relics) {
      if (!r.visible || r.collected) continue;
      if (Math.abs(r.y - playerPos.y) > 1.8) continue;
      if (Math.hypot(r.x - playerPos.x, r.z - playerPos.z) < 1.35) {
        return r;
      }
    }
    return null;
  }
}
