import * as THREE from 'three';
import { isSpeciesActive, SPECIES_CATALOG } from '../rules/ecosystemState.js';
import { riverCenterX, terrainHeightAt } from '../rules/valleyConfig.js';

const SPAWN_LAYOUT = [
  { speciesId: 'deer', x: -17, z: 10, scaleH: 1.45, alwaysVisible: true, home: { x: -16, z: 12, rad: 9 } },
  { speciesId: 'deer', x: -4.5, z: 4, scaleH: 1.4, alwaysVisible: false, home: { x: -5, z: 5, rad: 8 } },
  { speciesId: 'stag', x: -20, z: 17, scaleH: 1.8, alwaysVisible: false, home: { x: -18, z: 15, rad: 9 } },
  { speciesId: 'fox', x: 16, z: 8, scaleH: 0.72, alwaysVisible: false, home: { x: 18, z: 10, rad: 9 } },
  { speciesId: 'fox', x: -10, z: 18, scaleH: 0.7, alwaysVisible: false, home: { x: -12, z: 16, rad: 8 } },
  { speciesId: 'wolf', x: 22, z: -12, scaleH: 1.05, alwaysVisible: false, home: { x: 20, z: -6, rad: 12 } },
];

export class WildlifeManager {
  constructor(scene, assets) {
    this.scene = scene;
    this.assets = assets;
    this.creatures = [];
    this.spawnAll();
  }

  spawnAll() {
    SPAWN_LAYOUT.forEach((cfg, idx) => {
      const entry = this.assets.cache.get(cfg.speciesId);
      const scale = entry && entry.size.y ? cfg.scaleH / entry.size.y : 1;
      const { wrapper, mixer, actions } = this.assets.spawnSkinned(cfg.speciesId, { scale });
      wrapper.position.set(cfg.x, terrainHeightAt(cfg.x, cfg.z), cfg.z);
      wrapper.visible = cfg.alwaysVisible;
      wrapper.scale.setScalar(cfg.alwaysVisible ? 1 : 0.05);
      this.scene.add(wrapper);

      const meta = SPECIES_CATALOG.find((s) => s.id === cfg.speciesId);
      const startAct = actions.Idle || actions.Idle_2;
      startAct?.play();

      const ringGeo = new THREE.RingGeometry(0.65, 0.88, 24);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
      });
      const observedRing = new THREE.Mesh(ringGeo, ringMat);
      observedRing.position.y = 0.08;
      wrapper.add(observedRing);

      this.creatures.push({
        uid: `${cfg.speciesId}_${idx}`,
        speciesId: cfg.speciesId,
        meta,
        cfg,
        wrapper,
        mixer,
        actions,
        currentAction: startAct || null,
        target: new THREE.Vector3(cfg.x, 0, cfg.z),
        pauseUntil: performance.now() + 1000 + idx * 500,
        activeInEco: cfg.alwaysVisible,
        observedRing,
      });
    });
  }

  switchAnim(creature, clipName, fade = 0.25) {
    const next = creature.actions[clipName] || creature.actions.Idle || creature.actions.Walk;
    if (!next || next === creature.currentAction) return;
    next.reset().play();
    if (creature.currentAction) {
      creature.currentAction.crossFadeTo(next, fade, false);
    }
    creature.currentAction = next;
  }

  pickNextWaypoint(creature) {
    const h = creature.cfg.home;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const ang = Math.random() * Math.PI * 2;
      const r = 2 + Math.random() * h.rad;
      const nx = h.x + Math.cos(ang) * r;
      const nz = h.z + Math.sin(ang) * r;
      if (Math.abs(nx - riverCenterX(nz)) > 3.1) {
        creature.target.set(nx, terrainHeightAt(nx, nz), nz);
        return;
      }
    }
    creature.target.set(h.x, terrainHeightAt(h.x, h.z), h.z);
  }

  getNearestObservable(playerPos, maxDist = 7.5) {
    let best = null;
    let bestD = Infinity;
    for (const c of this.creatures) {
      if (!c.wrapper.visible) continue;

      if (c.observedRing) {
        const alreadyObserved = ecoState.speciesObserved.includes(c.speciesId);
        c.observedRing.visible = !alreadyObserved;
        if (!alreadyObserved) {
          const p = 0.92 + Math.sin(nowMs * 0.005) * 0.1;
          c.observedRing.scale.set(p, p, 1);
        }
      }
      const d = Math.hypot(c.wrapper.position.x - playerPos.x, c.wrapper.position.z - playerPos.z);
      if (d < maxDist && d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  }

  update(dt, nowMs, ecoState, playerPos, paused = false) {
    if (paused) return;

    for (const c of this.creatures) {
      const unlocked = c.cfg.alwaysVisible || isSpeciesActive(ecoState, c.meta);
      c.activeInEco = unlocked;

      if (unlocked && !c.wrapper.visible) {
        c.wrapper.visible = true;
        c.wrapper.scale.setScalar(0.05);
      } else if (!unlocked && c.wrapper.visible && !c.cfg.alwaysVisible) {
        c.wrapper.visible = false;
        continue;
      }

      if (!c.wrapper.visible) continue;

      if (c.observedRing) {
        const alreadyObserved = ecoState.speciesObserved.includes(c.speciesId);
        c.observedRing.visible = !alreadyObserved;
        if (!alreadyObserved) {
          const p = 0.92 + Math.sin(nowMs * 0.005) * 0.1;
          c.observedRing.scale.set(p, p, 1);
        }
      }

      if (c.wrapper.scale.x < 1) {
        c.wrapper.scale.setScalar(Math.min(1, c.wrapper.scale.x + dt * 1.8));
      }

      c.mixer.update(dt);

      const pos = c.wrapper.position;
      const distPlayer = Math.hypot(pos.x - playerPos.x, pos.z - playerPos.z);
      const distTarget = Math.hypot(c.target.x - pos.x, c.target.z - pos.z);

      // Gentle natural flee only when player runs directly up inside 2.6m (never when observing from 4-7m)
      if (distPlayer < 2.6 && c.speciesId !== 'fox') {
        const awayX = pos.x - playerPos.x;
        const awayZ = pos.z - playerPos.z;
        const len = Math.max(0.01, Math.hypot(awayX, awayZ));
        c.target.set(pos.x + (awayX / len) * 6, 0, pos.z + (awayZ / len) * 6);
        c.pauseUntil = 0;
      }

      if (nowMs < c.pauseUntil || distTarget < 0.45) {
        if (distTarget < 0.45 && nowMs >= c.pauseUntil) {
          c.pauseUntil = nowMs + 2200 + Math.random() * 2400;
          this.switchAnim(c, Math.random() > 0.45 ? 'Eating' : 'Idle', 0.3);
          this.pickNextWaypoint(c);
        }
      } else {
        const speed = distPlayer < 4.0 && c.speciesId !== 'wolf' ? 3.8 : 1.75;
        this.switchAnim(c, speed > 3 ? 'Gallop' : 'Walk', 0.22);

        const dx = c.target.x - pos.x;
        const dz = c.target.z - pos.z;
        const d = Math.max(0.001, Math.hypot(dx, dz));
        pos.x += (dx / d) * speed * dt;
        pos.z += (dz / d) * speed * dt;
        pos.y = terrainHeightAt(pos.x, pos.z);

        const targetAngle = Math.atan2(dx, dz);
        let diff = targetAngle - c.wrapper.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        c.wrapper.rotation.y += diff * Math.min(1, dt * 7);
      }
    }
  }
}
