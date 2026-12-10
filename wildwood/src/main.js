import * as THREE from 'three';
import './styles/main.css';
import { createSceneSetup } from './engine/SceneSetup.js';
import { CameraController } from './engine/CameraController.js';
import { AssetLoader } from './systems/AssetLoader.js';
import { AudioSystem } from './systems/AudioSystem.js';
import { ValleyBuilder } from './world/ValleyBuilder.js';
import { PlayerController } from './entities/PlayerController.js';
import { WildlifeManager } from './entities/WildlifeManager.js';
import {
  NATIVE_PLANTS,
  applyWaterFilter,
  buildHabitatShelter,
  clearInvasivePatch,
  clearRiverDebris,
  collectResource,
  createInitialEcosystem,
  getMissionStatus,
  observeSpecies,
  plantOnPlot,
  removePlantedPlot,
} from './rules/ecosystemState.js';
import { UiManager } from './ui/UiManager.js';

const canvas = document.getElementById('scene-canvas');
const uiRoot = document.getElementById('ui-root');
const appEl = document.getElementById('app');

const audio = new AudioSystem();
const setup = createSceneSetup(canvas);
const assets = new AssetLoader();

let camCtrl = null;
let valley = null;
let player = null;
let wildlife = null;
let eco = createInitialEcosystem();
let isPlaying = false;
let isPaused = false;
let nearestNode = null;
let nearestAnimal = null;

const ui = new UiManager(uiRoot, {
  onStartPlay: () => {
    audio.ensure();
    isPlaying = true;
    ui.setScreen('PLAY');
    ui.updateLive(eco, null, player.getPosition());
  },
  onPauseChange: (paused) => {
    isPaused = paused;
  },
  onToggleMute: () => {
    audio.ensure();
    audio.setMuted(!audio.muted);
    ui.muted = audio.muted;
    ui.render();
  },
  onToggleFullscreen: async () => {
    try {
      if (!document.fullscreenElement) await appEl.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      // ignore unsupported
    }
    ui.fullscreen = Boolean(document.fullscreenElement);
    ui.render();
  },
  onSelectPlant: (plantId) => {
    eco = { ...eco, selectedPlantId: plantId };
    ui.updateLive(eco, buildPrompt(), player.getPosition());
  },
  onInteract: () => performPrimaryInteract(),
  onAltInteract: () => performAltInteract(),
  onObserve: () => performObserve(),
  onTouchMove: (x, y) => {
    if (player) player.touchMove = { x, y };
  },
  onHop: () => player?.triggerHop(),
  onDisposeInvasive: () => {
    if (eco.inventory.invasiveSamples > 0) {
      eco = {
        ...eco,
        inventory: {
          ...eco.inventory,
          invasiveSamples: eco.inventory.invasiveSamples - 1,
          compost: eco.inventory.compost + 1,
        },
        lastEvent: 'Safely composted invasive sample at Ranger Lab (+1 Rich Compost).',
      };
      audio.playCollect();
      ui.updateLive(eco, buildPrompt(), player.getPosition());
    }
  },
  onRestart: () => resetSimulation(true),
  onBackMenu: () => resetSimulation(false),
});

function buildPrompt() {
  const obsAnimal =
    nearestAnimal && !eco.speciesObserved.includes(nearestAnimal.speciesId) ? nearestAnimal : null;
  const obsBtn = obsAnimal ? `Observe ${obsAnimal.meta.name} [F]` : null;

  if (!nearestNode) {
    if (!obsAnimal) return null;
    return {
      text: `[F] Observe ${obsAnimal.meta.name}`,
      actionBtn: null,
      obsBtn,
      altBtn: null,
    };
  }

  if (nearestNode.kind === 'plot') {
    const planted = eco.plantedPlots.find((p) => p.id === nearestNode.id);
    if (planted) {
      return {
        text: `[X] Remove planted ${planted.plantId}`,
        actionBtn: null,
        obsBtn,
        altBtn: 'Remove [X]',
      };
    }
    const sel = NATIVE_PLANTS.find((p) => p.id === eco.selectedPlantId) || NATIVE_PLANTS[0];
    return {
      text: `[E] Plant ${sel.name}`,
      actionBtn: `Plant ${sel.name}`,
      obsBtn,
      altBtn: null,
    };
  }

  return {
    text: `[E] ${nearestNode.actionLabel}`,
    actionBtn: 'Action [E]',
    obsBtn,
    altBtn: null,
  };
}

function performPrimaryInteract() {
  if (!isPlaying || isPaused || !nearestNode) return;
  const node = nearestNode;

  if (node.kind === 'station') {
    eco = { ...eco, stationVisited: true };
    ui.updateLive(eco, buildPrompt(), player.getPosition());
    ui.setModal('station');
    return;
  }

  player.triggerInteractAnim();

  if (node.kind === 'debris') {
    node.active = false;
    node.mesh.visible = false;
    eco = clearRiverDebris(eco);
    audio.playWaterClean();
  } else if (node.kind === 'filter') {
    const before = eco.waterFiltered;
    eco = applyWaterFilter(eco);
    if (!before && eco.waterFiltered) {
      valley.activateFilterVisual(node);
      audio.playWaterClean();
    } else {
      audio.playWarn();
    }
  } else if (node.kind === 'invasive') {
    node.active = false;
    node.mesh.visible = false;
    eco = clearInvasivePatch(eco);
    audio.playCollect();
  } else if (node.kind === 'shelter') {
    const before = eco.habitatSheltersBuilt;
    eco = buildHabitatShelter(eco);
    if (eco.habitatSheltersBuilt > before) {
      valley.activateShelterVisual(node);
      audio.playPlant();
    } else {
      audio.playWarn();
    }
  } else if (node.kind === 'resource') {
    node.active = false;
    node.mesh.visible = false;
    eco = collectResource(eco, node.resourceType, 1, node.label);
    audio.playCollect();
  } else if (node.kind === 'plot') {
    const planted = eco.plantedPlots.find((p) => p.id === node.id);
    if (planted) {
      performAltInteract();
      return;
    }
    const res = plantOnPlot(eco, node.id, eco.selectedPlantId);
    if (res.ok) {
      eco = res.state;
      valley.applyPlantVisual(node.id, eco.selectedPlantId);
      if (eco.selectedPlantId === 'invasive_vine') audio.playWarn();
      else audio.playPlant();
    } else {
      eco = { ...eco, lastEvent: res.reason };
      audio.playWarn();
    }
  }

  checkCompletion();
  ui.updateLive(eco, buildPrompt(), player.getPosition());
}

function performAltInteract() {
  if (!isPlaying || isPaused || !nearestNode || nearestNode.kind !== 'plot') return;
  const planted = eco.plantedPlots.find((p) => p.id === nearestNode.id);
  if (!planted) return;
  player.triggerInteractAnim();
  valley.removePlantVisual(nearestNode.id);
  eco = removePlantedPlot(eco, nearestNode.id);
  if (planted.kind === 'invasive') audio.playPlant();
  else audio.playWarn();
  ui.updateLive(eco, buildPrompt(), player.getPosition());
}

function performObserve() {
  if (!isPlaying || isPaused || !nearestAnimal) return;
  player.triggerInteractAnim();
  eco = observeSpecies(eco, nearestAnimal.speciesId);
  audio.playJournal();
  ui.updateLive(eco, buildPrompt(), player.getPosition());
}

function checkCompletion() {
  if (eco.completedNotified) return;
  const { allComplete } = getMissionStatus(eco);
  if (allComplete) {
    eco = { ...eco, completedNotified: true };
    audio.playComplete();
    ui.setModal('complete');
  }
}

function resetSimulation(startImmediately) {
  eco = createInitialEcosystem();
  for (const node of valley.interactables) {
    if (node.kind === 'plot') {
      valley.removePlantVisual(node.id);
    } else if (node.kind === 'filter') {
      node.active = true;
      node.ring.visible = true;
    } else if (node.kind === 'shelter') {
      node.active = true;
    } else if (node.mesh) {
      node.active = true;
      node.mesh.visible = true;
    }
  }
  // Rebuild fresh valley props cleanly on full reset by reloading scene objects
  window.location.hash = startImmediately ? '#play' : '';
  window.location.reload();
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyE') {
    performPrimaryInteract();
  } else if (e.code === 'KeyX') {
    performAltInteract();
  } else if (e.code === 'KeyF') {
    performObserve();
  } else if (e.code === 'KeyJ' && isPlaying) {
    ui.setModal(ui.modal === 'journal' ? null : 'journal');
  } else if (e.code === 'Escape' && isPlaying) {
    ui.setModal(ui.modal ? null : 'pause');
  } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code) && isPlaying) {
    const idx = Number(e.code.replace('Digit', '')) - 1;
    if (NATIVE_PLANTS[idx]) {
      eco = { ...eco, selectedPlantId: NATIVE_PLANTS[idx].id };
      ui.updateLive(eco, buildPrompt(), player.getPosition());
    }
  }
});

document.addEventListener('fullscreenchange', () => {
  ui.fullscreen = Boolean(document.fullscreenElement);
  ui.render();
});

async function bootstrap() {
  ui.render();
  try {
    await assets.loadAll((loaded, total) => ui.setLoading(loaded, total));
  } catch (err) {
    uiRoot.innerHTML = `<div class="loading-screen"><div class="ww-card loading-box"><p class="eyebrow">LOAD ERROR</p><h2>Could not load 3D assets</h2><p style="font-size:12px;color:#fca5a5;margin:10px 0;">${err?.message || err}</p><button type="button" class="ww-btn primary" onclick="location.reload()">Retry</button></div></div>`;
    return;
  }

  valley = new ValleyBuilder(setup.scene, assets);
  valley.build();

  player = new PlayerController(setup.scene, assets);
  wildlife = new WildlifeManager(setup.scene, assets);
  camCtrl = new CameraController(setup.camera, canvas);

  Object.assign(window, {
    renderer: setup.renderer,
    scene: setup.scene,
    __WILDWOOD__: { getState: () => eco, valley, wildlife, player },
  });

  if (window.location.hash === '#play') {
    isPlaying = true;
    ui.setScreen('PLAY');
    ui.updateLive(eco, null, player.getPosition());
  } else {
    ui.setScreen('MENU');
  }

  const timer = new THREE.Timer();
  timer.connect(document);

  setup.renderer.setAnimationLoop(() => {
    timer.update();
    const dt = Math.min(Math.max(timer.getDelta(), 0), 0.1);
    const elapsed = timer.getElapsed();

    if (!isPlaying) {
      // Gentle scenic showcase camera around The Forgotten Valley on the Main Menu
      const ang = elapsed * 0.12;
      setup.camera.position.set(Math.cos(ang) * 24, 11.5, Math.sin(ang) * 24);
      setup.camera.lookAt(-2, 1.2, 2);
      valley.update(elapsed, dt, eco);
      wildlife.update(dt, performance.now(), eco, player.getPosition(), false);
      setup.renderer.render(setup.scene, setup.camera);
      return;
    }

    player.update(dt, camCtrl.yaw, isPaused);
    const pPos = player.getPosition();

    // Keep sunlight shadow frustum focused tightly around Caretaker
    setup.sunLight.position.set(pPos.x + 20, pPos.y + 32, pPos.z + 16);
    setup.sunLight.target.position.copy(pPos);
    setup.sunLight.target.updateMatrixWorld();

    camCtrl.update(pPos, dt);
    valley.update(elapsed, dt, eco);
    wildlife.update(dt, performance.now(), eco, pPos, isPaused);

    // Find closest interactive node and closest observable wildlife
    let bestNode = null;
    let bestDist = Infinity;
    for (const node of valley.interactables) {
      if (!node.active) continue;
      const d = Math.hypot(node.x - pPos.x, node.z - pPos.z);
      if (d <= node.radius && d < bestDist) {
        bestDist = d;
        bestNode = node;
      }
    }
    nearestNode = bestNode;
    nearestAnimal = wildlife.getNearestObservable(pPos, 7.5);

    ui.updateLive(eco, buildPrompt(), pPos);
    setup.renderer.render(setup.scene, setup.camera);
  });
}

bootstrap();
