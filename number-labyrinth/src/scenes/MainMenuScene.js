export class MainMenuScene {
  constructor(sceneManager) {
    this.sm = sceneManager;
  }

  update(elapsed) {
    // Gentle sway behind the explorer, facing the gate and number blocks.
    // A full orbit used to push the camera inside walls and the pedestal.
    const ang = 4.7 + Math.sin(elapsed * 0.15) * 0.45;
    this.sm.camera.position.set(Math.cos(ang) * 4.8 + 0.5, 3.6, Math.sin(ang) * 4.8);
    this.sm.camera.lookAt(2.2, 1.4, -0.5);
  }
}
