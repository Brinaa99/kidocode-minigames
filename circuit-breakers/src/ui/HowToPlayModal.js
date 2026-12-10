export function renderHowToPlayModal({ onClose }) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';

  backdrop.innerHTML = `
    <div class="modal-card howto-card kenney-panel" role="dialog" aria-modal="true" aria-label="How to Play Circuit Breakers">
      <div class="modal-header">
        <div>
          <p class="menu-eyebrow">TRAINING SIMULATOR // UNIT-01</p>
          <h2>HOW TO PLAY</h2>
        </div>
        <button type="button" class="icon-btn compact" data-action="close" aria-label="Close How to Play">✕</button>
      </div>

      <div class="howto-stage cb-demo-stage" aria-hidden="true">
        <div class="cb-demo-track">
          <div class="cb-cell start">
            <img src="assets/factory/PNG/x4/gadgets/checkpoint_on.png" class="pixel-icon lg" alt="" />
            <span class="cb-tag">START</span>
          </div>
          <div class="cb-cell belt">
            <img src="assets/factory/PNG/x4/conveyor/belt_mid_0.png" class="pixel-icon lg" alt="" />
            <span class="cb-belt-arrow">&rarr;</span>
            <span class="cb-tag amber">BELT +1</span>
          </div>
          <div class="cb-cell cell">
            <img src="assets/factory/PNG/x4/collectibles/energy_cell.png" class="pixel-icon lg cb-demo-cell-item" alt="" />
            <span class="cb-tag cyan">PICK UP</span>
          </div>
          <div class="cb-cell goal">
            <img src="assets/factory/PNG/x4/gadgets/teleporter.png" class="pixel-icon lg" alt="" />
            <span class="cb-tag green">DELIVER</span>
          </div>
        </div>

        <div class="cb-demo-robot">
          <img src="assets/factory/PNG/x4/enemies/robot_walker_a.png" class="pixel-icon lg" alt="" />
          <img src="assets/factory/PNG/x4/collectibles/energy_cell.png" class="pixel-icon cb-demo-cargo" alt="" />
        </div>

        <div class="cb-demo-caption">
          <span class="cb-step-pill s1">1. MOVE &rarr; RIDE BELT</span>
          <span class="cb-step-pill s2">2. PICK UP CELL</span>
          <span class="cb-step-pill s3">3. DELIVER AT GOAL</span>
        </div>
      </div>

      <div class="howto-steps-grid">
        <div class="howto-step">
          <strong>1. Build a Sequence</strong>
          <p>Click commands (or press <kbd>W</kbd> <kbd>A</kbd> <kbd>D</kbd> <kbd>E</kbd> <kbd>Q</kbd>) to queue instructions. Watch the cyan preview line on the floor.</p>
        </div>
        <div class="howto-step">
          <strong>2. Watch the Belt</strong>
          <p>Stepping onto a yellow conveyor belt automatically slides Unit-01 one extra tile in the arrow's direction.</p>
        </div>
        <div class="howto-step">
          <strong>3. Run &amp; Debug</strong>
          <p>Press <strong>RUN</strong> (<kbd>Enter</kbd>). If Unit-01 hits a wall, check the red highlighted step, press <strong>RESET</strong> (<kbd>R</kbd>), and adjust.</p>
        </div>
      </div>

      <div class="modal-footer-split">
        <span class="howto-tip">Optimize to &le; 8 commands on Sector 01 for 3 Stars!</span>
        <button type="button" class="kenney-btn btn-green" data-action="close">GOT IT</button>
      </div>
    </div>
  `;

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) onClose();
  });
  backdrop.querySelectorAll('[data-action="close"]').forEach((btn) => {
    btn.addEventListener('click', onClose);
  });

  return backdrop;
}
