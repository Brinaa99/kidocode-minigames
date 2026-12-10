import { HERO_SUITS } from '../rules/gameState.js';
import { LEVELS } from '../rules/levels.js';
import { gameBus } from '../scenes/BootScene.js';

const SUIT_ICON = {
  green: './assets/platformer/Tiles/Characters/tile_0000.png',
  blue: './assets/platformer/Tiles/Characters/tile_0002.png',
  pink: './assets/platformer/Tiles/Characters/tile_0004.png',
  gold: './assets/platformer/Tiles/Characters/tile_0006.png',
};

export class UiShell {
  constructor({ game, store, audio, root, appEl }) {
    this.game = game;
    this.store = store;
    this.audio = audio;
    this.root = root;
    this.appEl = appEl;

    this.screen = 'MENU'; // MENU | STAGES | PLAY
    this.howToOpen = false;
    this.paused = false;
    this.endData = null; // { kind: 'victory'|'gameover', ... }
    this.hud = { level: LEVELS[0], run: null };

    this.bind();
  }

  bind() {
    gameBus.on('boot:ready', () => this.render());
    gameBus.on('hud:update', (data) => {
      this.hud = data;
      if (this.screen === 'PLAY') this.updateHudFast();
    });
    gameBus.on('stage:victory', ({ level, summary }) => {
      this.endData = { kind: 'victory', level, summary };
      this.render();
    });
    gameBus.on('stage:gameover', ({ level, run }) => {
      this.endData = { kind: 'gameover', level, run };
      this.render();
    });

    document.addEventListener('fullscreenchange', () => this.render());
    window.addEventListener('keydown', (e) => {
      if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        this.toggleFullscreen();
      } else if (e.key === 'Escape' && this.screen === 'PLAY' && !this.endData) {
        this.togglePause();
      }
    });
  }

  async toggleFullscreen() {
    this.audio.ensure();
    try {
      if (!document.fullscreenElement) await this.appEl.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      // ignore
    }
    this.render();
  }

  toggleMute() {
    this.audio.ensure();
    this.store.setMuted(!this.store.isMuted());
    this.audio.syncMute();
    this.render();
  }

  togglePause(force) {
    this.paused = typeof force === 'boolean' ? force : !this.paused;
    gameBus.emit('game:pause', { paused: this.paused });
    this.render();
  }

  startStage(levelId) {
    this.audio.ensure();
    this.screen = 'PLAY';
    this.paused = false;
    this.endData = null;
    this.howToOpen = false;
    this.game.scene.stop('MenuScene');
    this.game.scene.start('PlayScene', { levelId });
    this.render();
  }

  backToMenu() {
    this.paused = false;
    this.endData = null;
    this.screen = 'MENU';
    this.game.scene.stop('PlayScene');
    this.game.scene.start('MenuScene');
    this.render();
  }

  starsHtml(count) {
    return [1, 2, 3]
      .map((i) => `<span class="star ${i <= count ? 'lit' : ''}">★</span>`)
      .join('');
  }

  updateHudFast() {
    const scoreEl = this.root.querySelector('#hud-score');
    if (!scoreEl) {
      this.render();
      return;
    }
    const { run } = this.hud;
    if (!run) return;
    scoreEl.textContent = String(run.score).padStart(4, '0');
    const coinsEl = this.root.querySelector('#hud-coins');
    if (coinsEl) coinsEl.textContent = `${run.coins}`;
    const gemsEl = this.root.querySelector('#hud-gems');
    if (gemsEl) gemsEl.textContent = `${run.gems}`;
    const comboEl = this.root.querySelector('#hud-combo');
    if (comboEl) {
      comboEl.textContent = `${run.combo}x`;
      comboEl.classList.toggle('hot', run.combo > 1);
    }
    const keyEl = this.root.querySelector('#hud-key');
    if (keyEl) keyEl.classList.toggle('found', run.hasKey);

    const heartsWrap = this.root.querySelector('#hud-hearts');
    if (heartsWrap) {
      heartsWrap.innerHTML = [1, 2, 3]
        .map(
          (i) =>
            `<img src="./assets/platformer/Tiles/${i <= run.hearts ? 'tile_0044.png' : 'tile_0046.png'}" class="px-ico" alt="Heart" />`
        )
        .join('');
    }
  }

  render() {
    const muted = this.store.isMuted();
    const isFs = Boolean(document.fullscreenElement);
    const suitId = this.store.getSuitId();
    this.root.innerHTML = '';

    if (this.screen === 'MENU') {
      const wrap = document.createElement('div');
      wrap.className = 'overlay-wrap menu-wrap';
      wrap.innerHTML = `
        <div class="top-bar">
          <div class="pill-badge">
            <img src="./assets/platformer/Tiles/tile_0151.png" class="px-ico" alt="" />
            <span>3 STAGES &bull; KENNEY PIXEL PLATFORMER</span>
          </div>
          <div class="bar-actions">
            <button type="button" class="ui-btn" data-act="mute">${muted ? 'Audio: Off' : 'Audio: On'}</button>
            <button type="button" class="ui-btn" data-act="fs">${isFs ? 'Exit Fullscreen' : 'Fullscreen'}</button>
          </div>
        </div>

        <div class="card menu-card">
          <div class="hero-crest">
            <img src="${SUIT_ICON[suitId]}" class="px-hero" alt="Hero" />
          </div>
          <p class="eyebrow">2D ACTION PLATFORMER</p>
          <h1>SKYHOP HEROES</h1>
          <p class="subtitle">Run, double-jump, air-dash, bounce on springs, stomp bots, and capture every flag!</p>

          <div class="suit-picker" role="group" aria-label="Choose Hero Suit">
            ${HERO_SUITS.map(
              (s) => `
              <button type="button" class="suit-btn ${s.id === suitId ? 'active' : ''}" data-suit="${s.id}" title="${s.name}">
                <img src="${SUIT_ICON[s.id]}" class="px-ico" alt="${s.name}" />
              </button>`
            ).join('')}
          </div>

          <div class="menu-btns">
            <button type="button" class="arcade-btn green" data-act="play">PLAY STAGE 01</button>
            <div class="btn-row">
              <button type="button" class="arcade-btn blue" data-act="stages">STAGE SELECT</button>
              <button type="button" class="arcade-btn amber" data-act="howto">HOW TO PLAY</button>
            </div>
          </div>
        </div>
        <div></div>
      `;
      wrap.querySelector('[data-act="play"]').onclick = () => this.startStage(1);
      wrap.querySelector('[data-act="stages"]').onclick = () => {
        this.screen = 'STAGES';
        this.render();
      };
      wrap.querySelector('[data-act="howto"]').onclick = () => {
        this.howToOpen = true;
        this.render();
      };
      wrap.querySelector('[data-act="mute"]').onclick = () => this.toggleMute();
      wrap.querySelector('[data-act="fs"]').onclick = () => this.toggleFullscreen();
      wrap.querySelectorAll('[data-suit]').forEach((b) => {
        b.onclick = () => {
          this.store.setSuitId(b.dataset.suit);
          this.game.scene.getScene('MenuScene')?.buildBackdrop?.();
          this.render();
        };
      });
      this.root.appendChild(wrap);
    } else if (this.screen === 'STAGES') {
      const wrap = document.createElement('div');
      wrap.className = 'overlay-wrap menu-wrap';
      wrap.innerHTML = `
        <div class="top-bar">
          <button type="button" class="ui-btn" data-act="back">&larr; Main Menu</button>
          <div class="bar-actions">
            <button type="button" class="ui-btn" data-act="mute">${muted ? 'Audio: Off' : 'Audio: On'}</button>
            <button type="button" class="ui-btn" data-act="fs">${isFs ? 'Exit Fullscreen' : 'Fullscreen'}</button>
          </div>
        </div>

        <div class="card stage-card">
          <p class="eyebrow">SELECT ADVENTURE</p>
          <h2>CHOOSE A STAGE</h2>
          <div class="stage-grid">
            ${LEVELS.map((lvl) => {
              const unlocked = this.store.isUnlocked(lvl.id);
              const rec = this.store.getStageRecord(lvl.id);
              return `
                <article class="stage-tile ${unlocked ? '' : 'locked'}">
                  <div class="stage-head">
                    <span>STAGE 0${lvl.id}</span>
                    <div class="stars">${this.starsHtml(rec.stars || 0)}</div>
                  </div>
                  <h3>${lvl.name}</h3>
                  <p>${lvl.subtitle}</p>
                  <div class="stage-foot">
                    <small>Best: ${rec.bestScore || 0}</small>
                    ${
                      unlocked
                        ? `<button type="button" class="arcade-btn green sm" data-stage="${lvl.id}">GO!</button>`
                        : `<span class="lock-tag">LOCKED</span>`
                    }
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </div>
        <div></div>
      `;
      wrap.querySelector('[data-act="back"]').onclick = () => {
        this.screen = 'MENU';
        this.render();
      };
      wrap.querySelector('[data-act="mute"]').onclick = () => this.toggleMute();
      wrap.querySelector('[data-act="fs"]').onclick = () => this.toggleFullscreen();
      wrap.querySelectorAll('[data-stage]').forEach((b) => {
        b.onclick = () => this.startStage(Number(b.dataset.stage));
      });
      this.root.appendChild(wrap);
    } else if (this.screen === 'PLAY') {
      const { level, run } = this.hud;
      const r = run || { hearts: 3, score: 0, coins: 0, gems: 0, combo: 1, hasKey: false };
      const wrap = document.createElement('div');
      wrap.className = 'overlay-wrap play-hud';
      wrap.innerHTML = `
        <header class="hud-top">
          <div class="hud-group">
            <div class="hud-pill hearts" id="hud-hearts">
              ${[1, 2, 3]
                .map(
                  (i) =>
                    `<img src="./assets/platformer/Tiles/${i <= r.hearts ? 'tile_0044.png' : 'tile_0046.png'}" class="px-ico" alt="Heart" />`
                )
                .join('')}
            </div>
            <div class="hud-pill">
              <img src="./assets/platformer/Tiles/tile_0151.png" class="px-ico" alt="" />
              <b id="hud-coins">${r.coins}</b>
              <img src="./assets/platformer/Tiles/tile_0067.png" class="px-ico" alt="" />
              <b id="hud-gems">${r.gems}</b>
            </div>
            ${
              level.requiresKey
                ? `<div class="hud-pill key-pill ${r.hasKey ? 'found' : ''}" id="hud-key">
                     <img src="./assets/platformer/Tiles/tile_0027.png" class="px-ico" alt="" />
                     <span>${r.hasKey ? 'KEY READY' : 'FIND KEY'}</span>
                   </div>`
                : ''
            }
          </div>

          <div class="hud-title-pill">
            <strong>STAGE 0${level.id}: ${level.name.toUpperCase()}</strong>
            <span>SCORE <b id="hud-score">${String(r.score).padStart(4, '0')}</b> <em id="hud-combo" class="${r.combo > 1 ? 'hot' : ''}">${r.combo}x</em></span>
          </div>

          <div class="hud-group">
            <button type="button" class="ui-btn sm" data-act="howto" title="How to Play">?</button>
            <button type="button" class="ui-btn sm" data-act="mute">${muted ? 'Off' : 'On'}</button>
            <button type="button" class="ui-btn sm" data-act="fs" title="Fullscreen (F)">Full</button>
            <button type="button" class="ui-btn sm" data-act="pause">Pause</button>
          </div>
        </header>

        <div class="hud-bottom">
          <div class="controls-legend">
            <kbd>A/D</kbd> Move &bull; <kbd>W/SPACE</kbd> Jump &amp; Double-Jump &bull; <kbd>SHIFT</kbd> Dash
          </div>
          <div class="touch-pad">
            <div class="touch-left-right">
              <button type="button" class="touch-btn" id="t-left">&larr;</button>
              <button type="button" class="touch-btn" id="t-right">&rarr;</button>
            </div>
            <div class="touch-actions">
              <button type="button" class="touch-btn dash" id="t-dash">DASH</button>
              <button type="button" class="touch-btn jump" id="t-jump">JUMP</button>
            </div>
          </div>
        </div>
      `;

      wrap.querySelector('[data-act="howto"]').onclick = () => {
        this.howToOpen = true;
        if (!this.paused) this.togglePause(true);
        else this.render();
      };
      wrap.querySelector('[data-act="mute"]').onclick = () => this.toggleMute();
      wrap.querySelector('[data-act="fs"]').onclick = () => this.toggleFullscreen();
      wrap.querySelector('[data-act="pause"]').onclick = () => this.togglePause();

      const bindHold = (id, dir) => {
        const el = wrap.querySelector(id);
        if (!el) return;
        const set = (down) => gameBus.emit('touch:dir', { dir, down });
        el.addEventListener('pointerdown', () => set(true));
        el.addEventListener('pointerup', () => set(false));
        el.addEventListener('pointerleave', () => set(false));
      };
      bindHold('#t-left', 'left');
      bindHold('#t-right', 'right');
      wrap.querySelector('#t-jump').addEventListener('pointerdown', () => gameBus.emit('touch:jump'));
      wrap.querySelector('#t-dash').addEventListener('pointerdown', () => gameBus.emit('touch:dash'));

      this.root.appendChild(wrap);
    }

    if (this.paused && !this.howToOpen && !this.endData) {
      const modal = document.createElement('div');
      modal.className = 'modal-bg';
      modal.innerHTML = `
        <div class="card modal-card">
          <h2>PAUSED</h2>
          <p class="subtitle">Take a breather before the next jump!</p>
          <div class="menu-btns">
            <button type="button" class="arcade-btn green" data-act="resume">RESUME</button>
            <button type="button" class="arcade-btn blue" data-act="retry">RESTART STAGE</button>
            <button type="button" class="arcade-btn amber" data-act="menu">MAIN MENU</button>
          </div>
        </div>
      `;
      modal.querySelector('[data-act="resume"]').onclick = () => this.togglePause(false);
      modal.querySelector('[data-act="retry"]').onclick = () => this.startStage(this.hud.level.id);
      modal.querySelector('[data-act="menu"]').onclick = () => this.backToMenu();
      this.root.appendChild(modal);
    }

    if (this.endData) {
      const modal = document.createElement('div');
      modal.className = 'modal-bg';
      if (this.endData.kind === 'victory') {
        const { level, summary } = this.endData;
        const hasNext = level.id < LEVELS.length;
        modal.innerHTML = `
          <div class="card modal-card">
            <p class="eyebrow">STAGE 0${level.id} COMPLETE!</p>
            <h2>${level.name.toUpperCase()}</h2>
            <div class="stars lg">${this.starsHtml(summary.stars)}</div>
            <div class="stats-grid">
              <div><small>SCORE</small><b>${summary.totalScore}</b></div>
              <div><small>COINS / GEMS</small><b>${summary.coins} / ${summary.gems}</b></div>
              <div><small>TIME</small><b>${summary.elapsed}s</b></div>
            </div>
            <div class="menu-btns">
              ${hasNext ? `<button type="button" class="arcade-btn green" data-act="next">NEXT STAGE &rarr;</button>` : ''}
              <button type="button" class="arcade-btn blue" data-act="retry">REPLAY STAGE</button>
              <button type="button" class="arcade-btn amber" data-act="menu">MAIN MENU</button>
            </div>
          </div>
        `;
        if (hasNext) {
          modal.querySelector('[data-act="next"]').onclick = () => this.startStage(level.id + 1);
        }
        modal.querySelector('[data-act="retry"]').onclick = () => this.startStage(level.id);
        modal.querySelector('[data-act="menu"]').onclick = () => this.backToMenu();
      } else {
        const { level, run } = this.endData;
        modal.innerHTML = `
          <div class="card modal-card">
            <p class="eyebrow">OUT OF HEARTS</p>
            <h2>TRY AGAIN!</h2>
            <p class="subtitle">Score: <b>${run.score}</b> &bull; Stomp bots from above and watch out for spikes!</p>
            <div class="menu-btns">
              <button type="button" class="arcade-btn green" data-act="retry">RETRY STAGE 0${level.id}</button>
              <button type="button" class="arcade-btn amber" data-act="menu">MAIN MENU</button>
            </div>
          </div>
        `;
        modal.querySelector('[data-act="retry"]').onclick = () => this.startStage(level.id);
        modal.querySelector('[data-act="menu"]').onclick = () => this.backToMenu();
      }
      this.root.appendChild(modal);
    }

    if (this.howToOpen) {
      const modal = document.createElement('div');
      modal.className = 'modal-bg';
      modal.innerHTML = `
        <div class="card modal-card howto-modal">
          <div class="modal-head-row">
            <div>
              <p class="eyebrow">TRAINING GUIDE</p>
              <h2>HOW TO PLAY</h2>
            </div>
            <button type="button" class="ui-btn sm" data-act="close">✕</button>
          </div>

          <div class="plat-demo-stage" aria-hidden="true">
            <div class="plat-ground"></div>
            <img src="./assets/platformer/Tiles/tile_0107.png" class="demo-spring" alt="" />
            <img src="./assets/platformer/Tiles/Characters/tile_0018.png" class="demo-bot" alt="" />
            <img src="./assets/platformer/Tiles/tile_0027.png" class="demo-key" alt="" />
            <img src="./assets/platformer/Tiles/tile_0111.png" class="demo-flag" alt="" />
            <img src="${SUIT_ICON[suitId]}" class="demo-hero" alt="" />
            <div class="demo-captions">
              <span class="p-step s1">1. SPRING LAUNCH</span>
              <span class="p-step s2">2. STOMP BOT</span>
              <span class="p-step s3">3. GRAB KEY &amp; FLAG</span>
            </div>
          </div>

          <div class="howto-cols">
            <div>
              <strong>Run &amp; Double Jump</strong>
              <p>Use <kbd>A</kbd>/<kbd>D</kbd> or Arrows to run. Tap <kbd>W</kbd> or <kbd>SPACE</kbd> twice to double-jump over gaps!</p>
            </div>
            <div>
              <strong>Air Dash &amp; Springs</strong>
              <p>Press <kbd>SHIFT</kbd> (or <kbd>K</kbd>) to Dash mid-air, and hop on red Springs to bounce sky-high!</p>
            </div>
            <div>
              <strong>Stomp &amp; Unlock</strong>
              <p>Land on top of patrolling bots to defeat them. Collect Coins, Gems, and Gold Keys to unlock the Goal Flag!</p>
            </div>
          </div>

          <button type="button" class="arcade-btn green" data-act="close">LET'S PLAY!</button>
        </div>
      `;
      const close = () => {
        this.howToOpen = false;
        if (this.screen === 'PLAY' && this.paused) this.togglePause(false);
        else this.render();
      };
      modal.addEventListener('click', (e) => {
        if (e.target === modal) close();
      });
      modal.querySelectorAll('[data-act="close"]').forEach((b) => {
        b.onclick = close;
      });
      this.root.appendChild(modal);
    }
  }
}
