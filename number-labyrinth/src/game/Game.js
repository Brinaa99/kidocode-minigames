import * as THREE from 'three';
import { GameState } from './GameState.js';
import { SceneManager } from './SceneManager.js';
import { AssetLoader } from '../assets/AssetLoader.js';
import { PuzzleManager } from '../puzzles/PuzzleManager.js';
import { AudioManager } from '../systems/AudioManager.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { MainMenuScene } from '../scenes/MainMenuScene.js';
import { LabyrinthScene } from '../scenes/LabyrinthScene.js';
import { HUD } from '../ui/HUD.js';

export class Game {
  constructor(canvas, uiRoot, appEl) {
    this.appEl = appEl;
    this.state = new GameState();
    this.sceneMgr = new SceneManager(canvas);
    this.assets = new AssetLoader();
    this.puzzles = new PuzzleManager(404);
    this.audio = new AudioManager();
    this.progress = new ProgressManager();

    this.menuScene = new MainMenuScene(this.sceneMgr);
    this.labyrinth = null;
    this.nearestItem = null;
    this.freeExplore = false;

    this.hud = new HUD(uiRoot, {
      getState: () => this.state,
      onNewGame: () => this.startGame(false),
      onContinueGame: () => this.startGame(true),
      onRestart: () => {
        this.progress.clear();
        window.location.hash = '#play';
        window.location.reload();
      },
      onMainMenu: () => {
        window.location.hash = '';
        window.location.reload();
      },
      onToggleFullscreen: () => this.toggleFullscreen(),
      onTogglePause: () => this.togglePause(),
      onOpenSettings: () => {
        this.hud.activeModal = 'settings';
        this.renderHud();
      },
      onVolumeChange: (v) => {
        this.state.settings.volume = v;
        this.audio.setVolume(v);
      },
      onMuteToggle: () => {
        this.state.settings.muted = !this.state.settings.muted;
        this.audio.setMuted(this.state.settings.muted);
      },
      onSensitivityChange: (s) => {
        this.state.settings.cameraSensitivity = s;
        if (this.labyrinth) this.labyrinth.cameraCtrl.sensitivity = s;
      },
      onTouchMove: (x, y) => {
        if (this.labyrinth) this.labyrinth.player.touchMove = { x, y };
      },
      onTouchJump: () => {
        this.labyrinth?.player.jump();
      },
      onTriggerItem: (item) => this.handleInteract(item),
      onSequenceAttempt: (puzzle, value, modalEl) => this.handleSequenceAttempt(puzzle, value, modalEl),
      onElevatorMove: (puzzle, delta) => this.handleElevatorMove(puzzle, delta),
      onAlgebraStep: (puzzle, idx, delta) => this.handleAlgebraStep(puzzle, idx, delta),
      onAlgebraVerify: (puzzle) => this.handleAlgebraVerify(puzzle),
      onClosePuzzleModal: () => this.closePuzzleModal(),
      onContinueFree: () => {
        this.freeExplore = true;
        this.state.screen = 'PLAY';
        this.renderHud();
      },
    });

    this.bindGlobalKeys();
  }

  bindGlobalKeys() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyE' && this.state.screen === 'PLAY' && !this.hud.activeModal) {
        if (this.nearestItem) this.handleInteract(this.nearestItem);
      } else if (e.code === 'Escape') {
        if (this.hud.activeModal) {
          this.closePuzzleModal();
        } else if (this.state.screen === 'PLAY' || this.state.screen === 'PAUSE') {
          this.togglePause();
        }
      }
    });
    document.addEventListener('fullscreenchange', () => {
      this.hud.fullscreen = Boolean(document.fullscreenElement);
      this.renderHud();
    });
  }

  async toggleFullscreen() {
    try {
      if (!document.fullscreenElement) await this.appEl.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      // ignore unsupported
    }
    this.hud.fullscreen = Boolean(document.fullscreenElement);
    this.renderHud();
  }

  togglePause() {
    if (this.state.screen === 'PLAY') {
      this.state.screen = 'PAUSE';
      this.hud.activeModal = null;
    } else if (this.state.screen === 'PAUSE') {
      this.state.screen = 'PLAY';
      this.hud.activeModal = null;
    }
    this.renderHud();
  }

  renderHud() {
    const saved = this.progress.load();
    this.hud.render(this.state, {
      hasSave: Boolean(saved),
      playerPos: this.labyrinth?.player.getPosition() || null,
    });
  }

  startGame(fromSave = false) {
    this.audio.ensure();
    this.audio.playClick();
    if (!fromSave) {
      this.progress.clear();
    } else {
      const saved = this.progress.load();
      if (saved) this.restoreProgress(saved);
    }
    this.state.screen = 'PLAY';
    this.renderHud();
  }

  restoreProgress(saved) {
    this.state.relicsCollected = saved.relicsCollected || 0;
    this.state.elapsedSeconds = saved.elapsedSeconds || 0;
    for (const pid of saved.puzzlesSolved || []) {
      if (!this.state.puzzlesSolved.includes(pid)) {
        this.state.puzzlesSolved.push(pid);
      }
      const p = this.puzzles.get(pid);
      if (p && p.data?.answer !== undefined) {
        p.attempt(p.data.answer);
        this.labyrinth.rooms.markSequenceSolved(pid, p.data.answer);
      } else if (p && pid === 'algebra_vault') {
        p.values = p.data.locks.map((l) => l.answer);
        p.verify();
        this.labyrinth.rooms.updateWheelAngles(p.values);
        this.labyrinth.rooms.openChest('vault');
      }
    }
    for (const did of saved.doorsOpened || []) {
      if (!this.state.doorsOpened.includes(did)) {
        this.state.doorsOpened.push(did);
      }
      this.labyrinth.doors.openDoor(did, true);
    }
    this.updateObjective();
  }

  handleInteract(item) {
    this.audio.ensure();
    this.labyrinth.player.triggerInteractAnim();

    if (item.kind === 'relic') {
      this.collectRelic(item);
      return;
    }
    if (item.kind === 'map') {
      this.audio.playClick();
      this.hud.activeModal = 'map';
      this.hud.activePuzzle = null;
      this.renderHud();
      return;
    }
    if (item.kind === 'sequence') {
      this.audio.playClick();
      this.hud.activeModal = 'sequence';
      this.hud.activePuzzle = this.puzzles.get(item.puzzleId);
      this.renderHud();
      return;
    }
    if (item.kind === 'elevator') {
      this.audio.playClick();
      this.hud.activeModal = 'elevator';
      this.hud.activePuzzle = this.puzzles.get('integer_elevator');
      this.renderHud();
      return;
    }
    if (item.kind === 'algebra') {
      this.audio.playClick();
      this.hud.activeModal = 'algebra';
      this.hud.activePuzzle = this.puzzles.get('algebra_vault');
      this.renderHud();
      return;
    }
    if (item.kind === 'exit') {
      this.completeArea();
    }
  }

  closePuzzleModal() {
    this.hud.activeModal = null;
    this.hud.activePuzzle = null;
    this.renderHud();
  }

  handleSequenceAttempt(puzzle, value, modalEl) {
    const res = puzzle.attempt(value);
    const fb = modalEl.querySelector('#seq-fb');
    if (!res.ok) {
      this.audio.playError();
      if (fb) fb.textContent = res.feedback;
      return;
    }

    this.audio.playSolve();
    this.labyrinth.rooms.markSequenceSolved(puzzle.data.id, value);
    if (!this.state.puzzlesSolved.includes(puzzle.data.id)) {
      this.state.puzzlesSolved.push(puzzle.data.id);
    }

    if (puzzle.data.id === 'entry_seal') {
      this.openDoor('door_entry');
      this.labyrinth.rooms.revealRelic('relic_1');
      this.hud.showToast('Entry Gate Unlocked!', 'ok');
    } else if (this.puzzles.get('seq_chamber_1').solved && this.puzzles.get('seq_chamber_2').solved) {
      this.openDoor('door_sequence');
      this.labyrinth.rooms.revealRelic('relic_2');
      this.hud.showToast('Sequence Gate Unlocked!', 'ok');
    } else {
      this.hud.showToast('First sequence solved! Complete the second altar.', 'ok');
    }

    this.updateObjective();
    this.saveNow();
    this.closePuzzleModal();
  }

  handleElevatorMove(puzzle, delta) {
    const res = puzzle.moveBy(delta);
    if (!res.ok) {
      this.audio.playError();
      const fb = this.hud.root.querySelector('#elev-fb');
      if (fb) fb.textContent = res.feedback;
      return;
    }
    this.audio.playElevator();
    this.labyrinth.elevator.setTargetFloor(res.floor);

    this.updateObjective();
    this.renderHud();
    if (res.floor === -2) {
      this.labyrinth.rooms.openChest('basement');
      this.labyrinth.rooms.revealRelic('relic_3');
      this.hud.showToast('Reached Sub-Vault (-2)! Claim the Relic.', 'ok');
    } else if (res.floor === 3) {
      this.hud.showToast('Reached Upper Sanctum (+3)! Enter Algebra Vault North.', 'ok');
    }
  }

  handleAlgebraStep(puzzle, idx, delta) {
    puzzle.stepWheel(idx, delta);
    this.audio.playClick();
    this.labyrinth.rooms.updateWheelAngles(puzzle.values);
    this.renderHud();
  }

  handleAlgebraVerify(puzzle) {
    const res = puzzle.verify();
    if (!res.ok) {
      this.audio.playError();
      const fb = this.hud.root.querySelector('#alg-fb');
      if (fb) fb.textContent = res.feedback;
      return;
    }

    this.audio.playSolve();
    if (!this.state.puzzlesSolved.includes('algebra_vault')) {
      this.state.puzzlesSolved.push('algebra_vault');
    }
    this.labyrinth.rooms.openChest('vault');
    this.labyrinth.rooms.revealRelic('relic_4');
    this.openDoor('door_vault');
    const exitNode = this.labyrinth.rooms.interactables.find((i) => i.id === 'vault_exit');
    if (exitNode) exitNode.active = true;

    this.updateObjective();
    this.saveNow();
    this.closePuzzleModal();
    this.hud.showToast('Algebra Vault Unlocked! Claim the Crown Relic!', 'ok');
  }

  openDoor(doorId) {
    if (this.labyrinth.doors.openDoor(doorId)) {
      this.audio.playDoorOpen();
    }
    if (!this.state.doorsOpened.includes(doorId)) {
      this.state.doorsOpened.push(doorId);
    }
  }

  collectRelic(relic) {
    if (relic.collected) return;
    relic.collected = true;
    relic.mesh.visible = false;
    relic.ring.visible = false;
    this.state.relicsCollected += 1;
    this.audio.playRelic();
    this.hud.showToast(`Collected ${relic.title} (${this.state.relicsCollected}/${this.state.totalRelics})`, 'ok');
    this.saveNow();

    if (relic.id === 'relic_4' && !this.freeExplore) {
      setTimeout(() => this.completeArea(), 750);
    }
  }

  completeArea() {
    if (this.state.screen === 'COMPLETE') return;
    this.state.screen = 'COMPLETE';
    this.audio.playRelic();
    this.saveNow();
    this.renderHud();
  }

  updateObjective() {
    if (!this.puzzles.get('entry_seal').solved) {
      this.state.currentObjective = 'Solve the Entry Seal to unlock Corridor 1';
    } else if (!this.puzzles.get('seq_chamber_1').solved || !this.puzzles.get('seq_chamber_2').solved) {
      this.state.currentObjective = 'Solve both Stone Sequence Altars';
    } else if (!this.puzzles.get('integer_elevator').reachedUpper) {
      this.state.currentObjective = 'Operate Integer Elevator to Floor +3';
    } else if (!this.puzzles.get('algebra_vault').solved) {
      this.state.currentObjective = 'Align Algebra Vault Number Wheels';
    } else {
      this.state.currentObjective = 'Claim the Ancient Crown Relic & Exit!';
    }
  }

  saveNow() {
    this.progress.save(this.state.toSaveData());
  }

  async init() {
    this.renderHud();
    try {
      await this.assets.loadAll((loaded, total) => this.hud.setLoading(loaded, total));
    } catch (err) {
      this.hud.root.innerHTML = `<div class="loading-overlay"><div class="nl-card modal-box sm center"><span class="kicker">LOAD ERROR</span><h2>Failed to load 3D assets</h2><p class="sub-line">${err?.message || err}</p><button type="button" class="nl-btn gold" onclick="location.reload()">Retry</button></div></div>`;
      return;
    }
    this.labyrinth = new LabyrinthScene(this.sceneMgr, this.assets, this.puzzles);

    Object.assign(window, {
      renderer: this.sceneMgr.renderer,
      scene: this.sceneMgr.scene,
      __LABYRINTH__: this,
    });

    if (window.location.hash === '#play') {
      this.startGame(false);
    } else {
      this.state.screen = 'MENU';
      this.renderHud();
    }

    const timer = new THREE.Timer();
    timer.connect(document);

    this.sceneMgr.renderer.setAnimationLoop(() => {
      timer.update();
      const dt = Math.min(Math.max(timer.getDelta(), 0), 0.1);
      const elapsed = timer.getElapsed();

      if (this.state.screen === 'MENU') {
        this.labyrinth.rooms.update(dt, elapsed);
        this.labyrinth.doors.update(dt, elapsed);
        this.menuScene.update(elapsed);
        this.sceneMgr.render();
        return;
      }

      const paused = this.state.screen !== 'PLAY' || Boolean(this.hud.activeModal);
      if (!paused) {
        this.state.elapsedSeconds += dt;
      }
      this.labyrinth.update(dt, elapsed, paused);

      if (!paused) {
        const pos = this.labyrinth.player.getPosition();
        const autoRelic = this.labyrinth.interaction.findAutoCollectRelic(pos);
        if (autoRelic) {
          this.collectRelic(autoRelic);
        }
        this.nearestItem = this.labyrinth.interaction.findNearest(pos);
        this.hud.updateHud(this.state, this.nearestItem);
      }

      this.sceneMgr.render();
    });
  }
}
