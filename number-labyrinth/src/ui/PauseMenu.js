export class PauseMenu {
  constructor(root) {
    this.root = root;
  }

  renderSettings(state, { onVolumeChange, onMuteToggle, onSensitivityChange, onClose }) {
    const el = document.createElement('div');
    el.className = 'modal-backdrop';
    el.innerHTML = `
      <div class="nl-card modal-box sm">
        <div class="modal-head">
          <h2>Settings</h2>
          <button type="button" class="nl-btn sm" data-close="1">Close</button>
        </div>
        <div class="setting-row">
          <span>Audio</span>
          <button type="button" class="nl-btn sm" id="set-mute">${state.settings.muted ? 'Muted' : 'Enabled'}</button>
        </div>
        <div class="setting-row">
          <span>Volume</span>
          <input type="range" id="set-vol" min="0" max="1" step="0.05" value="${state.settings.volume}" />
        </div>
        <div class="setting-row">
          <span>Camera Speed</span>
          <input type="range" id="set-sens" min="0.5" max="2" step="0.1" value="${state.settings.cameraSensitivity}" />
        </div>
      </div>
    `;
    el.onclick = (e) => {
      if (e.target === el) onClose();
    };
    el.querySelector('[data-close]').onclick = onClose;
    el.querySelector('#set-mute').onclick = () => {
      onMuteToggle();
      el.querySelector('#set-mute').textContent = state.settings.muted ? 'Muted' : 'Enabled';
    };
    el.querySelector('#set-vol').oninput = (e) => onVolumeChange(Number(e.target.value));
    el.querySelector('#set-sens').oninput = (e) => onSensitivityChange(Number(e.target.value));
    this.root.appendChild(el);
  }

  renderPause(state, handlers) {
    const el = document.createElement('div');
    el.className = 'modal-backdrop';
    el.innerHTML = `
      <div class="nl-card modal-box sm center">
        <span class="kicker">PAUSED</span>
        <h2>The Forgotten Entrance</h2>
        <p class="sub-line">Relics: ${state.relicsCollected}/${state.totalRelics} &bull; Puzzles: ${state.puzzlesSolved.length}/4</p>
        <div class="btn-stack">
          <button type="button" class="nl-btn gold lg" data-act="resume">Resume</button>
          <button type="button" class="nl-btn lg" data-act="settings">Settings</button>
          <button type="button" class="nl-btn lg" data-act="restart">Restart Entrance</button>
          <button type="button" class="nl-btn lg" data-act="menu">Main Menu</button>
        </div>
      </div>
    `;
    el.querySelector('[data-act="resume"]').onclick = handlers.onResume;
    el.querySelector('[data-act="settings"]').onclick = handlers.onOpenSettings;
    el.querySelector('[data-act="restart"]').onclick = handlers.onRestart;
    el.querySelector('[data-act="menu"]').onclick = handlers.onMainMenu;
    this.root.appendChild(el);
  }

  renderComplete(state, handlers) {
    const el = document.createElement('div');
    el.className = 'modal-backdrop';
    el.innerHTML = `
      <div class="nl-card modal-box sm center">
        <span class="kicker">AREA RESTORED</span>
        <h2>Forgotten Entrance Cleared!</h2>
        <div class="stat-summary">
          <div><small>RELICS</small><b>${state.relicsCollected}/${state.totalRelics}</b></div>
          <div><small>SEALS</small><b>${state.puzzlesSolved.length}/4</b></div>
          <div><small>TIME</small><b>${Math.round(state.elapsedSeconds)}s</b></div>
        </div>
        <p class="sub-line">The inner seals of The Number Labyrinth lie ahead.</p>
        <div class="btn-stack">
          <button type="button" class="nl-btn gold lg" data-act="continue">Explore Freely</button>
          <button type="button" class="nl-btn lg" data-act="restart">Play Again</button>
          <button type="button" class="nl-btn lg" data-act="menu">Main Menu</button>
        </div>
      </div>
    `;
    el.querySelector('[data-act="continue"]').onclick = handlers.onContinueFree;
    el.querySelector('[data-act="restart"]').onclick = handlers.onRestart;
    el.querySelector('[data-act="menu"]').onclick = handlers.onMainMenu;
    this.root.appendChild(el);
  }
}
