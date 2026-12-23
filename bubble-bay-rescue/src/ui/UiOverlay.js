import { audioManager } from '../systems/AudioManager.js';
import { getSortedSequence } from '../data/mathematics.js';

const SVG_ICONS = {
  pearl: `<svg class="bb-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#fff4d6" stroke="#163b50" stroke-width="2.4"/><ellipse cx="9" cy="9" rx="2.6" ry="1.6" fill="#fff" transform="rotate(-25 9 9)"/></svg>`,
  fish: `<svg class="bb-icon" viewBox="0 0 24 24"><path d="M5 12c2.5-5 8-6 12-3l3-3v12l-3-3c-4 3-9.5 2-12-3z" fill="#ff8577" stroke="#163b50" stroke-width="2.2" stroke-linejoin="round"/><circle cx="9.5" cy="11" r="1.4" fill="#163b50"/></svg>`,
  shell: `<svg class="bb-icon" viewBox="0 0 24 24"><path d="M12 20C5 17 4 10 6 6c3-2 9-2 12 0 2 4 1 11-6 14z" fill="#ffa3b5" stroke="#163b50" stroke-width="2.2"/></svg>`,
  bubble: `<svg class="bb-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#9deeff" stroke="#163b50" stroke-width="2.2"/><ellipse cx="9" cy="9" rx="2.4" ry="1.4" fill="#fff" transform="rotate(-30 9 9)"/></svg>`,
  pause: `<svg class="bb-icon" viewBox="0 0 24 24"><rect x="6" y="5" width="4.5" height="14" rx="1.5" fill="#163b50"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.5" fill="#163b50"/></svg>`,
  fs: `<svg class="bb-icon" viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="#163b50" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  soundOn: `<svg class="bb-icon" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#163b50"/><path d="M16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11" fill="none" stroke="#163b50" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  soundOff: `<svg class="bb-icon" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#163b50"/><path d="M16 9l5 6M21 9l-5 6" stroke="#c44a3d" stroke-width="2.5" stroke-linecap="round"/></svg>`,
};

export class UiOverlay {
  constructor() {
    this.root = document.createElement('div');
    this.root.id = 'bb-ui';
    document.body.appendChild(this.root);

    this.modalLayer = null;
    this.toastEl = null;
    this.toastTimer = null;
    this.touchDir = { x: 0, y: 0 };
    this.onTouchInteract = null;
    this.isTouchDevice =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 820);
  }

  clearHud() {
    this.root.innerHTML = '';
    this.touchDir = { x: 0, y: 0 };
  }

  closeModal() {
    if (this.modalLayer) {
      this.modalLayer.remove();
      this.modalLayer = null;
    }
  }

  showToast(message, durationMs = 2400) {
    if (this.toastEl) this.toastEl.remove();
    clearTimeout(this.toastTimer);
    const el = document.createElement('div');
    el.className = 'bb-toast';
    el.textContent = message;
    document.body.appendChild(el);
    this.toastEl = el;
    this.toastTimer = setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 220);
    }, durationMs);
  }

  toggleFullscreen() {
    const target = document.getElementById('game-shell') || document.documentElement;
    if (!document.fullscreenElement) {
      target.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  renderGameHud({ level, pearls, totalPearls, rescued, totalCreatures, onPause, onInteract }) {
    this.onTouchInteract = onInteract;
    const muted = audioManager.settings.muted;
    this.root.innerHTML = `
      <div class="bb-hud-top">
        <div class="bb-hud-left">
          <div class="bb-plaque" id="hud-lvl">Lv ${level.id}: ${level.name}</div>
          <div class="bb-plaque" id="hud-pearls">${SVG_ICONS.pearl} <span>${pearls}/${totalPearls}</span></div>
          <div class="bb-plaque" id="hud-rescued">${SVG_ICONS.fish} <span>${rescued}/${totalCreatures}</span></div>
          <div class="bb-plaque obj-plaque" id="hud-obj">${level.objective}</div>
        </div>
        <div class="bb-hud-right">
          <button type="button" class="bb-btn cream sm" id="hud-mute" title="Sound">${muted ? SVG_ICONS.soundOff : SVG_ICONS.soundOn}</button>
          <button type="button" class="bb-btn cream sm" id="hud-fs" title="Fullscreen">${SVG_ICONS.fs}</button>
          <button type="button" class="bb-btn sm" id="hud-pause" title="Pause">${SVG_ICONS.pause} Pause</button>
        </div>
      </div>

      <div class="bb-touch-bar ${this.isTouchDevice ? 'visible' : ''}" id="hud-touch">
        <div class="bb-dpad">
          <div></div>
          <button type="button" class="bb-pad-btn" data-dir="up">&#9650;</button>
          <div></div>
          <button type="button" class="bb-pad-btn" data-dir="left">&#9664;</button>
          <div></div>
          <button type="button" class="bb-pad-btn" data-dir="right">&#9654;</button>
          <div></div>
          <button type="button" class="bb-pad-btn" data-dir="down">&#9660;</button>
          <div></div>
        </div>
        <button type="button" class="bb-action-pad" id="hud-act">USE</button>
      </div>
    `;

    this.root.querySelector('#hud-pause').onclick = () => {
      audioManager.playSfx('click');
      onPause?.();
    };
    this.root.querySelector('#hud-fs').onclick = () => {
      audioManager.playSfx('click');
      this.toggleFullscreen();
    };
    this.root.querySelector('#hud-mute').onclick = (e) => {
      const nowMuted = audioManager.toggleMute();
      e.currentTarget.innerHTML = nowMuted ? SVG_ICONS.soundOff : SVG_ICONS.soundOn;
    };

    // Bind touch directional buttons
    const dirMap = {
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 },
    };
    this.root.querySelectorAll('.bb-pad-btn').forEach((btn) => {
      const vec = dirMap[btn.dataset.dir];
      const start = (ev) => {
        ev.preventDefault();
        audioManager.unlock();
        this.touchDir.x = vec.x;
        this.touchDir.y = vec.y;
      };
      const stop = (ev) => {
        ev.preventDefault();
        this.touchDir.x = 0;
        this.touchDir.y = 0;
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointerleave', stop);
      btn.addEventListener('pointercancel', stop);
    });

    const actBtn = this.root.querySelector('#hud-act');
    actBtn.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      audioManager.unlock();
      this.onTouchInteract?.();
    });
  }

  updateGameHud({ pearls, totalPearls, rescued, totalCreatures, objective }) {
    const pEl = this.root.querySelector('#hud-pearls span');
    const rEl = this.root.querySelector('#hud-rescued span');
    const oEl = this.root.querySelector('#hud-obj');
    if (pEl) pEl.textContent = `${pearls}/${totalPearls}`;
    if (rEl) rEl.textContent = `${rescued}/${totalCreatures}`;
    if (oEl && objective) oEl.textContent = objective;
  }

  openSettingsModal({ onClose, onResetProgress } = {}) {
    this.closeModal();
    const wrap = document.createElement('div');
    wrap.className = 'bb-modal-wrap';
    const s = audioManager.settings;
    wrap.innerHTML = `
      <div class="bb-board sm">
        <div class="bb-board-title">Settings</div>
        <div class="bb-setting-row">
          <span>Music Volume</span>
          <input id="set-bgm" type="range" min="0" max="100" value="${Math.round(s.bgmVolume * 100)}" />
        </div>
        <div class="bb-setting-row">
          <span>Sound Effects</span>
          <input id="set-sfx" type="range" min="0" max="100" value="${Math.round(s.sfxVolume * 100)}" />
        </div>
        <div class="bb-setting-row">
          <span>Mute All Audio</span>
          <button type="button" class="bb-btn sm cream" id="set-mute">${s.muted ? 'Muted' : 'Sound On'}</button>
        </div>
        <div class="bb-setting-row">
          <span>Touch Controls</span>
          <button type="button" class="bb-btn sm cream" id="set-touch">${this.isTouchDevice ? 'Shown' : 'Hidden'}</button>
        </div>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:18px;flex-wrap:wrap;">
          <button type="button" class="bb-btn mint" id="set-close">Done</button>
          ${onResetProgress ? '<button type="button" class="bb-btn coral sm" id="set-reset">Reset Save</button>' : ''}
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
    this.modalLayer = wrap;

    wrap.querySelector('#set-bgm').oninput = (e) => {
      audioManager.setBgmVolume(Number(e.target.value) / 100);
    };
    wrap.querySelector('#set-sfx').oninput = (e) => {
      audioManager.setSfxVolume(Number(e.target.value) / 100);
      audioManager.playSfx('click', { throttleMs: 120 });
    };
    wrap.querySelector('#set-mute').onclick = (e) => {
      const m = audioManager.toggleMute();
      e.currentTarget.textContent = m ? 'Muted' : 'Sound On';
    };
    wrap.querySelector('#set-touch').onclick = (e) => {
      this.isTouchDevice = !this.isTouchDevice;
      e.currentTarget.textContent = this.isTouchDevice ? 'Shown' : 'Hidden';
      const bar = this.root.querySelector('#hud-touch');
      if (bar) bar.classList.toggle('visible', this.isTouchDevice);
    };
    wrap.querySelector('#set-close').onclick = () => {
      audioManager.playSfx('click');
      this.closeModal();
      onClose?.();
    };
    const resetBtn = wrap.querySelector('#set-reset');
    if (resetBtn) {
      resetBtn.onclick = () => {
        audioManager.playSfx('click');
        onResetProgress();
        this.showToast('Progress reset to Level 1!');
      };
    }
  }

  /**
   * Opens an interactive visual Year 1 mathematics mechanism panel.
   */
  openMathChallenge({ challenge, currentPearls = 0, mathManager, onSolved, onClose }) {
    this.closeModal();
    const wrap = document.createElement('div');
    wrap.className = 'bb-modal-wrap';
    wrap.innerHTML = `
      <div class="bb-board">
        <div class="bb-board-title">${challenge.title}</div>
        <div class="bb-board-prompt">${challenge.prompt}</div>
        <div id="math-body"></div>
        <div class="bb-feedback" id="math-fb"></div>
        <div style="margin-top:12px;">
          <button type="button" class="bb-btn cream sm" id="math-close">Swim Back</button>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
    this.modalLayer = wrap;

    const body = wrap.querySelector('#math-body');
    const fb = wrap.querySelector('#math-fb');
    const closeBtn = wrap.querySelector('#math-close');

    closeBtn.onclick = () => {
      audioManager.playSfx('click');
      this.closeModal();
      onClose?.();
    };

    const setFeedback = (text, kind = '') => {
      fb.textContent = text;
      fb.className = `bb-feedback ${kind}`;
    };

    const finishSuccess = (msg) => {
      audioManager.playSfx('correct');
      setFeedback(msg, 'good');
      setTimeout(() => {
        this.closeModal();
        onSolved?.();
      }, 900);
    };

    const iconFor = (t) => SVG_ICONS[t] || SVG_ICONS.pearl;

    // --- 1. COUNT & CHOOSE ---
    if (challenge.kind === 'count-choice') {
      let tapCount = 0;
      const itemsHtml = Array.from({ length: challenge.answer }, (_, i) => {
        return `<button type="button" class="bb-count-item" data-idx="${i}">${iconFor(challenge.visualType)}</button>`;
      }).join('');
      const choicesHtml = challenge.choices
        .map((c) => `<button type="button" class="bb-btn bb-choice-btn" data-val="${c}">${c}</button>`)
        .join('');

      body.innerHTML = `
        <div class="bb-math-stage">${itemsHtml}</div>
        <div class="bb-choice-row">${choicesHtml}</div>
      `;

      body.querySelectorAll('.bb-count-item').forEach((btn) => {
        btn.onclick = () => {
          if (btn.classList.contains('counted')) return;
          tapCount += 1;
          btn.classList.add('counted');
          btn.insertAdjacentHTML('beforeend', `<span class="bb-count-badge">${tapCount}</span>`);
          audioManager.playSfx('bubble', { throttleMs: 40, rate: 0.9 + tapCount * 0.04 });
        };
      });

      body.querySelectorAll('.bb-choice-btn').forEach((btn) => {
        btn.onclick = () => {
          const res = mathManager.check(challenge, Number(btn.dataset.val));
          if (res.correct) {
            btn.classList.add('mint');
            finishSuccess(res.message);
          } else {
            audioManager.playSfx('wrong');
            setFeedback(res.message, 'try');
          }
        };
      });
      return;
    }

    // --- 2. COLLECT EXACT PEARLS (PEARL BASIN) ---
    if (challenge.kind === 'collect-exact') {
      const filled = Math.min(currentPearls, challenge.target);
      const slotsHtml = Array.from({ length: challenge.target }, (_, i) => {
        const has = i < filled;
        return `<div class="bb-count-item ${has ? 'counted' : ''}" style="cursor:default;">${has ? SVG_ICONS.pearl : ''}</div>`;
      }).join('');

      body.innerHTML = `
        <div class="bb-equation-bar">Pearls Ready: ${filled} / ${challenge.target}</div>
        <div class="bb-math-stage">${slotsHtml}</div>
        <div class="bb-choice-row">
          <button type="button" class="bb-btn mint" id="pour-btn">Pour ${challenge.target} Pearls!</button>
        </div>
      `;

      body.querySelector('#pour-btn').onclick = () => {
        const res = mathManager.check(challenge, filled);
        if (res.correct) {
          finishSuccess(res.message);
        } else {
          audioManager.playSfx('wrong');
          setFeedback(res.message, 'try');
        }
      };
      return;
    }

    // --- 3. COMPARE GREATER / SMALLER ---
    if (challenge.kind === 'compare') {
      const makeDots = (n) =>
        Array.from({ length: n }, () => `<span class="bb-mini-dot"></span>`).join('');
      body.innerHTML = `
        <div class="bb-math-stage">
          <div class="bb-compare-row">
            <button type="button" class="bb-globe-btn" data-idx="0">
              <div class="bb-globe-num">${challenge.left}</div>
              <div class="bb-mini-dots">${makeDots(challenge.left)}</div>
            </button>
            <button type="button" class="bb-globe-btn" data-idx="1">
              <div class="bb-globe-num">${challenge.right}</div>
              <div class="bb-mini-dots">${makeDots(challenge.right)}</div>
            </button>
          </div>
        </div>
      `;

      body.querySelectorAll('.bb-globe-btn').forEach((btn) => {
        btn.onclick = () => {
          const res = mathManager.check(challenge, Number(btn.dataset.idx));
          if (res.correct) {
            btn.style.background = '#6ee7b7';
            finishSuccess(res.message);
          } else {
            audioManager.playSfx('wrong');
            setFeedback(res.message, 'try');
          }
        };
      });
      return;
    }

    // --- 4. ORDER NUMBER STONES (ASCENDING) ---
    if (challenge.kind === 'order-next') {
      const expected = getSortedSequence(challenge.numbers, challenge.direction);
      let stepIndex = 0;

      const renderOrder = () => {
        const slotsHtml = expected
          .map((_, i) => {
            const filled = i < stepIndex;
            return `<div class="bb-slot ${filled ? 'filled' : ''}">${filled ? expected[i] : '?'}</div>`;
          })
          .join('');

        const stonesHtml = challenge.numbers
          .map((n) => {
            const used = expected.slice(0, stepIndex).includes(n);
            return `<button type="button" class="bb-btn bb-choice-btn" data-val="${n}" ${used ? 'disabled' : ''}>${n}</button>`;
          })
          .join('');

        body.innerHTML = `
          <div class="bb-math-stage" style="flex-direction:column;">
            <div class="bb-order-slots">${slotsHtml}</div>
            <div class="bb-choice-row">${stonesHtml}</div>
          </div>
        `;

        body.querySelectorAll('.bb-choice-btn').forEach((btn) => {
          btn.onclick = () => {
            const val = Number(btn.dataset.val);
            const res = mathManager.check(challenge, { value: val, stepIndex });
            if (res.correct) {
              stepIndex += 1;
              audioManager.playSfx('switch', { rate: 0.95 + stepIndex * 0.1 });
              if (stepIndex >= expected.length) {
                renderOrder();
                finishSuccess(res.message);
              } else {
                setFeedback(res.message, 'good');
                renderOrder();
              }
            } else {
              audioManager.playSfx('wrong');
              setFeedback(res.message, 'try');
            }
          };
        });
      };
      renderOrder();
      return;
    }

    // --- 5. TENS & ONES PLACE VALUE ---
    if (challenge.kind === 'tens-ones') {
      const rodsHtml = Array.from({ length: challenge.tens }, (_, idx) => {
        const dots = Array.from({ length: 10 }, () => `<span class="bb-pearl-dot"></span>`).join('');
        return `<div class="bb-ten-rod"><div class="bb-ten-stack">${dots}</div><strong>10</strong></div>`;
      }).join('');
      const onesDots = Array.from({ length: challenge.ones }, () => `<span class="bb-pearl-dot"></span>`).join('');
      const choicesHtml = challenge.choices
        .map((c) => `<button type="button" class="bb-btn bb-choice-btn" data-val="${c}">${c}</button>`)
        .join('');

      body.innerHTML = `
        <div class="bb-math-stage">
          <div class="bb-tens-stage">
            ${rodsHtml}
            <div class="bb-ten-rod">
              <div class="bb-mini-dots" style="max-width:90px;">${onesDots}</div>
              <strong>${challenge.ones} ones</strong>
            </div>
          </div>
        </div>
        <div class="bb-choice-row">${choicesHtml}</div>
      `;

      body.querySelectorAll('.bb-choice-btn').forEach((btn) => {
        btn.onclick = () => {
          const res = mathManager.check(challenge, Number(btn.dataset.val));
          if (res.correct) {
            btn.classList.add('mint');
            finishSuccess(res.message);
          } else {
            audioManager.playSfx('wrong');
            setFeedback(res.message, 'try');
          }
        };
      });
      return;
    }

    // --- 6. ADDITION (COMBINE GROUPS) ---
    if (challenge.kind === 'addition') {
      const makeIcons = (n) =>
        Array.from({ length: n }, () => `<span style="display:inline-flex;">${iconFor(challenge.visualType)}</span>`).join('');
      const choicesHtml = challenge.choices
        .map((c) => `<button type="button" class="bb-btn bb-choice-btn" data-val="${c}">${c}</button>`)
        .join('');

      body.innerHTML = `
        <div class="bb-math-stage">
          <div class="bb-add-row">
            <div class="bb-add-box">
              <div class="bb-add-num">${challenge.a}</div>
              <div class="bb-mini-dots" style="max-width:165px;">${makeIcons(challenge.a)}</div>
            </div>
            <div class="bb-plus-sign">+</div>
            <div class="bb-add-box">
              <div class="bb-add-num">${challenge.b}</div>
              <div class="bb-mini-dots" style="max-width:165px;">${makeIcons(challenge.b)}</div>
            </div>
          </div>
        </div>
        <div class="bb-choice-row">${choicesHtml}</div>
      `;

      body.querySelectorAll('.bb-choice-btn').forEach((btn) => {
        btn.onclick = () => {
          const res = mathManager.check(challenge, Number(btn.dataset.val));
          if (res.correct) {
            btn.classList.add('mint');
            finishSuccess(res.message);
          } else {
            audioManager.playSfx('wrong');
            setFeedback(res.message, 'try');
          }
        };
      });
      return;
    }

    // --- 7. SUBTRACTION POP BUBBLES ---
    if (challenge.kind === 'subtraction-pop') {
      let poppedCount = 0;
      const targetRem = challenge.start - challenge.remove;

      const renderPop = () => {
        const rem = challenge.start - poppedCount;
        const bubblesHtml = Array.from({ length: challenge.start }, (_, i) => {
          const isPopped = i < poppedCount;
          return `<button type="button" class="bb-pop-bubble ${isPopped ? 'popped' : ''}" data-i="${i}" aria-label="Bubble ${i + 1}"></button>`;
        }).join('');

        body.innerHTML = `
          <div class="bb-equation-bar">${challenge.start} &minus; ${poppedCount} = ${rem} &nbsp; (Goal: ${targetRem} left)</div>
          <div class="bb-math-stage">${bubblesHtml}</div>
        `;

        body.querySelectorAll('.bb-pop-bubble:not(.popped)').forEach((btn) => {
          btn.onclick = () => {
            poppedCount += 1;
            const nowRem = challenge.start - poppedCount;
            audioManager.playSfx('bubble', { throttleMs: 40, rate: 0.9 + poppedCount * 0.05 });
            const res = mathManager.check(challenge, nowRem);
            renderPop();
            if (res.correct) {
              finishSuccess(res.message);
            } else if (nowRem < targetRem) {
              audioManager.playSfx('wrong');
              setFeedback(res.message, 'try');
              setTimeout(() => {
                poppedCount = 0;
                renderPop();
              }, 800);
            } else {
              setFeedback(res.message);
            }
          };
        });
      };
      renderPop();
      return;
    }

    // --- 8. SUBTRACTION CHOICE (VISUAL REMAINDER) ---
    if (challenge.kind === 'subtraction-choice') {
      const rem = challenge.start - challenge.remove;
      const itemsHtml = Array.from({ length: challenge.start }, (_, i) => {
        const removed = i >= rem;
        return `<div class="bb-count-item ${removed ? 'removed' : ''}" style="cursor:default;">${iconFor(challenge.visualType)}</div>`;
      }).join('');
      const choicesHtml = challenge.choices
        .map((c) => `<button type="button" class="bb-btn bb-choice-btn" data-val="${c}">${c}</button>`)
        .join('');

      body.innerHTML = `
        <div class="bb-equation-bar">${challenge.start} &minus; ${challenge.remove} = ?</div>
        <div class="bb-math-stage">${itemsHtml}</div>
        <div class="bb-choice-row">${choicesHtml}</div>
      `;

      body.querySelectorAll('.bb-choice-btn').forEach((btn) => {
        btn.onclick = () => {
          const res = mathManager.check(challenge, Number(btn.dataset.val));
          if (res.correct) {
            btn.classList.add('mint');
            finishSuccess(res.message);
          } else {
            audioManager.playSfx('wrong');
            setFeedback(res.message, 'try');
          }
        };
      });
    }
  }
}

export const uiOverlay = new UiOverlay();
