import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearInvasivePatch,
  clearRiverDebris,
  applyWaterFilter,
  buildHabitatShelter,
  createInitialEcosystem,
  getMissionStatus,
  isSpeciesActive,
  observeSpecies,
  plantOnPlot,
  removePlantedPlot,
  SPECIES_CATALOG,
} from '../src/rules/ecosystemState.js';

test('restoring Silver Creek raises water quality and unlocks deer', () => {
  let s = createInitialEcosystem();
  assert.equal(s.waterQuality < 40, true);
  s = clearRiverDebris(s);
  s = clearRiverDebris(s);
  s = clearRiverDebris(s);
  s = applyWaterFilter(s);
  assert.equal(s.waterQuality >= 80, true);

  const mission = getMissionStatus(s).missions.find((m) => m.id === 'water');
  assert.equal(mission.done, true);
});

test('planting native flora improves biodiversity while invasive vine degrades it', () => {
  let s = createInitialEcosystem();
  const baseBio = s.biodiversity;

  const p1 = plantOnPlot(s, 'plot_m1', 'pine');
  assert.equal(p1.ok, true);
  s = p1.state;
  assert.equal(s.biodiversity > baseBio, true);

  const goodBio = s.biodiversity;
  const bad = plantOnPlot(s, 'plot_m2', 'invasive_vine');
  assert.equal(bad.ok, true);
  assert.equal(bad.state.biodiversity < goodBio, true);

  // Removing the invasive plot recovers ecosystem health
  const recovered = removePlantedPlot(bad.state, 'plot_m2');
  assert.equal(recovered.biodiversity, goodBio);
});

test('completing all three restoration objectives satisfies the full valley food web', () => {
  let s = createInitialEcosystem();
  s = clearRiverDebris(s);
  s = clearRiverDebris(s);
  s = clearRiverDebris(s);
  s = applyWaterFilter(s);

  s = clearInvasivePatch(s);
  s = clearInvasivePatch(s);
  s = clearInvasivePatch(s);
  s = clearInvasivePatch(s);

  s = buildHabitatShelter(s);
  s = buildHabitatShelter(s);

  s = plantOnPlot(s, 'plot_m1', 'oak').state;
  s = plantOnPlot(s, 'plot_m2', 'oak').state;
  s = plantOnPlot(s, 'plot_m3', 'pine').state;
  s = plantOnPlot(s, 'plot_m4', 'wildflower').state;

  const { allComplete } = getMissionStatus(s);
  assert.equal(allComplete, true);

  for (const sp of SPECIES_CATALOG) {
    assert.equal(isSpeciesActive(s, sp), true, `${sp.id} should thrive after full restoration`);
  }

  s = observeSpecies(s, 'deer');
  s = observeSpecies(s, 'wolf');
  assert.deepEqual(s.speciesObserved, ['deer', 'wolf']);
});
