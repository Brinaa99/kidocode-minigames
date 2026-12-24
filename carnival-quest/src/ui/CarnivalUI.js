import { audioManager } from '../systems/AudioManager.js';
import { FAIRGROUND_UPGRADES } from '../systems/ProgressManager.js';

/**
 * Minimal, restrained Twilight Carnival HUD + Fairground Upgrade Shop.
 * Zero bottom tip bars or oversized cards — keeps the entire twilight fairground visible!
 */
export class CarnivalUI {
  constructor() {
    this.root = document.createElement('div');
    this.root.id = 'cq-ui';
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

  renderHud({ level, done, total, hearts, bankCash, clockText, onBack, onSettings }) {
    this.root.innerHTML = `
      <div class="cq-hud-top">
        <div class="cq-velvet-strip">
          <span class="cq-booth-badge">BOOTH ${level.id}</span>
          <span id="cq-prog">GUEST ${done}/${total}</span>
          <span class="cq-dot"></span>
          <span class="cq-mint" id="cq-till">RM ${bankCash ?? 0}</span>
          <span class="cq-dot"></span>
          <span class="cq-gold" id="cq-clock">${clockText || '7:00 PM'}</span>
        </div>

        <div class="cq-center-strip">
          <div class="cq-pat-track"><div class="cq-pat-fill" id="cq-pat-fill"></div></div>
          <span id="cq-pat-sec">28s</span>
          <div class="cq-stars-box" id="cq-hearts"></div>
        </div>

        <div class="cq-right-btns">
          <button type="button" class="cq-mini-btn" id="cq-fs">FS</button>
          <button type="button" class="cq-mini-btn" id="cq-set">SFX</button>
          <button type="button" class="cq-mini-btn exit" id="cq-back">EXIT</button>
        </div>
      </div>
    `;
    this.root.querySelector('#cq-fs').onclick = () => { audioManager.playSfx('click'); this.toggleFullscreen(); };
    this.root.querySelector('#cq-set').onclick = () => { audioManager.playSfx('click'); onSettings?.(); };
    this.root.querySelector('#cq-back').onclick = () => { audioManager.playSfx('click'); onBack?.(); };
    this.updateHeader({ done, total, hearts, bankCash, clockText });
  }

  updateHeader({ done, total, hearts, bankCash, clockText }) {
    const p = this.root.querySelector('#cq-prog');
    if (p && done !== undefined) p.textContent = `GUEST ${done}/${total}`;
    const t = this.root.querySelector('#cq-till');
    if (t && bankCash !== undefined) t.textContent = `RM ${bankCash}`;
    const c = this.root.querySelector('#cq-clock');
    if (c && clockText) c.textContent = clockText;
    const hEl = this.root.querySelector('#cq-hearts');
    if (hEl && hearts !== undefined) {
      hEl.innerHTML = Array.from({ length: 3 }, (_, i) =>
        `<span class="cq-star-pip ${i < hearts ? 'lit' : 'dim'}">★</span>`,
      ).join('');
    }
  }

  updatePatience(left, max) {
    const fill = this.root.querySelector('#cq-pat-fill');
    const sec = this.root.querySelector('#cq-pat-sec');
    if (!fill || !sec) return;
    const pct = Math.max(0, Math.min(100, (left / max) * 100));
    fill.style.width = `${pct}%`;
    fill.style.background = pct < 28 ? '#ef4444' : pct < 55 ? '#facc15' : '#2dd4bf';
    sec.textContent = `${Math.ceil(left)}s`;
  }

  openShop(progress, { onChanged } = {}) {
    this.closeModal();
    const bg = document.createElement('div');
    bg.className = 'cq-modal-bg';
    const render = () => {
      const rows = FAIRGROUND_UPGRADES.map((item) => {
        const owned = progress.hasUpgrade(item.id);
        const can = progress.data.cash >= item.cost;
        const btn = owned
          ? '<span class="cq-tag">OPEN!</span>'
          : `<button type="button" class="cq-btn ${can ? 'crimson' : 'brass'}" data-buy="${item.id}" ${can ? '' : 'disabled'}>RM ${item.cost}</button>`;
        return `<div class="cq-shop-row"><div style="text-align:left;"><strong>${item.name}</strong><div style="font-size:13px;color:#5c243b;">${item.desc}</div></div>${btn}</div>`;
      }).join('');
      bg.innerHTML = `
        <div class="cq-modal wide">
          <h2>FAIRGROUND UPGRADES</h2>
          <div style="font-weight:900;color:#8e1928;margin-bottom:10px;">PARK BANK: RM ${progress.data.cash}</div>
          <div class="cq-shop-list">${rows}</div>
          <div style="margin-top:14px;"><button type="button" class="cq-btn brass" id="sh-close">DONE</button></div>
        </div>
      `;
      bg.querySelectorAll('[data-buy]').forEach((b) => {
        b.onclick = () => {
          if (progress.buyUpgrade(b.dataset.buy)) {
            audioManager.playRegisterBell();
            onChanged?.();
            render();
          }
        };
      });
      bg.querySelector('#sh-close').onclick = () => { audioManager.playSfx('click'); this.closeModal(); };
    };
    render();
    document.body.appendChild(bg);
    this.modal = bg;
  }

  openSettings({ onReset } = {}) {
    this.closeModal();
    const bg = document.createElement('div');
    bg.className = 'cq-modal-bg';
    const s = audioManager.settings;
    bg.innerHTML = `
      <div class="cq-modal">
        <h2>CARNIVAL SOUND</h2>
        <div class="cq-set-row"><span>Music</span><input id="s-bgm" type="range" min="0" max="100" value="${Math.round(s.bgmVolume * 100)}"/></div>
        <div class="cq-set-row"><span>SFX</span><input id="s-sfx" type="range" min="0" max="100" value="${Math.round(s.sfxVolume * 100)}"/></div>
        <div class="cq-set-row"><span>Audio</span><button type="button" class="cq-btn brass" id="s-mute">${s.muted ? 'Muted' : 'Sound On'}</button></div>
        <div style="display:flex;gap:12px;justify-content:center;margin-top:16px;">
          <button type="button" class="cq-btn brass" id="s-close">DONE</button>
          ${onReset ? '<button type="button" class="cq-btn crimson" id="s-reset">RESET</button>' : ''}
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

export const carnivalUI = new CarnivalUI();
