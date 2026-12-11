import { InteractionPrompt } from './InteractionPrompt.js';
import { PauseMenu } from './PauseMenu.js';

export class HUD {
  constructor(root, callbacks) {
    this.root = root;
    this.cb = callbacks;
    this.prompt = new InteractionPrompt(root);
    this.pauseMenu = new PauseMenu(root);
    this.loadProgress = { loaded: 0, total: 1 };
    this.activeModal = null; // null | 'sequence' | 'elevator' | 'algebra' | 'map' | 'settings'
    this.activePuzzle = null;
    this.hudSig = '';
    this.feedbackMsg = '';
    this.fullscreen = false;
  }

  setLoading(loaded, total) {
    this.loadProgress = { loaded, total };
    this.render(this.cb.getState());
  }

  showToast(msg, tone = 'info') {
    this.feedbackMsg = { msg, tone };
    const el = this.root.querySelector('#nl-toast');
    if (el) {
      el.textContent = msg;
      el.className = `nl-card toast-pill ${tone}`;
      el.style.opacity = '1';
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        if (el) el.style.opacity = '0';
      }, 3200);
    }
  }

  updateHud(state, nearestItem) {
    if (state.screen !== 'PLAY') return;
    if (!this.root.querySelector('#hud-obj')) {
      this.render(state);
      return;
    }
    const sig = `${state.relicsCollected}|${state.puzzlesSolved.length}|${state.currentObjective}|${this.fullscreen}`;
    if (sig !== this.hudSig) {
      this.hudSig = sig;
      const objEl = this.root.querySelector('#hud-obj');
      const relEl = this.root.querySelector('#hud-relics');
      const progEl = this.root.querySelector('#hud-prog');
      if (objEl) objEl.textContent = state.currentObjective;
      if (relEl) relEl.textContent = `${state.relicsCollected}/${state.totalRelics}`;
      if (progEl) progEl.textContent = `${state.puzzlesSolved.length}/4`;
    }
    this.prompt.renderPrompt(nearestItem, (item) => this.cb.onTriggerItem(item));
  }

  render(state, { hasSave = false, playerPos = null } = {}) {
    this.hudSig = '';
    this.prompt.lastKey = '';
    this.root.innerHTML = '';

    if (state.screen === 'LOADING') {
      const pct = Math.round((this.loadProgress.loaded / Math.max(1, this.loadProgress.total)) * 100);
      this.root.innerHTML = `
        <div class="loading-overlay">
          <div class="nl-card modal-box sm center">
            <span class="kicker">THE FORGOTTEN ENTRANCE</span>
            <h2>The Number Labyrinth</h2>
            <p class="sub-line">Assembling stone chambers (${pct}%)</p>
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          </div>
        </div>
      `;
      return;
    }

    if (state.screen === 'MENU') {
      this.root.innerHTML = `
        <div class="menu-overlay">
          <div class="top-row">
            <div class="nl-card badge-pill">PHASE 1 &bull; THE FORGOTTEN ENTRANCE</div>
            <div class="top-actions">
              <button type="button" class="nl-btn sm" data-act="fs">${this.fullscreen ? 'Exit' : 'Fullscreen'}</button>
            </div>
          </div>

          <div class="nl-card menu-card">
            <span class="kicker">3D MATHEMATICAL ADVENTURE</span>
            <h1>The Number<br/>Labyrinth</h1>
            <p class="sub-line">Unlock ancient chambers by mastering stone sequences, integer shafts, and algebra gear vaults.</p>
            <div class="btn-stack">
              <button type="button" class="nl-btn gold lg" data-act="new">New Game</button>
              <button type="button" class="nl-btn lg" data-act="continue" ${hasSave ? '' : 'disabled'}>Continue</button>
              <button type="button" class="nl-btn lg" data-act="settings">Settings</button>
            </div>
            <div class="controls-strip">
              <span><kbd>WASD</kbd> Move</span>
              <span><kbd>Drag</kbd> Camera</span>
              <span><kbd>Space</kbd> Jump</span>
              <span><kbd>E</kbd> Interact</span>
            </div>
          </div>
          <div></div>
        </div>
      `;
      this.root.querySelector('[data-act="new"]').onclick = this.cb.onNewGame;
      this.root.querySelector('[data-act="continue"]').onclick = this.cb.onContinueGame;
      this.root.querySelector('[data-act="settings"]').onclick = () => this.cb.onOpenSettings();
      this.root.querySelector('[data-act="fs"]').onclick = this.cb.onToggleFullscreen;
      if (this.activeModal === 'settings') {
        this.pauseMenu.renderSettings(state, {
          onVolumeChange: this.cb.onVolumeChange,
          onMuteToggle: this.cb.onMuteToggle,
          onSensitivityChange: this.cb.onSensitivityChange,
          onClose: () => {
            this.activeModal = null;
            this.render(state, { hasSave });
          },
        });
      }
      return;
    }

    // PLAY HUD
    this.root.innerHTML = `
      <div class="play-hud">
        <div class="top-row">
          <div class="nl-card obj-pill">
            <small>OBJECTIVE</small>
            <b id="hud-obj">${state.currentObjective}</b>
          </div>

          <div class="hud-right">
            <div class="nl-card counter-pill">
              <span>Relics <b id="hud-relics">${state.relicsCollected}/${state.totalRelics}</b></span>
              <i></i>
              <span>Seals <b id="hud-prog">${state.puzzlesSolved.length}/4</b></span>
            </div>
            <div class="top-actions">
              <button type="button" class="nl-btn sm" data-act="fs">${this.fullscreen ? 'Exit' : 'Full'}</button>
              <button type="button" class="nl-btn sm" data-act="pause">Pause</button>
            </div>
          </div>
        </div>

        <div class="bottom-row">
          <div class="touch-pad">
            <div class="touch-stick" id="nl-stick"><div class="touch-knob" id="nl-knob"></div></div>
            <button type="button" class="nl-btn gold touch-jump" id="nl-jump">JUMP</button>
          </div>
          <div class="prompt-wrap">
            <div id="prompt-slot"></div>
            <div class="nl-card toast-pill" id="nl-toast" style="opacity:0;"></div>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('[data-act="fs"]').onclick = this.cb.onToggleFullscreen;
    this.root.querySelector('[data-act="pause"]').onclick = this.cb.onTogglePause;

    const stick = this.root.querySelector('#nl-stick');
    const knob = this.root.querySelector('#nl-knob');
    if (stick && knob) {
      let pid = null;
      const move = (e) => {
        const r = stick.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const max = r.width * 0.36;
        let dx = e.clientX - cx;
        let dy = e.clientY - cy;
        const d = Math.hypot(dx, dy);
        if (d > max) {
          dx = (dx / d) * max;
          dy = (dy / d) * max;
        }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        this.cb.onTouchMove(dx / max, dy / max);
      };
      const reset = () => {
        pid = null;
        knob.style.transform = 'translate(0px, 0px)';
        this.cb.onTouchMove(0, 0);
      };
      stick.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        pid = e.pointerId;
        stick.setPointerCapture?.(pid);
        move(e);
      });
      stick.addEventListener('pointermove', (e) => {
        if (e.pointerId === pid) move(e);
      });
      stick.addEventListener('pointerup', (e) => {
        if (e.pointerId === pid) reset();
      });
      stick.addEventListener('pointercancel', reset);
    }
    const jumpBtn = this.root.querySelector('#nl-jump');
    if (jumpBtn) {
      jumpBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.cb.onTouchJump();
      });
    }

    if (state.screen === 'PAUSE') {
      if (this.activeModal === 'settings') {
        this.pauseMenu.renderSettings(state, {
          onVolumeChange: this.cb.onVolumeChange,
          onMuteToggle: this.cb.onMuteToggle,
          onSensitivityChange: this.cb.onSensitivityChange,
          onClose: () => {
            this.activeModal = null;
            this.render(state);
          },
        });
      } else {
        this.pauseMenu.renderPause(state, {
          onResume: this.cb.onTogglePause,
          onOpenSettings: () => {
            this.activeModal = 'settings';
            this.render(state);
          },
          onRestart: this.cb.onRestart,
          onMainMenu: this.cb.onMainMenu,
        });
      }
      return;
    }

    if (state.screen === 'COMPLETE') {
      this.pauseMenu.renderComplete(state, {
        onContinueFree: this.cb.onContinueFree,
        onRestart: this.cb.onRestart,
        onMainMenu: this.cb.onMainMenu,
      });
      return;
    }

    if (this.activeModal) {
      this.prompt.renderPuzzleModal({
        modalType: this.activeModal,
        puzzle: this.activePuzzle,
        playerPos,
        state,
        handlers: {
          onSequenceAttempt: this.cb.onSequenceAttempt,
          onElevatorMove: this.cb.onElevatorMove,
          onAlgebraStep: this.cb.onAlgebraStep,
          onAlgebraVerify: this.cb.onAlgebraVerify,
          onCloseModal: () => this.cb.onClosePuzzleModal(),
        },
      });
    }
  }
}
