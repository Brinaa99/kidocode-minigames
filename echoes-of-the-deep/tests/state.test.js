import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyHazardHit,
  collectPearl,
  computeFinalSummary,
  createExpedition,
  refillOxygen,
  scanDiscovery,
  stepExpeditionTimers,
} from '../src/state.js';
import { LEVEL } from '../src/world.js';

test('createExpedition starts with full oxygen and zero discoveries', () => {
  const exp = createExpedition(LEVEL.discoveries.length);
  assert.deepEqual(exp.found, []);
  assert.equal(exp.oxygen, 100);
  assert.equal(exp.status, 'PLAYING');
});

test('scanDiscovery records unique discoveries, boosts score/O2, and marks victory on final scan', () => {
  let exp = createExpedition(LEVEL.discoveries.length);
  for (let i = 0; i < LEVEL.discoveries.length; i += 1) {
    const res = scanDiscovery(exp, LEVEL.discoveries[i].id);
    assert.ok(res);
    exp = res.state;
  }
  assert.equal(exp.found.length, 6);
  assert.equal(exp.status, 'VICTORY');
  assert.equal(exp.score, 3000);
  const dup = scanDiscovery(exp, LEVEL.discoveries[0].id);
  assert.equal(dup, null);
});

test('pearl collection builds combo multiplier and refills oxygen', () => {
  let exp = createExpedition(6);
  exp = { ...exp, oxygen: 70 };
  const p1 = collectPearl(exp, 'p1');
  assert.equal(p1.points, 100);
  assert.equal(p1.state.combo, 2);
  assert.equal(p1.state.oxygen, 76);

  const p2 = collectPearl(p1.state, 'p2');
  assert.equal(p2.points, 200);
  assert.equal(p2.state.combo, 3);
});

test('jellyfish hit drains oxygen, resets combo, and triggers GAME_OVER at 0', () => {
  let exp = createExpedition(6);
  exp = { ...exp, combo: 3, oxygen: 30 };
  exp = applyHazardHit(exp, 18);
  assert.equal(exp.oxygen, 12);
  assert.equal(exp.combo, 1);
  assert.equal(exp.status, 'PLAYING');

  exp = applyHazardHit(exp, 18);
  assert.equal(exp.oxygen, 0);
  assert.equal(exp.status, 'GAME_OVER');
});

test('air vent refill and timer decay behave accurately and computeFinalSummary grades rank', () => {
  let exp = createExpedition(6);
  exp = stepExpeditionTimers(exp, 10, 3);
  assert.equal(exp.oxygen, 70);
  exp = refillOxygen(exp, 50);
  assert.equal(exp.oxygen, 100);
  exp = { ...exp, score: 3500, pearls: ['p1', 'p2'] };
  const summary = computeFinalSummary(exp, 60);
  assert.equal(summary.rank, 'S');
});
