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
        <div class="loading-overlay journal-loading">
          <p class="journal-loading-title">The Number Labyrinth</p>
          <p class="journal-loading-line">Lighting the torches&hellip; ${pct}%</p>
          <div class="journal-loading-track"><div style="width:${pct}%"></div></div>
        </div>
      `;
      return;
    }

    if (state.screen === 'MENU') {
      this.root.innerHTML = `
        <div class="journal-menu">
          <div class="journal-page">
            <span class="journal-pin"></span>
            <p class="journal-date">Day 1 &mdash; the entrance</p>
            <h1>The Number<br/>Labyrinth</h1>
            <p class="journal-note">The door only opens for those who can count.</p>
            <nav class="journal-list">
              <button type="button" class="sel" data-act="new">New Game</button>
              <button type="button" data-act="continue" ${hasSave ? '' : 'disabled'}>Continue</button>
              <button type="button" data-act="settings">Settings</button>
            </nav>
            <svg class="journal-doodle" viewBox="0 0 120 60" aria-hidden="true"><path d="M5 50 L25 30 L45 42 L65 15 L85 35 L110 8" fill="none" stroke="#5b3a1e" stroke-width="2" stroke-dasharray="4 5"/><path d="M98 22 l10 10 M108 22 l-10 10" stroke="#9a2a1a" stroke-width="2.5" stroke-linecap="round"/></svg>
            <svg class="journal-stain" viewBox="0 0 100 100" aria-hidden="true">
              <path d="M50 9 C73 8 92 26 91 50 C90 74 71 92 48 91 C25 90 8 71 10 48 C12 27 29 10 50 9 Z" fill="none" stroke="#8a5a2b" stroke-width="3.2" stroke-opacity="0.32"/>
              <path d="M22 30 C30 16 46 11 60 13 M84 62 C78 80 62 89 46 88" fill="none" stroke="#7a4a1f" stroke-width="1.6" stroke-opacity="0.35" stroke-linecap="round"/>
              <path d="M55 14 C70 16 85 30 87 47" fill="none" stroke="#8a5a2b" stroke-width="5" stroke-opacity="0.12" stroke-linecap="round"/>
            </svg>
          </div>
          <button type="button" class="journal-fs" data-act="fs">${this.fullscreen ? 'Exit fullscreen' : 'Fullscreen'}</button>
        </div>
      `;
      this.root.querySelectorAll('.journal-list button').forEach((b) => {
        const select = () => {
          if (b.disabled) return;
          this.root.querySelectorAll('.journal-list button').forEach((o) => o.classList.remove('sel'));
          b.classList.add('sel');
        };
        b.onmouseenter = select;
        b.onfocus = select;
      });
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
