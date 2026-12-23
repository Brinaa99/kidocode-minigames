/**
 * The Number Detective — Simple Kid-Friendly UI Controller
 */

class UIController {
  constructor() {
    this.currentScreen = 'menu-screen';
    this.screens = [
      'menu-screen',
      'hq-screen',
      'case-select-screen',
      'briefing-screen',
      'investigation-screen',
      'case-complete-screen',
      'final-results-screen',
      'instructions-screen'
    ];
  }

  init() {
    this.setupSoundButton();
    this.renderCaseSelectGrid();
    this.updateHQDisplay();
  }

  showScreen(screenId) {
    this.currentScreen = screenId;
    this.screens.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        if (id === screenId) {
          el.classList.remove('hidden');
          el.classList.add('active');
        } else {
          el.classList.add('hidden');
          el.classList.remove('active');
        }
      }
    });

    if (screenId === 'investigation-screen' && window.gameEngine && window.gameEngine.detVis) {
      requestAnimationFrame(() => window.gameEngine.detVis.resize());
    }

    if (window.soundCtrl) window.soundCtrl.playClick();
  }

  setupSoundButton() {
    const btns = document.querySelectorAll('.sound-toggle-btn');
    const updateIcons = () => {
      const isMuted = window.soundCtrl.isMuted();
      btns.forEach(b => {
        b.innerHTML = isMuted ? '🔇' : '🔊';
        b.classList.toggle('muted', isMuted);
      });
    };

    btns.forEach(b => {
      b.addEventListener('click', () => {
        window.soundCtrl.toggleSound();
        updateIcons();
      });
    });

    updateIcons();
  }

  renderCaseSelectGrid() {
    const grid = document.getElementById('case-grid');
    if (!grid) return;
    grid.innerHTML = '';

    window.DETECTIVE_CASES.forEach(c => {
      const isUnlocked = window.gameState.isCaseUnlocked(c.id);
      const stats = window.gameState.getCaseStats(c.id);
      const isCompleted = !!stats;

      const card = document.createElement('div');
      card.className = `case-card glass-card ${isUnlocked ? 'unlocked' : 'locked'} ${isCompleted ? 'completed' : ''}`;

      let starsHtml = '';
      if (isCompleted) {
        for (let i = 1; i <= 3; i++) {
          starsHtml += `<span class="star ${i <= stats.stars ? 'earned' : 'empty'}">★</span>`;
        }
      }

      card.innerHTML = `
        <div>
          <div class="case-badge">Case ${c.id} · ${c.topic}</div>
          <div class="case-title">${c.title.replace(`Case ${c.id} – `, '')}</div>
        </div>
        <div class="case-status">
          ${!isUnlocked
            ? '<span class="lock-icon">🔒 Locked</span>'
            : (isCompleted
              ? `<div class="stars">${starsHtml}</div><div class="high-score">⭐ ${stats.score}</div>`
              : '<span class="ready-badge">Play ▶</span>')}
        </div>
      `;

      if (isUnlocked) {
        card.addEventListener('click', () => {
          if (window.soundCtrl) window.soundCtrl.playClick();
          window.gameEngine.startCase(c.id);
        });
      }

      grid.appendChild(card);
    });
  }

  updateHQDisplay() {
    const rankEl = document.getElementById('hq-detective-rank');
    const casesSolvedEl = document.getElementById('hq-cases-solved');
    const totalScoreEl = document.getElementById('hq-total-score');
    const cluesCountEl = document.getElementById('hq-clues-count');

    const solvedCount = Object.keys(window.gameState.data.completedCases).length;
    const rank = window.gameState.getDetectiveRank();

    if (rankEl) rankEl.textContent = rank;
    if (casesSolvedEl) casesSolvedEl.textContent = `${solvedCount} / 10`;
    if (totalScoreEl) totalScoreEl.textContent = `${window.gameState.data.totalScore}`;
    if (cluesCountEl) cluesCountEl.textContent = `${window.gameState.data.cluesDiscovered}`;
  }

  renderCompleteStars(stars) {
    const starsEl = document.getElementById('complete-stars');
    if (!starsEl) return;
    let html = '';
    for (let i = 1; i <= 3; i++) {
      html += `<span class="star ${i <= stars ? 'earned' : 'empty'}">★</span>`;
    }
    starsEl.innerHTML = html;
  }

  showFloatingClue(text, x, y) {
    const floater = document.createElement('div');
    floater.className = 'floating-clue';
    floater.textContent = text;
    floater.style.left = `${Math.max(16, Math.min(window.innerWidth - 130, x))}px`;
    floater.style.top = `${Math.max(16, y)}px`;
    document.body.appendChild(floater);

    setTimeout(() => {
      if (floater.parentNode) floater.parentNode.removeChild(floater);
    }, 1200);
  }

  updateHUD(caseData, score, stageIdx, totalStages, streak = 0, inspectedCount = 0, totalHotspots = 0) {
    const titleEl = document.getElementById('hud-case-title');
    const scoreEl = document.getElementById('hud-score');
    const progEl = document.getElementById('hud-case-progress');
    const dotsEl = document.getElementById('hud-progress-dots');
    const streakPill = document.getElementById('hud-streak-pill');
    const streakVal = document.getElementById('hud-streak-val');
    const hotspotsPill = document.getElementById('ops-hotspots-pill');

    if (titleEl) titleEl.textContent = `Case ${caseData.id}`;
    if (scoreEl) scoreEl.textContent = `${score}`;
    if (progEl) progEl.textContent = `${Math.min(stageIdx + 1, totalStages)} / ${totalStages}`;
    if (hotspotsPill) hotspotsPill.textContent = `🔎 ${inspectedCount} / ${totalHotspots} found`;

    if (dotsEl) {
      dotsEl.innerHTML = '';
      for (let i = 0; i < totalStages; i++) {
        const dot = document.createElement('span');
        dot.className = `prog-dot ${i < stageIdx ? 'done' : (i === stageIdx ? 'current' : '')}`;
        dotsEl.appendChild(dot);
      }
    }

    if (streakPill && streakVal) {
      if (streak >= 2) {
        streakVal.textContent = `x${streak}`;
        streakPill.classList.remove('hidden');
      } else {
        streakPill.classList.add('hidden');
      }
    }
  }
}

window.uiCtrl = new UIController();
