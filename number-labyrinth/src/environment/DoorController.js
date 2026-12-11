import * as THREE from 'three';

export class DoorController {
  constructor(scene, assets) {
    this.scene = scene;
    this.assets = assets;
    this.doors = new Map();
  }

  createDoor(id, { x, y = 0, z, rotY = 0, blockerBox }) {
    const { root, mixer, actions } = this.assets.spawnAnimated('gate_door', { scale: 1, skeletonClone: false });
    root.position.set(x, y, z);
    root.rotation.y = rotY;
    this.scene.add(root);

    // Magical glowing rune keystone floating above arch
    const runeGeo = new THREE.OctahedronGeometry(0.28, 0);
    const runeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const rune = new THREE.Mesh(runeGeo, runeMat);
    rune.position.set(x, y + 4.3, z);
    this.scene.add(rune);

    const doorObj = {
      id,
      root,
      mixer,
      actions,
      rune,
      isOpen: false,
      blockerBox,
    };
    this.doors.set(id, doorObj);
    return doorObj;
  }

  openDoor(id, immediate = false) {
    const door = this.doors.get(id);
    if (!door || door.isOpen) return false;
    door.isOpen = true;
    door.rune.material.color.setHex(0xfbbf24);
    door.rune.material.emissive.setHex(0xd97706);

    const openAct = door.actions.open;
    if (openAct) {
      openAct.reset();
      openAct.setLoop(THREE.LoopOnce, 1);
      openAct.clampWhenFinished = true;
      openAct.play();
      if (immediate) {
        door.mixer.update(5);
      }
    }
    return true;
  }

  isBlocked(x, y, z) {
    for (const door of this.doors.values()) {
      if (door.isOpen || !door.blockerBox) continue;
      const b = door.blockerBox;
      if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && Math.abs(y - (b.floorY ?? 0)) < 1.8) {
        return true;
      }
    }
    return false;
  }

  update(dt, time) {
    for (const door of this.doors.values()) {
      door.mixer.update(dt);
      door.rune.rotation.y = time * 1.4;
      door.rune.position.y = door.root.position.y + 4.35 + Math.sin(time * 2.5) * 0.08;
    }
  }
}
