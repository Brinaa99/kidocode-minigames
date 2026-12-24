/**
 * Pure Malaysian KSSR Year 1-2 Medium-Hard Shapes, Patterns & Blueprint Math engine for Toybox Trouble.
 */

export function evaluateToyTask(task, submission) {
  switch (task.kind) {
    case 'sort-2d':
    case 'sort-3d':
    case 'shape-clue': {
      const picked = String(submission?.shape ?? submission);
      if (picked === task.answer) {
        return { correct: true, message: `CHUTE LOCKED! Verified ${task.answer.toUpperCase()}!` };
      }
      return { correct: false, message: task.hint || 'Check faces, corners, and edges on the blueprint!' };
    }

    case 'pattern': {
      const picked = String(submission?.item ?? submission);
      if (picked === task.answer) {
        return { correct: true, message: `BELT SYNCED! ${task.answer.toUpperCase()} locks the sequence!` };
      }
      return { correct: false, message: task.hint || 'Read the repeating unit carefully from left to right!' };
    }

    case 'compare-bins': {
      const idx = Number(submission?.index ?? submission);
      const counts = task.bins
        ? task.bins.map((b) => b.count)
        : [task.leftCount, task.rightCount];
      let targetIdx = 0;
      if (task.mode === 'most' || task.mode === 'more') {
        const maxVal = Math.max(...counts);
        targetIdx = counts.indexOf(maxVal);
      } else {
        const minVal = Math.min(...counts);
        targetIdx = counts.indexOf(minVal);
      }
      if (idx === targetIdx) {
        return { correct: true, message: `CRATE VERIFIED! Correct bin (${counts[targetIdx]} toys)!` };
      }
      return { correct: false, message: `Count every crate carefully and pick the one with the ${task.mode}!` };
    }

    case 'compare-diff': {
      const val = Number(submission?.value ?? submission);
      const expected = getExpectedToyAnswer(task);
      if (val === expected) {
        return { correct: true, message: `EXACT SPEC! Answer is ${expected}!` };
      }
      return {
        correct: false,
        message: task.hint || `Check the numbers on each crate carefully and recalculate!`,
      };
    }

    default:
      return { correct: false, message: 'Check the blueprint and try again!' };
  }
}

export function getExpectedToyAnswer(task) {
  if (task.kind === 'compare-bins') {
    const counts = task.bins
      ? task.bins.map((b) => b.count)
      : [task.leftCount, task.rightCount];
    if (task.mode === 'most' || task.mode === 'more') {
      return counts.indexOf(Math.max(...counts));
    }
    return counts.indexOf(Math.min(...counts));
  }
  if (task.kind === 'compare-diff') {
    if (task.op === 'sum') {
      return task.bins.reduce((acc, b) => acc + b.count, 0);
    }
    return Math.abs(task.bins[0].count - task.bins[1].count);
  }
  return task.answer ?? null;
}

export function calculateToyStars({ done, total, mistakes }) {
  let s = 1;
  if (done >= total && mistakes <= 2) s += 1;
  if (done >= total && mistakes === 0) s += 1;
  return Math.min(3, s);
}
