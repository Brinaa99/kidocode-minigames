import { COMMAND_CATALOG, PHASE1_COMMAND_ORDER } from '../config/commands.js';
import { ICONS } from './icons.js';

export function renderProgrammingHud({
  level,
  queue,
  simState,
  activeQueueIndex,
  failedQueueIndex,
  isExecuting,
  isFullscreen,
  settings,
  statusBanner,
  onAddCommand,
  onRemoveCommand,
  onMoveCommand,
  onRun,
  onReset,
  onClear,
  onBackToMap,
  onOpenHowToPlay,
  onOpenSettings,
  onToggleMute,
  onToggleFullscreen,
}) {
  const root = document.createElement('div');
  root.className = 'hud-overlay-layout';

  const hasCargo = Boolean(simState?.robot?.cargo);
  const delivered = simState?.deliveredCount ?? 0;
  const required = level.delivery.requiredCount;
  const stepsExecuted = simState?.stepsExecuted ?? 0;

  const paletteHtml = PHASE1_COMMAND_ORDER.map((type) => {
    const def = COMMAND_CATALOG[type];
    return `
      <button
        type="button"
        class="cmd-palette-btn accent-${def.accent}"
        data-add-cmd="${def.type}"
        ${isExecuting || queue.length >= level.maxCommands ? 'disabled' : ''}
        title="${def.description} (Key: ${def.hotkey})"
      >
        <span class="cmd-ico">${ICONS[def.iconId]}</span>
        <span class="cmd-label">${def.label}</span>
        <kbd class="cmd-key">${def.hotkey}</kbd>
      </button>
    `;
  }).join('');

  const queueHtml =
    queue.length === 0
      ? `<div class="queue-empty">
           <p>No instructions queued.</p>
           <small>Click commands above (or press W/A/D/E/Q) to program Unit-01.</small>
         </div>`
      : queue
          .map((cmd, idx) => {
            const def = COMMAND_CATALOG[cmd.type];
            const isActive = idx === activeQueueIndex;
            const isFailed = idx === failedQueueIndex;
            return `
              <div class="queue-chip accent-${def.accent} ${isActive ? 'is-active' : ''} ${
                isFailed ? 'is-failed' : ''
              }" data-queue-idx="${idx}">
                <span class="chip-num">${String(idx + 1).padStart(2, '0')}</span>
                <span class="chip-ico">${ICONS[def.iconId]}</span>
                <span class="chip-label">${def.label}</span>
                <span class="chip-actions">
                  <button type="button" class="chip-act-btn" data-move-up="${idx}" ${
                    isExecuting || idx === 0 ? 'disabled' : ''
                  } title="Move Up">▲</button>
                  <button type="button" class="chip-act-btn" data-move-down="${idx}" ${
                    isExecuting || idx === queue.length - 1 ? 'disabled' : ''
                  } title="Move Down">▼</button>
                  <button type="button" class="chip-act-btn remove" data-remove="${idx}" ${
                    isExecuting ? 'disabled' : ''
                  } title="Remove Step">✕</button>
                </span>
              </div>
            `;
          })
          .join('');

  root.innerHTML = `
    <div class="stage-hud-column">
      <header class="stage-topbar kenney-glass">
        <div class="stage-title-group">
          <button type="button" class="icon-btn compact" data-action="back" title="Level Select">
            ${ICONS.back}
            <span>Map</span>
          </button>
          <div>
            <div class="stage-code-row">
              <span class="sector-pill online">${level.code}</span>
              <h1>${level.name}</h1>
            </div>
            <p class="stage-objective">${level.objectiveText}</p>
          </div>
        </div>

        <div class="stage-metrics">
          <div class="metric-pill ${hasCargo ? 'cargo-held' : ''}">
            <img src="assets/factory/PNG/x4/collectibles/energy_cell.png" alt="" class="pixel-icon" />
            <span>CARGO: <strong>${hasCargo ? 'LOADED' : `${delivered}/${required} DELIVERED`}</strong></span>
          </div>
          <div class="metric-pill">
            <span>STEPS: <strong>${stepsExecuted}</strong></span>
          </div>
          <div class="utility-actions">
            <button type="button" class="icon-btn compact" data-action="howto" title="How to Play">?</button>
            <button type="button" class="icon-btn compact" data-action="mute" title="Toggle Audio">
              ${settings.muted ? ICONS.soundOff : ICONS.soundOn}
            </button>
            <button type="button" class="icon-btn compact" data-action="settings" title="Settings">
              ${ICONS.settings}
            </button>
            <button type="button" class="icon-btn compact" data-action="fullscreen" title="Fullscreen (F)">
              ${ICONS.fullscreen}
            </button>
          </div>
        </div>
      </header>

      <div class="stage-bottom-bar">
        <div class="hint-chip kenney-glass">
          <img src="assets/factory/PNG/x4/props/blueprint.png" alt="" class="pixel-icon" />
          <span>${statusBanner || level.hintText}</span>
        </div>
      </div>
    </div>

    <aside class="programming-dock kenney-panel" aria-label="Robot Programming Panel">
      <div class="dock-header">
        <div>
          <h2>UNIT-01 TERMINAL</h2>
          <small>Build sequence &bull; Par &le; ${level.parCommands} commands</small>
        </div>
        <span class="cmd-counter ${queue.length > level.parCommands ? 'over-par' : ''}">
          ${queue.length} / ${level.maxCommands}
        </span>
      </div>

      <div class="capacity-bar-wrap" title="Program memory usage">
        <div class="capacity-bar-track">
          <div class="capacity-bar-fill" style="width: ${Math.min(100, Math.round((queue.length / level.maxCommands) * 100))}%"></div>
        </div>
      </div>

      <div class="mission-checklist" aria-label="Mission Checklist">
        <div class="check-item ${hasCargo || delivered >= required ? 'done' : ''}">
          <span class="check-box">${hasCargo || delivered >= required ? '✓' : '1'}</span>
          <span>Move to <strong>CELL</strong> &amp; Pick Up</span>
        </div>
        <div class="check-item ${delivered >= required ? 'done' : ''}">
          <span class="check-box">${delivered >= required ? '✓' : '2'}</span>
          <span>Move to <strong>GOAL</strong> &amp; Deliver</span>
        </div>
      </div>

      <section class="dock-section">
        <div class="section-label">COMMAND BLOCKS</div>
        <div class="command-palette">${paletteHtml}</div>
      </section>

      <section class="dock-section queue-section">
        <div class="section-label">
          <span>INSTRUCTION QUEUE</span>
          <span class="queue-status">${isExecuting ? 'EXECUTING...' : 'READY'}</span>
        </div>
        <div class="queue-list" id="instruction-queue-list">${queueHtml}</div>
      </section>

      <footer class="dock-controls">
        <button type="button" class="kenney-btn btn-green" data-action="run" ${
          isExecuting ? 'disabled' : ''
        }>
          <span class="btn-ico">${ICONS.play}</span>
          <span>RUN</span>
        </button>
        <button type="button" class="kenney-btn btn-blue" data-action="reset">
          <span class="btn-ico">${ICONS.reset}</span>
          <span>RESET</span>
        </button>
        <button type="button" class="kenney-btn btn-red" data-action="clear" ${
          isExecuting || queue.length === 0 ? 'disabled' : ''
        }>
          <span class="btn-ico">${ICONS.clear}</span>
          <span>CLEAR</span>
        </button>
      </footer>
    </aside>
  `;

  root.querySelector('[data-action="back"]').addEventListener('click', onBackToMap);
  root.querySelector('[data-action="howto"]').addEventListener('click', onOpenHowToPlay);
  root.querySelector('[data-action="mute"]').addEventListener('click', onToggleMute);
  root.querySelector('[data-action="settings"]').addEventListener('click', onOpenSettings);
  root.querySelector('[data-action="fullscreen"]').addEventListener('click', onToggleFullscreen);
  root.querySelector('[data-action="run"]').addEventListener('click', onRun);
  root.querySelector('[data-action="reset"]').addEventListener('click', onReset);
  root.querySelector('[data-action="clear"]').addEventListener('click', onClear);

  root.querySelectorAll('[data-add-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => onAddCommand(btn.dataset.addCmd));
  });

  root.querySelectorAll('[data-remove]').forEach((btn) => {
    btn.addEventListener('click', () => onRemoveCommand(Number(btn.dataset.remove)));
  });
  root.querySelectorAll('[data-move-up]').forEach((btn) => {
    btn.addEventListener('click', () => onMoveCommand(Number(btn.dataset.moveUp), -1));
  });
  root.querySelectorAll('[data-move-down]').forEach((btn) => {
    btn.addEventListener('click', () => onMoveCommand(Number(btn.dataset.moveDown), 1));
  });

  return root;
}
