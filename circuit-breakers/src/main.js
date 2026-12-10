import Phaser from 'phaser';
import './styles/main.css';
import { createPhaserConfig } from './config/gameConfig.js';
import { ProgressStore } from './engine/ProgressStore.js';
import { AudioManager } from './audio/AudioManager.js';
import BootScene from './scenes/BootScene.js';
import PreloadScene from './scenes/PreloadScene.js';
import MenuScene from './scenes/MenuScene.js';
import PuzzleScene from './scenes/PuzzleScene.js';
import { UiManager } from './ui/UiManager.js';

const store = new ProgressStore();
const audio = new AudioManager(store);

const appShell = document.getElementById('app-shell');
const canvasHost = document.getElementById('game-canvas-host');
const overlayRoot = document.getElementById('ui-overlay-root');

const game = new Phaser.Game(
  createPhaserConfig({
    parent: canvasHost,
    scenes: [BootScene, PreloadScene, MenuScene, PuzzleScene],
  })
);

game.registry.set('store', store);
game.registry.set('audio', audio);

const ui = new UiManager({
  game,
  store,
  audio,
  overlayRoot,
  appShell,
});

ui.render();

// Expose for smoke testing & debugging
window.__CIRCUIT_BREAKERS__ = { game, store, ui };
