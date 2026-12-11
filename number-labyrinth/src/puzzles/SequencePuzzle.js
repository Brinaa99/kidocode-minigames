import { generateSequencePuzzle, validateSequenceAnswer } from './MathEngine.js';

export class SequencePuzzle {
  constructor(config) {
    this.data = generateSequencePuzzle(config);
    this.solved = false;
    this.selectedValue = null;
  }

  getSummary() {
    return {
      id: this.data.id,
      type: 'sequence',
      difficulty: this.data.difficulty,
      prompt: this.data.prompt,
      choices: this.data.choices,
      ruleHint: this.data.ruleHint,
      solved: this.solved,
      selectedValue: this.selectedValue,
    };
  }

  attempt(value) {
    if (this.solved) return { ok: true, feedback: 'Already unlocked.' };
    this.selectedValue = Number(value);
    const res = validateSequenceAnswer(this.data, this.selectedValue);
    if (res.ok) {
      this.solved = true;
    }
    return res;
  }
}
