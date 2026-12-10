import test from 'node:test';
import assert from 'node:assert/strict';

import {
  collectCoin,
  collectGem,
  collectHeart,
  collectKey,
  completeStage,
  createRunState,
  stompEnemy,
  takeDamage,
  tickRunState,
} from '../src/rules/gameState.js';
import { LEVELS, getLevel } from '../src/rules/levels.js';

test('all 3 stages have valid equal-width rows, spawn P, and goal F', () => {
  assert.equal(LEVELS.length, 3);
  for (const lvl of LEVELS) {
    const width = lvl.rows[0].length;
    let hasP = false;
    let hasF = false;
    for (const r of lvl.rows) {
      assert.equal(r.length, width, `Stage ${lvl.id} row width mismatch`);
      if (r.includes('P')) hasP = true;
      if (r.includes('F')) hasF = true;
    }
    assert.ok(hasP, `Stage ${lvl.id} missing spawn P`);
    assert.ok(hasF, `Stage ${lvl.id} missing goal F`);
  }
});

test('coins, gems, and enemy stomps build combo and score', () => {
  let s = createRunState(getLevel(1));
  s = collectCoin(s);
  assert.equal(s.coins, 1);
  assert.equal(s.score, 50);
  assert.equal(s.combo, 2);

  s = collectGem(s);
  assert.equal(s.gems, 1);
  assert.equal(s.score, 450);

  s = stompEnemy(s);
  assert.equal(s.score, 900);
});

test('taking damage reduces hearts, resets combo, and triggers GAME_OVER at 0', () => {
  let s = createRunState(getLevel(1));
  s = collectCoin(s);
  s = takeDamage(s, 1);
  assert.equal(s.hearts, 2);
  assert.equal(s.combo, 1);
  assert.equal(s.status, 'PLAYING');

  s = collectHeart(s);
  assert.equal(s.hearts, 3);

  s = takeDamage(s, 3);
  assert.equal(s.hearts, 0);
  assert.equal(s.status, 'GAME_OVER');
});

test('key collection and stage completion calculate stars and bonuses', () => {
  let s = createRunState(getLevel(2));
  s = collectKey(s);
  assert.equal(s.hasKey, true);
  s = collectGem(s);
  s = tickRunState(s, 20);
  const done = completeStage(s);
  assert.equal(done.state.status, 'VICTORY');
  assert.ok(done.summary.stars >= 2);
  assert.ok(done.summary.totalScore > 1200);
});
