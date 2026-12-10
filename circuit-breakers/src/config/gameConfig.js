import Phaser from 'phaser';

/**
 * Shared event bus connecting Phaser scenes and responsive HTML/CSS UI views.
 */
export const gameBus = new Phaser.Events.EventEmitter();

export function createPhaserConfig({ parent, scenes }) {
  return {
    type: Phaser.AUTO,
    parent,
    width: 960,
    height: 640,
    backgroundColor: '#0c1118',
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: scenes,
  };
}
