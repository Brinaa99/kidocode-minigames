/**
 * Pure Malaysian KSSR Year 1-2 Medium-Hard Money (2-item bills & exact change in sen/RM),
 * Elapsed Time, and 3-Track Measurement engine for Carnival Quest.
 */

export function evaluateCarnivalTask(task, submission) {
  switch (task.kind) {
    case 'pay-sen': {
      const target = getExpectedCarnivalAnswer(task);
      const paid = Number(submission?.total ?? submission);
      if (paid === target) {
        return { correct: true, message: `TICKET PRINTED! Exact total: ${target} sen!` };
      }
      if (paid < target) {
        return { correct: false, message: `Register shows ${paid} sen — need ${target - paid} sen more!` };
      }
      return { correct: false, message: `Register shows ${paid} sen — too much! Undo or Clear Till.` };
    }

    case 'pay-rm': {
      const target = getExpectedCarnivalAnswer(task);
      const paid = Number(submission?.total ?? submission);
      if (paid === target) {
        return { correct: true, message: `PASS ISSUED! Exact total: RM ${target}!` };
      }
      if (paid < target) {
        return { correct: false, message: `Register shows RM ${paid} — add RM ${target - paid} more!` };
      }
      return { correct: false, message: `Register shows RM ${paid} — too high! Undo or Clear Till.` };
    }

    case 'make-change': {
      const target = getExpectedCarnivalAnswer(task);
      const given = Number(submission?.total ?? submission);
      const fmt = (v) => (task.unit === 'RM' ? `RM ${v}` : `${v} sen`);
      if (given === target) {
        return { correct: true, message: `EXACT CHANGE! ${fmt(task.handed)} − ${fmt(task.cost)} = ${fmt(target)}!` };
      }
      if (given < target) {
        return { correct: false, message: `Only ${fmt(given)} change! Subtract ${fmt(task.handed)} − ${fmt(task.cost)}.` };
      }
      return { correct: false, message: `${fmt(given)} is too much change! Check ${fmt(task.handed)} − ${fmt(task.cost)}.` };
    }

    case 'ride-time': {
      const picked = String(submission?.label ?? submission);
      if (picked === task.answerLabel) {
        return { correct: true, message: `SCHEDULE LOCKED! ${task.answerLabel}!` };
      }
      return { correct: false, message: task.hint || 'Check the start clock and add the ride duration!' };
    }

    case 'booth-math': {
      const val = Number(submission?.answer ?? submission);
      const ans = getExpectedCarnivalAnswer(task);
      if (val === ans) {
        return { correct: true, message: `SPOT ON! Correct total is ${task.unit === 'RM' ? `RM ${ans}` : `${ans} ${task.unit}`}!` };
      }
      return { correct: false, message: task.hint || 'Double-check the numbers on the receipt and try again!' };
    }

    case 'compare-track': {
      const idx = Number(submission?.index ?? submission);
      const expected = getExpectedCarnivalAnswer(task);
      if (idx === expected) {
        return { correct: true, message: `RIDE APPROVED! Correct ${task.mode.toUpperCase()} track!` };
      }
      return { correct: false, message: `Compare all track lengths carefully and pick the ${task.mode} one!` };
    }

    default:
      return { correct: false, message: 'Check the ticket window and try again!' };
  }
}

export function getExpectedCarnivalAnswer(task) {
  switch (task.kind) {
    case 'pay-sen':
    case 'pay-rm':
      if (Array.isArray(task.items)) {
        return task.items.reduce((sum, it) => sum + it.price, 0);
      }
      return task.price;
    case 'make-change':
      return task.handed - task.cost;
    case 'ride-time':
      return task.answerLabel;
    case 'booth-math':
      return task.op === 'add' ? task.a + task.b : task.a - task.b;
    case 'compare-track': {
      const tracks = task.tracks || [
        { label: task.leftLabel, len: task.leftLen },
        { label: task.rightLabel, len: task.rightLen },
      ];
      const sorted = tracks.map((t, i) => ({ len: t.len, i })).sort((a, b) => a.len - b.len);
      if (task.mode === 'longest' || task.mode === 'longer') return sorted[sorted.length - 1].i;
      if (task.mode === 'shortest' || task.mode === 'shorter') return sorted[0].i;
      if (task.mode === 'middle') return sorted[Math.floor(sorted.length / 2)].i;
      return sorted[0].i;
    }
    default:
      return null;
  }
}

export function calculateCarnivalStars({ done, total, mistakes }) {
  let s = 1;
  if (done >= total && mistakes <= 2) s += 1;
  if (done >= total && mistakes === 0) s += 1;
  return Math.min(3, s);
}
