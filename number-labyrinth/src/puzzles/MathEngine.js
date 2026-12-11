/**
 * Procedural Mathematics Generator & Validator for The Number Labyrinth.
 * Supports difficulty tiers and expandable puzzle types for future regions.
 */

export function createRng(seed = Date.now()) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function pickInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateSequencePuzzle({ id, difficulty = 1, seed = 101 } = {}) {
  const rng = createRng(seed + difficulty * 73);
  let terms = [];
  let missingIndex = 2;
  let ruleHint = '';

  if (difficulty === 1) {
    // Simple arithmetic addition sequence
    const start = pickInt(rng, 2, 6);
    const step = pickInt(rng, 2, 5);
    terms = Array.from({ length: 4 }, (_, i) => start + i * step);
    missingIndex = 2;
    ruleHint = `Each stone adds +${step}`;
  } else if (difficulty === 2) {
    // Geometric doubling or ×2/×3 sequence
    const start = pickInt(rng, 2, 4);
    const ratio = difficulty === 2 ? 2 : 3;
    terms = Array.from({ length: 5 }, (_, i) => start * Math.pow(ratio, i));
    missingIndex = 3;
    ruleHint = `Each stone multiplies by ×${ratio}`;
  } else {
    // Quadratic / growing difference sequence (+2, +4, +6, +8 or +d, +2d...)
    const start = pickInt(rng, 2, 5);
    const baseStep = pickInt(rng, 2, 3);
    terms = [start];
    for (let i = 1; i < 5; i += 1) {
      terms.push(terms[i - 1] + baseStep * i);
    }
    missingIndex = 3;
    ruleHint = `Gap increases by +${baseStep} each step`;
  }

  const answer = terms[missingIndex];
  const distractors = new Set();
  for (const delta of [-4, -2, 2, 3, 5, 6, -3]) {
    const candidate = answer + delta;
    if (candidate > 0 && candidate !== answer && !terms.includes(candidate)) {
      distractors.add(candidate);
    }
    if (distractors.size >= 2) break;
  }

  const choices = [answer, ...Array.from(distractors)].sort((a, b) => a - b);

  return {
    id: id || `seq_d${difficulty}`,
    type: 'sequence',
    difficulty,
    terms,
    missingIndex,
    answer,
    choices,
    ruleHint,
    prompt: terms.map((n, idx) => (idx === missingIndex ? '?' : String(n))).join('  ·  '),
  };
}

export function validateSequenceAnswer(puzzle, value) {
  const num = Number(value);
  const ok = num === puzzle.answer;
  return {
    ok,
    feedback: ok
      ? `Seal aligned: ${puzzle.terms.join(' · ')}`
      : `${num} breaks the pattern. ${puzzle.ruleHint}.`,
  };
}

export function generateIntegerChallenge({ id = 'int_elevator', difficulty = 1 } = {}) {
  return {
    id,
    type: 'integer',
    difficulty,
    minFloor: -3,
    maxFloor: 4,
    startFloor: 0,
    targets: [
      { id: 'basement_relic', label: 'Sub-Vault (-2)', floor: -2 },
      { id: 'upper_vault', label: 'Upper Sanctum (+3)', floor: 3 },
    ],
    moves: [-4, -2, -1, +1, +2, +3, +5],
  };
}

export function applyIntegerMove(currentFloor, delta, minFloor = -3, maxFloor = 4) {
  const next = currentFloor + delta;
  if (next < minFloor || next > maxFloor) {
    return {
      ok: false,
      floor: currentFloor,
      feedback: `${currentFloor} + (${delta >= 0 ? `+${delta}` : delta}) = ${next} exceeds shaft bounds [${minFloor}, ${maxFloor}].`,
    };
  }
  return {
    ok: true,
    floor: next,
    feedback: `Elevator moved to Floor ${next > 0 ? `+${next}` : next}.`,
  };
}

export function generateAlgebraLock({ id = 'alg_vault', difficulty = 1, seed = 202 } = {}) {
  const rng = createRng(seed + difficulty * 97);
  const coef1 = pickInt(rng, 2, 4);
  const xAns = pickInt(rng, 3, 8);
  const add1 = pickInt(rng, 2, 9);
  const rhs1 = coef1 * xAns + add1;

  const coef2 = pickInt(rng, 2, 4);
  const yAns = pickInt(rng, 3, 8);
  const sub2 = pickInt(rng, 1, 5);
  const rhs2 = coef2 * yAns - sub2;

  return {
    id,
    type: 'algebra',
    difficulty,
    minWheel: 0,
    maxWheel: 9,
    locks: [
      {
        id: 'wheel_x',
        variable: 'x',
        coef: coef1,
        offset: add1,
        target: rhs1,
        answer: xAns,
        equation: `${coef1}x + ${add1} = ${rhs1}`,
      },
      {
        id: 'wheel_y',
        variable: 'y',
        coef: coef2,
        offset: -sub2,
        target: rhs2,
        answer: yAns,
        equation: `${coef2}y - ${sub2} = ${rhs2}`,
      },
    ],
  };
}

export function evaluateAlgebraLock(puzzle, values) {
  const details = puzzle.locks.map((lock, idx) => {
    const val = Number(values[idx] ?? 0);
    const computed = lock.coef * val + lock.offset;
    return {
      id: lock.id,
      variable: lock.variable,
      value: val,
      computed,
      target: lock.target,
      solved: computed === lock.target,
    };
  });
  const ok = details.every((d) => d.solved);
  return {
    ok,
    details,
    feedback: ok
      ? 'Both Vault Wheels balanced! The Algebra Vault unlocks!'
      : details
          .map((d) => `${d.variable}=${d.value} gives ${d.computed} (need ${d.target})`)
          .join(' · '),
  };
}
