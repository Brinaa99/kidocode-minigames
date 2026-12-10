import { ICONS, renderStarsHtml } from './icons.js';

export function renderResultModal({ level, result, onReplay, onDebugReset, onLevelMap }) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';

  if (result.victory) {
    backdrop.innerHTML = `
      <div class="modal-card result-card victory kenney-panel" role="dialog" aria-modal="true" aria-label="Sector Restored">
        <div class="result-badge success">
          <img src="assets/factory/PNG/x4/gadgets/teleporter.png" alt="" class="pixel-icon lg" />
        </div>
        <p class="menu-eyebrow">${level.code} // AUTOMATION VERIFIED</p>
        <h2>SECTOR RESTORED</h2>

        <div class="result-stars">${renderStarsHtml(result.stars)}</div>

        <div class="result-stats-grid">
          <div class="stat-box">
            <span>SCORE</span>
            <strong>${result.score}</strong>
          </div>
          <div class="stat-box">
            <span>COMMANDS</span>
            <strong>${result.commandCount} <small>(Par ${result.parCommands})</small></strong>
          </div>
          <div class="stat-box">
            <span>STEPS RUN</span>
            <strong>${result.stepsExecuted}</strong>
          </div>
        </div>

        <p class="result-tip">
          ${
            result.stars === 3
              ? 'Optimal sequence achieved! Unit-01 routed the Energy Cell at peak factory efficiency.'
              : `Great job! Trim your queue to ${level.starThresholds.three} commands or fewer to earn 3 stars.`
          }
        </p>

        <div class="modal-footer-split">
          <button type="button" class="kenney-btn btn-grey" data-action="map">
            <span class="btn-ico">${ICONS.map}</span>
            <span>LEVEL MAP</span>
          </button>
          <button type="button" class="kenney-btn btn-green" data-action="replay">
            <span class="btn-ico">${ICONS.reset}</span>
            <span>OPTIMIZE / REPLAY</span>
          </button>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-action="map"]').addEventListener('click', onLevelMap);
    backdrop.querySelector('[data-action="replay"]').addEventListener('click', onReplay);
  } else {
    const failedStepLabel =
      result.failedCommandIndex >= 0 ? `Step #${String(result.failedCommandIndex + 1).padStart(2, '0')}` : 'Queue Check';

    backdrop.innerHTML = `
      <div class="modal-card result-card failure kenney-panel" role="dialog" aria-modal="true" aria-label="Execution Fault">
        <div class="result-badge error">
          <img src="assets/factory/PNG/x4/hazards/warning_sign.png" alt="" class="pixel-icon lg" />
        </div>
        <p class="menu-eyebrow">EXECUTION FAULT // ${failedStepLabel}</p>
        <h2>CIRCUIT INTERRUPTED</h2>

        <p class="failure-reason">${result.reason}</p>

        <p class="result-tip">
          Inspect the highlighted step in your Instruction Queue, adjust the sequence, and re-run Unit-01.
        </p>

        <div class="modal-footer-split">
          <button type="button" class="kenney-btn btn-grey" data-action="map">
            <span class="btn-ico">${ICONS.map}</span>
            <span>LEVEL MAP</span>
          </button>
          <button type="button" class="kenney-btn btn-blue" data-action="debug">
            <span class="btn-ico">${ICONS.reset}</span>
            <span>RESET &amp; DEBUG</span>
          </button>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-action="map"]').addEventListener('click', onLevelMap);
    backdrop.querySelector('[data-action="debug"]').addEventListener('click', onDebugReset);
  }

  return backdrop;
}
