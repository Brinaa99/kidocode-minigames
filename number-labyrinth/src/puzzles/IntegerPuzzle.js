import { applyIntegerMove, generateIntegerChallenge } from './MathEngine.js';

export class IntegerPuzzle {
  constructor(config = {}) {
    this.data = generateIntegerChallenge(config);
    this.currentFloor = this.data.startFloor;
    this.visitedBasement = false;
    this.reachedUpper = false;
  }

  getSummary() {
    return {
      id: this.data.id,
      type: 'integer',
      currentFloor: this.currentFloor,
      minFloor: this.data.minFloor,
      maxFloor: this.data.maxFloor,
      moves: this.data.moves,
      targets: this.data.targets,
      visitedBasement: this.visitedBasement,
      reachedUpper: this.reachedUpper,
    };
  }

  moveBy(delta) {
    const res = applyIntegerMove(this.currentFloor, delta, this.data.minFloor, this.data.maxFloor);
    if (res.ok) {
      this.currentFloor = res.floor;
      if (this.currentFloor === -2) this.visitedBasement = true;
      if (this.currentFloor === 3) this.reachedUpper = true;
    }
    return res;
  }
}
