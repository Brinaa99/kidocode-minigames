import Phaser from 'phaser';
import './styles/main.css';
import { ProgressStore } from './rules/progressStore.js';
import { AudioSystem } from './systems/AudioSystem.js';
import BootScene from './scenes/BootScene.js';
import MenuScene from './scenes/MenuScene.js';
import PlayScene from './scenes/PlayScene.js';
import { UiShell } from './ui/UiShell.js';

const store = new ProgressStore();
const audio = new AudioSystem(store);

const appEl = document.getElementById('app');
const hostEl = document.getElementById('game-host');
const uiRoot = document.getElementById('ui-root');

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: hostEl,
  width: 960,
  height: 540,
  backgroundColor: '#0f172a',
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 1350 },
      debug: false,
    },
  },
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, MenuScene, PlayScene],
});

game.registry.set('store', store);
game.registry.set('audio', audio);

const ui = new UiShell({ game, store, audio, root: uiRoot, appEl });
ui.render();

window.__SKYHOP__ = { game, store, ui };
