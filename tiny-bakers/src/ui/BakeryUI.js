import { audioManager } from '../systems/AudioManager.js';
import { BAKERY_SHOP_ITEMS } from '../systems/ProgressManager.js';

/**
 * Minimal Cozy Timber Cooking-Game HUD + Illustrated Recipe Book + Bakery Shop.
 * Zero bulky bottom tip bars — leaves the entire animated bakery kitchen open!
 */
export class BakeryUI {
  constructor() {
    this.root = document.createElement('div');
    this.root.id = 'tb-ui';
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

  renderGameHud({ level, served, total, hearts, streak, coins, onBack, onSettings, onBook, onAction }) {
    this.root.innerHTML = `
      <div class="tb-hud-bar">
        <div class="tb-timber-pill">
          <span class="tb-day-tag">DAY ${level.id}</span>
          <span id="tb-orders">SERVED ${served}/${total}</span>
          <span class="tb-dot"></span>
          <span class="tb-coin" id="tb-coins">${coins ?? 0} C</span>
          <span class="tb-dot"></span>
          <span id="tb-hearts"></span>
          <span class="tb-streak" id="tb-streak">x${Math.max(1, streak)}</span>
        </div>

        <div class="tb-hud-right">
          <button type="button" class="tb-mini-btn recipe" id="tb-book">RECIPES</button>
          <button type="button" class="tb-mini-btn" id="tb-fs">FS</button>
          <button type="button" class="tb-mini-btn" id="tb-set">SFX</button>
          <button type="button" class="tb-mini-btn exit" id="tb-back">MENU</button>
        </div>
      </div>

      <div class="tb-bottom-corner">
        <button type="button" class="tb-act-fab" id="tb-act-btn">
          <span>ACT</span>
          <span>SPACE</span>
        </button>
      </div>
    `;

    this.root.querySelector('#tb-book').onclick = () => { audioManager.playSfx('click'); onBook?.(); };
    this.root.querySelector('#tb-fs').onclick = () => { audioManager.playSfx('click'); this.toggleFullscreen(); };
    this.root.querySelector('#tb-set').onclick = () => { audioManager.playSfx('click'); onSettings?.(); };
    this.root.querySelector('#tb-back').onclick = () => { audioManager.playSfx('click'); onBack?.(); };
    this.root.querySelector('#tb-act-btn').onclick = () => onAction?.();
    this.updateHud({ served, total, hearts, streak, coins });
  }

  updateHud({ served, total, hearts, streak, coins }) {
    const o = this.root.querySelector('#tb-orders');
    if (o && served !== undefined) o.textContent = `SERVED ${served}/${total}`;
    const c = this.root.querySelector('#tb-coins');
    if (c && coins !== undefined) c.textContent = `${coins} C`;
    const h = this.root.querySelector('#tb-hearts');
    if (h && hearts !== undefined) {
      h.innerHTML = Array.from({ length: 3 }, (_, i) =>
        `<span class="tb-heart ${i < hearts ? 'on' : 'off'}">♥</span>`,
      ).join('');
    }
    const s = this.root.querySelector('#tb-streak');
    if (s && streak !== undefined) s.textContent = `x${Math.max(1, streak)}`;
  }

  openRecipeBook() {
    this.closeModal();
    const bg = document.createElement('div');
    bg.className = 'tb-modal-bg';
    bg.innerHTML = `
      <div class="tb-modal wide">
        <h2 class="tb-modal-title">CHEF'S RECIPE BOOK</h2>
        <div class="tb-book-grid">
          <div class="tb-recipe-card">
            <strong>1. COUNT &amp; BAKE</strong>
            <span>Grab +1 / +5 / +10 crates → Drop in Mixing Bowl → Carry Bowl to Brick Oven → Grab Hot Box → Ring Serve Bell!</span>
          </div>
          <div class="tb-recipe-card">
            <strong>2. CAKE FRACTIONS</strong>
            <span>Chop cake into HALVES (2) or QUARTERS (4) → Add slices (1/2, 1/4, 3/4) → Pick Up Plate → Add Berries if asked → Serve!</span>
          </div>
          <div class="tb-recipe-card">
            <strong>3. MISSING MIX-INS</strong>
            <span>Some bowls start partly full (e.g. 6 + ? = 15). Add only the remaining amount, bake in the oven, and serve!</span>
          </div>
          <div class="tb-recipe-card">
            <strong>4. DISPLAY TRAYS</strong>
            <span>Compare Tray A vs Tray B on the display tables, carry the MOST / FEWEST / BIGGER tray straight to the Serving Bell!</span>
          </div>
        </div>
        <div style="margin-top:14px;">
          <button type="button" class="tb-btn green" id="rb-close">BACK TO KITCHEN</button>
        </div>
      </div>
    `;
    document.body.appendChild(bg);
    this.modal = bg;
    bg.querySelector('#rb-close').onclick = () => { audioManager.playSfx('click'); this.closeModal(); };
  }

  openShop(progress, { onChanged } = {}) {
    this.closeModal();
    const bg = document.createElement('div');
    bg.className = 'tb-modal-bg';
    const render = () => {
      const itemsHtml = BAKERY_SHOP_ITEMS.map((item) => {
        const owned = progress.hasUpgrade(item.id);
        const canAfford = progress.data.coins >= item.cost;
        const btn = owned
          ? '<span class="tb-owned">OWNED</span>'
          : `<button type="button" class="tb-btn ${canAfford ? 'green' : 'red'}" data-buy="${item.id}" ${canAfford ? '' : 'disabled'}>${item.cost} C</button>`;
        return `
          <div class="tb-shop-row">
            <div style="text-align:left;">
              <strong>${item.name}</strong>
              <div style="font-size:13px;color:#733c24;">${item.desc}</div>
            </div>
            ${btn}
          </div>`;
      }).join('');

      bg.innerHTML = `
        <div class="tb-modal wide">
          <h2 class="tb-modal-title">BAKERY UPGRADES &amp; DECOR</h2>
          <div class="tb-shop-bal">YOUR COINS: <strong>${progress.data.coins}</strong></div>
          <div class="tb-shop-list">${itemsHtml}</div>
          <div style="margin-top:14px;">
            <button type="button" class="tb-btn wood" id="sh-close">DONE</button>
          </div>
        </div>
      `;
      bg.querySelectorAll('[data-buy]').forEach((b) => {
        b.onclick = () => {
          if (progress.buyUpgrade(b.dataset.buy)) {
            audioManager.playCoin();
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
    bg.className = 'tb-modal-bg';
    const s = audioManager.settings;
    bg.innerHTML = `
      <div class="tb-modal">
        <h2 class="tb-modal-title">KITCHEN AUDIO</h2>
        <div class="tb-set-row"><span>MUSIC</span><input id="s-bgm" type="range" min="0" max="100" value="${Math.round(s.bgmVolume * 100)}"/></div>
        <div class="tb-set-row"><span>SFX</span><input id="s-sfx" type="range" min="0" max="100" value="${Math.round(s.sfxVolume * 100)}"/></div>
        <div class="tb-set-row"><span>MUTE</span><button type="button" class="tb-btn wood" id="s-mute">${s.muted ? 'MUTED' : 'SOUND ON'}</button></div>
        <div style="display:flex;gap:12px;justify-content:center;margin-top:18px;">
          <button type="button" class="tb-btn green" id="s-close">DONE</button>
          ${onReset ? '<button type="button" class="tb-btn red" id="s-reset">RESET SAVE</button>' : ''}
        </div>
      </div>
    `;
    document.body.appendChild(bg);
    this.modal = bg;
    bg.querySelector('#s-bgm').oninput = (e) => audioManager.setBgmVolume(Number(e.target.value) / 100);
    bg.querySelector('#s-sfx').oninput = (e) => { audioManager.setSfxVolume(Number(e.target.value) / 100); audioManager.playSfx('click'); };
    bg.querySelector('#s-mute').onclick = (e) => { const m = audioManager.toggleMute(); e.currentTarget.textContent = m ? 'MUTED' : 'SOUND ON'; };
    bg.querySelector('#s-close').onclick = () => { audioManager.playSfx('click'); this.closeModal(); };
    const r = bg.querySelector('#s-reset');
    if (r) r.onclick = () => { audioManager.playSfx('click'); onReset(); this.closeModal(); };
  }
}

export const bakeryUI = new BakeryUI();
