import { ICONS, renderStarsHtml } from './icons.js';

export function renderMainMenu({ store, isFullscreen, onPlay, onLevelSelect, onHowToPlay, onSettings, onToggleMute, onToggleFullscreen }) {
  const settings = store.getSettings();
  const level1Rec = store.getLevelRecord(1);
  const totalStars = store.getTotalStars();

  const el = document.createElement('div');
  el.className = 'overlay-screen menu-screen';
  el.innerHTML = `
    <div class="top-utility-bar">
      <div class="utility-badge">
        <img src="assets/factory/PNG/x4/collectibles/gear_coin.png" alt="" class="pixel-icon" />
        <span>CAMPAIGN STARS: <strong>${totalStars} / 30</strong></span>
      </div>
      <div class="utility-actions">
        <button type="button" class="icon-btn" data-action="mute" title="${settings.muted ? 'Unmute Audio' : 'Mute Audio'}">
          ${settings.muted ? ICONS.soundOff : ICONS.soundOn}
          <span>${settings.muted ? 'Muted' : 'Audio On'}</span>
        </button>
        <button type="button" class="icon-btn" data-action="fullscreen" title="Toggle Fullscreen (F)">
          ${ICONS.fullscreen}
          <span>${isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
        </button>
      </div>
    </div>

    <div class="menu-card kenney-panel">
      <div class="menu-emblem-row">
        <div class="emblem-frame">
          <img src="assets/factory/PNG/x4/collectibles/energy_cell.png" alt="Energy Cell" class="pixel-icon lg" />
        </div>
        <div class="emblem-frame">
          <img src="assets/factory/PNG/x4/enemies/robot_walker_a.png" alt="Unit-01" class="pixel-icon lg" />
        </div>
        <div class="emblem-frame">
          <img src="assets/factory/PNG/x4/gadgets/teleporter.png" alt="Recharge Pad" class="pixel-icon lg" />
        </div>
      </div>

      <p class="menu-eyebrow">SECTOR AUTOMATION PROTOCOL // UNIT-01</p>
      <h1 class="game-title">CIRCUIT BREAKERS</h1>
      <p class="game-subtitle">
        Reprogram malfunctioning assembly lines, route energy cores, and restore the factory floor.
      </p>

      <div class="menu-status-strip">
        <span>SECTOR 01 STATUS:</span>
        ${renderStarsHtml(level1Rec.stars || 0)}
        <span class="status-tag">${level1Rec.completed ? 'ONLINE' : 'STANDBY'}</span>
      </div>

      <div class="menu-button-stack">
        <button type="button" class="kenney-btn btn-green btn-lg" data-action="play">
          <span class="btn-ico">${ICONS.play}</span>
          <span>PLAY SECTOR 01</span>
        </button>
        <button type="button" class="kenney-btn btn-blue" data-action="levels">
          <span class="btn-ico">${ICONS.map}</span>
          <span>FACTORY LEVEL MAP</span>
        </button>
        <div class="menu-subrow">
          <button type="button" class="kenney-btn btn-grey" data-action="howto">
            <span>HOW TO PLAY</span>
          </button>
          <button type="button" class="kenney-btn btn-grey" data-action="settings">
            <span class="btn-ico">${ICONS.settings}</span>
            <span>SETTINGS</span>
          </button>
        </div>
      </div>
    </div>

    <footer class="menu-footer">
      <span>PHASE 1 RELEASE // PHASER 3 + PIXEL INDUSTRIAL ASSETS</span>
    </footer>
  `;

  el.querySelector('[data-action="play"]').addEventListener('click', onPlay);
  el.querySelector('[data-action="levels"]').addEventListener('click', onLevelSelect);
  el.querySelector('[data-action="howto"]').addEventListener('click', onHowToPlay);
  el.querySelector('[data-action="settings"]').addEventListener('click', onSettings);
  el.querySelector('[data-action="mute"]').addEventListener('click', onToggleMute);
  el.querySelector('[data-action="fullscreen"]').addEventListener('click', onToggleFullscreen);

  return el;
}
