/**
 * The Number Detective — Central Game Controller
 */

class GameEngine {
  constructor() {
    this.currentCaseId = 1;
    this.currentCaseData = null;
    this.currentStageIndex = 0;
    this.score = 0;
    this.cluesFound = 0;
    this.mistakesCount = 0;
    this.stageMistakeMade = false;
    this.streak = 0;
    this.inspectedHotspotsCount = 0;

    this.detVis = null;
  }

  init() {
    this.detVis = new DetectiveVisualizer('detective-canvas');
    this.detVis.start();

    this.detVis.onHotspotClick = (hotspot, isFirstInspect, clientX, clientY) => {
      this.handleHotspotInspected(hotspot, isFirstInspect, clientX, clientY);
    };

    this.bindGlobalEvents();
    this.bindKeyboardShortcuts();
    this.openMainMenu();
  }

  bindGlobalEvents() {
    const startBtn = document.getElementById('btn-start-game');
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        window.uiCtrl.showScreen('case-select-screen');
        window.uiCtrl.renderCaseSelectGrid();
      });
    }

    const hqCasesBtn = document.getElementById('btn-hq-open-cases');
    if (hqCasesBtn) {
      hqCasesBtn.addEventListener('click', () => {
        window.uiCtrl.showScreen('case-select-screen');
        window.uiCtrl.renderCaseSelectGrid();
      });
    }

    const instrBtn = document.getElementById('btn-instructions');
    if (instrBtn) {
      instrBtn.addEventListener('click', () => window.uiCtrl.showScreen('instructions-screen'));
    }

    document.querySelectorAll('.btn-back-to-menu').forEach(btn => {
      btn.addEventListener('click', () => this.openMainMenu());
    });

    document.querySelectorAll('.btn-to-hq').forEach(btn => {
      btn.addEventListener('click', () => {
        window.uiCtrl.showScreen('hq-screen');
        window.uiCtrl.updateHQDisplay();
      });
    });

    document.querySelectorAll('.btn-to-case-select').forEach(btn => {
      btn.addEventListener('click', () => {
        window.uiCtrl.showScreen('case-select-screen');
        window.uiCtrl.renderCaseSelectGrid();
      });
    });

    const startCaseBtn = document.getElementById('btn-briefing-start-case');
    if (startCaseBtn) {
      startCaseBtn.addEventListener('click', () => this.enterInvestigation());
    }

    const hintBtn = document.getElementById('btn-investigation-hint');
    if (hintBtn) {
      hintBtn.addEventListener('click', () => window.investigationSys.showHint());
    }

    const mathHelperBtn = document.getElementById('btn-math-helper');
    if (mathHelperBtn) {
      mathHelperBtn.addEventListener('click', () => window.investigationSys.toggleMathHelper());
    }

    const nextCaseBtn = document.getElementById('btn-next-case');
    if (nextCaseBtn) {
      nextCaseBtn.addEventListener('click', () => {
        if (this.currentCaseId < 10) {
          this.startCase(this.currentCaseId + 1);
        } else {
          this.showFinalResults();
        }
      });
    }

    const replayBtn = document.getElementById('btn-replay-case');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => this.startCase(this.currentCaseId));
    }

    const playAgainBtn = document.getElementById('btn-play-again');
    if (playAgainBtn) {
      playAgainBtn.addEventListener('click', () => this.startCase(1));
    }

    const resetBtn = document.getElementById('btn-reset-progress');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (confirm('Reset all progress and stars?')) {
          window.gameState.resetProgress();
          window.uiCtrl.renderCaseSelectGrid();
          window.uiCtrl.updateHQDisplay();
        }
      });
    }
  }

  bindKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      if (!window.uiCtrl || window.uiCtrl.currentScreen !== 'investigation-screen') return;
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

      const key = e.key.toLowerCase();
      if (['1', '2', '3', '4'].includes(key)) {
        const idx = parseInt(key, 10) - 1;
        const btn = document.querySelector(`#evidence-options-grid .evidence-opt-btn[data-idx="${idx}"]`);
        if (btn && !btn.disabled) btn.click();
      } else if (key === 'h') {
        window.investigationSys.showHint();
      } else if (key === 'm') {
        window.investigationSys.toggleMathHelper();
      } else if (key === 'enter') {
        const nextBtn = document.getElementById('btn-next-stage');
        const retryBtn = document.getElementById('btn-retry-stage');
        if (nextBtn) nextBtn.click();
        else if (retryBtn) retryBtn.click();
      }
    });
  }

  openMainMenu() {
    window.uiCtrl.showScreen('menu-screen');
  }

  startCase(caseId) {
    this.currentCaseId = caseId;
    this.currentCaseData = window.DETECTIVE_CASES.find(c => c.id === caseId);
    if (!this.currentCaseData) return;

    this.currentStageIndex = 0;
    this.score = 0;
    this.cluesFound = 0;
    this.mistakesCount = 0;
    this.stageMistakeMade = false;
    this.streak = 0;
    this.inspectedHotspotsCount = 0;

    window.investigationSys.loadCase(this.currentCaseData);
    this.detVis.setScene(this.currentCaseData.sceneName, this.currentCaseData.hotspots || []);
    this.showBriefing();
  }

  showBriefing() {
    const data = this.currentCaseData;
    const titleEl = document.getElementById('briefing-case-title');
    const topicEl = document.getElementById('briefing-topic-tag');
    const loreEl = document.getElementById('briefing-lore-text');
    const mathEl = document.getElementById('briefing-math-concept');

    if (titleEl) titleEl.textContent = data.title;
    if (topicEl) topicEl.textContent = `📌 ${data.topic}`;
    if (loreEl) loreEl.textContent = data.briefing.lore;
    if (mathEl) mathEl.textContent = `💡 ${data.briefing.mathConcept}`;

    window.uiCtrl.showScreen('briefing-screen');
  }

  enterInvestigation() {
    window.uiCtrl.showScreen('investigation-screen');
    if (window.soundCtrl) window.soundCtrl.playInspect();
    this.loadStage(0);
  }

  refreshHUD() {
    if (!this.currentCaseData) return;
    const totalHotspots = (this.currentCaseData.hotspots || []).length;
    window.uiCtrl.updateHUD(
      this.currentCaseData,
      this.score,
      this.currentStageIndex,
      this.currentCaseData.stages.length,
      this.streak,
      this.inspectedHotspotsCount,
      totalHotspots
    );
  }

  loadStage(index) {
    this.currentStageIndex = index;
    this.stageMistakeMade = false;
    window.investigationSys.currentStageIndex = index;
    const stages = this.currentCaseData.stages;

    if (index >= stages.length) {
      this.completeCase();
      return;
    }

    if (this.detVis) this.detVis.setActiveStage(index);

    const hintBox = document.getElementById('investigation-hint-box');
    if (hintBox) hintBox.classList.add('hidden');

    this.refreshHUD();

    window.investigationSys.renderStageUI((selectedVal, btnEl, stage) => {
      this.handlePlayerDeduction(selectedVal, btnEl, stage);
    });
  }

  handleHotspotInspected(hotspot, isFirstInspect, clientX, clientY) {
    const hintBox = document.getElementById('investigation-hint-box');
    if (isFirstInspect) {
      this.inspectedHotspotsCount++;
      this.score += 15;
      window.uiCtrl.showFloatingClue('+15 ⭐', clientX - 24, clientY - 24);
      this.refreshHUD();
    }

    if (hintBox) {
      hintBox.innerHTML = isFirstInspect
        ? `🔎 You checked the <strong>${hotspot.label}</strong>! (+15 ⭐)`
        : `🔎 Already checked the <strong>${hotspot.label}</strong>!`;
      hintBox.classList.remove('hidden');
    }
  }

  handlePlayerDeduction(selectedValue, btnEl, stage) {
    const isCorrect = stage.options.some(opt => opt.value === selectedValue && opt.correct);
    const feedbackBox = document.getElementById('investigation-feedback-box');
    const optionsGrid = document.getElementById('evidence-options-grid');

    const allBtns = optionsGrid.querySelectorAll('.evidence-opt-btn');
    allBtns.forEach(b => (b.disabled = true));

    if (isCorrect) {
      btnEl.classList.add('correct-choice');
      this.cluesFound++;
      this.streak = this.stageMistakeMade ? 1 : this.streak + 1;

      const streakBonus = this.streak >= 2 ? (this.streak - 1) * 25 : 0;
      const earned = 100 + (!this.stageMistakeMade ? 25 : 0) + streakBonus;
      this.score += earned;

      if (this.detVis) this.detVis.triggerSuccessBurst();

      if (window.soundCtrl) {
        window.soundCtrl.playEvidenceFound();
        setTimeout(() => window.soundCtrl.playPinConnect(), 240);
      }

      window.investigationSys.addClueToNotebook(stage.explanation);

      const rect = btnEl.getBoundingClientRect();
      window.uiCtrl.showFloatingClue(
        streakBonus > 0 ? `+${earned} 🔥` : `+${earned} ⭐`,
        rect.left + 20,
        rect.top - 16
      );

      if (feedbackBox) {
        feedbackBox.className = 'feedback-box success-feedback';
        feedbackBox.innerHTML = `
          <div class="feedback-heading">Awesome! 🎉${streakBonus > 0 ? ` 🔥 ${this.streak}x Streak!` : ''}</div>
          <div class="feedback-body">${stage.explanation}</div>
          <button id="btn-next-stage" class="pixel-btn btn-confirm">Next ▶</button>
        `;
        feedbackBox.classList.remove('hidden');

        document.getElementById('btn-next-stage').addEventListener('click', () => {
          if (window.soundCtrl) window.soundCtrl.playClick();
          this.loadStage(this.currentStageIndex + 1);
        });
      }
    } else {
      btnEl.classList.add('wrong-choice');
      this.mistakesCount++;
      this.stageMistakeMade = true;
      this.streak = 0;

      if (this.detVis) this.detVis.triggerErrorFlash();
      if (window.soundCtrl) window.soundCtrl.playMistake();

      if (feedbackBox) {
        feedbackBox.className = 'feedback-box error-feedback';
        feedbackBox.innerHTML = `
          <div class="feedback-heading">Almost! Try again 💪</div>
          <div class="feedback-body">💡 ${stage.hint}</div>
          <button id="btn-retry-stage" class="pixel-btn btn-hint">Try Again ↺</button>
        `;
        feedbackBox.classList.remove('hidden');

        document.getElementById('btn-retry-stage').addEventListener('click', () => {
          if (window.soundCtrl) window.soundCtrl.playClick();
          feedbackBox.classList.add('hidden');
          allBtns.forEach(b => {
            b.disabled = false;
            b.classList.remove('selected', 'wrong-choice');
          });
        });
      }
    }

    this.refreshHUD();
  }

  completeCase() {
    if (window.soundCtrl) {
      window.soundCtrl.playStamp();
      setTimeout(() => window.soundCtrl.playCaseSolved(), 140);
    }

    const stars = this.mistakesCount === 0 ? 3 : (this.mistakesCount <= 2 ? 2 : 1);
    const badgeKey = `badge_case_${this.currentCaseId}`;

    window.gameState.recordCaseCompletion(
      this.currentCaseId,
      this.score,
      stars,
      this.cluesFound,
      badgeKey
    );

    const titleEl = document.getElementById('complete-case-title');
    const scoreEl = document.getElementById('complete-score');
    const debriefEl = document.getElementById('complete-concept-debrief');
    const nextBtn = document.getElementById('btn-next-case');

    if (titleEl) titleEl.textContent = this.currentCaseData.title.replace(`Case ${this.currentCaseId} – `, '');
    if (scoreEl) scoreEl.textContent = `⭐ ${this.score} PTS`;
    window.uiCtrl.renderCompleteStars(stars);

    if (debriefEl) {
      debriefEl.textContent = `Great job with ${this.currentCaseData.topic}!`;
    }

    if (nextBtn) {
      nextBtn.textContent = this.currentCaseId >= 10
        ? 'See Trophy 🏆'
        : `Case ${this.currentCaseId + 1} ▶`;
    }

    window.uiCtrl.showScreen('case-complete-screen');
    window.uiCtrl.renderCaseSelectGrid();
    window.uiCtrl.updateHQDisplay();
  }

  showFinalResults() {
    if (window.soundCtrl) window.soundCtrl.playCaseSolved();

    const grandScore = window.gameState.data.totalScore;
    const completedCount = Object.keys(window.gameState.data.completedCases).length;
    const cluesTotal = window.gameState.data.cluesDiscovered;

    const finalScoreEl = document.getElementById('final-total-score');
    const finalCasesEl = document.getElementById('final-cases-completed');
    const finalCluesEl = document.getElementById('final-clues-discovered');

    if (finalScoreEl) finalScoreEl.textContent = `${grandScore}`;
    if (finalCasesEl) finalCasesEl.textContent = `${completedCount} / 10`;
    if (finalCluesEl) finalCluesEl.textContent = `${cluesTotal}`;

    window.uiCtrl.showScreen('final-results-screen');
  }
}

window.gameEngine = new GameEngine();
