import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/data/levels.js';
import { REGIONS } from '../src/config/gameConfig.js';
import {
  evaluateChallenge,
  getExpectedAnswer,
  getSortedSequence,
} from '../src/data/mathematics.js';
import { MathematicsManager } from '../src/systems/MathematicsManager.js';
import { ProgressManager } from '../src/systems/ProgressManager.js';

test('All 12 levels exist across 4 regions with valid structure', () => {
  assert.equal(LEVELS.length, 12);
  assert.equal(REGIONS.length, 4);

  const ids = new Set();
  for (const lvl of LEVELS) {
    assert.ok(!ids.has(lvl.id), `Duplicate level id ${lvl.id}`);
    ids.add(lvl.id);
    assert.ok(lvl.name.length > 0);
    assert.ok(lvl.creatures.length >= 1, `Level ${lvl.id} must have at least 1 creature`);
    assert.ok(lvl.pearls.length >= 5, `Level ${lvl.id} must have pearls`);
    assert.ok(REGIONS.some((r) => r.id === lvl.regionId), `Invalid regionId on level ${lvl.id}`);
  }
});

test('Every math challenge across all 12 levels has a valid KSSR Year 1 answer', () => {
  let totalChallenges = 0;

  for (const lvl of LEVELS) {
    const allChallenges = [
      ...(lvl.mechanisms || []),
      ...(lvl.creatures || []).filter((c) => c.challenge).map((c) => c.challenge),
    ];

    assert.ok(allChallenges.length >= 1, `Level ${lvl.id} must have at least 1 math challenge`);

    for (const ch of allChallenges) {
      totalChallenges += 1;
      const expected = getExpectedAnswer(ch);
      assert.notEqual(expected, null, `Challenge ${ch.id} returned null expected answer`);

      if (ch.kind === 'count-choice' || ch.kind === 'tens-ones' || ch.kind === 'addition' || ch.kind === 'subtraction-choice') {
        assert.ok(expected >= 0 && expected <= 100, `Out of Year 1 range: ${expected}`);
        assert.ok(ch.choices.includes(expected), `Challenge ${ch.id} choices missing answer ${expected}`);
        const okRes = evaluateChallenge(ch, expected);
        assert.equal(okRes.correct, true, `Challenge ${ch.id} should accept ${expected}`);
        const wrong = ch.choices.find((c) => c !== expected);
        const badRes = evaluateChallenge(ch, wrong);
        assert.equal(badRes.correct, false, `Challenge ${ch.id} should reject ${wrong}`);
      } else if (ch.kind === 'collect-exact') {
        const totalPearlVal = lvl.pearls.reduce((acc, p) => acc + (p.bonus ? 2 : 1), 0);
        assert.ok(totalPearlVal >= ch.target, `Level ${lvl.id} has fewer pearls than target ${ch.target}`);
        assert.equal(evaluateChallenge(ch, ch.target).correct, true);
        assert.equal(evaluateChallenge(ch, ch.target - 1).correct, false);
      } else if (ch.kind === 'compare') {
        const winIdx = ch.mode === 'greater' ? (ch.left > ch.right ? 0 : 1) : (ch.left < ch.right ? 0 : 1);
        assert.equal(evaluateChallenge(ch, winIdx).correct, true);
        assert.equal(evaluateChallenge(ch, 1 - winIdx).correct, false);
      } else if (ch.kind === 'order-next') {
        const sorted = getSortedSequence(ch.numbers, ch.direction);
        sorted.forEach((val, idx) => {
          assert.equal(evaluateChallenge(ch, { value: val, stepIndex: idx }).correct, true);
        });
        assert.equal(evaluateChallenge(ch, { value: sorted[sorted.length - 1], stepIndex: 0 }).correct, false);
      } else if (ch.kind === 'subtraction-pop') {
        const targetRem = ch.start - ch.remove;
        assert.ok(targetRem >= 0 && ch.start <= 100);
        assert.equal(evaluateChallenge(ch, targetRem).correct, true);
        assert.equal(evaluateChallenge(ch, targetRem + 1).correct, false);
      }
    }
  }

  assert.ok(totalChallenges >= 17, `Expected rich math challenges across 12 levels, found ${totalChallenges}`);
});

test('ProgressManager saves, unlocks next level, and totals stars', () => {
  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v),
  };

  const pm = new ProgressManager(mockStorage);
  assert.equal(pm.isUnlocked(1), true);
  assert.equal(pm.isUnlocked(2), false);

  pm.recordCompletion(1, { stars: 3, pearls: 8, rescued: 1, totalLevels: 12 });
  assert.equal(pm.isUnlocked(2), true);
  assert.equal(pm.getTotalStars(), 3);

  const pmReloaded = new ProgressManager(mockStorage);
  assert.equal(pmReloaded.isUnlocked(2), true);
  assert.equal(pmReloaded.getLevelRecord(1).stars, 3);
});

test('MathematicsManager gives encouraging 1-3 star ratings', () => {
  const mm = new MathematicsManager();
  assert.equal(mm.calculateStars(10, 10), 3);
  assert.equal(mm.calculateStars(0, 10), 1);
});
