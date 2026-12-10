import * as THREE from 'three';
import { terrainHeightAt } from '../rules/valleyConfig.js';

export class CameraController {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;
    this.yaw = -0.55;
    this.pitch = 0.42;
    this.distance = 10.5;
    this.lookTarget = new THREE.Vector3(-15, 1.8, -13);
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.bindEvents();
  }

  bindEvents() {
    this.onDown = (e) => {
      if (e.target !== this.domElement) return;
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    };
    this.onMove = (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.yaw -= dx * 0.0065;
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.005, 0.16, 1.05);
    };
    this.onUp = () => {
      this.dragging = false;
    };
    this.onWheel = (e) => {
      if (e.target !== this.domElement) return;
      this.distance = THREE.MathUtils.clamp(this.distance + e.deltaY * 0.007, 5.5, 22);
    };

    window.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    window.addEventListener('wheel', this.onWheel, { passive: true });
  }

  update(playerPos, dt) {
    const desiredLook = new THREE.Vector3(playerPos.x, playerPos.y + 1.55, playerPos.z);
    this.lookTarget.lerp(desiredLook, 1 - Math.exp(-8 * dt));

    const horiz = Math.cos(this.pitch) * this.distance;
    const vert = Math.sin(this.pitch) * this.distance;
    const camX = this.lookTarget.x + Math.sin(this.yaw) * horiz;
    const camZ = this.lookTarget.z + Math.cos(this.yaw) * horiz;
    const groundY = terrainHeightAt(camX, camZ);
    const camY = Math.max(groundY + 1.4, this.lookTarget.y + vert);

    const desiredPos = new THREE.Vector3(camX, camY, camZ);
    this.camera.position.lerp(desiredPos, 1 - Math.exp(-10 * dt));
    this.camera.lookAt(this.lookTarget);
  }

  dispose() {
    window.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    window.removeEventListener('wheel', this.onWheel);
  }
}
