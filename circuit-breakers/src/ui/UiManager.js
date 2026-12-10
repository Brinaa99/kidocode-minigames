import { COMMAND_TYPES, createCommand } from '../config/commands.js';
import { getLevelById } from '../config/levels.js';
import { gameBus } from '../config/gameConfig.js';
import { renderMainMenu } from './MainMenuView.js';
import { renderLevelSelect } from './LevelSelectView.js';
import { renderSettingsModal } from './SettingsModal.js';
import { renderProgrammingHud } from './ProgrammingHudView.js';
import { renderResultModal } from './ResultModalView.js';
import { renderHowToPlayModal } from './HowToPlayModal.js';

export class UiManager {
  constructor({ game, store, audio, overlayRoot, appShell }) {
    this.game = game;
    this.store = store;
    this.audio = audio;
    this.overlayRoot = overlayRoot;
    this.appShell = appShell;

    this.screen = 'MENU'; // MENU | LEVEL_SELECT | GAMEPLAY
    this.selectedSectorId = 1;
    this.activeLevel = getLevelById(1);
    this.queue = [];
    this.simState = null;
    this.activeQueueIndex = -1;
    this.failedQueueIndex = -1;
    this.isExecuting = false;
    this.statusBanner = '';
    this.settingsOpen = false;
    this.howToPlayOpen = false;
    this.resultOutcome = null;

    this.bindEvents();
  }

  bindEvents() {
    gameBus.on('assets:ready', () => this.render());

    gameBus.on('puzzle:ready', ({ level, state }) => {
      this.activeLevel = level;
      this.simState = state;
      this.activeQueueIndex = -1;
      this.failedQueueIndex = -1;
      this.isExecuting = false;
      this.resultOutcome = null;
      this.statusBanner = level.hintText;
      gameBus.emit('queue:updated', { commands: this.queue });
      this.render();
    });

    gameBus.on('exec:step', ({ queueIndex, stepsExecuted }) => {
      this.isExecuting = true;
      this.activeQueueIndex = queueIndex;
      if (this.simState) {
        this.simState.stepsExecuted = stepsExecuted;
      }
      this.render();
      const activeEl = document.querySelector('.queue-chip.is-active');
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });

    gameBus.on('exec:state', ({ state }) => {
      this.simState = state;
      this.render();
    });

    gameBus.on('exec:reset', ({ state }) => {
      this.simState = state;
      this.activeQueueIndex = -1;
      this.isExecuting = false;
      this.resultOutcome = null;
      this.statusBanner = this.activeLevel.hintText;
      this.render();
    });

    gameBus.on('exec:finished', (outcome) => {
      this.isExecuting = false;
      this.activeQueueIndex = -1;
      this.failedQueueIndex = outcome.victory ? -1 : outcome.failedCommandIndex ?? -1;
      this.resultOutcome = outcome;
      if (!outcome.victory) {
        this.statusBanner = outcome.reason;
      }
      this.render();
    });

    document.addEventListener('fullscreenchange', () => this.render());

    window.addEventListener('keydown', (e) => this.handleKeyDown(e));
  }

  isFullscreen() {
    return Boolean(document.fullscreenElement);
  }

  async toggleFullscreen() {
    this.audio.playClick();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if browser blocks fullscreen outside gesture
    }
    this.render();
  }

  toggleMute() {
    const nextMuted = !this.store.getSettings().muted;
    this.store.updateSettings({ muted: nextMuted });
    this.audio.applySettings();
    if (!nextMuted) {
      this.audio.startAmbient();
      this.audio.playClick();
    }
    this.render();
  }

  startFirstGestureAudio() {
    this.audio.ensureContext();
    this.audio.startAmbient();
  }

  navigateToMenu() {
    this.startFirstGestureAudio();
    this.audio.playClick();
    this.screen = 'MENU';
    this.resultOutcome = null;
    this.isExecuting = false;
    this.game.scene.stop('PuzzleScene');
    if (!this.game.scene.isActive('MenuScene')) {
      this.game.scene.start('MenuScene');
    }
    this.render();
  }

  navigateToLevelSelect() {
    this.startFirstGestureAudio();
    this.audio.playClick();
    this.screen = 'LEVEL_SELECT';
    this.resultOutcome = null;
    this.isExecuting = false;
    this.game.scene.stop('PuzzleScene');
    if (!this.game.scene.isActive('MenuScene')) {
      this.game.scene.start('MenuScene');
    }
    this.render();
  }

  launchLevel(levelId) {
    this.startFirstGestureAudio();
    this.audio.playClick();
    const level = getLevelById(levelId);
    if (!level || !level.implemented || !this.store.isLevelUnlocked(levelId)) {
      this.audio.playError();
      return;
    }

    this.activeLevel = level;
    this.queue = [];
    this.activeQueueIndex = -1;
    this.failedQueueIndex = -1;
    this.resultOutcome = null;
    this.screen = 'GAMEPLAY';

    this.game.scene.stop('MenuScene');
    this.game.scene.start('PuzzleScene', { levelId });
    this.render();
    // Ensure Phaser Scale.RESIZE adapts to gameplay split container
    window.dispatchEvent(new Event('resize'));
  }

  addCommand(type) {
    if (this.isExecuting || this.queue.length >= this.activeLevel.maxCommands) return;
    this.startFirstGestureAudio();
    this.audio.playQueueAdd();
    this.failedQueueIndex = -1;
    this.queue.push(createCommand(type));
    gameBus.emit('queue:updated', { commands: this.queue });
    this.render();
    const list = document.getElementById('instruction-queue-list');
    if (list) list.scrollTop = list.scrollHeight;
  }

  removeCommand(index) {
    if (this.isExecuting) return;
    this.audio.playQueueRemove();
    this.failedQueueIndex = -1;
    this.queue.splice(index, 1);
    gameBus.emit('queue:updated', { commands: this.queue });
    this.render();
  }

  moveCommand(index, delta) {
    if (this.isExecuting) return;
    const target = index + delta;
    if (target < 0 || target >= this.queue.length) return;
    this.audio.playClick();
    this.failedQueueIndex = -1;
    const [item] = this.queue.splice(index, 1);
    this.queue.splice(target, 0, item);
    gameBus.emit('queue:updated', { commands: this.queue });
    this.render();
  }

  runProgram() {
    if (this.isExecuting) return;
    this.startFirstGestureAudio();
    this.audio.playClick();
    this.failedQueueIndex = -1;
    this.resultOutcome = null;
    this.isExecuting = true;
    this.render();
    gameBus.emit('cmd:run', { commands: this.queue });
  }

  resetBoard(keepFailedHighlight = false) {
    this.audio.playClick();
    if (!keepFailedHighlight) {
      this.failedQueueIndex = -1;
    }
    this.resultOutcome = null;
    gameBus.emit('queue:updated', { commands: this.queue });
    gameBus.emit('cmd:reset');
  }

  clearQueue() {
    if (this.isExecuting || this.queue.length === 0) return;
    this.audio.playQueueRemove();
    this.queue = [];
    this.failedQueueIndex = -1;
    gameBus.emit('queue:updated', { commands: this.queue });
    this.resetBoard(false);
    this.render();
  }

  handleKeyDown(e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    const key = e.key.toLowerCase();
    if (key === 'f') {
      e.preventDefault();
      this.toggleFullscreen();
      return;
    }

    if (this.screen !== 'GAMEPLAY' || this.settingsOpen || this.resultOutcome) return;

    if (key === 'w' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.addCommand(COMMAND_TYPES.MOVE_FORWARD);
    } else if (key === 'a' || e.key === 'ArrowLeft') {
      e.preventDefault();
      this.addCommand(COMMAND_TYPES.TURN_LEFT);
    } else if (key === 'd' || e.key === 'ArrowRight') {
      e.preventDefault();
      this.addCommand(COMMAND_TYPES.TURN_RIGHT);
    } else if (key === 'e') {
      e.preventDefault();
      this.addCommand(COMMAND_TYPES.PICK_UP);
    } else if (key === 'q') {
      e.preventDefault();
      this.addCommand(COMMAND_TYPES.DELIVER);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      this.runProgram();
    } else if (key === 'r') {
      e.preventDefault();
      this.resetBoard(false);
    }
  }

  render() {
    const isGameplay = this.screen === 'GAMEPLAY';
    this.appShell.classList.toggle('mode-gameplay', isGameplay);
    this.overlayRoot.innerHTML = '';

    if (this.screen === 'MENU') {
      this.overlayRoot.appendChild(
        renderMainMenu({
          store: this.store,
          isFullscreen: this.isFullscreen(),
          onPlay: () => this.launchLevel(1),
          onLevelSelect: () => this.navigateToLevelSelect(),
          onHowToPlay: () => {
            this.startFirstGestureAudio();
            this.audio.playClick();
            this.howToPlayOpen = true;
            this.render();
          },
          onSettings: () => {
            this.startFirstGestureAudio();
            this.audio.playClick();
            this.settingsOpen = true;
            this.render();
          },
          onToggleMute: () => this.toggleMute(),
          onToggleFullscreen: () => this.toggleFullscreen(),
        })
      );
    } else if (this.screen === 'LEVEL_SELECT') {
      this.overlayRoot.appendChild(
        renderLevelSelect({
          store: this.store,
          selectedSectorId: this.selectedSectorId,
          isFullscreen: this.isFullscreen(),
          onSelectSector: (id) => {
            this.audio.playClick();
            this.selectedSectorId = id;
            this.render();
          },
          onLaunchLevel: (id) => this.launchLevel(id),
          onBack: () => this.navigateToMenu(),
          onToggleMute: () => this.toggleMute(),
          onToggleFullscreen: () => this.toggleFullscreen(),
        })
      );
    } else if (this.screen === 'GAMEPLAY') {
      this.overlayRoot.appendChild(
        renderProgrammingHud({
          level: this.activeLevel,
          queue: this.queue,
          simState: this.simState,
          activeQueueIndex: this.activeQueueIndex,
          failedQueueIndex: this.failedQueueIndex,
          isExecuting: this.isExecuting,
          isFullscreen: this.isFullscreen(),
          settings: this.store.getSettings(),
          statusBanner: this.statusBanner,
          onAddCommand: (t) => this.addCommand(t),
          onRemoveCommand: (i) => this.removeCommand(i),
          onMoveCommand: (i, d) => this.moveCommand(i, d),
          onRun: () => this.runProgram(),
          onReset: () => this.resetBoard(false),
          onClear: () => this.clearQueue(),
          onBackToMap: () => this.navigateToLevelSelect(),
          onOpenHowToPlay: () => {
            this.audio.playClick();
            this.howToPlayOpen = true;
            this.render();
          },
          onOpenSettings: () => {
            this.audio.playClick();
            this.settingsOpen = true;
            this.render();
          },
          onToggleMute: () => this.toggleMute(),
          onToggleFullscreen: () => this.toggleFullscreen(),
        })
      );
    }

    if (this.resultOutcome && this.screen === 'GAMEPLAY') {
      this.overlayRoot.appendChild(
        renderResultModal({
          level: this.activeLevel,
          result: this.resultOutcome,
          onReplay: () => this.resetBoard(false),
          onDebugReset: () => this.resetBoard(true),
          onLevelMap: () => this.navigateToLevelSelect(),
        })
      );
    }

    if (this.howToPlayOpen) {
      this.overlayRoot.appendChild(
        renderHowToPlayModal({
          onClose: () => {
            this.audio.playClick();
            this.howToPlayOpen = false;
            this.render();
          },
        })
      );
    }

    if (this.settingsOpen) {
      this.overlayRoot.appendChild(
        renderSettingsModal({
          store: this.store,
          isFullscreen: this.isFullscreen(),
          onUpdateSettings: (patch, opts = { rerender: true }) => {
            this.audio.playClick();
            this.store.updateSettings(patch);
            this.audio.applySettings();
            gameBus.emit('settings:changed');
            if (opts.rerender !== false) this.render();
          },
          onToggleFullscreen: () => this.toggleFullscreen(),
          onResetSave: () => {
            this.audio.playError();
            this.store.resetAll();
            this.audio.applySettings();
            this.settingsOpen = false;
            this.render();
          },
          onClose: () => {
            this.audio.playClick();
            this.settingsOpen = false;
            this.render();
          },
        })
      );
    }
  }
}
