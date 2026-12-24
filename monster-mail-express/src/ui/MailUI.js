import { audioManager } from '../systems/AudioManager.js';
import { VAN_GARAGE_ITEMS } from '../systems/ProgressManager.js';

/**
 * Restrained Indie Driving Cockpit HUD + Van Garage + Audio Settings.
 * Leaves >85% of the sunlit town & streets unobstructed.
 */
export class MailUI {
  constructor() {
    this.root = document.createElement('div');
    this.root.id = 'mm-ui';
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

  renderHud({ level, stopIdx, totalStops, strikes, fuelPct, coins, clockText, dispatchText, onBack, onSettings, onDrop }) {
    this.root.innerHTML = `
      <div class="mm-top-row">
        <div class="mm-telemetry">
          <span class="mm-route-dot">R${level.id}</span>
          <span id="mm-stop">PARCEL ${stopIdx + 1}/${totalStops}</span>
          <span class="mm-sep"></span>
          <span class="mm-hearts" id="mm-strikes"></span>
          <span class="mm-sep"></span>
          <span class="mm-coin-val" id="mm-coins">${coins ?? 0} C</span>
          <span class="mm-sep"></span>
          <span class="mm-clock-val" id="mm-clock">${clockText || '9:00 AM'}</span>
        </div>

        <div class="mm-dispatch-slip" id="mm-dispatch">${dispatchText || level.name}</div>

        <div class="mm-mini-controls">
          <button type="button" class="mm-icon-btn" id="mm-fs" title="Fullscreen">FS</button>
          <button type="button" class="mm-icon-btn" id="mm-set" title="Audio">SFX</button>
          <button type="button" class="mm-icon-btn danger" id="mm-back" title="Exit to Map">MAP</button>
        </div>
      </div>

      <div class="mm-bottom-row">
        <div class="mm-cockpit-left">
          <div class="mm-speed-dial">
            <span class="mm-speed-num" id="mm-speed">0</span>
            <span class="mm-speed-unit">KM/H</span>
          </div>
          <div class="mm-fuel-wrap">
            <span class="mm-fuel-lbl">FUEL TANK</span>
            <div class="mm-fuel-track"><div class="mm-fuel-fill" id="mm-fuel-fill" style="width:${fuelPct}%"></div></div>
          </div>
        </div>

        <button type="button" class="mm-action-fab" id="mm-drop-btn">
          <span>HORN</span>
          <span>SPACE</span>
        </button>
      </div>
    `;
    this.root.querySelector('#mm-fs').onclick = () => { audioManager.playSfx('click'); this.toggleFullscreen(); };
    this.root.querySelector('#mm-set').onclick = () => { audioManager.playSfx('click'); onSettings?.(); };
    this.root.querySelector('#mm-back').onclick = () => { audioManager.playSfx('click'); onBack?.(); };
    this.root.querySelector('#mm-drop-btn').onclick = () => onDrop?.();
    this.updateHud({ strikes, coins, stopIdx, totalStops, fuelPct, clockText });
  }

  setActionLabel(topText) {
    const el = this.root.querySelector('#mm-drop-btn span:first-child');
    if (el) el.textContent = topText;
  }

  updateHud({ stopIdx, totalStops, strikes, fuelPct, speedKmh, coins, clockText, dispatchText }) {
    const st = this.root.querySelector('#mm-stop');
    if (st && stopIdx !== undefined) st.textContent = `PARCEL ${Math.min(stopIdx + 1, totalStops)}/${totalStops}`;
    const c = this.root.querySelector('#mm-coins');
    if (c && coins !== undefined) c.textContent = `${coins} C`;
    const cl = this.root.querySelector('#mm-clock');
    if (cl && clockText) cl.textContent = clockText;
    const dp = this.root.querySelector('#mm-dispatch');
    if (dp && dispatchText) dp.textContent = dispatchText;
    const sk = this.root.querySelector('#mm-strikes');
    if (sk && strikes !== undefined) {
      const left = Math.max(0, 3 - strikes);
      sk.innerHTML = Array.from({ length: 3 }, (_, i) =>
        `<span class="mm-heart ${i < left ? 'on' : 'off'}">♥</span>`,
      ).join('');
    }
    const sp = this.root.querySelector('#mm-speed');
    if (sp && speedKmh !== undefined) sp.textContent = `${Math.round(speedKmh)}`;
    const fill = this.root.querySelector('#mm-fuel-fill');
    if (fill && fuelPct !== undefined) {
      fill.style.width = `${Math.max(0, Math.min(100, fuelPct))}%`;
      fill.style.background = fuelPct < 25 ? '#ef4444' : fuelPct < 50 ? '#f59e0b' : '#22c55e';
    }
  }

  openGarage(progress, { onChanged } = {}) {
    this.closeModal();
    const bg = document.createElement('div');
    bg.className = 'mm-modal-bg';
    const render = () => {
      const rows = VAN_GARAGE_ITEMS.map((item) => {
        const isPaint = item.kind === 'paint';
        const owned = isPaint ? progress.ownsPaint(item.id) : progress.hasUpgrade(item.id);
        const equipped = isPaint && progress.data.paint === item.id;
        const canAfford = progress.data.coins >= item.cost;
        let action = '';
        if (equipped) action = '<span class="mm-tag">ACTIVE</span>';
        else if (owned && isPaint) action = `<button type="button" class="mm-btn blue" data-buy="${item.id}">EQUIP</button>`;
        else if (owned) action = '<span class="mm-tag">INSTALLED</span>';
        else action = `<button type="button" class="mm-btn ${canAfford ? 'green' : 'grey'}" data-buy="${item.id}" ${canAfford ? '' : 'disabled'}>${item.cost} C</button>`;
        return `<div class="mm-shop-row"><div style="text-align:left;"><strong>${item.name}</strong><div style="font-size:13px;color:#475569;">${item.desc}</div></div>${action}</div>`;
      }).join('');

      bg.innerHTML = `
        <div class="mm-modal wide">
          <h2>MILO'S VAN GARAGE</h2>
          <div style="font-weight:700;color:#d97706;margin-bottom:10px;">COINS: ${progress.data.coins}</div>
          <div class="mm-shop-list">${rows}</div>
          <div style="margin-top:14px;"><button type="button" class="mm-btn blue" id="g-close">DONE</button></div>
        </div>
      `;
      bg.querySelectorAll('[data-buy]').forEach((b) => {
        b.onclick = () => {
          if (progress.buyOrEquip(b.dataset.buy)) {
            audioManager.playCoin();
            onChanged?.();
            render();
          }
        };
      });
      bg.querySelector('#g-close').onclick = () => { audioManager.playSfx('click'); this.closeModal(); };
    };
    render();
    document.body.appendChild(bg);
    this.modal = bg;
  }

  openSettings({ onReset } = {}) {
    this.closeModal();
    const bg = document.createElement('div');
    bg.className = 'mm-modal-bg';
    const s = audioManager.settings;
    bg.innerHTML = `
      <div class="mm-modal">
        <h2>COURIER AUDIO</h2>
        <div class="mm-set-row"><span>Music</span><input id="s-bgm" type="range" min="0" max="100" value="${Math.round(s.bgmVolume * 100)}"/></div>
        <div class="mm-set-row"><span>SFX</span><input id="s-sfx" type="range" min="0" max="100" value="${Math.round(s.sfxVolume * 100)}"/></div>
        <div class="mm-set-row"><span>Audio</span><button type="button" class="mm-btn blue" id="s-mute">${s.muted ? 'Muted' : 'Sound On'}</button></div>
        <div style="display:flex;gap:12px;justify-content:center;margin-top:16px;">
          <button type="button" class="mm-btn green" id="s-close">Done</button>
          ${onReset ? '<button type="button" class="mm-btn red" id="s-reset">Reset</button>' : ''}
        </div>
      </div>
    `;
    document.body.appendChild(bg);
    this.modal = bg;
    bg.querySelector('#s-bgm').oninput = (e) => audioManager.setBgmVolume(Number(e.target.value) / 100);
    bg.querySelector('#s-sfx').oninput = (e) => { audioManager.setSfxVolume(Number(e.target.value) / 100); audioManager.playSfx('click'); };
    bg.querySelector('#s-mute').onclick = (e) => { const m = audioManager.toggleMute(); e.currentTarget.textContent = m ? 'Muted' : 'Sound On'; };
    bg.querySelector('#s-close').onclick = () => { audioManager.playSfx('click'); this.closeModal(); };
    const r = bg.querySelector('#s-reset');
    if (r) r.onclick = () => { audioManager.playSfx('click'); onReset(); this.closeModal(); };
  }
}

export const mailUI = new MailUI();
