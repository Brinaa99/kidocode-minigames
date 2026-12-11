import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export const MODEL_PATHS = {
  // Kenney Modular Dungeon Kit
  room_small: './assets/models/modular-dungeon/room-small.glb',
  room_large: './assets/models/modular-dungeon/room-large.glb',
  room_wide: './assets/models/modular-dungeon/room-wide.glb',
  corridor: './assets/models/modular-dungeon/corridor.glb',
  corridor_wide: './assets/models/modular-dungeon/corridor-wide.glb',
  corridor_corner: './assets/models/modular-dungeon/corridor-corner.glb',
  gate: './assets/models/modular-dungeon/gate.glb',
  gate_door: './assets/models/modular-dungeon/gate-door.glb',
  gate_bars: './assets/models/modular-dungeon/gate-metal-bars.glb',
  wall_detail: './assets/models/modular-dungeon/template-wall-detail-a.glb',
  wall_plain: './assets/models/modular-dungeon/template-wall.glb',
  floor_tile: './assets/models/modular-dungeon/template-floor-detail-a.glb',

  // Kenney Mini Dungeon
  column: './assets/models/mini-dungeon/column.glb',
  banner: './assets/models/mini-dungeon/banner.glb',
  chest: './assets/models/mini-dungeon/chest.glb',
  coin: './assets/models/mini-dungeon/coin.glb',
  barrel: './assets/models/mini-dungeon/barrel.glb',
  rocks: './assets/models/mini-dungeon/rocks.glb',
  stones: './assets/models/mini-dungeon/stones.glb',

  // Quaternius Animated Explorer
  explorer: './assets/models/character/Adventurer.gltf',
};

export class AssetLoader {
  constructor() {
    this.loader = new GLTFLoader();
    this.cache = new Map();
  }

  async loadAll(onProgress) {
    const entries = Object.entries(MODEL_PATHS);
    let loaded = 0;
    const batchSize = 8;
    for (let i = 0; i < entries.length; i += batchSize) {
      const batch = entries.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async ([key, url]) => {
          const gltf = await this.loader.loadAsync(url);
          const root = gltf.scene;
          const box = new THREE.Box3().setFromObject(root);
          const size = box.getSize(new THREE.Vector3());

          root.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
              if (obj.material?.map) {
                obj.material.map.colorSpace = THREE.SRGBColorSpace;
              }
            }
          });

          this.cache.set(key, {
            scene: root,
            animations: gltf.animations || [],
            minY: Number.isFinite(box.min.y) ? box.min.y : 0,
            size,
          });
          loaded += 1;
          onProgress?.(loaded, entries.length, key);
        })
      );
    }
  }

  spawnStatic(key, { scale = 1 } = {}) {
    const entry = this.cache.get(key);
    if (!entry) throw new Error(`Missing model: ${key}`);
    const clone = entry.scene.clone(true);
    clone.scale.setScalar(scale);
    return clone;
  }

  spawnAnimated(key, { scale = 1, skeletonClone = true } = {}) {
    const entry = this.cache.get(key);
    if (!entry) throw new Error(`Missing animated model: ${key}`);
    const root = skeletonClone ? SkeletonUtils.clone(entry.scene) : entry.scene.clone(true);
    root.scale.setScalar(scale);
    const mixer = new THREE.AnimationMixer(root);
    const actions = Object.fromEntries(entry.animations.map((clip) => [clip.name, mixer.clipAction(clip)]));
    return { root, mixer, actions, clips: entry.animations, entry };
  }
}
