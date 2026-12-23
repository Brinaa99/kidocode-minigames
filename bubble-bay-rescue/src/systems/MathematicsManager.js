import { evaluateChallenge, getSortedSequence } from '../data/mathematics.js';

export class MathematicsManager {
  constructor() {
    this.attempts = 0;
    this.mistakes = 0;
    this.solvedIds = new Set();
  }

  reset() {
    this.attempts = 0;
    this.mistakes = 0;
    this.solvedIds.clear();
  }

  isSolved(id) {
    return this.solvedIds.has(id);
  }

  check(challenge, input) {
    this.attempts += 1;
    const result = evaluateChallenge(challenge, input);
    if (result.correct) {
      if (challenge.kind !== 'order-next') {
        this.solvedIds.add(challenge.id);
      } else {
        const expected = getSortedSequence(challenge.numbers, challenge.direction);
        if ((input.stepIndex ?? 0) >= expected.length - 1) {
          this.solvedIds.add(challenge.id);
        }
      }
    } else {
      // Only count genuine wrong submissions as mistakes (not intermediate pops or partial pearl counts)
      if (challenge.kind !== 'collect-exact' && challenge.kind !== 'subtraction-pop') {
        this.mistakes += 1;
      }
    }
    return result;
  }

  calculateStars(collectedPearls, totalPearls) {
    // Encouraging star system for Year 1 kids: completing always earns at least 1 star!
    let stars = 1;
    if (collectedPearls >= Math.ceil(totalPearls * 0.6)) stars += 1;
    if (this.mistakes <= 2 && collectedPearls >= Math.ceil(totalPearls * 0.85)) stars += 1;
    return Math.min(3, stars);
  }
}
