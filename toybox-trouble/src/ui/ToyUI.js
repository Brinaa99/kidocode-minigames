import { audioManager } from '../systems/AudioManager.js';
import { FACTORY_UPGRADES } from '../systems/ProgressManager.js';

/**
 * Minimal Riveted Industrial Control HUD + Crane Telemetry + Machinery Upgrade Shop.
 * Zero giant grey prompt cards or bottom text bars!
 */
export class ToyUI {
  constructor() {
    this.root = document.createElement('div');
    this.root.id = 'tt-ui';
    document.body.appendChild(this.root);
    this.modal = null;
  }

  clear() { this.root.innerHTML = ''; this.closeModal(); }
  closeModal() { if (this.modal) { this.modal.remove(); this.modal = null; } }
  toggleFullscreen() {
    const el = document.getElementById('game-shell') || document.documentElement;
    if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  renderHud({ level, done, total, jams, maxJams, streak, bolts, onBack, onSettings, onDrop, onRotate }) {
    this.root.innerHTML = `
      <div class="tt-hud-top">
        <div class="tt-steel-strip">
          <span class="tt-order-badge">ORD 0${level.id}</span>
          <div class="tt-pips" id="tt-pips"></div>
          <span class="tt-sep"></span>
          <span class="tt-bolts" id="tt-bolts">${bolts ?? 0} B</span>
          <span class="tt-streak" id="tt-streak">x${Math.max(1, streak)}</span>
        </div>

        <div class="tt-center-gauge">
          <span>BELT</span>
          <div class="tt-gauge-track"><div class="tt-gauge-fill" id="tt-timer-fill"></div></div>
          <span id="tt-timer-sec">24s</span>
          <span class="tt-sep"></span>
          <div class="tt-jams" id="tt-jams"></div>
        </div>

        <div class="tt-right-btns">
          <button type="button" class="tt-mini-btn" id="tt-fs">FS</button>
          <button type="button" class="tt-mini-btn" id="tt-set">SFX</button>
          <button type="button" class="tt-mini-btn exit" id="tt-back">EXIT</button>
        </div>
      </div>

      <div class="tt-hud-bottom">
        <div class="tt-crane-pos">
          <span>CRANE</span>
          <div class="tt-pos-track"><div class="tt-pos-dot" id="tt-pos-dot"></div></div>
          <span id="tt-pos-pct">50%</span>
        </div>

        <div class="tt-act-group">
          <button type="button" class="tt-fab rot" id="tt-rot-btn" style="display:none;">
            <span>ROT</span>
            <span>R</span>
          </button>
          <button type="button" class="tt-fab drop" id="tt-drop-btn">
            <span>DROP</span>
            <span>SPACE</span>
          </button>
        </div>
      </div>
    `;
    this.root.querySelector('#tt-fs').onclick = () => { audioManager.playSfx('click'); this.toggleFullscreen(); };
    this.root.querySelector('#tt-set').onclick = () => { audioManager.playSfx('click'); onSettings?.(); };
    this.root.querySelector('#tt-back').onclick = () => { audioManager.playSfx('click'); onBack?.(); };
    this.root.querySelector('#tt-drop-btn').onclick = () => onDrop?.();
    this.root.querySelector('#tt-rot-btn').onclick = () => onRotate?.();
    this.updateTelemetry({ done, total, jams, maxJams, streak, bolts });
  }

  setRotateVisible(show) {
    const b = this.root.querySelector('#tt-rot-btn');
    if (b) b.style.display = show ? 'flex' : 'none';
  }

  updateCranePos(normX) {
    const pct = Math.max(0, Math.min(100, Math.round(normX * 100)));
    const dot = this.root.querySelector('#tt-pos-dot');
    const txt = this.root.querySelector('#tt-pos-pct');
    if (dot) dot.style.left = `${pct}%`;
    if (txt) txt.textContent = `${pct}%`;
  }

  updateTelemetry({ done, total, jams, maxJams, streak, bolts }) {
    const pips = this.root.querySelector('#tt-pips');
    if (pips && done !== undefined && total !== undefined) {
      pips.innerHTML = Array.from({ length: total }, (_, i) =>
        `<span class="tt-pip ${i < done ? 'done' : ''}"></span>`
      ).join('');
    }
    const b = this.root.querySelector('#tt-bolts');
    if (b && bolts !== undefined) b.textContent = `${bolts} B`;
    const st = this.root.querySelector('#tt-streak');
    if (st && streak !== undefined) st.textContent = `x${Math.max(1, streak)}`;
    const jEl = this.root.querySelector('#tt-jams');
    if (jEl && jams !== undefined) {
      let html = '';
      for (let i = 0; i < (maxJams || 3); i++) html += `<span class="tt-led ${i < jams ? 'jammed' : 'ok'}"></span>`;
      jEl.innerHTML = html;
    }
  }

  updateTimer(left, max) {
    const fill = this.root.querySelector('#tt-timer-fill');
    const sec = this.root.querySelector('#tt-timer-sec');
    if (!fill || !sec) return;
    const pct = Math.max(0, Math.min(100, (left / max) * 100));
    fill.style.width = `${pct}%`;
    fill.style.background = pct < 28 ? '#ef4444' : pct < 55 ? '#f59e0b' : '#22c55e';
    sec.textContent = `${Math.ceil(left)}s`;
  }

  openUpgrades(progress, { onChanged } = {}) {
    this.closeModal();
    const bg = document.createElement('div');
    bg.className = 'tt-modal-bg';
    const render = () => {
      const rows = FACTORY_UPGRADES.map((item) => {
        const owned = progress.hasUpgrade(item.id);
        const can = progress.data.bolts >= item.cost;
        const btn = owned
          ? '<span class="tt-tag">INSTALLED</span>'
          : `<button type="button" class="tt-btn ${can ? 'green' : 'red'}" data-buy="${item.id}" ${can ? '' : 'disabled'}>${item.cost} B</button>`;
        return `<div class="tt-shop-row"><div style="text-align:left;"><strong>${item.name}</strong><div style="font-size:13px;color:#a8a29e;">${item.desc}</div></div>${btn}</div>`;
      }).join('');
      bg.innerHTML = `
        <div class="tt-modal wide">
          <h2>FACTORY MACHINERY UPGRADES</h2>
          <div style="font-weight:700;color:#fde047;margin-bottom:10px;">BOLTS AVAILABLE: ${progress.data.bolts}</div>
          <div class="tt-shop-list">${rows}</div>
          <div style="margin-top:14px;"><button type="button" class="tt-btn amber" id="u-close">DONE</button></div>
        </div>
      `;
      bg.querySelectorAll('[data-buy]').forEach((b) => {
        b.onclick = () => {
          if (progress.buyUpgrade(b.dataset.buy)) {
            audioManager.playBolt();
            onChanged?.();
            render();
          }
        };
      });
      bg.querySelector('#u-close').onclick = () => { audioManager.playSfx('click'); this.closeModal(); };
    };
    render();
    document.body.appendChild(bg);
    this.modal = bg;
  }

  openSettings({ onReset } = {}) {
    this.closeModal();
    const bg = document.createElement('div');
    bg.className = 'tt-modal-bg';
    const s = audioManager.settings;
    bg.innerHTML = `
      <div class="tt-modal">
        <h2>WORKSHOP AUDIO</h2>
        <div class="tt-set-row"><span>MUSIC</span><input id="s-bgm" type="range" min="0" max="100" value="${Math.round(s.bgmVolume * 100)}"/></div>
        <div class="tt-set-row"><span>SFX</span><input id="s-sfx" type="range" min="0" max="100" value="${Math.round(s.sfxVolume * 100)}"/></div>
        <div class="tt-set-row"><span>MUTE</span><button type="button" class="tt-btn amber" id="s-mute">${s.muted ? 'MUTED' : 'ON'}</button></div>
        <div style="display:flex;gap:12px;justify-content:center;margin-top:16px;">
          <button type="button" class="tt-btn green" id="s-close">DONE</button>
          ${onReset ? '<button type="button" class="tt-btn red" id="s-reset">RESET</button>' : ''}
        </div>
      </div>
    `;
    document.body.appendChild(bg);
    this.modal = bg;
    bg.querySelector('#s-bgm').oninput = (e) => audioManager.setBgmVolume(Number(e.target.value) / 100);
    bg.querySelector('#s-sfx').oninput = (e) => { audioManager.setSfxVolume(Number(e.target.value) / 100); audioManager.playSfx('click'); };
    bg.querySelector('#s-mute').onclick = (e) => { const m = audioManager.toggleMute(); e.currentTarget.textContent = m ? 'MUTED' : 'ON'; };
    bg.querySelector('#s-close').onclick = () => { audioManager.playSfx('click'); this.closeModal(); };
    const r = bg.querySelector('#s-reset');
    if (r) r.onclick = () => { audioManager.playSfx('click'); onReset(); this.closeModal(); };
  }
}

export const toyUI = new ToyUI();
