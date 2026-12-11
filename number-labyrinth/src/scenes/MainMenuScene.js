export class MainMenuScene {
  constructor(sceneManager) {
    this.sm = sceneManager;
  }

  update(elapsed) {
    // Showcase Forgotten Entrance Starting Chamber & Entry Gate cleanly
    const ang = elapsed * 0.22;
    this.sm.camera.position.set(Math.cos(ang) * 4.8 + 0.5, 3.6, Math.sin(ang) * 4.8);
    this.sm.camera.lookAt(2.2, 1.4, -0.5);
  }
}
