import { CAMPAIGN_SECTORS } from '../config/levels.js';
import { ICONS, renderStarsHtml } from './icons.js';

export function renderLevelSelect({
  store,
  selectedSectorId,
  isFullscreen,
  onSelectSector,
  onLaunchLevel,
  onBack,
  onToggleMute,
  onToggleFullscreen,
}) {
  const settings = store.getSettings();
  const activeId = selectedSectorId || 1;
  const activeSector = CAMPAIGN_SECTORS.find((s) => s.id === activeId) || CAMPAIGN_SECTORS[0];
  const activeUnlocked = store.isLevelUnlocked(activeSector.id) && activeSector.implemented;
  const activeRecord = store.getLevelRecord(activeSector.id);

  // Build SVG connector lines between the 10 schematic nodes
  const svgLines = CAMPAIGN_SECTORS.slice(0, -1)
    .map((sec, idx) => {
      const next = CAMPAIGN_SECTORS[idx + 1];
      const x1 = sec.mapPos.x * 100;
      const y1 = sec.mapPos.y * 100;
      const x2 = next.mapPos.x * 100;
      const y2 = next.mapPos.y * 100;
      const lit = store.isLevelUnlocked(next.id) && next.implemented;
      return `<line x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%" class="schematic-line ${lit ? 'lit' : ''}" />`;
    })
    .join('');

  const nodesHtml = CAMPAIGN_SECTORS.map((sec) => {
    const unlocked = store.isLevelUnlocked(sec.id) && sec.implemented;
    const rec = store.getLevelRecord(sec.id);
    const isSelected = sec.id === activeSector.id;
    const doorImg = unlocked
      ? 'assets/factory/PNG/x4/doors/door_open.png'
      : 'assets/factory/PNG/x4/doors/door_locked.png';

    return `
      <button
        type="button"
        class="sector-node ${unlocked ? 'unlocked' : 'locked'} ${isSelected ? 'selected' : ''}"
        style="left: ${sec.mapPos.x * 100}%; top: ${sec.mapPos.y * 100}%;"
        data-sector-id="${sec.id}"
        title="${sec.code}: ${sec.name}"
      >
        <div class="sector-node-badge">
          <img src="${doorImg}" alt="" class="pixel-icon" />
          ${!unlocked ? `<span class="node-lock-pip">${ICONS.lock}</span>` : ''}
        </div>
        <span class="sector-node-code">${sec.code}</span>
        <span class="sector-node-stars">${renderStarsHtml(rec.stars || 0)}</span>
      </button>
    `;
  }).join('');

  const el = document.createElement('div');
  el.className = 'overlay-screen level-select-screen';
  el.innerHTML = `
    <div class="top-utility-bar">
      <button type="button" class="icon-btn" data-action="back">
        ${ICONS.back}
        <span>Main Menu</span>
      </button>
      <div class="utility-badge">
        <img src="assets/factory/PNG/x4/collectibles/gear_coin.png" alt="" class="pixel-icon" />
        <span>FACTORY CONVEYOR GRID // ${store.getTotalStars()} / 30 STARS</span>
      </div>
      <div class="utility-actions">
        <button type="button" class="icon-btn" data-action="mute">
          ${settings.muted ? ICONS.soundOff : ICONS.soundOn}
        </button>
        <button type="button" class="icon-btn" data-action="fullscreen">
          ${ICONS.fullscreen}
        </button>
      </div>
    </div>

    <div class="level-map-shell kenney-panel">
      <div class="level-map-header">
        <div>
          <h2>FACTORY SECTOR SCHEMATIC</h2>
          <p>Select an active assembly sector to inspect or deploy Unit-01.</p>
        </div>
        <div class="map-legend">
          <span class="legend-chip unlocked">ONLINE</span>
          <span class="legend-chip locked">LOCKED (PHASE 2)</span>
        </div>
      </div>

      <div class="schematic-canvas">
        <svg class="schematic-svg" preserveAspectRatio="none">${svgLines}</svg>
        ${nodesHtml}
      </div>

      <div class="sector-inspector">
        <div class="inspector-meta">
          <div class="inspector-title-row">
            <span class="sector-pill ${activeUnlocked ? 'online' : 'locked'}">${activeSector.code}</span>
            <h3>${activeSector.name}</h3>
            <span class="concept-tag">${activeSector.concept}</span>
          </div>
          <p class="inspector-desc">${activeSector.objectiveText}</p>
          <div class="inspector-stats">
            <span>Par Target: <strong>${activeSector.parCommands} cmds</strong></span>
            <span>Best Score: <strong>${activeRecord.bestScore || 0}</strong></span>
            <span>Rating: ${renderStarsHtml(activeRecord.stars || 0)}</span>
          </div>
        </div>
        <div class="inspector-cta">
          ${
            activeUnlocked
              ? `<button type="button" class="kenney-btn btn-green" data-action="launch">
                   <span class="btn-ico">${ICONS.play}</span>
                   <span>DEPLOY UNIT-01</span>
                 </button>`
              : `<div class="locked-notice">
                   <span class="btn-ico">${ICONS.lock}</span>
                   <div>
                     <strong>SECTOR LOCKED</strong>
                     <small>Scheduled for Phase 2 expansion</small>
                   </div>
                 </div>`
          }
        </div>
      </div>
    </div>
  `;

  el.querySelector('[data-action="back"]').addEventListener('click', onBack);
  el.querySelector('[data-action="mute"]').addEventListener('click', onToggleMute);
  el.querySelector('[data-action="fullscreen"]').addEventListener('click', onToggleFullscreen);

  el.querySelectorAll('[data-sector-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onSelectSector(Number(btn.dataset.sectorId));
    });
  });

  const launchBtn = el.querySelector('[data-action="launch"]');
  if (launchBtn) {
    launchBtn.addEventListener('click', () => onLaunchLevel(activeSector.id));
  }

  return el;
}
