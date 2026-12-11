import { SequencePuzzle } from './SequencePuzzle.js';
import { IntegerPuzzle } from './IntegerPuzzle.js';
import { AlgebraPuzzle } from './AlgebraPuzzle.js';

export class PuzzleManager {
  constructor(seed = 404) {
    this.seed = seed;
    this.puzzles = new Map();
    this.initForgottenEntrance();
  }

  initForgottenEntrance() {
    this.puzzles.clear();
    this.puzzles.set('entry_seal', new SequencePuzzle({ id: 'entry_seal', difficulty: 1, seed: this.seed }));
    this.puzzles.set('seq_chamber_1', new SequencePuzzle({ id: 'seq_chamber_1', difficulty: 2, seed: this.seed + 17 }));
    this.puzzles.set('seq_chamber_2', new SequencePuzzle({ id: 'seq_chamber_2', difficulty: 3, seed: this.seed + 31 }));
    this.puzzles.set('integer_elevator', new IntegerPuzzle({ id: 'integer_elevator', difficulty: 1 }));
    this.puzzles.set('algebra_vault', new AlgebraPuzzle({ id: 'algebra_vault', difficulty: 1, seed: this.seed + 53 }));
  }

  get(id) {
    return this.puzzles.get(id) || null;
  }

  getCompletedCount() {
    let count = 0;
    if (this.get('entry_seal')?.solved) count += 1;
    if (this.get('seq_chamber_1')?.solved && this.get('seq_chamber_2')?.solved) count += 1;
    if (this.get('integer_elevator')?.reachedUpper) count += 1;
    if (this.get('algebra_vault')?.solved) count += 1;
    return count;
  }
}
