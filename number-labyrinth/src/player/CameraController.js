import * as THREE from 'three';

export class CameraController {
  constructor(camera, domElement, roomBuilder = null, elevatorCtrl = null) {
    this.camera = camera;
    this.domElement = domElement;
    this.rooms = roomBuilder;
    this.elevator = elevatorCtrl;
    this.yaw = -0.65;
    this.pitch = 0.42;
    this.distance = 4.3;
    this.sensitivity = 1.0;
    this.lookTarget = new THREE.Vector3(-0.8, 1.35, 0.4);
    this.initialized = false;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.bind();
  }

  bind() {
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
      this.yaw -= dx * 0.0065 * this.sensitivity;
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0045 * this.sensitivity, 0.2, 0.72);
    };
    this.onUp = () => {
      this.dragging = false;
    };
    this.onWheel = (e) => {
      if (e.target !== this.domElement) return;
      this.distance = THREE.MathUtils.clamp(this.distance + e.deltaY * 0.005, 4.2, 10.5);
    };
    window.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    window.addEventListener('wheel', this.onWheel, { passive: true });
  }

  isInsideChamber(x, z, playerY) {
    if (!this.rooms) return true;
    const boxes = [...this.rooms.staticWalkBoxes];
    if (this.elevator) boxes.push(this.elevator.getWalkBox());
    for (const b of boxes) {
      if (Math.abs(b.floorY - playerY) > 2.2) continue;
      // Keep camera safely inside inner stone wall thickness
      if (x >= b.minX + 0.55 && x <= b.maxX - 0.55 && z >= b.minZ + 0.55 && z <= b.maxZ - 0.55) {
        return true;
      }
    }
    return false;
  }

  update(playerPos, dt) {
    const desiredLook = new THREE.Vector3(playerPos.x, playerPos.y + 1.35, playerPos.z);
    if (!this.initialized) {
      this.lookTarget.copy(desiredLook);
    } else {
      this.lookTarget.lerp(desiredLook, 1 - Math.exp(-9 * dt));
    }

    const dirX = Math.sin(this.yaw) * Math.cos(this.pitch);
    const dirY = Math.sin(this.pitch);
    const dirZ = Math.cos(this.yaw) * Math.cos(this.pitch);

    let safeDist = this.distance;
    const steps = 16;
    for (let i = 1; i <= steps; i += 1) {
      const t = (i / steps) * this.distance;
      const px = this.lookTarget.x + dirX * t;
      const pz = this.lookTarget.z + dirZ * t;
      if (!this.isInsideChamber(px, pz, playerPos.y)) {
        safeDist = Math.max(1.4, ((i - 1) / steps) * this.distance - 0.2);
        break;
      }
    }

    const desiredPos = new THREE.Vector3(
      this.lookTarget.x + dirX * safeDist,
      Math.min(playerPos.y + 3.65, this.lookTarget.y + dirY * safeDist),
      this.lookTarget.z + dirZ * safeDist
    );
    if (!this.initialized) {
      this.camera.position.copy(desiredPos);
      this.initialized = true;
    } else {
      this.camera.position.lerp(desiredPos, 1 - Math.exp(-10 * dt));
    }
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
