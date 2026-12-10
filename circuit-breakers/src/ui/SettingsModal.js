import { ICONS } from './icons.js';

export function renderSettingsModal({
  store,
  isFullscreen,
  onUpdateSettings,
  onToggleFullscreen,
  onResetSave,
  onClose,
}) {
  const s = store.getSettings();
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';

  backdrop.innerHTML = `
    <div class="modal-card kenney-panel" role="dialog" aria-modal="true" aria-label="System Settings">
      <div class="modal-header">
        <h2>SYSTEM SETTINGS</h2>
        <button type="button" class="icon-btn compact" data-action="close" aria-label="Close Settings">✕</button>
      </div>

      <div class="settings-list">
        <label class="setting-row">
          <div>
            <strong>Master Audio</strong>
            <small>Mute or unmute all factory sound effects and ambience</small>
          </div>
          <button type="button" class="kenney-btn btn-sm ${s.muted ? 'btn-red' : 'btn-green'}" data-action="toggle-mute">
            ${s.muted ? 'MUTED' : 'ACTIVE'}
          </button>
        </label>

        <label class="setting-row">
          <div>
            <strong>SFX Volume (${Math.round(s.sfxVolume * 100)}%)</strong>
            <small>Servo ticks, conveyors, pickups, and alerts</small>
          </div>
          <input type="range" min="0" max="100" value="${Math.round(s.sfxVolume * 100)}" data-setting="sfxVolume" />
        </label>

        <label class="setting-row">
          <div>
            <strong>Factory Ambience (${Math.round(s.bgmVolume * 100)}%)</strong>
            <small>Low-frequency industrial generator hum</small>
          </div>
          <input type="range" min="0" max="100" value="${Math.round(s.bgmVolume * 100)}" data-setting="bgmVolume" />
        </label>

        <div class="setting-row">
          <div>
            <strong>Execution Speed</strong>
            <small>Step delay when running Unit-01 command queues</small>
          </div>
          <div class="segmented-group">
            <button type="button" class="seg-btn ${s.speed === 'normal' ? 'active' : ''}" data-speed="normal">Normal</button>
            <button type="button" class="seg-btn ${s.speed === 'fast' ? 'active' : ''}" data-speed="fast">Fast</button>
          </div>
        </div>

        <label class="setting-row">
          <div>
            <strong>Grid Coordinates</strong>
            <small>Display (x, y) coordinates on factory floor tiles</small>
          </div>
          <button type="button" class="kenney-btn btn-sm ${s.showCoordinates ? 'btn-blue' : 'btn-grey'}" data-action="toggle-coords">
            ${s.showCoordinates ? 'SHOWN' : 'HIDDEN'}
          </button>
        </label>

        <div class="setting-row">
          <div>
            <strong>Display Mode</strong>
            <small>Switch between windowed and fullscreen view</small>
          </div>
          <button type="button" class="kenney-btn btn-sm btn-blue" data-action="fullscreen">
            <span class="btn-ico">${ICONS.fullscreen}</span>
            <span>${isFullscreen ? 'EXIT FULLSCREEN' : 'GO FULLSCREEN'}</span>
          </button>
        </div>
      </div>

      <div class="modal-footer-split">
        <button type="button" class="kenney-btn btn-sm btn-red" data-action="reset-save">RESET PROGRESS</button>
        <button type="button" class="kenney-btn btn-sm btn-green" data-action="close">DONE</button>
      </div>
    </div>
  `;

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) onClose();
  });

  backdrop.querySelectorAll('[data-action="close"]').forEach((btn) => {
    btn.addEventListener('click', onClose);
  });

  backdrop.querySelector('[data-action="toggle-mute"]').addEventListener('click', () => {
    onUpdateSettings({ muted: !store.getSettings().muted });
  });

  backdrop.querySelector('[data-setting="sfxVolume"]').addEventListener('input', (e) => {
    onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 }, { rerender: false });
    const strong = e.target.closest('.setting-row').querySelector('strong');
    strong.textContent = `SFX Volume (${e.target.value}%)`;
  });

  backdrop.querySelector('[data-setting="bgmVolume"]').addEventListener('input', (e) => {
    onUpdateSettings({ bgmVolume: Number(e.target.value) / 100 }, { rerender: false });
    const strong = e.target.closest('.setting-row').querySelector('strong');
    strong.textContent = `Factory Ambience (${e.target.value}%)`;
  });

  backdrop.querySelectorAll('[data-speed]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onUpdateSettings({ speed: btn.dataset.speed });
    });
  });

  backdrop.querySelector('[data-action="toggle-coords"]').addEventListener('click', () => {
    onUpdateSettings({ showCoordinates: !store.getSettings().showCoordinates });
  });

  backdrop.querySelector('[data-action="fullscreen"]').addEventListener('click', onToggleFullscreen);

  const resetBtn = backdrop.querySelector('[data-action="reset-save"]');
  let confirmArmed = false;
  resetBtn.addEventListener('click', () => {
    if (!confirmArmed) {
      confirmArmed = true;
      resetBtn.textContent = 'CONFIRM RESET?';
      return;
    }
    onResetSave();
  });

  return backdrop;
}
