/**
 * Pure Malaysian KSSR Year 1 Mathematics logic & validation helpers.
 * No Phaser imports so this module can be unit-tested directly under Node.
 *
 * KSSR Year 1 Scope:
 *  - Area A: Whole numbers up to 100, counting, number recognition
 *  - Area B: Comparing (greater/smaller/equal), ascending/descending order, tens & ones
 *  - Area C: Addition within 100 (concrete visual groups)
 *  - Area D: Subtraction within 100 (removing objects / finding remainder)
 */

export const MATH_AREAS = {
  A: 'Counting & Number Recognition',
  B: 'Comparing & Ordering Numbers',
  C: 'Addition',
  D: 'Subtraction',
};

/**
 * Evaluate a single challenge submission.
 * @param {object} challenge
 * @param {any} input
 * @returns {{ correct: boolean, message: string, explanation: string }}
 */
export function evaluateChallenge(challenge, input) {
  switch (challenge.kind) {
    case 'collect-exact': {
      const count = Number(input);
      const target = challenge.target;
      if (count === target) {
        return {
          correct: true,
          message: `Spot on! You gathered ${target} pearls!`,
          explanation: `Count: ${target} = ${target}`,
        };
      }
      if (count < target) {
        const need = target - count;
        return {
          correct: false,
          message: `You have ${count}. Gather ${need} more to make ${target}!`,
          explanation: `${count} is smaller than ${target}.`,
        };
      }
      return {
        correct: false,
        message: `You have ${count}, which is a bit too many!`,
        explanation: `We need ${target} pearls.`,
      };
    }

    case 'count-choice': {
      const picked = Number(input);
      const ans = challenge.answer;
      if (picked === ans) {
        return {
          correct: true,
          message: `Great counting! There are ${ans}!`,
          explanation: `${ans} ${challenge.objectLabel || 'items'} counted.`,
        };
      }
      return {
        correct: false,
        message: `Almost! Count each ${challenge.singularLabel || 'one'} slowly and try again.`,
        explanation: `Hint: touch each picture as you count from 1.`,
      };
    }

    case 'compare': {
      const pickedIndex = Number(input);
      const { left, right, mode } = challenge;
      const correctIndex =
        mode === 'greater' ? (left >= right ? 0 : 1) : left <= right ? 0 : 1;
      const winVal = correctIndex === 0 ? left : right;
      const loseVal = correctIndex === 0 ? right : left;
      if (pickedIndex === correctIndex) {
        const word = mode === 'greater' ? 'greater than' : 'smaller than';
        return {
          correct: true,
          message: `Yes! ${winVal} is ${word} ${loseVal}!`,
          explanation: `${winVal} ${mode === 'greater' ? '>' : '<'} ${loseVal}`,
        };
      }
      const hintWord = mode === 'greater' ? 'bigger (more bubbles)' : 'smaller (fewer bubbles)';
      return {
        correct: false,
        message: `Not quite! Look for the ${hintWord} group.`,
        explanation: `Compare ${left} and ${right}.`,
      };
    }

    case 'order-next': {
      // input is { value, stepIndex }
      const expected = getSortedSequence(challenge.numbers, challenge.direction);
      const step = Number(input.stepIndex ?? 0);
      const val = Number(input.value);
      if (val === expected[step]) {
        const done = step === expected.length - 1;
        return {
          correct: true,
          message: done
            ? `Awesome order: ${expected.join(' → ')}!`
            : `Great! ${val} goes in spot ${step + 1}.`,
          explanation: expected.slice(0, step + 1).join(' < '),
        };
      }
      const dirWord = challenge.direction === 'desc' ? 'biggest' : 'smallest';
      return {
        correct: false,
        message: `Try again! Find the ${dirWord} number left.`,
        explanation: `Look closely at the remaining stones.`,
      };
    }

    case 'tens-ones': {
      const picked = Number(input);
      const ans = challenge.tens * 10 + challenge.ones;
      if (picked === ans) {
        return {
          correct: true,
          message: `Brilliant! ${challenge.tens} tens and ${challenge.ones} ones make ${ans}!`,
          explanation: `${challenge.tens * 10} + ${challenge.ones} = ${ans}`,
        };
      }
      return {
        correct: false,
        message: `Count the bundles of 10 first (${challenge.tens * 10}), then add ${challenge.ones} ones!`,
        explanation: `${challenge.tens} tens = ${challenge.tens * 10}, plus ${challenge.ones} ones.`,
      };
    }

    case 'addition': {
      const picked = Number(input);
      const sum = challenge.a + challenge.b;
      if (picked === sum) {
        return {
          correct: true,
          message: `Super adding! ${challenge.a} + ${challenge.b} = ${sum}!`,
          explanation: `${challenge.a} + ${challenge.b} = ${sum}`,
        };
      }
      return {
        correct: false,
        message: `Let's count them together: start at ${challenge.a}, then count ${challenge.b} more!`,
        explanation: `Combine ${challenge.a} and ${challenge.b}.`,
      };
    }

    case 'subtraction-pop': {
      // Player pops bubbles until `remaining === targetRemaining`
      const remaining = Number(input);
      const targetRem = challenge.start - challenge.remove;
      if (remaining === targetRem) {
        return {
          correct: true,
          message: `Pop! ${challenge.start} - ${challenge.remove} = ${targetRem}!`,
          explanation: `${challenge.start} minus ${challenge.remove} leaves ${targetRem}.`,
        };
      }
      if (remaining > targetRem) {
        return {
          correct: false,
          message: `Keep popping! ${remaining - targetRem} more bubble${remaining - targetRem === 1 ? '' : 's'} to pop.`,
          explanation: `Leave ${targetRem} bubbles.`,
        };
      }
      return {
        correct: false,
        message: `Oops, popped too many! Refilling the bubbles — try again.`,
        explanation: `We want ${targetRem} bubbles left.`,
      };
    }

    case 'subtraction-choice': {
      const picked = Number(input);
      const rem = challenge.start - challenge.remove;
      if (picked === rem) {
        return {
          correct: true,
          message: `Well done! ${challenge.start} - ${challenge.remove} = ${rem}!`,
          explanation: `Taking away ${challenge.remove} from ${challenge.start} leaves ${rem}.`,
        };
      }
      return {
        correct: false,
        message: `Count the items that are NOT crossed out and try again!`,
        explanation: `${challenge.start} take away ${challenge.remove}.`,
      };
    }

    default:
      return { correct: false, message: 'Try again!', explanation: '' };
  }
}

export function getSortedSequence(numbers, direction = 'asc') {
  const copy = [...numbers];
  copy.sort((a, b) => (direction === 'desc' ? b - a : a - b));
  return copy;
}

/**
 * Compute the expected numeric answer for any challenge (used by tests & hints).
 */
export function getExpectedAnswer(challenge) {
  switch (challenge.kind) {
    case 'collect-exact':
      return challenge.target;
    case 'count-choice':
      return challenge.answer;
    case 'compare':
      return challenge.mode === 'greater'
        ? Math.max(challenge.left, challenge.right)
        : Math.min(challenge.left, challenge.right);
    case 'order-next':
      return getSortedSequence(challenge.numbers, challenge.direction);
    case 'tens-ones':
      return challenge.tens * 10 + challenge.ones;
    case 'addition':
      return challenge.a + challenge.b;
    case 'subtraction-pop':
    case 'subtraction-choice':
      return challenge.start - challenge.remove;
    default:
      return null;
  }
}
