import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export const ASSET_PATHS = {
  // Structures
  tent: './assets/models/structures/tent_detailedOpen.glb',
  campfire: './assets/models/structures/campfire_stones.glb',
  sign: './assets/models/structures/sign.glb',
  fence: './assets/models/structures/fence_simple.glb',
  fence_gate: './assets/models/structures/fence_gate.glb',
  fence_corner: './assets/models/structures/fence_corner.glb',
  bridge: './assets/models/structures/bridge_wood.glb',
  canoe: './assets/models/structures/canoe.glb',
  crate: './assets/models/structures/pot_large.glb',

  // Environment
  rock_large_a: './assets/models/environment/rock_largeA.glb',
  rock_large_b: './assets/models/environment/rock_largeB.glb',
  rock_small_a: './assets/models/environment/rock_smallA.glb',
  rock_small_b: './assets/models/environment/rock_smallB.glb',
  rock_flat: './assets/models/environment/rock_smallFlatA.glb',
  rock_tall: './assets/models/environment/rock_tallA.glb',
  stump_old: './assets/models/environment/stump_old.glb',
  stump_round: './assets/models/environment/stump_round.glb',
  log: './assets/models/environment/log.glb',
  log_stack: './assets/models/environment/log_stack.glb',
  stone_large: './assets/models/environment/stone_largeA.glb',

  // Vegetation
  tree_oak: './assets/models/vegetation/tree_oak.glb',
  tree_detailed: './assets/models/vegetation/tree_detailed.glb',
  tree_pine: './assets/models/vegetation/tree_pineTallA.glb',
  tree_pine_b: './assets/models/vegetation/tree_pineDefaultA.glb',
  tree_small: './assets/models/vegetation/tree_small.glb',
  tree_fall: './assets/models/vegetation/tree_oak_fall.glb',
  bush: './assets/models/vegetation/plant_bush.glb',
  bush_detailed: './assets/models/vegetation/plant_bushDetailed.glb',
  bush_large: './assets/models/vegetation/plant_bushLarge.glb',
  flower_yellow: './assets/models/vegetation/flower_yellowA.glb',
  flower_purple: './assets/models/vegetation/flower_purpleA.glb',
  flower_red: './assets/models/vegetation/flower_redA.glb',
  grass: './assets/models/vegetation/grass.glb',
  grass_large: './assets/models/vegetation/grass_large.glb',
  lily_large: './assets/models/vegetation/lily_large.glb',
  lily_small: './assets/models/vegetation/lily_small.glb',
  mushroom: './assets/models/vegetation/mushroom_redGroup.glb',

  // Animated Animals & Caretaker
  caretaker: './assets/models/animals/Adventurer.gltf',
  deer: './assets/models/animals/Deer.gltf',
  stag: './assets/models/animals/Stag.gltf',
  fox: './assets/models/animals/Fox.gltf',
  wolf: './assets/models/animals/Wolf.gltf',
};

export class AssetLoader {
  constructor() {
    this.loader = new GLTFLoader();
    this.cache = new Map();
  }

  async loadAll(onProgress) {
    const entries = Object.entries(ASSET_PATHS);
    let loaded = 0;
    const batchSize = 12;
    for (let i = 0; i < entries.length; i += batchSize) {
      const slice = entries.slice(i, i + batchSize);
      await Promise.all(
        slice.map(async ([key, url]) => {
          const gltf = await this.loader.loadAsync(url);
          const root = gltf.scene;
          const box = new THREE.Box3().setFromObject(root);
          const minY = Number.isFinite(box.min.y) ? box.min.y : 0;
          const size = box.getSize(new THREE.Vector3());

          root.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });

          this.cache.set(key, {
            scene: root,
            animations: gltf.animations || [],
            minY,
            size,
          });
          loaded += 1;
          onProgress?.(loaded, entries.length, key);
        })
      );
    }
  }

  spawnStatic(key, { scale = 1, tint = null } = {}) {
    const entry = this.cache.get(key);
    if (!entry) throw new Error(`Missing model asset: ${key}`);
    const clone = entry.scene.clone(true);
    const wrapper = new THREE.Group();
    clone.position.y = -entry.minY * scale;
    clone.scale.setScalar(scale);

    if (tint !== null) {
      clone.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          obj.material = obj.material.clone();
          obj.material.color.lerp(new THREE.Color(tint), 0.55);
        }
      });
    }

    wrapper.add(clone);
    return wrapper;
  }

  spawnSkinned(key, { scale = 1 } = {}) {
    const entry = this.cache.get(key);
    if (!entry) throw new Error(`Missing skinned asset: ${key}`);
    const model = SkeletonUtils.clone(entry.scene);
    model.scale.setScalar(scale);
    model.position.y = -entry.minY * scale;

    model.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    const wrapper = new THREE.Group();
    wrapper.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const actions = Object.fromEntries(entry.animations.map((clip) => [clip.name, mixer.clipAction(clip)]));

    return { wrapper, model, mixer, actions, clips: entry.animations };
  }
}
