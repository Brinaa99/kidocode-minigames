/**
 * The Number Detective — Investigation & Kid-Friendly Math Helper
 */

class InvestigationSystem {
  constructor() {
    this.currentCase = null;
    this.currentStageIndex = 0;
    this.notebookClues = [];
    this.hintsUsed = 0;
  }

  loadCase(caseData) {
    this.currentCase = caseData;
    this.currentStageIndex = 0;
    this.notebookClues = [];
    this.hintsUsed = 0;
    this.renderNotebook();
  }

  getCurrentStage() {
    if (!this.currentCase || !this.currentCase.stages) return null;
    return this.currentCase.stages[this.currentStageIndex] || null;
  }

  addClueToNotebook(clueText) {
    if (!this.notebookClues.includes(clueText)) {
      this.notebookClues.push(clueText);
      this.renderNotebook();
    }
  }

  renderNotebook() {
    const listEl = document.getElementById('notebook-clues-list');
    const countEl = document.getElementById('notebook-count-badge');
    if (countEl) countEl.textContent = `${this.notebookClues.length}`;
    if (!listEl) return;
    listEl.innerHTML = '';

    if (this.notebookClues.length === 0) {
      listEl.innerHTML = '<li class="notebook-empty">Solve a question to collect clues!</li>';
      return;
    }

    this.notebookClues.forEach((clue) => {
      const li = document.createElement('li');
      li.className = 'notebook-entry';
      li.innerHTML = `<span class="clue-bullet">✓</span> ${clue}`;
      listEl.appendChild(li);
    });
  }

  renderStageUI(onAnswerCallback) {
    const stage = this.getCurrentStage();
    if (!stage) return;

    const badgeEl = document.getElementById('case-stage-badge');
    const descEl = document.getElementById('case-stage-desc');
    const questionEl = document.getElementById('case-question-text');
    const optionsGrid = document.getElementById('evidence-options-grid');
    const feedbackBox = document.getElementById('investigation-feedback-box');
    const mathBox = document.getElementById('math-helper-box');

    if (badgeEl) badgeEl.textContent = `Clue ${this.currentStageIndex + 1} of ${this.currentCase.stages.length}`;
    if (descEl) descEl.textContent = stage.description;
    if (questionEl) questionEl.textContent = stage.question;

    if (feedbackBox) {
      feedbackBox.className = 'feedback-box hidden';
      feedbackBox.innerHTML = '';
    }
    if (mathBox) {
      mathBox.classList.add('hidden');
      mathBox.innerHTML = '';
    }

    if (optionsGrid) {
      optionsGrid.innerHTML = '';
      stage.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.className = 'pixel-btn evidence-opt-btn';
        btn.dataset.val = opt.value;
        btn.dataset.idx = String(idx);
        btn.innerHTML = `
          <span class="opt-key">${idx + 1}</span>
          <span class="opt-text">${opt.text}</span>
        `;

        btn.addEventListener('click', () => {
          if (btn.disabled) return;
          if (window.soundCtrl) window.soundCtrl.playClick();
          optionsGrid.querySelectorAll('.evidence-opt-btn').forEach(b => b.classList.remove('selected'));
          btn.classList.add('selected');

          if (onAnswerCallback) {
            onAnswerCallback(opt.value, btn, stage);
          }
        });

        optionsGrid.appendChild(btn);
      });
    }
  }

  showHint() {
    const stage = this.getCurrentStage();
    if (!stage) return;
    this.hintsUsed++;
    if (window.soundCtrl) window.soundCtrl.playInspect();

    const hintBox = document.getElementById('investigation-hint-box');
    if (hintBox) {
      hintBox.innerHTML = `💡 ${stage.hint}`;
      hintBox.classList.remove('hidden');
    }
  }

  toggleMathHelper() {
    const mathBox = document.getElementById('math-helper-box');
    const stage = this.getCurrentStage();
    if (!mathBox || !stage) return;

    if (!mathBox.classList.contains('hidden')) {
      mathBox.classList.add('hidden');
      return;
    }

    if (window.soundCtrl) window.soundCtrl.playClick();
    mathBox.innerHTML = this.buildMathHelperHtml(stage, this.currentCase);
    mathBox.classList.remove('hidden');
  }

  buildMathHelperHtml(stage, caseData) {
    const text = `${stage.description} ${stage.question}`;
    const topic = (caseData && caseData.topic ? caseData.topic : '').toLowerCase();

    const multMatch = text.match(/(\d+)\s*[×x]\s*(\d+)/);
    if (multMatch) {
      const a = parseInt(multMatch[1], 10);
      const b = parseInt(multMatch[2], 10);
      const steps = [];
      for (let i = 1; i <= Math.min(a, 12); i++) {
        steps.push(`${i}×${b}=${i * b}`);
      }
      const preview = steps.slice(0, Math.max(2, a - 2));
      return `
        <div class="math-helper-title">🧮 Skip-Count by ${b}s</div>
        <div class="math-pills-row">
          ${preview.map(s => `<span class="math-pill">${s}</span>`).join('')}
          <span class="math-pill highlight">${a}×${b} = ?</span>
        </div>
      `;
    }

    const pairMatch = text.match(/(\d+)\s+and\s+(\d+)/i);
    if (pairMatch) {
      const a = parseInt(pairMatch[1], 10);
      const b = parseInt(pairMatch[2], 10);
      const listA = [1, 2, 3, 4, 5, 6].map(i => a * i);
      const listB = [1, 2, 3, 4, 5, 6].map(i => b * i);
      return `
        <div class="math-helper-title">🧮 Find the Matching Number</div>
        <div class="math-pills-row">
          <span class="math-pill highlight">${a}s:</span>
          ${listA.map(n => `<span class="math-pill">${n}</span>`).join('')}
        </div>
        <div class="math-pills-row">
          <span class="math-pill highlight">${b}s:</span>
          ${listB.map(n => `<span class="math-pill">${n}</span>`).join('')}
        </div>
      `;
    }

    const nums = (text.match(/\d+/g) || []).map(Number).filter(n => n > 1 && n <= 100);
    if (topic.includes('factor') && nums.length > 0) {
      const target = Math.max(...nums);
      return `
        <div class="math-helper-title">🧮 Ways to Make ${target}</div>
        <div class="math-pills-row">
          <span class="math-pill">1 × ${target}</span>
          ${target % 2 === 0 ? `<span class="math-pill">2 × ${target / 2}</span>` : ''}
          ${target % 3 === 0 ? `<span class="math-pill">3 × ${target / 3}</span>` : ''}
        </div>
      `;
    }

    return `
      <div class="math-helper-title">🧮 Quick Tip</div>
      <div>Try skip-counting or checking your times tables!</div>
    `;
  }
}

window.investigationSys = new InvestigationSystem();
