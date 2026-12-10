import * as THREE from 'three';
import { VALLEY_BOUNDS, riverCenterX, terrainHeightAt } from '../rules/valleyConfig.js';

export class PlayerController {
  constructor(scene, assets) {
    this.scene = scene;
    const entry = assets.cache.get('caretaker');
    const desiredHeight = 1.9;
    const scale = entry && entry.size.y ? desiredHeight / entry.size.y : 1;

    const spawned = assets.spawnSkinned('caretaker', { scale });
    this.root = spawned.wrapper;
    this.mixer = spawned.mixer;
    this.actions = spawned.actions;
    this.currentAction = null;

    this.root.position.set(-14.5, terrainHeightAt(-14.5, -12), -12);
    this.scene.add(this.root);

    this.keys = new Set();
    this.touchMove = { x: 0, y: 0 };
    this.velY = 0;
    this.grounded = true;
    this.interactLockUntil = 0;

    this.playAction('Idle', 0.1);
    this.bindInput();
  }

  bindInput() {
    this.onKeyDown = (e) => {
      this.keys.add(e.code);
      if (e.code === 'Space') this.triggerHop();
    };
    this.onKeyUp = (e) => {
      this.keys.delete(e.code);
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  triggerHop() {
    if (this.grounded) {
      this.velY = 6.2;
      this.grounded = false;
    }
  }

  playAction(name, fade = 0.2) {
    const next = this.actions[name] || this.actions.Idle_Neutral || this.actions.Idle;
    if (!next || next === this.currentAction) return;
    next.reset().play();
    if (this.currentAction) {
      this.currentAction.crossFadeTo(next, fade, false);
    }
    this.currentAction = next;
  }

  triggerInteractAnim() {
    this.interactLockUntil = performance.now() + 550;
    const act = this.actions.Interact || this.actions.Wave;
    if (act) {
      act.reset().setLoop(THREE.LoopOnce, 1).play();
      if (this.currentAction && this.currentAction !== act) {
        this.currentAction.crossFadeTo(act, 0.1, false);
      }
      this.currentAction = act;
    }
  }

  surfaceHeightAt(x, z) {
    const groundY = terrainHeightAt(x, z);
    const bridgeX = riverCenterX(0);
    if (Math.abs(z) < 1.55 && Math.abs(x - bridgeX) < 4.4) {
      return Math.max(groundY, 0.18);
    }
    return groundY;
  }

  update(dt, cameraYaw, paused = false) {
    if (paused) return;
    this.mixer.update(dt);

    let forward = 0;
    let strafe = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;

    forward -= this.touchMove.y;
    strafe += this.touchMove.x;

    const len = Math.hypot(forward, strafe);
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const speed = sprint ? 9.4 : 6.1;

    if (len > 0.05) {
      const nf = forward / len;
      const ns = strafe / len;
      // Compute world movement vector relative to camera yaw
      const sin = Math.sin(cameraYaw);
      const cos = Math.cos(cameraYaw);
      const moveX = (-sin * nf + cos * ns) * speed * dt;
      const moveZ = (-cos * nf - sin * ns) * speed * dt;

      const nx = THREE.MathUtils.clamp(this.root.position.x + moveX, -VALLEY_BOUNDS, VALLEY_BOUNDS);
      const nz = THREE.MathUtils.clamp(this.root.position.z + moveZ, -VALLEY_BOUNDS, VALLEY_BOUNDS);

      // Gentle shallow water wade limit outside the bridge
      this.root.position.x = nx;
      this.root.position.z = nz;

      const targetAngle = Math.atan2(moveX, moveZ);
      let diff = targetAngle - this.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.root.rotation.y += diff * Math.min(1, dt * 12);

      if (performance.now() > this.interactLockUntil) {
        this.playAction(sprint ? 'Run' : 'Walk', 0.16);
      }
    } else if (performance.now() > this.interactLockUntil) {
      this.playAction('Idle', 0.22);
    }

    // Vertical physics anchored to terrain & bridge surface
    const floorY = this.surfaceHeightAt(this.root.position.x, this.root.position.z);
    if (!this.grounded) {
      this.velY -= 18 * dt;
      this.root.position.y += this.velY * dt;
      if (this.root.position.y <= floorY) {
        this.root.position.y = floorY;
        this.velY = 0;
        this.grounded = true;
      }
    } else {
      this.root.position.y = THREE.MathUtils.lerp(this.root.position.y, floorY, Math.min(1, dt * 16));
    }
  }

  getPosition() {
    return this.root.position;
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }
}
