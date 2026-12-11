import * as THREE from 'three';
import { FLOOR_HEIGHT_STEP } from './ElevatorController.js';

export function makeStoneSlabTexture(text, { accent = '#38bdf8', sub = '' } = {}) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#262936';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.fillStyle = accent;
  ctx.font = 'bold 58px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, sub ? 105 : 128);
  if (sub) {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(sub, 256, 184);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeNumberBlockTexture(numText, glow = '#38bdf8') {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#222634';
  ctx.fillRect(0, 0, 192, 192);
  ctx.strokeStyle = glow;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 176, 176);
  ctx.fillStyle = glow === '#facc15' ? '#fef08a' : '#e0f2fe';
  ctx.font = 'bold 82px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(numText), 96, 100);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeWheelBandTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e2230';
  ctx.fillRect(0, 0, 1024, 128);
  const step = 1024 / 10;
  for (let i = 0; i < 10; i += 1) {
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 4;
    ctx.strokeRect(i * step + 3, 6, step - 6, 116);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 58px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i), i * step + step / 2, 66);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class RoomBuilder {
  constructor(scene, assets, doorCtrl, elevatorCtrl, puzzleManager) {
    this.scene = scene;
    this.assets = assets;
    this.doors = doorCtrl;
    this.elevator = elevatorCtrl;
    this.puzzles = puzzleManager;

    this.interactables = [];
    this.relics = [];
    this.staticWalkBoxes = [];
    this.stoneParticles = null;
    this.algebraWheels = [];
    this.sequenceDisplays = new Map();
    this.vaultChest = null;
    this.basementChest = null;
    this.wallSymbols = [];
  }

  place(key, x, y, z, rotY = 0, scale = 1) {
    const obj = this.assets.spawnStatic(key, { scale });
    obj.position.set(x, y, z);
    obj.rotation.y = rotY;
    this.scene.add(obj);
    return obj;
  }

  addChamberLight(x, y, z, color = 0xffb75e, intensity = 16, distance = 18) {
    const light = new THREE.PointLight(color, intensity, distance, 1.5);
    light.position.set(x, y, z);
    this.scene.add(light);
    return light;
  }

  addGlowingSymbolWall(x, y, z, rotY, symbol) {
    const tex = makeNumberBlockTexture(symbol, '#38bdf8');
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 1.4),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.75,
        roughness: 0.4,
      })
    );
    plate.position.set(x, y, z);
    plate.rotation.y = rotY;
    this.scene.add(plate);
    this.wallSymbols.push(plate);
  }

  addRelic(id, x, y, z, title) {
    const coin = this.place('coin', x, y + 0.85, z, 0, 1.85);
    coin.traverse((o) => {
      if (o.isMesh && o.material) {
        o.material = o.material.clone();
        o.material.emissive = new THREE.Color(0xb45309);
        o.material.emissiveIntensity = 0.55;
      }
    });
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.75, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.06, z);
    this.scene.add(ring);

    const relicObj = {
      id,
      kind: 'relic',
      title,
      x,
      y,
      z,
      radius: 2.1,
      mesh: coin,
      ring,
      collected: false,
      visible: false,
      actionLabel: `Collect ${title}`,
    };
    coin.visible = false;
    ring.visible = false;
    this.relics.push(relicObj);
    this.interactables.push(relicObj);
    return relicObj;
  }

  build() {
    this.buildStartingChamber();
    this.buildSequenceChamber();
    this.buildElevatorChamber();
    this.buildAlgebraVault();
    this.buildAmbientParticles();
  }

  buildStartingChamber() {
    // Centered at (0, 0, 0), room-small 12x12 -> walkable [-5.1..5.1]
    this.place('room_small', 0, 0, 0, 0, 1);
    // Seal North & South openings; decorative Entrance Bars at West
    this.place('wall_detail', 0, 0, -6.0, 0, 1);
    this.place('wall_detail', 0, 0, 6.0, Math.PI, 1);
    this.place('gate_bars', -6.0, 0, 0, Math.PI / 2, 1);

    // Interior details from Mini Dungeon
    this.place('column', -4.2, 0, -4.2, 0, 3.3);
    this.place('column', 4.2, 0, -4.2, 0, 3.3);
    this.place('column', -4.2, 0, 4.2, 0, 3.3);
    this.place('barrel', -4.6, 0, 2.8, 0.4, 2.1);
    this.place('stones', 4.3, 0, 4.3, 1.1, 1.9);
    this.place('banner', 0, 1.4, -4.8, 0, 2.5);

    this.addChamberLight(0, 3.6, 0, 0xffc078, 22, 20);
    this.addChamberLight(-3.8, 2.7, -3.5, 0x38bdf8, 10, 12);
    this.addGlowingSymbolWall(0, 2.2, -5.05, 0, '∑');

    // Ancient Map & Direction Tablet
    const mapPedestal = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.25, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 })
    );
    mapPedestal.position.set(-2.4, 0.58, -3.5);
    mapPedestal.castShadow = true;
    const mapSlate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.22, 0.68),
      new THREE.MeshStandardMaterial({
        map: makeStoneSlabTexture('LABYRINTH MAP', { accent: '#38bdf8', sub: 'I · II · III · IV' }),
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.45,
      })
    );
    mapSlate.position.set(-2.4, 1.26, -3.45);
    mapSlate.rotation.x = -0.75;
    this.scene.add(mapPedestal, mapSlate);

    this.interactables.push({
      id: 'map_tablet',
      kind: 'map',
      x: -2.4,
      y: 0,
      z: -3.5,
      radius: 2.5,
      active: true,
      actionLabel: 'Inspect Map Stone',
    });

    // Entry Seal Sequence Mechanism (Puzzle 1) beside East Exit
    const entrySeq = this.puzzles.get('entry_seal').data;
    this.buildSequenceDais('entry_seal', {
      x: 2.8,
      y: 0,
      z: -2.8,
      rotY: 0,
      puzzle: entrySeq,
      title: 'ENTRY SEAL',
    });

    // Corridor 1 (x=8, z=0) & Entry Door (x=6, z=0)
    this.place('corridor', 8, 0, 0, 0, 1);
    this.addChamberLight(8, 3.2, 0, 0xffb75e, 14, 12);
    this.doors.createDoor('door_entry', {
      x: 6.0,
      y: 0,
      z: 0,
      rotY: Math.PI / 2,
      blockerBox: { minX: 5.1, maxX: 7.0, minZ: -1.6, maxZ: 1.6, floorY: 0 },
    });

    this.addRelic('relic_1', 4.3, 0, 0, 'Relic of Counting');

    this.staticWalkBoxes.push(
      { minX: -5.1, maxX: 5.3, minZ: -5.1, maxZ: 5.1, floorY: 0 },
      { minX: 4.8, maxX: 11.2, minZ: -1.45, maxZ: 1.45, floorY: 0 }
    );
  }

  buildSequenceDais(puzzleId, { x, y, z, rotY = 0, puzzle, title }) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotY;

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.35, 1.35),
      new THREE.MeshStandardMaterial({ color: 0x3f4354, roughness: 0.75 })
    );
    base.position.y = 0.175;
    base.receiveShadow = true;
    group.add(base);

    const blocks = [];
    const spacing = 4.0 / Math.max(4, puzzle.terms.length);
    const startX = -((puzzle.terms.length - 1) * spacing) / 2;

    puzzle.terms.forEach((val, idx) => {
      const isMissing = idx === puzzle.missingIndex;
      const tex = makeNumberBlockTexture(isMissing ? '?' : String(val), isMissing ? '#facc15' : '#38bdf8');
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.78, 0.76),
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: isMissing ? 0xb45309 : 0x0369a1,
          emissiveIntensity: isMissing ? 0.85 : 0.45,
          roughness: 0.35,
        })
      );
      block.position.set(startX + idx * spacing, 0.75, 0);
      block.castShadow = true;
      group.add(block);
      blocks.push({ mesh: block, isMissing, idx });
    });

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.35, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.06, 1.15);
    group.add(ring);

    this.scene.add(group);
    this.sequenceDisplays.set(puzzleId, { group, blocks, puzzle, ring, title });

    this.interactables.push({
      id: puzzleId,
      kind: 'sequence',
      puzzleId,
      x,
      y,
      z,
      radius: 3.1,
      ring,
      active: true,
      actionLabel: `Configure ${title}`,
    });
  }

  markSequenceSolved(puzzleId, solvedValue) {
    const disp = this.sequenceDisplays.get(puzzleId);
    if (!disp) return;
    disp.blocks.forEach((b) => {
      if (b.isMissing) {
        const tex = makeNumberBlockTexture(String(solvedValue), '#facc15');
        b.mesh.material.map = tex;
        b.mesh.material.emissiveMap = tex;
        b.mesh.material.emissive.setHex(0xf59e0b);
        b.mesh.material.emissiveIntensity = 1.25;
        b.mesh.material.needsUpdate = true;
        b.mesh.position.y = 0.92;
      }
    });
    if (disp.ring) disp.ring.material.color.setHex(0x4ade80);
  }

  buildSequenceChamber() {
    // room-wide centered at (20, 0, 0) -> x [10..30], z [-6..6]
    this.place('room_wide', 20, 0, 0, 0, 1);
    this.place('wall_detail', 20, 0, -6.0, 0, 1);
    this.place('wall_detail', 20, 0, 6.0, Math.PI, 1);

    this.place('column', 13, 0, -4.3, 0, 3.3);
    this.place('column', 27, 0, -4.3, 0, 3.3);
    this.place('column', 13, 0, 4.3, 0, 3.3);
    this.place('column', 27, 0, 4.3, 0, 3.3);
    this.place('barrel', 11.8, 0, 4.2, 0.3, 2.0);
    this.place('stones', 28.1, 0, -4.4, 0.9, 2.0);

    this.addChamberLight(15.5, 3.6, 0, 0x7dd3fc, 18, 18);
    this.addChamberLight(24.5, 3.6, 0, 0xffc078, 18, 18);
    this.addGlowingSymbolWall(16, 2.3, -5.05, 0, '×2');
    this.addGlowingSymbolWall(24, 2.3, 5.05, Math.PI, '+n');

    this.buildSequenceDais('seq_chamber_1', {
      x: 16,
      y: 0,
      z: -2.8,
      rotY: 0,
      puzzle: this.puzzles.get('seq_chamber_1').data,
      title: 'RATIO ALTAR I',
    });

    this.buildSequenceDais('seq_chamber_2', {
      x: 24,
      y: 0,
      z: 2.8,
      rotY: Math.PI,
      puzzle: this.puzzles.get('seq_chamber_2').data,
      title: 'PROGRESSION ALTAR II',
    });

    // Corridor 2 (x=32, z=0) & Sequence Gate (x=30, z=0)
    this.place('corridor', 32, 0, 0, 0, 1);
    this.addChamberLight(32, 3.2, 0, 0xffb75e, 14, 12);
    this.doors.createDoor('door_sequence', {
      x: 30.0,
      y: 0,
      z: 0,
      rotY: Math.PI / 2,
      blockerBox: { minX: 29.1, maxX: 31.0, minZ: -1.6, maxZ: 1.6, floorY: 0 },
    });

    this.addRelic('relic_2', 27.5, 0, 0, 'Relic of Patterns');

    this.staticWalkBoxes.push(
      { minX: 10.7, maxX: 29.3, minZ: -5.1, maxZ: 5.1, floorY: 0 },
      { minX: 28.8, maxX: 35.2, minZ: -1.45, maxZ: 1.45, floorY: 0 }
    );
  }

  buildElevatorChamber() {
    const ex = 40;
    const ez = 0;

    // 1. Sub-Basement Floor (-2 -> y = -3.0m) complete room
    this.place('room_small', ex, -3.0, ez, 0, 1);
    this.place('wall_detail', ex - 6, -3.0, ez, Math.PI / 2, 1);
    this.place('wall_detail', ex + 6, -3.0, ez, -Math.PI / 2, 1);
    this.place('wall_detail', ex, -3.0, ez - 6, 0, 1);
    this.place('wall_detail', ex, -3.0, ez + 6, Math.PI, 1);
    this.addChamberLight(ex, -0.4, ez, 0x38bdf8, 16, 16);

    // Animated Sub-Vault Treasure Chest (Floor -2)
    const { root: bChest, mixer: bMixer, actions: bActions } = this.assets.spawnAnimated('chest', { scale: 2.5, skeletonClone: false });
    bChest.position.set(ex + 3.4, -3.0, ez + 3.2);
    bChest.rotation.y = -Math.PI * 0.75;
    this.scene.add(bChest);
    this.basementChest = { root: bChest, mixer: bMixer, actions: bActions, opened: false };

    this.addRelic('relic_3', ex + 3.2, -3.0, ez - 2.8, 'Relic of Depths');

    // 2. Vertical Shaft Outer Walls on Level 0 (y=0) & Level +3 (y=4.5) leaving center open
    for (const wy of [0, 4.5]) {
      this.place('wall_detail', ex + 6, wy, ez - 2, -Math.PI / 2, 1);
      this.place('wall_detail', ex + 6, wy, ez + 2, -Math.PI / 2, 1);
      this.place('wall_detail', ex, wy, ez + 6, Math.PI, 1);
      this.place('wall_detail', ex - 4, wy, ez + 6, Math.PI, 1);
      this.place('wall_detail', ex + 4, wy, ez + 6, Math.PI, 1);
      if (wy === 0) {
        // Seal North on floor 0; open West for Corridor 2
        this.place('wall_detail', ex, 0, ez - 6, 0, 1);
      } else {
        // Seal West on upper floor 4.5; open North for Sky Corridor
        this.place('wall_detail', ex - 6, 4.5, ez, Math.PI / 2, 1);
      }
    }

    // Perimeter floor landing decks (West entrance landing at y=0, East/South perimeter; North balcony at y=4.5)
    const deckTiles0 = [
      [ex - 4, 0, ez],
      [ex - 4, 0, ez - 4],
      [ex - 4, 0, ez + 4],
      [ex, 0, ez + 4],
      [ex + 4, 0, ez + 4],
      [ex + 4, 0, ez],
    ];
    for (const [tx, ty, tz] of deckTiles0) {
      this.place('floor_tile', tx, ty, tz, 0, 1);
    }

    // Upper floor North Landing Balcony (y=4.5) leading into Sky Corridor
    this.place('floor_tile', ex, 4.5, ez - 4, 0, 1);
    this.place('floor_tile', ex - 4, 4.5, ez - 4, 0, 1);
    this.place('floor_tile', ex + 4, 4.5, ez - 4, 0, 1);

    this.addChamberLight(ex, 3.2, ez, 0xffb75e, 18, 18);
    this.addChamberLight(ex, 7.6, ez, 0x38bdf8, 18, 18);
    this.addGlowingSymbolWall(ex + 5.05, 2.2, ez - 3.2, -Math.PI / 2, '±ℤ');

    // Elevator interaction console moves with the elevator platform
    this.interactables.push({
      id: 'elevator_console',
      kind: 'elevator',
      x: ex,
      y: 0,
      z: ez + 1.1,
      radius: 2.5,
      active: true,
      actionLabel: 'Operate Integer Elevator',
      dynamicPos: () => ({ x: ex, y: this.elevator.currentY, z: ez }),
    });

    // Upper Sky Bridge Corridors (z=-8 & z=-10, y=4.5) into Algebra Vault
    this.place('corridor', ex, 4.5, -8, Math.PI / 2, 1);
    this.place('corridor', ex, 4.5, -10, Math.PI / 2, 1);
    this.addChamberLight(ex, 7.4, -9, 0xffc078, 14, 14);

    // Walkable boxes around elevator landings & sub-basement
    this.staticWalkBoxes.push(
      // Ground floor West landing leading onto platform
      { minX: 34.5, maxX: 38.2, minZ: -5.1, maxZ: 5.1, floorY: 0 },
      { minX: 34.5, maxX: 45.2, minZ: 2.1, maxZ: 5.1, floorY: 0 },
      // Sub-Basement (-2) entire room floor (accessible when elevator is at floor -2)
      { minX: 34.8, maxX: 45.2, minZ: -5.1, maxZ: 5.1, floorY: -3.0 },
      // Upper floor North Balcony + Sky Corridor into Algebra Vault (y=4.5)
      { minX: 35.0, maxX: 45.0, minZ: -5.1, maxZ: -2.0, floorY: 4.5 },
      { minX: 38.55, maxX: 41.45, minZ: -13.2, maxZ: -4.8, floorY: 4.5 }
    );
  }

  buildAlgebraVault() {
    const vx = 40;
    const vy = 4.5;
    const vz = -18;

    this.place('room_small', vx, vy, vz, 0, 1);
    this.place('wall_detail', vx - 6, vy, vz, Math.PI / 2, 1);
    this.place('wall_detail', vx + 6, vy, vz, -Math.PI / 2, 1);

    this.place('column', vx - 4.3, vy, vz - 4.3, 0, 3.3);
    this.place('column', vx + 4.3, vy, vz - 4.3, 0, 3.3);
    this.place('banner', vx - 2.8, vy + 1.4, vz - 4.9, 0, 2.5);
    this.place('banner', vx + 2.8, vy + 1.4, vz - 4.9, 0, 2.5);

    this.addChamberLight(vx, vy + 3.6, vz, 0xffd080, 24, 22);
    this.addChamberLight(vx, vy + 3.0, vz - 4.5, 0x38bdf8, 14, 14);
    this.addGlowingSymbolWall(vx - 4.95, vy + 2.2, vz, Math.PI / 2, '3x');

    // Equation Stone Stele + Two Rotating 3D Stone Number Wheels
    const algPuzzle = this.puzzles.get('algebra_vault').data;
    const bandTex = makeWheelBandTexture();

    algPuzzle.locks.forEach((lock, idx) => {
      const wx = idx === 0 ? vx - 2.3 : vx + 2.3;
      const wz = vz - 1.2;

      const pedestal = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 1.0, 1.1),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 })
      );
      pedestal.position.set(wx, vy + 0.5, wz);
      pedestal.castShadow = true;
      this.scene.add(pedestal);

      // Rotating 3D stone wheel drum
      const wheelMat = new THREE.MeshStandardMaterial({
        map: bandTex,
        emissive: 0x78350f,
        emissiveIntensity: 0.35,
        roughness: 0.45,
      });
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.72, 20), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, vy + 1.45, wz);
      wheel.castShadow = true;
      this.scene.add(wheel);

      // Golden pointer marker on top of wheel
      const ptr = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.28, 4),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 1.2 })
      );
      ptr.rotation.x = Math.PI;
      ptr.position.set(wx, vy + 2.18, wz);
      this.scene.add(ptr);

      // Carved Equation Plaque behind wheel
      const eqMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 0.85),
        new THREE.MeshStandardMaterial({
          map: makeStoneSlabTexture(lock.equation, { accent: '#facc15', sub: `FIND ${lock.variable.toUpperCase()}` }),
          emissive: 0x451a03,
          emissiveIntensity: 0.35,
        })
      );
      eqMesh.position.set(wx, vy + 2.65, wz - 0.6);
      this.scene.add(eqMesh);

      this.algebraWheels.push({ mesh: wheel, targetAngle: 0, index: idx });
    });

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 1.75, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(vx, vy + 0.06, vz);
    this.scene.add(ring);

    this.interactables.push({
      id: 'algebra_vault',
      kind: 'algebra',
      x: vx,
      y: vy,
      z: vz,
      radius: 4.0,
      ring,
      active: true,
      actionLabel: 'Tune Vault Wheels',
    });

    // Vault Treasure Chest (pops open when Algebra Vault unlocks)
    const { root: vChest, mixer: vMixer, actions: vActions } = this.assets.spawnAnimated('chest', { scale: 2.7, skeletonClone: false });
    vChest.position.set(vx, vy, vz - 4.4);
    this.scene.add(vChest);
    this.vaultChest = { root: vChest, mixer: vMixer, actions: vActions, opened: false };

    // Final Exit Vault Gate (z = -24)
    this.doors.createDoor('door_vault', {
      x: vx,
      y: vy,
      z: -24.0,
      rotY: 0,
      blockerBox: { minX: vx - 2.2, maxX: vx + 2.2, minZ: -24.8, maxZ: -23.0, floorY: vy },
    });

    // Final Relic & Exit Trigger beyond door_vault
    this.addRelic('relic_4', vx, vy, vz - 3.6, 'Ancient Crown Relic');
    this.interactables.push({
      id: 'vault_exit',
      kind: 'exit',
      x: vx,
      y: vy,
      z: -25.2,
      radius: 2.4,
      active: false,
      actionLabel: 'Step Into the Inner Sanctum',
    });

    this.staticWalkBoxes.push(
      { minX: 34.8, maxX: 45.2, minZ: -23.4, maxZ: -12.6, floorY: vy },
      { minX: 38.4, maxX: 41.6, minZ: -26.5, maxZ: -22.5, floorY: vy }
    );
  }

  buildAmbientParticles() {
    const count = 140;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = -5 + Math.random() * 52;
      positions[i * 3 + 1] = -2 + Math.random() * 10;
      positions[i * 3 + 2] = -25 + Math.random() * 32;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.12,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.stoneParticles = new THREE.Points(geo, mat);
    this.scene.add(this.stoneParticles);
  }

  revealRelic(id) {
    const r = this.relics.find((item) => item.id === id);
    if (!r || r.collected) return;
    r.visible = true;
    r.mesh.visible = true;
    r.ring.visible = true;
  }

  openChest(which) {
    const target = which === 'basement' ? this.basementChest : this.vaultChest;
    if (!target || target.opened) return;
    target.opened = true;
    const act = target.actions.open;
    if (act) {
      act.reset().setLoop(THREE.LoopOnce, 1).play();
      act.clampWhenFinished = true;
    }
  }

  updateWheelAngles(values) {
    const stepRad = (Math.PI * 2) / 10;
    this.algebraWheels.forEach((w, idx) => {
      const digit = Number(values[idx] ?? 0);
      w.targetAngle = -digit * stepRad;
    });
  }

  update(dt, time) {
    for (const r of this.relics) {
      if (r.visible && !r.collected) {
        r.mesh.rotation.y = time * 2.2;
        r.mesh.position.y = r.y + 0.85 + Math.sin(time * 3.0) * 0.14;
      }
    }

    for (const w of this.algebraWheels) {
      w.mesh.rotation.x += (w.targetAngle - w.mesh.rotation.x) * Math.min(1, dt * 10);
    }

    if (this.vaultChest) this.vaultChest.mixer.update(dt);
    if (this.basementChest) this.basementChest.mixer.update(dt);

    for (const sym of this.wallSymbols) {
      sym.material.emissiveIntensity = 0.65 + Math.sin(time * 2.2 + sym.position.x) * 0.2;
    }

    if (this.stoneParticles) {
      const pos = this.stoneParticles.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        let y = pos.getY(i) + dt * 0.18;
        if (y > 9) y = -2.5;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  }
}
