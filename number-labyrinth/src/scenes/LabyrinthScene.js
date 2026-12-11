import { DoorController } from '../environment/DoorController.js';
import { ElevatorController } from '../environment/ElevatorController.js';
import { RoomBuilder } from '../environment/RoomBuilder.js';
import { PlayerController } from '../player/PlayerController.js';
import { PlayerInteraction } from '../player/PlayerInteraction.js';
import { CameraController } from '../player/CameraController.js';

export class LabyrinthScene {
  constructor(sceneManager, assets, puzzles) {
    this.sm = sceneManager;
    this.doors = new DoorController(this.sm.scene, assets);
    this.elevator = new ElevatorController(this.sm.scene, assets, { x: 40, z: 0 });
    this.rooms = new RoomBuilder(this.sm.scene, assets, this.doors, this.elevator, puzzles);
    this.rooms.build();

    this.player = new PlayerController(this.sm.scene, assets, this.rooms, this.doors, this.elevator);
    this.interaction = new PlayerInteraction(this.rooms);
    this.cameraCtrl = new CameraController(this.sm.camera, this.sm.canvas, this.rooms, this.elevator);
  }

  update(dt, elapsed, paused) {
    this.doors.update(dt, elapsed);
    this.elevator.update(dt, elapsed);
    this.rooms.update(dt, elapsed);

    if (!paused) {
      this.player.update(dt, this.cameraCtrl.yaw, false);
      const pos = this.player.getPosition();
      this.sm.focusShadowAround(pos);
      this.cameraCtrl.update(pos, dt);
    }
  }

  dispose() {
    this.player.dispose();
    this.cameraCtrl.dispose();
  }
}
