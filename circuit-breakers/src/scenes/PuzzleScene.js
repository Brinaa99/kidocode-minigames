import Phaser from 'phaser';
import { DIRECTIONS, TILE_TYPES, getLevelById } from '../config/levels.js';
import { gameBus } from '../config/gameConfig.js';
import { createInitialSimulationState } from '../engine/RobotState.js';
import { compileProgram, executeSingleStep } from '../engine/CommandEngine.js';
import { evaluateCompletion } from '../engine/PuzzleValidator.js';
import { RobotController } from '../controllers/RobotController.js';

const CONVEYOR_ROTATION = {
  [DIRECTIONS.EAST]: 0,
  [DIRECTIONS.SOUTH]: Math.PI / 2,
  [DIRECTIONS.WEST]: Math.PI,
  [DIRECTIONS.NORTH]: -Math.PI / 2,
};

export default class PuzzleScene extends Phaser.Scene {
  constructor() {
    super('PuzzleScene');
    this.level = null;
    this.simState = null;
    this.robotCtrl = null;
    this.boardContainer = null;
    this.previewGraphics = null;
    this.previewMarkers = null;
    this.coordLabels = [];
    this.collectibleSprites = new Map();
    this.spinningProps = [];
    this.deliveryGlow = null;
    this.tileSize = 64;
    this.runToken = 0;
    this.isExecuting = false;
    this.queuedCommands = [];
  }

  init(data = {}) {
    this.level = getLevelById(data.levelId || 1);
    this.simState = createInitialSimulationState(this.level);
    this.runToken += 1;
    this.isExecuting = false;
    this.queuedCommands = [];
  }

  create() {
    this.audio = this.registry.get('audio');
    this.store = this.registry.get('store');

    this.buildBoard();
    this.bindBusEvents();

    this.onResize = () => {
      if (this.scene.isActive('PuzzleScene')) {
        this.layoutBoard();
      }
    };
    this.scale.on('resize', this.onResize);

    this.events.once('shutdown', () => {
      this.runToken += 1;
      this.scale.off('resize', this.onResize);
      this.unbindBusEvents();
      if (this.robotCtrl) {
        this.robotCtrl.destroy();
        this.robotCtrl = null;
      }
    });

    gameBus.emit('puzzle:ready', {
      level: this.level,
      state: this.simState,
    });
  }

  bindBusEvents() {
    this.onRunProgram = ({ commands }) => this.executeProgram(commands);
    this.onResetBoard = () => this.resetSimulation(true);
    this.onQueueUpdated = ({ commands }) => {
      this.queuedCommands = commands || [];
      this.drawPreviewPath(this.queuedCommands);
    };
    this.onSettingsChanged = () => this.refreshCoordVisibility();

    gameBus.on('cmd:run', this.onRunProgram);
    gameBus.on('cmd:reset', this.onResetBoard);
    gameBus.on('queue:updated', this.onQueueUpdated);
    gameBus.on('settings:changed', this.onSettingsChanged);
  }

  unbindBusEvents() {
    gameBus.off('cmd:run', this.onRunProgram);
    gameBus.off('cmd:reset', this.onResetBoard);
    gameBus.off('queue:updated', this.onQueueUpdated);
    gameBus.off('settings:changed', this.onSettingsChanged);
  }

  computeTileSize() {
    const { width, height } = this.scale;
    const totalCols = this.level.cols + 2;
    const totalRows = this.level.rows + 2;
    const padX = 28;
    const padY = 24;
    const maxTileW = Math.floor((width - padX) / totalCols);
    const maxTileH = Math.floor((height - padY) / totalRows);
    return Phaser.Math.Clamp(Math.min(maxTileW, maxTileH), 40, 88);
  }

  gridToLocal(gx, gy) {
    return {
      x: (gx + 1.5) * this.tileSize,
      y: (gy + 1.5) * this.tileSize,
    };
  }

  addTileBadge(x, y, text, bgColor = 0x0f172a, textColor = '#e2e8f0') {
    const tagBg = this.add
      .rectangle(x, y, text.length * 6.8 + 10, 14, bgColor, 0.9)
      .setStrokeStyle(1, 0x475569, 0.85);
    const tagTxt = this.add
      .text(x, y, text, {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '9px',
        fontStyle: 'bold',
        color: textColor,
      })
      .setOrigin(0.5);
    this.boardContainer.add([tagBg, tagTxt]);
  }

  buildBoard() {
    if (this.boardContainer) {
      this.boardContainer.destroy(true);
    }
    this.coordLabels = [];
    this.collectibleSprites.clear();
    this.spinningProps = [];

    this.tileSize = 64;
    const ts = this.tileSize;
    const totalW = (this.level.cols + 2) * ts;
    const totalH = (this.level.rows + 2) * ts;

    this.boardContainer = this.add.container(0, 0);

    const backdrop = this.add
      .rectangle(totalW / 2, totalH / 2, totalW + 16, totalH + 16, 0x090d14, 0.96)
      .setStrokeStyle(3, 0x334155, 0.9);
    this.boardContainer.add(backdrop);

    // 1. Dimmed outer industrial frame so playable path pops cleanly
    for (let py = -1; py <= this.level.rows; py += 1) {
      for (let px = -1; px <= this.level.cols; px += 1) {
        const isPerimeter =
          px === -1 || py === -1 || px === this.level.cols || py === this.level.rows;
        if (!isPerimeter) continue;

        const wx = (px + 1.5) * ts;
        const wy = (py + 1.5) * ts;
        const wall = this.add
          .image(wx, wy, 'wall_steel_center')
          .setDisplaySize(ts, ts)
          .setTint(0x64748b);
        this.boardContainer.add(wall);

        if (py === -1 && px >= 0 && px < this.level.cols) {
          const pipeKey = px === 2 || px === 4 ? 'pipe_valve' : 'pipe_h';
          const pipe = this.add.image(wx, wy, pipeKey).setDisplaySize(ts, ts).setAlpha(0.75);
          this.boardContainer.add(pipe);
        }
        if (py === -1 && (px === 1 || px === 5)) {
          const lamp = this.add.image(wx, wy + ts * 0.25, 'ceiling_lamp').setDisplaySize(ts, ts);
          const glow = this.add
            .image(wx, wy + ts * 1.1, 'fx_light_1')
            .setScale(0.45)
            .setTint(0xfef08a)
            .setAlpha(0.16)
            .setBlendMode(Phaser.BlendModes.ADD);
          this.boardContainer.add([lamp, glow]);
        }
      }
    }

    // 2. Render playable grid tiles with crisp floor-vs-wall separation
    const showCoords = this.store.getSettings().showCoordinates;
    for (let y = 0; y < this.level.rows; y += 1) {
      for (let x = 0; x < this.level.cols; x += 1) {
        const tileData = this.simState.grid[y][x];
        const pos = this.gridToLocal(x, y);

        if (tileData.type === TILE_TYPES.WALL) {
          const wallImg = this.add
            .image(pos.x, pos.y, 'wall_tech_block')
            .setDisplaySize(ts, ts)
            .setTint(0x7c8ea6);
          this.boardContainer.add(wallImg);
          continue;
        }

        // Crisp readable floor tile
        const floorImg = this.add.image(pos.x, pos.y, 'floor_panel').setDisplaySize(ts, ts);
        const gridOutline = this.add
          .rectangle(pos.x, pos.y, ts, ts)
          .setStrokeStyle(1.2, 0x38bdf8, 0.22);
        this.boardContainer.add([floorImg, gridOutline]);

        if (tileData.type === TILE_TYPES.CRATE) {
          const crateImg = this.add.image(pos.x, pos.y, 'crate_metal').setDisplaySize(ts * 0.94, ts * 0.94);
          this.boardContainer.add(crateImg);
        } else if (tileData.type === TILE_TYPES.CONVEYOR) {
          const beltHighlight = this.add
            .rectangle(pos.x, pos.y, ts - 4, ts - 4, 0xf59e0b, 0.12)
            .setStrokeStyle(1.5, 0xf59e0b, 0.55);
          const beltSprite = this.add
            .sprite(pos.x, pos.y + ts * 0.14, 'conveyor_mid_0')
            .setDisplaySize(ts, ts)
            .play('conveyor-mid');
          const arrow = this.add
            .triangle(pos.x, pos.y - ts * 0.14, -7, -6, 9, 0, -7, 6, 0xfacc15, 0.95)
            .setStrokeStyle(1, 0x451a03, 0.9)
            .setRotation(CONVEYOR_ROTATION[tileData.dir] ?? 0);
          this.tweens.add({
            targets: arrow,
            x: pos.x + (tileData.dir === DIRECTIONS.EAST ? 6 : tileData.dir === DIRECTIONS.WEST ? -6 : 0),
            y: pos.y - ts * 0.14 + (tileData.dir === DIRECTIONS.SOUTH ? 6 : tileData.dir === DIRECTIONS.NORTH ? -6 : 0),
            duration: 500,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
          this.boardContainer.add([beltHighlight, beltSprite, arrow]);
          this.addTileBadge(pos.x, pos.y + ts * 0.36, 'BELT', 0x78350f, '#fef08a');
        } else if (tileData.type === TILE_TYPES.DELIVERY) {
          const padRing = this.add
            .rectangle(pos.x, pos.y, ts - 4, ts - 4, 0x22c55e, 0.14)
            .setStrokeStyle(2, 0x4ade80, 0.75);
          const station = this.add
            .image(pos.x, pos.y - 2, 'station_teleporter')
            .setDisplaySize(ts * 0.86, ts * 0.86);
          this.deliveryGlow = this.add
            .image(pos.x, pos.y, 'fx_light_2')
            .setScale(0.28)
            .setTint(0x4ade80)
            .setAlpha(0.35)
            .setBlendMode(Phaser.BlendModes.ADD);
          this.tweens.add({
            targets: this.deliveryGlow,
            alpha: 0.65,
            scale: 0.34,
            duration: 900,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
          this.boardContainer.add([padRing, this.deliveryGlow, station]);
          this.addTileBadge(pos.x, pos.y + ts * 0.36, 'GOAL', 0x14532d, '#bbf7d0');
        }

        if (x === this.level.start.x && y === this.level.start.y) {
          const startPad = this.add
            .image(pos.x, pos.y + ts * 0.06, 'checkpoint_on')
            .setDisplaySize(ts * 0.68, ts * 0.68)
            .setAlpha(0.85);
          this.boardContainer.add(startPad);
          this.addTileBadge(pos.x, pos.y + ts * 0.36, 'START', 0x0c4a6e, '#bae6fd');
        }

        if (!tileData.blocked) {
          const coordText = this.add
            .text(pos.x - ts * 0.44, pos.y - ts * 0.44, `${x},${y}`, {
              fontFamily: 'monospace',
              fontSize: '10px',
              color: '#cbd5e1',
            })
            .setAlpha(0.75)
            .setVisible(showCoords);
          this.coordLabels.push(coordText);
          this.boardContainer.add(coordText);
        }
      }
    }

    // 3. Wall decorations
    for (const dec of this.level.decorations || []) {
      const pos = this.gridToLocal(dec.x, dec.y);
      let node;
      if (dec.animated === 'alarm') {
        node = this.add
          .sprite(pos.x, pos.y, 'alarm_light_sheet')
          .setDisplaySize(ts * 0.85, ts * 0.85)
          .play('alarm-blink');
      } else {
        node = this.add.image(pos.x, pos.y, dec.sprite).setDisplaySize(ts * 0.86, ts * 0.86);
      }
      if (dec.spin) {
        this.spinningProps.push(node);
      }
      this.boardContainer.add(node);
    }

    // 4. Collectible components
    for (const item of this.simState.collectibles) {
      const pos = this.gridToLocal(item.x, item.y);
      const cellRing = this.add
        .rectangle(pos.x, pos.y, ts - 6, ts - 6, 0x38bdf8, 0.1)
        .setStrokeStyle(1.5, 0x38bdf8, 0.55);
      const glow = this.add
        .image(pos.x, pos.y, 'fx_light_1')
        .setScale(0.24)
        .setTint(0x38bdf8)
        .setAlpha(0.55)
        .setBlendMode(Phaser.BlendModes.ADD);
      const sprite = this.add
        .image(pos.x, pos.y - 3, `item_${item.kind}`)
        .setDisplaySize(ts * 0.64, ts * 0.64);
      this.tweens.add({
        targets: sprite,
        y: pos.y - 9,
        duration: 720,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.boardContainer.add([cellRing, glow, sprite]);
      this.addTileBadge(pos.x, pos.y + ts * 0.36, 'CELL', 0x0c4a6e, '#bae6fd');
      this.collectibleSprites.set(item.id, { sprite, glow, cellRing });
    }

    // 5. Dry-run Ghost Path Preview layer
    this.previewGraphics = this.add.graphics().setDepth(24);
    this.previewMarkers = this.add.container(0, 0).setDepth(25);
    this.boardContainer.add([this.previewGraphics, this.previewMarkers]);

    // 6. RobotController
    this.robotCtrl = new RobotController(
      this,
      (gx, gy) => this.gridToLocal(gx, gy),
      ts,
      this.audio
    );
    this.boardContainer.add(this.robotCtrl.container);
    this.robotCtrl.snapToState(this.simState.robot);

    this.layoutBoard();
  }

  drawPreviewPath(commands) {
    if (!this.previewGraphics || !this.previewMarkers) return;
    this.previewGraphics.clear();
    this.previewMarkers.removeAll(true);

    if (!commands || commands.length === 0 || this.isExecuting) return;

    const dryState = createInitialSimulationState(this.level);
    const compiled = compileProgram(commands);
    const points = [{ ...this.gridToLocal(dryState.robot.x, dryState.robot.y), status: 'ok' }];

    for (const step of compiled) {
      const res = executeSingleStep(dryState, step);
      const pt = this.gridToLocal(dryState.robot.x, dryState.robot.y);
      if (!res.ok) {
        points.push({ ...pt, status: 'fail' });
        break;
      }
      points.push({ ...pt, status: 'ok' });
    }

    this.previewGraphics.lineStyle(3, 0x38bdf8, 0.55);
    for (let i = 0; i < points.length - 1; i += 1) {
      const a = points[i];
      const b = points[i + 1];
      if (a.x === b.x && a.y === b.y) continue;
      this.previewGraphics.lineStyle(3, b.status === 'fail' ? 0xef4444 : 0x38bdf8, 0.65);
      this.previewGraphics.beginPath();
      this.previewGraphics.moveTo(a.x, a.y);
      this.previewGraphics.lineTo(b.x, b.y);
      this.previewGraphics.strokePath();
    }

    const last = points[points.length - 1];
    if (last.status === 'fail') {
      const mark = this.add
        .text(last.x, last.y, '✕', {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#f87171',
        })
        .setOrigin(0.5);
      this.previewMarkers.add(mark);
    } else {
      const dot = this.add
        .circle(last.x, last.y, 7, dryState.deliveredCount >= dryState.requiredDeliveries ? 0x4ade80 : 0x38bdf8, 0.85)
        .setStrokeStyle(2, 0xf8fafc, 0.9);
      this.previewMarkers.add(dot);
    }
  }

  layoutBoard() {
    if (!this.boardContainer) return;
    const targetTile = this.computeTileSize();
    const scaleFactor = targetTile / this.tileSize;
    const totalW = (this.level.cols + 2) * this.tileSize * scaleFactor;
    const totalH = (this.level.rows + 2) * this.tileSize * scaleFactor;

    this.boardContainer.setScale(scaleFactor);
    this.boardContainer.setPosition(
      Math.round((this.scale.width - totalW) / 2),
      Math.round((this.scale.height - totalH) / 2)
    );
  }

  refreshCoordVisibility() {
    const visible = this.store.getSettings().showCoordinates;
    for (const lbl of this.coordLabels) {
      lbl.setVisible(visible);
    }
  }

  resetSimulation(emitEvent = true) {
    this.runToken += 1;
    this.isExecuting = false;
    this.simState = createInitialSimulationState(this.level);

    for (const item of this.simState.collectibles) {
      const visuals = this.collectibleSprites.get(item.id);
      if (visuals) {
        visuals.sprite.setVisible(true);
        visuals.glow.setVisible(true);
      }
    }

    if (this.deliveryGlow) {
      this.deliveryGlow.setTint(0x4ade80);
    }

    this.robotCtrl.snapToState(this.simState.robot);
    this.drawPreviewPath(this.queuedCommands);
    if (emitEvent) {
      gameBus.emit('exec:reset', { state: this.simState });
    }
  }

  async executeProgram(commands) {
    if (this.isExecuting) return;

    this.queuedCommands = commands || [];
    this.resetSimulation(false);
    const token = this.runToken;

    if (!commands || commands.length === 0) {
      const emptyRes = {
        victory: false,
        reason: 'Instruction queue is empty. Add commands before pressing Run.',
        failedCommandIndex: -1,
      };
      this.audio.playError();
      gameBus.emit('exec:finished', emptyRes);
      return;
    }

    this.isExecuting = true;
    this.drawPreviewPath([]); // Hide ghost preview while robot runs live
    this.simState.status = 'RUNNING';
    const compiled = compileProgram(commands);

    for (let i = 0; i < compiled.length; i += 1) {
      if (token !== this.runToken) return;

      const stepEntry = compiled[i];
      gameBus.emit('exec:step', {
        queueIndex: stepEntry.queueIndex,
        stepsExecuted: i + 1,
      });

      const stepResult = executeSingleStep(this.simState, stepEntry);

      for (const ev of stepResult.events) {
        if (ev.type === 'PICK_UP') {
          const visuals = this.collectibleSprites.get(ev.itemId);
          if (visuals) {
            visuals.sprite.setVisible(false);
            visuals.glow.setVisible(false);
          }
        }
      }

      const speedSetting = this.store.getSettings().speed;
      const stepDelay = speedSetting === 'fast' ? 185 : 340;
      await this.robotCtrl.playStepEvents(stepResult.events, this.simState.robot, stepDelay);
      if (token !== this.runToken) return;

      gameBus.emit('exec:state', { state: this.simState });

      if (!stepResult.ok) {
        this.isExecuting = false;
        const failOutcome = evaluateCompletion(this.simState, this.level, commands.length);
        gameBus.emit('exec:finished', failOutcome);
        return;
      }

      if (this.simState.deliveredCount >= this.simState.requiredDeliveries) {
        break;
      }

      await this.waitMs(speedSetting === 'fast' ? 70 : 140);
      if (token !== this.runToken) return;
    }

    this.isExecuting = false;
    const finalResult = evaluateCompletion(this.simState, this.level, commands.length);

    if (finalResult.victory) {
      if (this.deliveryGlow) {
        this.deliveryGlow.setTint(0x38bdf8);
      }
      this.store.recordVictory(this.level.id, finalResult);
    } else {
      this.audio.playError();
    }

    gameBus.emit('exec:finished', finalResult);
  }

  waitMs(ms) {
    return new Promise((resolve) => {
      this.time.delayedCall(ms, resolve);
    });
  }

  update(_time, delta) {
    const dt = delta / 1000;
    for (const prop of this.spinningProps) {
      prop.rotation += 1.2 * dt;
    }
  }
}
