import { evaluateAlgebraLock, generateAlgebraLock } from './MathEngine.js';

export class AlgebraPuzzle {
  constructor(config = {}) {
    this.data = generateAlgebraLock(config);
    this.values = [1, 1];
    this.solved = false;
  }

  getSummary() {
    const evalRes = evaluateAlgebraLock(this.data, this.values);
    return {
      id: this.data.id,
      type: 'algebra',
      locks: this.data.locks.map((l, idx) => ({
        ...l,
        currentValue: this.values[idx],
        computed: evalRes.details[idx].computed,
        solved: evalRes.details[idx].solved,
      })),
      solved: this.solved,
    };
  }

  stepWheel(index, delta) {
    if (this.solved || index < 0 || index >= this.values.length) return { ok: this.solved, changed: false };
    const span = this.data.maxWheel - this.data.minWheel + 1;
    this.values[index] = ((this.values[index] + delta - this.data.minWheel) % span + span) % span + this.data.minWheel;
    return { ok: false, changed: true, value: this.values[index] };
  }

  verify() {
    const res = evaluateAlgebraLock(this.data, this.values);
    if (res.ok) this.solved = true;
    return res;
  }
}
