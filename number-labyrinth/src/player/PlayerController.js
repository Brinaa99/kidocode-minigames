import * as THREE from 'three';

export class PlayerController {
  constructor(scene, assets, roomBuilder, doorCtrl, elevatorCtrl) {
    this.scene = scene;
    this.rooms = roomBuilder;
    this.doors = doorCtrl;
    this.elevator = elevatorCtrl;

    const { root, mixer, actions } = assets.spawnAnimated('explorer', { scale: 1.0, skeletonClone: true });
    this.root = root;
    this.mixer = mixer;
    this.actions = actions;
    this.currentAction = null;

    this.root.position.set(-0.8, 0, 0.4);
    this.root.rotation.y = Math.PI / 2;
    this.scene.add(this.root);

    this.keys = new Set();
    this.touchMove = { x: 0, y: 0 };
    this.velY = 0;
    this.grounded = true;
    this.interactUntil = 0;

    this.playAction('Idle', 0.1);
    this.bindInput();
  }

  bindInput() {
    this.onKeyDown = (e) => {
      this.keys.add(e.code);
      if (e.code === 'Space') this.jump();
    };
    this.onKeyUp = (e) => {
      this.keys.delete(e.code);
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  jump() {
    if (this.grounded) {
      this.velY = 6.4;
      this.grounded = false;
    }
  }

  playAction(name, fade = 0.18) {
    const next = this.actions[name] || this.actions.Idle_Neutral || this.actions.Idle;
    if (!next || next === this.currentAction) return;
    next.reset().play();
    if (this.currentAction) {
      this.currentAction.crossFadeTo(next, fade, false);
    }
    this.currentAction = next;
  }

  triggerInteractAnim() {
    this.interactUntil = performance.now() + 500;
    const act = this.actions.Interact || this.actions.Wave;
    if (act) {
      act.reset().setLoop(THREE.LoopOnce, 1).play();
      if (this.currentAction && this.currentAction !== act) {
        this.currentAction.crossFadeTo(act, 0.1, false);
      }
      this.currentAction = act;
    }
  }

  getFloorAt(x, y, z) {
    const candidates = [...this.rooms.staticWalkBoxes, this.elevator.getWalkBox()];
    let bestY = null;
    for (const box of candidates) {
      if (x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ) {
        if (Math.abs(box.floorY - y) < 1.35) {
          if (bestY === null || Math.abs(box.floorY - y) < Math.abs(bestY - y)) {
            bestY = box.floorY;
          }
        }
      }
    }
    return bestY;
  }

  canStandAt(x, y, z) {
    if (this.doors.isBlocked(x, y, z)) return false;
    return this.getFloorAt(x, y, z) !== null;
  }

  update(dt, cameraYaw, paused = false) {
    if (paused) return;
    this.mixer.update(dt);

    // Sync player smoothly to moving elevator deck
    const onElev = this.elevator.isInsidePlatform(this.root.position.x, this.root.position.z);
    if (onElev && this.grounded) {
      this.root.position.y = this.elevator.currentY;
    }

    let forward = 0;
    let strafe = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;

    forward -= this.touchMove.y;
    strafe += this.touchMove.x;

    const mag = Math.hypot(forward, strafe);
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const speed = sprint ? 7.6 : 5.0;

    if (mag > 0.05) {
      const nf = forward / mag;
      const ns = strafe / mag;
      const sin = Math.sin(cameraYaw);
      const cos = Math.cos(cameraYaw);
      const dx = (-sin * nf + cos * ns) * speed * dt;
      const dz = (-cos * nf - sin * ns) * speed * dt;

      const curX = this.root.position.x;
      const curY = this.root.position.y;
      const curZ = this.root.position.z;

      if (this.canStandAt(curX + dx, curY, curZ + dz)) {
        this.root.position.x += dx;
        this.root.position.z += dz;
      } else if (this.canStandAt(curX + dx, curY, curZ)) {
        this.root.position.x += dx;
      } else if (this.canStandAt(curX, curY, curZ + dz)) {
        this.root.position.z += dz;
      }

      const movedX = this.root.position.x - curX;
      const movedZ = this.root.position.z - curZ;
      if (Math.hypot(movedX, movedZ) > 0.001) {
        const ang = Math.atan2(movedX, movedZ);
        let diff = ang - this.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.root.rotation.y += diff * Math.min(1, dt * 12);
      }

      if (performance.now() > this.interactUntil) {
        this.playAction(sprint ? 'Run' : 'Walk', 0.14);
      }
    } else if (performance.now() > this.interactUntil) {
      this.playAction('Idle', 0.2);
    }

    // Vertical gravity & landing cleanly on floor/elevator
    const floorY = this.getFloorAt(this.root.position.x, this.root.position.y, this.root.position.z);
    if (!this.grounded) {
      this.velY -= 18 * dt;
      this.root.position.y += this.velY * dt;
      if (floorY !== null && this.root.position.y <= floorY) {
        this.root.position.y = floorY;
        this.velY = 0;
        this.grounded = true;
      }
    } else if (floorY !== null) {
      this.root.position.y = floorY;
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
