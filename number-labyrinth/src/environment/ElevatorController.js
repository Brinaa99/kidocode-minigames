import * as THREE from 'three';

export const FLOOR_HEIGHT_STEP = 1.5;

export function makeFloorSignTexture(floorNum, isTarget = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = isTarget ? '#1e3a5f' : '#1b1e28';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = isTarget ? '#facc15' : '#38bdf8';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 116, 116);
  ctx.fillStyle = isTarget ? '#fef08a' : '#e0f2fe';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(floorNum > 0 ? `+${floorNum}` : String(floorNum), 64, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ElevatorController {
  constructor(scene, assets, { x = 40, z = 0 } = {}) {
    this.scene = scene;
    this.assets = assets;
    this.center = { x, z };
    this.currentY = 0;
    this.targetY = 0;
    this.currentFloor = 0;
    this.group = new THREE.Group();
    this.group.position.set(x, 0, z);
    this.scene.add(this.group);

    this.buildPlatform();
    this.buildShaftMarkers();
  }

  buildPlatform() {
    // Physical 4m x 4m stone elevator platform + golden railing pillars + control console
    const deck = this.assets.spawnStatic('floor_tile', { scale: 1 });
    deck.scale.set(1.1, 1.5, 1.1);
    this.group.add(deck);

    // Base plinth underneath deck so it looks solid from below
    const baseGeo = new THREE.BoxGeometry(4.3, 0.45, 4.3);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.75, metalness: 0.2 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.22;
    base.receiveShadow = true;
    base.castShadow = true;
    this.group.add(base);

    // Glowing perimeter runic trim
    const trimGeo = new THREE.BoxGeometry(4.4, 0.08, 4.4);
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.1,
    });
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.y = -0.02;
    this.group.add(trim);

    // 4 Corner pillars
    for (const [cx, cz] of [[-1.85, -1.85], [1.85, -1.85], [-1.85, 1.85], [1.85, 1.85]]) {
      const col = this.assets.spawnStatic('column', { scale: 2.1 });
      col.position.set(cx, 0, cz);
      this.group.add(col);
    }

    // Console pedestal at front edge of elevator platform
    const consoleGeo = new THREE.BoxGeometry(1.1, 1.15, 0.7);
    const consoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
    const consoleMesh = new THREE.Mesh(consoleGeo, consoleMat);
    consoleMesh.position.set(0, 0.58, 1.45);
    consoleMesh.castShadow = true;
    this.group.add(consoleMesh);

    const gemGeo = new THREE.OctahedronGeometry(0.22, 0);
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 1.2,
    });
    this.consoleGem = new THREE.Mesh(gemGeo, gemMat);
    this.consoleGem.position.set(0, 1.38, 1.45);
    this.group.add(this.consoleGem);
  }

  buildShaftMarkers() {
    // Visual carved floor indicators mounted along East elevator shaft wall
    const wallX = this.center.x + 5.2;
    for (let fl = -3; fl <= 4; fl += 1) {
      const isKey = fl === -2 || fl === 0 || fl === 3;
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 1.05, 1.05),
        new THREE.MeshStandardMaterial({
          map: makeFloorSignTexture(fl, isKey),
          emissive: isKey ? 0x1e293b : 0x0b1120,
          roughness: 0.4,
        })
      );
      plate.position.set(wallX, fl * FLOOR_HEIGHT_STEP + 1.2, this.center.z);
      this.scene.add(plate);
    }
  }

  setTargetFloor(floor) {
    this.currentFloor = floor;
    this.targetY = floor * FLOOR_HEIGHT_STEP;
  }

  isInsidePlatform(x, z) {
    return (
      Math.abs(x - this.center.x) <= 2.1 &&
      Math.abs(z - this.center.z) <= 2.1
    );
  }

  getWalkBox() {
    return {
      minX: this.center.x - 2.15,
      maxX: this.center.x + 2.15,
      minZ: this.center.z - 2.15,
      maxZ: this.center.z + 2.15,
      floorY: this.currentY,
      isElevator: true,
    };
  }

  isAlignedWithFloor(floor) {
    return Math.abs(this.currentY - floor * FLOOR_HEIGHT_STEP) < 0.14;
  }

  update(dt, time) {
    const diff = this.targetY - this.currentY;
    if (Math.abs(diff) > 0.005) {
      this.currentY += diff * Math.min(1, dt * 4.5);
    } else {
      this.currentY = this.targetY;
    }
    this.group.position.y = this.currentY;
    if (this.consoleGem) {
      this.consoleGem.rotation.y = time * 1.8;
    }
  }
}
