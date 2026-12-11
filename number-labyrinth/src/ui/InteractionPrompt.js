export class InteractionPrompt {
  constructor(root) {
    this.root = root;
    this.lastKey = '';
  }

  renderPrompt(item, onTrigger) {
    const key = item ? `${item.id}:${item.actionLabel}` : '';
    if (key === this.lastKey) return;
    this.lastKey = key;

    const slot = this.root.querySelector('#prompt-slot');
    if (!slot) return;
    if (!item) {
      slot.innerHTML = '';
      return;
    }
    slot.innerHTML = `
      <div class="nl-card prompt-pill">
        <kbd>E</kbd>
        <span>${item.actionLabel}</span>
        <button type="button" class="nl-btn gold sm" id="btn-prompt-go">Interact</button>
      </div>
    `;
    slot.querySelector('#btn-prompt-go').onclick = () => onTrigger(item);
  }

  renderPuzzleModal({ modalType, puzzle, playerPos, state, handlers }) {
    const existing = this.root.querySelector('#puzzle-modal');
    if (existing) existing.remove();
    if (!modalType) return;

    const wrap = document.createElement('div');
    wrap.id = 'puzzle-modal';
    wrap.className = 'modal-backdrop';

    if (modalType === 'sequence') {
      const s = puzzle.getSummary();
      wrap.innerHTML = `
        <div class="nl-card modal-box">
          <div class="modal-head">
            <div>
              <span class="kicker">ANCIENT RUNE MECHANISM &bull; TIER ${s.difficulty}</span>
              <h2>Sequence Stone Pedestal</h2>
            </div>
            <button type="button" class="nl-btn sm" data-close="1">Close</button>
          </div>
          <div class="stone-sequence">
            ${puzzle.data.terms
              .map((t, idx) =>
                idx === puzzle.data.missingIndex
                  ? `<div class="stone-slot missing">${s.solved ? t : '?'}</div>`
                  : `<div class="stone-slot">${t}</div>`
              )
              .join('')}
          </div>
          <p class="puzzle-feedback" id="seq-fb">${s.solved ? 'Mechanism aligned!' : 'Choose the stone block that completes the pattern:'}</p>
          <div class="choice-row">
            ${s.choices
              .map(
                (val) => `
              <button type="button" class="nl-btn choice-stone" data-val="${val}" ${s.solved ? 'disabled' : ''}>
                ${val}
              </button>`
              )
              .join('')}
          </div>
        </div>
      `;
      wrap.querySelectorAll('[data-val]').forEach((btn) => {
        btn.onclick = () => handlers.onSequenceAttempt(puzzle, Number(btn.dataset.val), wrap);
      });
    } else if (modalType === 'elevator') {
      const s = puzzle.getSummary();
      const floors = [];
      for (let f = s.maxFloor; f >= s.minFloor; f -= 1) {
        const tag = f === 3 ? 'Algebra Vault' : f === 0 ? 'Main Hall' : f === -2 ? 'Sub-Vault' : '';
        floors.push(`
          <div class="shaft-rung ${f === s.currentFloor ? 'current' : ''} ${tag ? 'key-floor' : ''}">
            <b>${f > 0 ? `+${f}` : f}</b>
            <span>${tag}</span>
          </div>
        `);
      }
      wrap.innerHTML = `
        <div class="nl-card modal-box">
          <div class="modal-head">
            <div>
              <span class="kicker">INTEGER SHAFT MECHANISM</span>
              <h2>Integer Elevator</h2>
            </div>
            <button type="button" class="nl-btn sm" data-close="1">Ride Platform</button>
          </div>
          <div class="elev-layout">
            <div class="shaft-column">${floors.join('')}</div>
            <div class="elev-controls">
              <div class="floor-readout">
                <small>CURRENT FLOOR</small>
                <strong>${s.currentFloor > 0 ? `+${s.currentFloor}` : s.currentFloor}</strong>
              </div>
              <p class="puzzle-feedback" id="elev-fb">Operate integer levers to reach <b>-2</b> (Relic) or <b>+3</b> (Vault).</p>
              <div class="lever-grid">
                ${s.moves
                  .map(
                    (m) => `
                  <button type="button" class="nl-btn ${m > 0 ? 'gold' : 'arcane'}" data-move="${m}">
                    ${m > 0 ? `+${m}` : m}
                  </button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      `;
      wrap.querySelectorAll('[data-move]').forEach((btn) => {
        btn.onclick = () => handlers.onElevatorMove(puzzle, Number(btn.dataset.move));
      });
    } else if (modalType === 'algebra') {
      const s = puzzle.getSummary();
      wrap.innerHTML = `
        <div class="nl-card modal-box">
          <div class="modal-head">
            <div>
              <span class="kicker">ROTATING VAULT WHEELS</span>
              <h2>Algebra Vault Locks</h2>
            </div>
            <button type="button" class="nl-btn sm" data-close="1">Close</button>
          </div>
          <div class="wheel-grid">
            ${s.locks
              .map(
                (lk, idx) => `
              <div class="wheel-card ${lk.solved ? 'lit' : ''}">
                <span class="eq-label">${lk.equation}</span>
                <div class="wheel-dial">
                  <button type="button" class="nl-btn sm" data-step="-1" data-idx="${idx}">-</button>
                  <div class="wheel-val">${lk.variable} = <b>${lk.currentValue}</b></div>
                  <button type="button" class="nl-btn sm" data-step="1" data-idx="${idx}">+</button>
                </div>
                <small class="wheel-eval">Gives ${lk.computed} (Target ${lk.target})</small>
              </div>`
              )
              .join('')}
          </div>
          <p class="puzzle-feedback" id="alg-fb">${s.solved ? 'Vault Unlocked!' : 'Rotate both number wheels until both equations balance.'}</p>
          <div style="margin-top:12px;text-align:center;">
            <button type="button" class="nl-btn gold lg" id="btn-alg-verify" ${s.solved ? 'disabled' : ''}>Engage Vault Mechanism</button>
          </div>
        </div>
      `;
      wrap.querySelectorAll('[data-step]').forEach((btn) => {
        btn.onclick = () => handlers.onAlgebraStep(puzzle, Number(btn.dataset.idx), Number(btn.dataset.step));
      });
      wrap.querySelector('#btn-alg-verify').onclick = () => handlers.onAlgebraVerify(puzzle);
    } else if (modalType === 'map') {
      const px = Math.max(20, Math.min(340, 45 + (playerPos?.x || 0) * 6));
      const pz = Math.max(20, Math.min(180, 125 + (playerPos?.z || 0) * 3.5));
      wrap.innerHTML = `
        <div class="nl-card modal-box">
          <div class="modal-head">
            <div>
              <span class="kicker">FORGOTTEN ENTRANCE SCHEMATIC</span>
              <h2>Labyrinth Map</h2>
            </div>
            <button type="button" class="nl-btn sm" data-close="1">Close</button>
          </div>
          <svg viewBox="0 0 380 200" class="map-svg" aria-label="Map of The Forgotten Entrance">
            <rect x="18" y="96" width="58" height="58" rx="6" class="m-room" />
            <text x="47" y="128" class="m-txt">1. Entry</text>
            <line x1="76" y1="125" x2="100" y2="125" class="m-link" />
            <rect x="100" y="96" width="98" height="58" rx="6" class="m-room" />
            <text x="149" y="128" class="m-txt">2. Sequence</text>
            <line x1="198" y1="125" x2="225" y2="125" class="m-link" />
            <rect x="225" y="96" width="66" height="58" rx="6" class="m-room" />
            <text x="258" y="122" class="m-txt">3. Elev.</text>
            <text x="258" y="137" class="m-sub">-2 / +3</text>
            <line x1="258" y1="96" x2="258" y2="74" class="m-link" />
            <rect x="225" y="16" width="66" height="58" rx="6" class="m-room gold" />
            <text x="258" y="48" class="m-txt">4. Vault</text>
            <circle cx="${px}" cy="${pz}" r="6" class="m-player" />
          </svg>
          <p class="puzzle-feedback">Objective: ${state.currentObjective}</p>
        </div>
      `;
    }

    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) handlers.onCloseModal();
    });
    const closeBtn = wrap.querySelector('[data-close]');
    if (closeBtn) closeBtn.onclick = () => handlers.onCloseModal();
    this.root.appendChild(wrap);
  }
}
