/**
 * Medium-Hard Monster Mail Express math engine:
 *  - sequence: skip-count by 2s, 3s, 4s, 5s, 10s & backwards sequences up to 100
 *  - order-parcels: sort 5 numbered parcels (asc or desc)
 *  - direction: interactive 5x5 playable street grid with roadblocks & multi-step moves!
 *  - clock-time: analog clock reading (o'clock, half past, quarter past)
 */

export function getSorted(nums, dir = 'asc') {
  return [...nums].sort((a, b) => (dir === 'desc' ? b - a : a - b));
}

export function evaluateDelivery(task, submission) {
  switch (task.kind) {
    case 'sequence': {
      const val = Number(submission?.answer ?? submission);
      if (val === task.answer) {
        return { correct: true, message: `Express Stamp! #${task.answer} unlocks the street!` };
      }
      return { correct: false, message: 'Check the step size (forward or backward) and try again!' };
    }

    case 'order-parcels': {
      const expected = getSorted(task.numbers, task.direction);
      const step = Number(submission?.step ?? 0);
      const val = Number(submission?.value ?? submission);
      if (val === expected[step]) {
        const done = step >= expected.length - 1;
        return {
          correct: true,
          done,
          message: done ? `Van loaded: ${expected.join(' → ')}!` : `Parcel #${val} stamped!`,
        };
      }
      return {
        correct: false,
        done: false,
        message: `Pick the ${task.direction === 'desc' ? 'BIGGEST' : 'SMALLEST'} remaining parcel!`,
      };
    }

    case 'direction': {
      const r = Number(submission?.row);
      const c = Number(submission?.col);
      if (r === task.target.row && c === task.target.col) {
        return { correct: true, message: `Arrived at ${task.targetLabel}!` };
      }
      return { correct: false, message: `Wrong house! Follow GPS: ${task.hint}` };
    }

    case 'clock-time': {
      const picked = String(submission?.label ?? submission);
      if (picked === task.answerLabel) {
        return { correct: true, message: `On schedule: ${task.answerLabel}!` };
      }
      return { correct: false, message: 'Read the short hour hand & long minute hand carefully!' };
    }

    default:
      return { correct: false, message: 'Try again!' };
  }
}

export function getExpectedDeliveryAnswer(task) {
  switch (task.kind) {
    case 'sequence': return task.answer;
    case 'order-parcels': return getSorted(task.numbers, task.direction);
    case 'direction': return task.target;
    case 'clock-time': return task.answerLabel;
    default: return null;
  }
}

export function calculateMailStars({ delivered, total, mistakes }) {
  if (delivered < total) return 1;
  let s = 1;
  if (mistakes <= 2) s += 1;
  if (mistakes === 0) s += 1;
  return Math.min(3, s);
}
