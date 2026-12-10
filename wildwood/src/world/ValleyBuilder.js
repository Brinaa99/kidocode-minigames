import * as THREE from 'three';
import {
  HABITAT_SHELTER_SPOTS,
  INVASIVE_SPOTS,
  OBSERVATION_STATION,
  PLANT_PLOTS,
  RESOURCE_NODES,
  RIVER_DEBRIS_SPOTS,
  RIVER_FILTER_SPOT,
  VALLEY_BOUNDS,
  riverCenterX,
  terrainHeightAt,
} from '../rules/valleyConfig.js';
import { NATIVE_PLANTS } from '../rules/ecosystemState.js';

export class ValleyBuilder {
  constructor(scene, assets) {
    this.scene = scene;
    this.assets = assets;
    this.terrainMesh = null;
    this.waterMesh = null;
    this.waterGeo = null;
    this.baseWaterPositions = null;
    this.campLight = null;
    this.interactables = [];
    this.plantedVisuals = new Map();
    this.collectSpinners = [];
    this.fireParticles = [];
    this.ambientButterflies = [];
    this.lastEcoSignature = '';
  }

  targetScale(key, desiredHeight) {
    const entry = this.assets.cache.get(key);
    if (!entry || !entry.size.y) return 1;
    return desiredHeight / entry.size.y;
  }

  targetMaxScale(key, maxSize) {
    const entry = this.assets.cache.get(key);
    if (!entry) return 1;
    const m = Math.max(entry.size.x || 0, entry.size.y || 0, entry.size.z || 0);
    return m > 0 ? maxSize / m : 1;
  }

  createBeacon(color, height = 7.5) {
    const geo = new THREE.CylinderGeometry(0.14, 0.42, height, 12, 1, true);
    geo.translate(0, height / 2, 0);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return new THREE.Mesh(geo, mat);
  }

  build() {
    this.buildTerrain();
    this.buildRiverWater();
    this.buildObservationStation();
    this.buildBridgeAndCreekProps();
    this.buildForestPerimeter();
    this.buildInteractiveNodes();
    this.buildButterflies();
  }

  buildTerrain() {
    const size = 114;
    const segs = 120;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, terrainHeightAt(x, z));
    }
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.0,
    });

    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.scene.add(this.terrainMesh);
    this.updateTerrainColors({ soilHealth: 36, vegetationCover: 32, habitatQuality: 30 });
  }

  updateTerrainColors(state) {
    const sig = `${Math.round(state.soilHealth / 5)}-${Math.round(state.vegetationCover / 5)}-${Math.round(state.habitatQuality / 5)}`;
    if (sig === this.lastEcoSignature) return;
    this.lastEcoSignature = sig;

    const geo = this.terrainMesh.geometry;
    const pos = geo.attributes.position;
    const col = geo.attributes.color;

    const soilRatio = THREE.MathUtils.clamp(state.soilHealth / 100, 0, 1);
    const vegRatio = THREE.MathUtils.clamp(state.vegetationCover / 100, 0, 1);

    const healthyGrass = new THREE.Color(0x4c8f43);
    const lushMeadow = new THREE.Color(0x63a64a);
    const sandyBank = new THREE.Color(0x8e7c5b);
    const damagedHollow = new THREE.Color(0x6e6659);
    const restoredHollow = new THREE.Color(0x498448);
    const hillPine = new THREE.Color(0x3a6d3c);
    const temp = new THREE.Color();

    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = pos.getY(i);

      const dRiver = Math.abs(x - riverCenterX(z));
      const dHollow = Math.hypot(x - 18, z - 11);
      const dMeadow = Math.hypot(x + 16, z - 12);

      temp.copy(healthyGrass);

      if (dMeadow < 15) {
        const w = 1 - dMeadow / 15;
        temp.lerp(lushMeadow, w * (0.35 + vegRatio * 0.55));
      }

      if (dHollow < 13) {
        const w = 1 - dHollow / 13;
        const hollowColor = damagedHollow.clone().lerp(restoredHollow, Math.max(soilRatio, state.habitatQuality / 100));
        temp.lerp(hollowColor, w * 0.85);
      }

      if (y > 1.3) {
        temp.lerp(hillPine, Math.min(0.75, (y - 1.3) / 3));
      }

      if (dRiver < 5.6) {
        const w = 1 - dRiver / 5.6;
        temp.lerp(sandyBank, Math.pow(w, 1.3) * 0.9);
      }

      col.setXYZ(i, temp.r, temp.g, temp.b);
    }
    col.needsUpdate = true;
  }

  buildRiverWater() {
    // Ribbon following meandering Silver Creek
    const lengthSegs = 72;
    const widthSegs = 8;
    const geo = new THREE.PlaneGeometry(8.5, 108, widthSegs, lengthSegs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const localX = pos.getX(i);
      const z = pos.getZ(i);
      pos.setX(i, localX + riverCenterX(z));
      pos.setY(i, -0.45);
    }
    geo.computeVertexNormals();
    this.waterGeo = geo;
    this.baseWaterPositions = new Float32Array(pos.array);

    const mat = new THREE.MeshPhysicalMaterial({
      color: 0x5c754d,
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.86,
    });

    this.waterMesh = new THREE.Mesh(geo, mat);
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);
  }

  placeProp(key, x, z, desiredHeight, rotY = 0, tint = null, yOffset = 0) {
    const scale = this.targetScale(key, desiredHeight);
    const mesh = this.assets.spawnStatic(key, { scale, tint });
    mesh.position.set(x, terrainHeightAt(x, z) + yOffset, z);
    mesh.rotation.y = rotY;
    this.scene.add(mesh);
    return mesh;
  }

  buildObservationStation() {
    const sx = OBSERVATION_STATION.x;
    const sz = OBSERVATION_STATION.z;

    this.placeProp('tent', sx - 2.2, sz - 2.2, 3.1, 0.55);
    const camp = this.placeProp('campfire', sx + 2.1, sz - 0.5, 0.42, 0.2);

    this.campLight = new THREE.PointLight(0xffa452, 2.8, 13);
    this.campLight.position.set(camp.position.x, camp.position.y + 0.9, camp.position.z);
    this.scene.add(this.campLight);

    // Trail wooden signpost and fence border
    this.placeProp('sign', sx + 3.4, sz + 2.3, 1.35, -0.4);
    this.placeProp('fence', sx - 4.4, sz + 1.8, 1.05, 0.2);
    this.placeProp('fence', sx - 1.5, sz + 3.1, 1.05, -0.15);

    const ring = this.createPromptRing(0x38bdf8, 1.8);
    ring.position.set(sx, terrainHeightAt(sx, sz) + 0.08, sz);
    this.scene.add(ring);

    this.interactables.push({
      id: OBSERVATION_STATION.id,
      kind: 'station',
      x: sx,
      z: sz,
      radius: 3.3,
      ring,
      active: true,
      actionLabel: 'Inspect Observation Station',
    });
  }

  buildBridgeAndCreekProps() {
    const bx = riverCenterX(0);
    const bridgeScale = this.targetScale('bridge', 1.45) * 1.4;
    const bridge = this.assets.spawnStatic('bridge', { scale: bridgeScale });
    bridge.position.set(bx, -0.35, 0);
    bridge.rotation.y = Math.PI / 2;
    bridge.scale.x = 1.65;
    bridge.scale.z = 1.25;
    this.scene.add(bridge);

    // Docked ranger canoe & reeds along creek banks
    const canoeX = riverCenterX(-9) - 2.9;
    const canoe = this.placeProp('canoe', canoeX, -9, 0.85, 0.45, null, 0.05);
    canoe.position.y = Math.max(canoe.position.y, -0.32);

    const lilyCoords = [
      [-6, 1.1],
      [-15, 0.9],
      [4.5, -1.2],
      [16.5, 1.0],
      [-21, -0.8],
    ];
    for (const [z, offset] of lilyCoords) {
      const lx = riverCenterX(z) + offset;
      const lily = this.assets.spawnStatic(offset > 0 ? 'lily_large' : 'lily_small', { scale: 1.5 });
      lily.position.set(lx, -0.38, z);
      lily.rotation.y = z;
      this.scene.add(lily);
    }
  }

  buildForestPerimeter() {
    // Frame the valley organically with diverse Kenney pine, oak, detailed, and autumn trees
    const treeKeys = ['tree_pine', 'tree_pine_b', 'tree_oak', 'tree_detailed', 'tree_fall'];
    for (let i = 0; i < 62; i += 1) {
      const angle = (i / 62) * Math.PI * 2 + (i % 3) * 0.04;
      const radius = 31 + (i % 5) * 4.2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (Math.abs(x - riverCenterX(z)) < 5.5) continue;

      const key = treeKeys[i % treeKeys.length];
      const h = 4.6 + (i % 4) * 0.95;
      this.placeProp(key, x, z, h, angle * 1.7);

      if (i % 2 === 0) {
        const bx = x + Math.cos(angle + 0.3) * 2.2;
        const bz = z + Math.sin(angle + 0.3) * 2.2;
        if (Math.abs(bx - riverCenterX(bz)) > 4.8) {
          this.placeProp(i % 4 === 0 ? 'bush_detailed' : 'rock_large_a', bx, bz, 1.45 + (i % 3) * 0.35, i);
        }
      }
    }

    // Scattered natural valley details (rocks, ferns, existing starter trees away from interactive plots)
    const accentCoords = [
      ['tree_pine', -26, -4, 5.4],
      ['tree_oak', -24, -22, 5.2],
      ['tree_detailed', 12, -21, 5.6],
      ['tree_pine_b', 25, -18, 5.2],
      ['tree_fall', 27, 2, 4.9],
      ['rock_tall', 7.5, -14, 2.2],
      ['rock_large_b', -7.5, 4.5, 1.8],
      ['rock_small_a', 6.2, 8.2, 0.95],
      ['rock_small_b', -6.8, 17.5, 1.0],
      ['bush_detailed', -22, -10, 1.45],
      ['bush', 9.5, -18, 1.3],
      ['mushroom', 14.5, -14, 0.75],
      ['grass_large', -10, 5, 0.9],
      ['grass_large', 11, 2, 0.9],
    ];
    for (const [k, x, z, h] of accentCoords) {
      this.placeProp(k, x, z, h, (x + z) * 0.4);
    }
  }

  createPromptRing(color, radius = 1.25) {
    const geo = new THREE.RingGeometry(radius * 0.76, radius, 28);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    });
    return new THREE.Mesh(geo, mat);
  }

  buildInteractiveNodes() {
    // 1. River Debris (Objective 1)
    RIVER_DEBRIS_SPOTS.forEach((spot, idx) => {
      const group = new THREE.Group();
      const x = riverCenterX(spot.z) + (idx === 1 ? -0.9 : 0.8);
      group.position.set(x, -0.42, spot.z);

      const log = this.assets.spawnStatic('stump_old', { scale: this.targetScale('stump_old', 1.25), tint: 0x5c4938 });
      const rock = this.assets.spawnStatic('rock_large_a', { scale: this.targetScale('rock_large_a', 1.1), tint: 0x585c48 });
      rock.position.set(0.6, 0, 0.4);
      group.add(log, rock);

      const ring = this.createPromptRing(0xf59e0b, 1.5);
      ring.position.y = 0.14;
      const beacon = this.createBeacon(0x38bdf8, 8.5);
      group.add(ring, beacon);
      this.scene.add(group);

      this.interactables.push({
        id: spot.id,
        kind: 'debris',
        missionId: 'water',
        x,
        z: spot.z,
        radius: 3.1,
        mesh: group,
        ring,
        beacon,
        active: true,
        actionLabel: 'Clear Silt',
      });
    });

    // River Filter Spot
    {
      const fx = riverCenterX(RIVER_FILTER_SPOT.z) - 3.6;
      const fz = RIVER_FILTER_SPOT.z;
      const group = new THREE.Group();
      group.position.set(fx, terrainHeightAt(fx, fz), fz);

      const marker = this.assets.spawnStatic('rock_flat', { scale: this.targetMaxScale('rock_flat', 1.1) });
      const ring = this.createPromptRing(0x38bdf8, 1.45);
      ring.position.y = 0.12;
      const beacon = this.createBeacon(0x38bdf8, 8.5);
      group.add(marker, ring, beacon);
      this.scene.add(group);

      this.interactables.push({
        id: RIVER_FILTER_SPOT.id,
        kind: 'filter',
        missionId: 'water',
        x: fx,
        z: fz,
        radius: 2.9,
        mesh: group,
        ring,
        beacon,
        active: true,
        actionLabel: 'Install Filter',
      });
    }

    // 2. Invasive Thorn-Bramble Clumps
    for (const inv of INVASIVE_SPOTS) {
      const group = new THREE.Group();
      group.position.set(inv.x, terrainHeightAt(inv.x, inv.z), inv.z);
      const bramble = this.assets.spawnStatic('bush_large', { scale: this.targetScale('bush_large', 1.55), tint: 0x8b2fc9 });
      const thorn = this.assets.spawnStatic('grass_large', { scale: this.targetScale('grass_large', 1.25), tint: 0x6b21a8 });
      thorn.position.set(0.45, 0, -0.35);
      const ring = this.createPromptRing(0xd946ef, 1.35);
      ring.position.y = 0.08;
      const beacon = this.createBeacon(0xd946ef, 7.5);
      group.add(bramble, thorn, ring, beacon);
      this.scene.add(group);

      this.interactables.push({
        id: inv.id,
        kind: 'invasive',
        missionId: 'habitat',
        x: inv.x,
        z: inv.z,
        radius: 2.6,
        mesh: group,
        ring,
        beacon,
        active: true,
        actionLabel: 'Pull Weed',
      });
    }

    // 3. Damaged Habitat Shelters in Mossy Hollow (Objective 3)
    for (const sh of HABITAT_SHELTER_SPOTS) {
      const group = new THREE.Group();
      group.position.set(sh.x, terrainHeightAt(sh.x, sh.z), sh.z);
      const stump = this.assets.spawnStatic('stump_old', { scale: this.targetScale('stump_old', 1.15), tint: 0x665e57 });
      const ring = this.createPromptRing(0xf97316, 1.65);
      ring.position.y = 0.08;
      const beacon = this.createBeacon(0xf97316, 8.5);
      group.add(stump, ring, beacon);
      this.scene.add(group);

      this.interactables.push({
        id: sh.id,
        kind: 'shelter',
        missionId: 'habitat',
        x: sh.x,
        z: sh.z,
        radius: 2.9,
        mesh: group,
        ring,
        beacon,
        active: true,
        actionLabel: 'Rebuild Den',
      });
    }

    // 4. Soil Planting Plots (Objective 2)
    for (const plot of PLANT_PLOTS) {
      const group = new THREE.Group();
      group.position.set(plot.x, terrainHeightAt(plot.x, plot.z), plot.z);

      const soilGeo = new THREE.CylinderGeometry(1.15, 1.28, 0.1, 20);
      const soilMat = new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.95 });
      const soil = new THREE.Mesh(soilGeo, soilMat);
      soil.receiveShadow = true;

      const ring = this.createPromptRing(0x4ade80, 1.45);
      ring.position.y = 0.09;
      const beacon = this.createBeacon(0x4ade80, 7.0);
      group.add(soil, ring, beacon);
      this.scene.add(group);

      this.interactables.push({
        id: plot.id,
        kind: 'plot',
        missionId: 'vegetation',
        zone: plot.zone,
        x: plot.x,
        z: plot.z,
        radius: 2.5,
        mesh: group,
        ring,
        beacon,
        active: true,
        actionLabel: 'Plant',
      });
    }

    // 5. Collectible Resources
    const modelForType = {
      treeSeeds: 'tree_small',
      flowerBulbs: 'flower_red',
      bioFilters: 'crate',
      compost: 'mushroom',
    };
    for (const res of RESOURCE_NODES) {
      const group = new THREE.Group();
      const baseY = terrainHeightAt(res.x, res.z);
      group.position.set(res.x, baseY, res.z);

      const key = modelForType[res.type] || 'crate';
      const itemMesh = this.assets.spawnStatic(key, { scale: this.targetMaxScale(key, 0.72) });
      itemMesh.position.y = 0.35;

      const ring = this.createPromptRing(0xfacc15, 1.05);
      ring.position.y = 0.08;
      group.add(itemMesh, ring);
      this.scene.add(group);

      this.collectSpinners.push({ mesh: itemMesh, phase: res.x * 0.5 });

      this.interactables.push({
        id: res.id,
        kind: 'resource',
        resourceType: res.type,
        label: res.label,
        x: res.x,
        z: res.z,
        radius: 2.3,
        mesh: group,
        ring,
        active: true,
        actionLabel: 'Collect',
      });
    }
  }

  buildButterflies() {
    const geo = new THREE.PlaneGeometry(0.18, 0.14);
    for (let i = 0; i < 16; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfef08a : 0x7dd3fc,
        side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(geo, mat);
      const angle = i * 0.9;
      m.position.set(-14 + Math.cos(angle) * 14, 1.8 + (i % 3) * 0.5, 10 + Math.sin(angle) * 14);
      m.visible = false;
      this.scene.add(m);
      this.ambientButterflies.push({ mesh: m, center: m.position.clone(), phase: i });
    }
  }

  applyPlantVisual(plotId, plantId) {
    this.removePlantVisual(plotId);
    const plot = this.interactables.find((i) => i.id === plotId);
    if (!plot) return;
    const plant = NATIVE_PLANTS.find((p) => p.id === plantId);
    if (!plant) return;

    const holder = new THREE.Group();
    if (plant.id === 'pine') {
      holder.add(this.assets.spawnStatic('tree_pine', { scale: this.targetScale('tree_pine', 4.6) }));
    } else if (plant.id === 'oak') {
      holder.add(this.assets.spawnStatic('tree_oak', { scale: this.targetScale('tree_oak', 4.4) }));
      const bush = this.assets.spawnStatic('bush', { scale: this.targetScale('bush', 0.9) });
      bush.position.set(0.9, 0, 0.6);
      holder.add(bush);
    } else if (plant.id === 'wildflower') {
      const f1 = this.assets.spawnStatic('flower_yellow', { scale: this.targetScale('flower_yellow', 0.75) });
      const f2 = this.assets.spawnStatic('flower_purple', { scale: this.targetScale('flower_purple', 0.8) });
      const f3 = this.assets.spawnStatic('grass', { scale: this.targetScale('grass', 0.65) });
      f2.position.set(0.55, 0, 0.4);
      f3.position.set(-0.5, 0, -0.3);
      holder.add(f1, f2, f3);
    } else {
      const inv = this.assets.spawnStatic('bush_large', { scale: this.targetScale('bush_large', 1.65), tint: 0x8b2fc9 });
      holder.add(inv);
    }

    holder.scale.setScalar(0.05);
    holder.userData.growTarget = 1;
    plot.mesh.add(holder);
    if (plot.beacon) plot.beacon.visible = false;
    this.plantedVisuals.set(plotId, holder);
  }

  removePlantVisual(plotId) {
    const old = this.plantedVisuals.get(plotId);
    if (old && old.parent) {
      old.parent.remove(old);
    }
    const plot = this.interactables.find((i) => i.id === plotId);
    if (plot?.beacon) plot.beacon.visible = true;
    this.plantedVisuals.delete(plotId);
  }

  activateFilterVisual(spot) {
    const reeds = this.assets.spawnStatic('lily_large', { scale: 2.0 });
    const pot = this.assets.spawnStatic('crate', { scale: this.targetMaxScale('crate', 0.72), tint: 0x38bdf8 });
    reeds.position.set(1.4, -0.45, 0);
    spot.mesh.add(pot, reeds);
    spot.ring.visible = false;
    if (spot.beacon) spot.beacon.visible = false;
    spot.active = false;
  }

  activateShelterVisual(spot) {
    spot.mesh.clear();
    const stack = this.assets.spawnStatic('log_stack', { scale: this.targetScale('log_stack', 1.25) });
    const bush = this.assets.spawnStatic('bush_detailed', { scale: this.targetScale('bush_detailed', 1.2) });
    bush.position.set(1.15, 0, 0.45);
    const fl = this.assets.spawnStatic('flower_yellow', { scale: this.targetScale('flower_yellow', 0.75) });
    fl.position.set(-0.95, 0, 0.7);
    const mush = this.assets.spawnStatic('mushroom', { scale: this.targetScale('mushroom', 0.7) });
    mush.position.set(-0.7, 0, -0.8);
    spot.mesh.add(stack, bush, fl, mush);
    spot.active = false;
  }

  updateBeacons(activeMissionId, ecoState) {
    for (const node of this.interactables) {
      if (!node.beacon) continue;
      if (!activeMissionId || !node.active || node.missionId !== activeMissionId) {
        node.beacon.visible = false;
      } else if (node.kind === 'plot' && ecoState.plantedPlots.some((p) => p.id === node.id)) {
        node.beacon.visible = false;
      } else {
        node.beacon.visible = true;
      }
    }
  }

  update(time, dt, ecoState) {
    this.updateTerrainColors(ecoState);

    // Animate creek waves & transition water color from silty murky green to clear sky-teal
    if (this.waterGeo && this.baseWaterPositions) {
      const pos = this.waterGeo.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        const bx = this.baseWaterPositions[i * 3];
        const bz = this.baseWaterPositions[i * 3 + 2];
        const wave = Math.sin(bz * 0.45 - time * 2.2 + bx * 0.4) * 0.045;
        pos.setY(i, -0.44 + wave);
      }
      pos.needsUpdate = true;
      this.waterGeo.computeVertexNormals();

      const wq = THREE.MathUtils.clamp((ecoState.waterQuality - 25) / 70, 0, 1);
      const murky = new THREE.Color(0x5c7042);
      const clear = new THREE.Color(0x2fa8cc);
      this.waterMesh.material.color.copy(murky).lerp(clear, wq);
    }

    // Campfire warm flicker
    if (this.campLight) {
      this.campLight.intensity = 2.5 + Math.sin(time * 9) * 0.45 + Math.cos(time * 15) * 0.25;
    }

    // Spin collectible resources & pulse interactive target rings
    for (const sp of this.collectSpinners) {
      if (sp.mesh.visible) {
        sp.mesh.rotation.y += dt * 1.4;
        sp.mesh.position.y = 0.35 + Math.sin(time * 2.4 + sp.phase) * 0.14;
      }
    }

    for (const node of this.interactables) {
      if (node.active && node.ring) {
        const pulse = 0.92 + Math.sin(time * 3.2 + node.x) * 0.09;
        node.ring.scale.set(pulse, pulse, 1);
      }
    }

    // Pop-in newly planted 3D trees & flowers
    for (const visual of this.plantedVisuals.values()) {
      const s = visual.scale.x;
      if (s < 1) {
        const nextS = Math.min(1, s + dt * 3.8);
        visual.scale.setScalar(nextS);
      }
    }

    // Show fluttering butterflies once biodiversity grows
    const showCount = Math.floor(THREE.MathUtils.clamp((ecoState.biodiversity - 32) / 4, 0, this.ambientButterflies.length));
    this.ambientButterflies.forEach((b, i) => {
      b.mesh.visible = i < showCount;
      if (b.mesh.visible) {
        b.mesh.position.x = b.center.x + Math.sin(time * 1.2 + b.phase) * 2.4;
        b.mesh.position.z = b.center.z + Math.cos(time * 0.95 + b.phase) * 2.4;
        b.mesh.position.y = b.center.y + Math.sin(time * 4.5 + b.phase) * 0.28;
        b.mesh.rotation.z = Math.sin(time * 18 + b.phase) * 0.7;
      }
    });
  }
}
