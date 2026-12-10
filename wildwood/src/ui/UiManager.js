import {
  NATIVE_PLANTS,
  SPECIES_CATALOG,
  getMissionStatus,
  isSpeciesActive,
} from '../rules/ecosystemState.js';
import { getZoneName } from '../rules/valleyConfig.js';

export class UiManager {
  constructor(root, callbacks) {
    this.root = root;
    this.cb = callbacks;
    this.screen = 'LOADING'; // LOADING | MENU | PLAY
    this.modal = null; // null | 'journal' | 'station' | 'pause' | 'complete'
    this.loadInfo = { loaded: 0, total: 1 };
    this.lastEco = null;
    this.lastPrompt = null;
    this.lastPos = { x: -14.5, z: -12 };
    this.muted = false;
    this.fullscreen = false;
    this.hudCache = {};
    this.focusedMission = null;
  }

  setLoading(loaded, total) {
    this.loadInfo = { loaded, total };
    if (this.screen === 'LOADING') this.render();
  }

  setScreen(screen) {
    this.screen = screen;
    this.render();
  }

  setModal(modal) {
    this.modal = modal;
    this.cb.onPauseChange?.(Boolean(modal));
    this.render();
  }

  updateLive(eco, prompt, playerPos) {
    this.lastEco = eco;
    this.lastPrompt = prompt;
    this.lastPos = playerPos;
    if (this.screen !== 'PLAY' || this.modal) return;
    if (!this.root.querySelector('#eco-bars')) {
      this.render();
      return;
    }
    this.patchHud();
  }

  barColor(val, invert = false) {
    const score = invert ? 100 - val : val;
    if (score >= 70) return '#4ade80';
    if (score >= 45) return '#facc15';
    return '#f97316';
  }

  patchHud() {
    const eco = this.lastEco;
    if (!eco) return;

    const zoneName = getZoneName(this.lastPos.x, this.lastPos.z);
    if (this.hudCache.zone !== zoneName) {
      this.hudCache.zone = zoneName;
      const zoneEl = this.root.querySelector('#zone-name');
      if (zoneEl) zoneEl.textContent = zoneName;
    }

    const obsText = `${eco.speciesObserved.length}/${SPECIES_CATALOG.length}`;
    if (this.hudCache.obs !== obsText) {
      this.hudCache.obs = obsText;
      const obsEl = this.root.querySelector('#obs-count');
      if (obsEl) obsEl.textContent = obsText;
    }

    const barKey = `${eco.waterQuality}-${eco.soilHealth}-${eco.vegetationCover}-${eco.habitatQuality}-${eco.biodiversity}`;
    if (this.hudCache.bars !== barKey) {
      this.hudCache.bars = barKey;
      const bars = [
        ['water', eco.waterQuality, false],
        ['soil', eco.soilHealth, false],
        ['veg', eco.vegetationCover, false],
        ['hab', eco.habitatQuality, false],
        ['bio', eco.biodiversity, false],
      ];
      for (const [id, val, inv] of bars) {
        const valEl = this.root.querySelector(`#val-${id}`);
        const fillEl = this.root.querySelector(`#fill-${id}`);
        if (valEl) valEl.textContent = `${val}%`;
        if (fillEl) {
          fillEl.style.width = `${val}%`;
          fillEl.style.backgroundColor = this.barColor(val, inv);
        }
      }
    }

    const { missions } = getMissionStatus(eco);
    const mKey = `${this.focusedMission || ''}|${missions.map((m) => `${m.done}:${m.detail}`).join('|')}`;
    if (this.hudCache.missions !== mKey) {
      this.hudCache.missions = mKey;
      const missionWrap = this.root.querySelector('#mission-list');
      if (missionWrap) {
        missionWrap.innerHTML = missions
          .map(
            (m) => `
            <button type="button" class="mission-item ${m.done ? 'done' : ''} ${this.focusedMission === m.id ? 'focused' : ''}" data-mission="${m.id}" title="Track this objective">
              <span class="m-dot">${m.done ? '✓' : '▸'}</span>
              <div>
                <b>${m.title}</b>
                <small>${m.detail}</small>
              </div>
            </button>`
          )
          .join('');
        missionWrap.querySelectorAll('[data-mission]').forEach((btn) => {
          btn.onclick = () => {
            this.focusedMission = this.focusedMission === btn.dataset.mission ? null : btn.dataset.mission;
            this.cb.onFocusMission?.(this.focusedMission);
            this.patchHud();
          };
        });
      }
    }

    const invKey = `${eco.inventory.treeSeeds}-${eco.inventory.flowerBulbs}-${eco.inventory.compost}-${eco.inventory.bioFilters}-${eco.inventory.invasiveSamples}`;
    if (this.hudCache.inv !== invKey) {
      this.hudCache.inv = invKey;
      const invWrap = this.root.querySelector('#inv-counts');
      if (invWrap) {
        invWrap.innerHTML = `
          <span class="inv-chip">Seeds <b>${eco.inventory.treeSeeds}</b></span>
          <span class="inv-chip">Bulbs <b>${eco.inventory.flowerBulbs}</b></span>
          <span class="inv-chip">Compost <b>${eco.inventory.compost}</b></span>
          <span class="inv-chip">Filters <b>${eco.inventory.bioFilters}</b></span>
        `;
      }
      const weedBtn = this.root.querySelector('[data-plant="invasive_vine"]');
      if (weedBtn) {
        weedBtn.style.display = eco.inventory.invasiveSamples > 0 ? '' : 'none';
      }
    }

    if (this.hudCache.plant !== eco.selectedPlantId) {
      this.hudCache.plant = eco.selectedPlantId;
      const plantWrap = this.root.querySelector('#plant-bar');
      if (plantWrap) {
        plantWrap.querySelectorAll('.plant-slot').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.plant === eco.selectedPlantId);
        });
      }
    }

    if (this.hudCache.toast !== eco.lastEvent) {
      this.hudCache.toast = eco.lastEvent;
      const toastEl = this.root.querySelector('#event-toast');
      if (toastEl) toastEl.textContent = eco.lastEvent;
    }

    const promptKey = this.lastPrompt
      ? `${this.lastPrompt.text}|${this.lastPrompt.actionBtn || ''}|${this.lastPrompt.obsBtn || ''}|${this.lastPrompt.altBtn || ''}`
      : '';
    if (this.hudCache.prompt !== promptKey) {
      this.hudCache.prompt = promptKey;
      const promptWrap = this.root.querySelector('#interact-slot');
      if (promptWrap) {
        if (this.lastPrompt) {
          promptWrap.innerHTML = `
            <div class="ww-card interact-pill">
              <span>${this.lastPrompt.text}</span>
              ${this.lastPrompt.actionBtn ? `<button type="button" class="ww-btn primary" id="btn-do-act">${this.lastPrompt.actionBtn}</button>` : ''}
              ${this.lastPrompt.obsBtn ? `<button type="button" class="ww-btn" id="btn-do-obs">${this.lastPrompt.obsBtn}</button>` : ''}
              ${this.lastPrompt.altBtn ? `<button type="button" class="ww-btn warn" id="btn-do-alt">${this.lastPrompt.altBtn}</button>` : ''}
            </div>
          `;
          const b1 = promptWrap.querySelector('#btn-do-act');
          if (b1) b1.onclick = () => this.cb.onInteract?.();
          const bObs = promptWrap.querySelector('#btn-do-obs');
          if (bObs) bObs.onclick = () => this.cb.onObserve?.();
          const b2 = promptWrap.querySelector('#btn-do-alt');
          if (b2) b2.onclick = () => this.cb.onAltInteract?.();
        } else {
          promptWrap.innerHTML = '';
        }
      }
    }
  }

  render() {
    this.hudCache = {};
    this.root.innerHTML = '';

    if (this.screen === 'LOADING') {
      const pct = Math.round((this.loadInfo.loaded / Math.max(1, this.loadInfo.total)) * 100);
      this.root.innerHTML = `
        <div class="loading-screen">
          <div class="ww-card loading-box">
            <p class="eyebrow">PROJECT WILDWOOD</p>
            <h2>Entering The Forgotten Valley</h2>
            <p style="font-size:13px;color:#b7d7c3;margin-top:6px;">Loading 3D models & wildlife habitats (${pct}%)</p>
            <div class="loading-bar"><div class="loading-fill" style="width:${pct}%"></div></div>
          </div>
        </div>
      `;
      return;
    }

    if (this.screen === 'MENU') {
      this.root.innerHTML = `
        <div class="menu-screen">
          <div class="menu-top">
            <div class="brand-pill">WILDWOOD</div>
            <div class="top-actions">
              <button type="button" class="ww-btn" data-act="mute">${this.muted ? 'Sound: Off' : 'Sound: On'}</button>
              <button type="button" class="ww-btn" data-act="fs">${this.fullscreen ? 'Exit' : 'Fullscreen'}</button>
            </div>
          </div>

          <div class="ww-card menu-hero">
            <p class="eyebrow">FORGOTTEN VALLEY</p>
            <h1>WILDWOOD</h1>
            <div class="menu-actions" style="margin-top:14px;">
              <button type="button" class="ww-btn primary lg" data-act="start">Play</button>
              <button type="button" class="ww-btn lg" data-act="journal">Field Guide</button>
            </div>
            <div class="menu-controls-hint">
              <span><kbd>WASD</kbd> Move</span>
              <span><kbd>Drag</kbd> Camera</span>
              <span><kbd>E</kbd> Act</span>
              <span><kbd>F</kbd> Observe</span>
            </div>
          </div>

          <div></div>
        </div>
      `;
      this.root.querySelector('[data-act="start"]').onclick = () => this.cb.onStartPlay?.();
      this.root.querySelector('[data-act="journal"]').onclick = () => this.setModal('journal');
      this.root.querySelector('[data-act="mute"]').onclick = () => this.cb.onToggleMute?.();
      this.root.querySelector('[data-act="fs"]').onclick = () => this.cb.onToggleFullscreen?.();
      return;
    }

    // PLAY HUD
    const eco = this.lastEco;
    this.root.innerHTML = `
      <div class="hud-overlay">
        <div class="hud-top-row">
          <section class="ww-card eco-panel" aria-label="Ecosystem Status Panel">
            <div class="zone-header">
              <strong id="zone-name">Forgotten Valley</strong>
              <span id="obs-count">0/${SPECIES_CATALOG.length}</span>
            </div>
            <div id="eco-bars">
              ${[
                ['water', 'Water'],
                ['soil', 'Soil'],
                ['veg', 'Flora'],
                ['hab', 'Home'],
                ['bio', 'Life'],
              ]
                .map(
                  ([k, label]) => `
                <div class="stat-row">
                  <div class="stat-label"><span>${label}</span><b id="val-${k}">0%</b></div>
                  <div class="stat-track"><div class="stat-fill" id="fill-${k}"></div></div>
                </div>`
                )
                .join('')}
            </div>
          </section>

          <div class="hud-right-col">
            <div class="hud-toolbar">
              <button type="button" class="ww-btn" data-act="journal">Guide</button>
              <button type="button" class="ww-btn" data-act="mute">${this.muted ? 'Muted' : 'Sound'}</button>
              <button type="button" class="ww-btn" data-act="fs">${this.fullscreen ? 'Exit' : 'Full'}</button>
              <button type="button" class="ww-btn" data-act="pause">Pause</button>
            </div>
            <section class="ww-card mission-panel" aria-label="Goals">
              <div class="panel-title">GOALS</div>
              <div id="mission-list"></div>
            </section>
          </div>
        </div>

        <div class="hud-bottom-row">
          <section class="ww-card inventory-dock" aria-label="Resource Inventory and Planting">
            <div class="inv-counts" id="inv-counts"></div>
            <div class="plant-bar" id="plant-bar">
              ${NATIVE_PLANTS.map(
                (p, idx) => `
                <button type="button" class="plant-slot ${p.kind === 'invasive' ? 'invasive' : ''}" data-plant="${p.id}" title="${p.description}">
                  <b>${idx + 1}. ${p.name}</b>
                  <small>${Object.entries(p.cost).map(([k, v]) => `${v} ${k.replace('treeSeeds', 'Seed').replace('flowerBulbs', 'Bulb').replace('compost', 'Compost').replace('invasiveSamples', 'Weed')}`).join(' + ')}</small>
                </button>`
              ).join('')}
            </div>
          </section>

          <div class="prompt-stack">
            <div id="interact-slot"></div>
            <div class="ww-card event-toast" id="event-toast">Explore The Forgotten Valley.</div>
          </div>
        </div>

        <div class="touch-controls">
          <div class="touch-stick" id="touch-stick" aria-label="Move Joystick">
            <div class="touch-knob" id="touch-knob"></div>
          </div>
          <button type="button" class="touch-hop" id="touch-hop">HOP</button>
        </div>
      </div>
    `;

    this.root.querySelector('[data-act="journal"]').onclick = () => this.setModal('journal');
    this.root.querySelector('[data-act="mute"]').onclick = () => this.cb.onToggleMute?.();
    this.root.querySelector('[data-act="fs"]').onclick = () => this.cb.onToggleFullscreen?.();
    this.root.querySelector('[data-act="pause"]').onclick = () => this.setModal('pause');

    this.root.querySelectorAll('.plant-slot').forEach((btn) => {
      btn.onclick = () => this.cb.onSelectPlant?.(btn.dataset.plant);
    });

    const stick = this.root.querySelector('#touch-stick');
    const knob = this.root.querySelector('#touch-knob');
    if (stick && knob) {
      let activeId = null;
      const updateStick = (e) => {
        const rect = stick.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = rect.width * 0.36;
        let dx = e.clientX - cx;
        let dy = e.clientY - cy;
        const d = Math.hypot(dx, dy);
        if (d > maxR) {
          dx = (dx / d) * maxR;
          dy = (dy / d) * maxR;
        }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        this.cb.onTouchMove?.(dx / maxR, dy / maxR);
      };
      const resetStick = () => {
        activeId = null;
        knob.style.transform = 'translate(0px, 0px)';
        this.cb.onTouchMove?.(0, 0);
      };
      stick.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        activeId = e.pointerId;
        stick.setPointerCapture?.(e.pointerId);
        updateStick(e);
      });
      stick.addEventListener('pointermove', (e) => {
        if (e.pointerId === activeId) updateStick(e);
      });
      stick.addEventListener('pointerup', (e) => {
        if (e.pointerId === activeId) resetStick();
      });
      stick.addEventListener('pointercancel', resetStick);
    }

    const hopBtn = this.root.querySelector('#touch-hop');
    if (hopBtn) {
      hopBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.cb.onHop?.();
      });
    }

    if (eco) this.patchHud();

    // Render active modal
    if (this.modal === 'journal') this.renderJournalModal();
    else if (this.modal === 'station') this.renderStationModal();
    else if (this.modal === 'pause') this.renderPauseModal();
    else if (this.modal === 'complete') this.renderCompleteModal();
  }

  renderJournalModal() {
    const eco = this.lastEco;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="ww-card modal-card">
        <div class="modal-head">
          <div>
            <p class="eyebrow">FORGOTTEN VALLEY FIELD GUIDE</p>
            <h2>Wildlife & Food Web Journal</h2>
          </div>
          <button type="button" class="ww-btn" data-close="1">Close</button>
        </div>

        <div class="foodweb-box">
          <b>Valley Food Web:</b> Native Trees &amp; Flowers (<i>Producers</i>) feed Insects &amp; Herbivores (<i>Woodland Doe, Valley Stag</i>), supporting Omnivores (<i>Red Fox</i>) and Apex Predators (<i>Timber Wolf</i>) that prevent overgrazing.
        </div>

        <div class="species-grid">
          ${SPECIES_CATALOG.map((sp) => {
            const active = eco ? isSpeciesActive(eco, sp) : false;
            const seen = eco ? eco.speciesObserved.includes(sp.id) : false;
            const reqText = Object.entries(sp.requirements)
              .map(([k, v]) => `${k.replace('min', '')} ≥ ${v}%`)
              .join(' · ');
            return `
              <article class="species-card ${seen ? 'observed' : ''}">
                <div class="species-head">
                  <strong>${sp.name}</strong>
                  <span class="badge ${seen ? 'ok' : active ? 'ok' : 'wait'}">
                    ${seen ? 'OBSERVED' : active ? 'IN VALLEY' : 'ABSENT'}
                  </span>
                </div>
                <small style="color:#86efac;">${sp.role}</small>
                <p><b>Food Web:</b> ${sp.foodChain}</p>
                <p><b>Habitat Needs:</b> ${reqText}</p>
                <p>${sp.notes}</p>
              </article>
            `;
          }).join('')}
        </div>
      </div>
    `;
    backdrop.onclick = (e) => {
      if (e.target === backdrop) this.setModal(null);
    };
    backdrop.querySelector('[data-close]').onclick = () => this.setModal(null);
    this.root.appendChild(backdrop);
  }

  renderStationModal() {
    const eco = this.lastEco;
    const { missions, nativeCount } = getMissionStatus(eco);
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="ww-card modal-card">
        <div class="modal-head">
          <div>
            <p class="eyebrow">RANGER OBSERVATION STATION</p>
            <h2>Valley Telemetry & Lab</h2>
          </div>
          <button type="button" class="ww-btn" data-close="1">Resume</button>
        </div>
        <div class="foodweb-box">
          <b>Ecosystem Readout:</b> Water Quality <b>${eco.waterQuality}%</b> &bull; Soil Health <b>${eco.soilHealth}%</b> &bull; Biodiversity <b>${eco.biodiversity}%</b> &bull; Native Plantings <b>${nativeCount}</b> &bull; Invasive Load <b>${eco.invasiveLoad}%</b>
        </div>
        <div style="font-size:13px;color:#cde4d4;line-height:1.55;">
          ${missions.map((m) => `<p style="margin-bottom:6px;">${m.done ? '✅' : '⬜'} <b>${m.title}:</b> ${m.detail}</p>`).join('')}
        </div>
        ${
          eco.inventory.invasiveSamples > 0
            ? `<div style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px;border-radius:9px;background:rgba(88,28,88,0.35);border:1px solid rgba(217,70,239,0.4);">
                 <span style="font-size:12px;">You have ${eco.inventory.invasiveSamples} Invasive Thorn-Bramble sample(s) bagged.</span>
                 <button type="button" class="ww-btn warn" id="btn-dispose-inv">Safely Compost Sample</button>
               </div>`
            : ''
        }
      </div>
    `;
    backdrop.onclick = (e) => {
      if (e.target === backdrop) this.setModal(null);
    };
    backdrop.querySelector('[data-close]').onclick = () => this.setModal(null);
    const dispBtn = backdrop.querySelector('#btn-dispose-inv');
    if (dispBtn) {
      dispBtn.onclick = () => {
        this.cb.onDisposeInvasive?.();
        this.setModal('station');
      };
    }
    this.root.appendChild(backdrop);
  }

  renderPauseModal() {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="ww-card modal-card sm">
        <p class="eyebrow">SIMULATION PAUSED</p>
        <h2>Forgotten Valley</h2>
        <div class="modal-btns">
          <button type="button" class="ww-btn primary" data-act="resume">Resume Exploration</button>
          <button type="button" class="ww-btn" data-act="journal">Open Wildlife Journal</button>
          <button type="button" class="ww-btn" data-act="restart">Reset Valley</button>
          <button type="button" class="ww-btn" data-act="menu">Main Menu</button>
        </div>
      </div>
    `;
    backdrop.querySelector('[data-act="resume"]').onclick = () => this.setModal(null);
    backdrop.querySelector('[data-act="journal"]').onclick = () => this.setModal('journal');
    backdrop.querySelector('[data-act="restart"]').onclick = () => this.cb.onRestart?.();
    backdrop.querySelector('[data-act="menu"]').onclick = () => this.cb.onBackMenu?.();
    this.root.appendChild(backdrop);
  }

  renderCompleteModal() {
    const eco = this.lastEco;
    const activeSpecies = SPECIES_CATALOG.filter((sp) => isSpeciesActive(eco, sp)).length;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="ww-card modal-card sm">
        <p class="eyebrow">ECOSYSTEM RESTORED</p>
        <h2>The Forgotten Valley Thrives!</h2>
        <div class="foodweb-box">
          <b>Biodiversity:</b> ${eco.biodiversity}% &bull; <b>Water Quality:</b> ${eco.waterQuality}%<br/>
          <b>Active Species:</b> ${activeSpecies}/${SPECIES_CATALOG.length} &bull; <b>Journal Observed:</b> ${eco.speciesObserved.length}/${SPECIES_CATALOG.length}
        </div>
        <p style="font-size:13px;color:#cde4d4;">Clean water, healthy soil, and native flora restored balance across the entire valley food web.</p>
        <div class="modal-btns">
          <button type="button" class="ww-btn primary" data-act="continue">Continue Exploring Valley</button>
          <button type="button" class="ww-btn" data-act="journal">Inspect Wildlife Journal</button>
          <button type="button" class="ww-btn" data-act="restart">Start Fresh Restoration</button>
        </div>
      </div>
    `;
    backdrop.querySelector('[data-act="continue"]').onclick = () => this.setModal(null);
    backdrop.querySelector('[data-act="journal"]').onclick = () => this.setModal('journal');
    backdrop.querySelector('[data-act="restart"]').onclick = () => this.cb.onRestart?.();
    this.root.appendChild(backdrop);
  }
}
