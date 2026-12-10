export const NATIVE_PLANTS = [
  {
    id: 'pine',
    name: 'Pine',
    kind: 'native_tree',
    cost: { treeSeeds: 1 },
    soilGain: 6,
    vegGain: 10,
    bioGain: 7,
    modelKey: 'tree_pine',
    description: 'Evergreen canopy tree',
  },
  {
    id: 'oak',
    name: 'Oak',
    kind: 'native_tree',
    cost: { treeSeeds: 1, compost: 1 },
    soilGain: 9,
    vegGain: 12,
    bioGain: 10,
    modelKey: 'tree_oak',
    description: 'Acorns & rich soil',
  },
  {
    id: 'wildflower',
    name: 'Flowers',
    kind: 'native_flora',
    cost: { flowerBulbs: 1 },
    soilGain: 5,
    vegGain: 7,
    bioGain: 8,
    modelKey: 'flower_patch',
    description: 'Attracts pollinators & foxes',
  },
  {
    id: 'invasive_vine',
    name: 'Weed',
    kind: 'invasive',
    cost: { invasiveSamples: 1 },
    soilGain: -8,
    vegGain: -4,
    bioGain: -14,
    modelKey: 'invasive_bramble',
    description: 'Invasive species (harms balance)',
  },
];

export const SPECIES_CATALOG = [
  {
    id: 'deer',
    name: 'Woodland Doe',
    role: 'Herbivore',
    foodChain: 'Flora → Doe → Wolf',
    modelKey: 'deer',
    requirements: { minWater: 60, minVeg: 48, minHabitat: 45 },
    notes: 'Grazes creek meadows once water & flora recover.',
  },
  {
    id: 'stag',
    name: 'Valley Stag',
    role: 'Herbivore',
    foodChain: 'Shoots → Stag → Wolf',
    modelKey: 'stag',
    requirements: { minWater: 70, minVeg: 58, minHabitat: 55 },
    notes: 'Thrives in lush restored clearings.',
  },
  {
    id: 'fox',
    name: 'Red Fox',
    role: 'Omnivore',
    foodChain: 'Berries & Bugs → Fox',
    modelKey: 'fox',
    requirements: { minWater: 50, minSoil: 55, minHabitat: 62 },
    notes: 'Nests in restored Mossy Hollow dens.',
  },
  {
    id: 'wolf',
    name: 'Timber Wolf',
    role: 'Apex Predator',
    foodChain: 'Deer → Wolf',
    modelKey: 'wolf',
    requirements: { minWater: 75, minBio: 72, minHabitat: 72 },
    notes: 'Returns when the full food web is healthy.',
  },
];

export function clampPct(val) {
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function createInitialEcosystem() {
  return recomputeIndicators({
    inventory: {
      treeSeeds: 4,
      flowerBulbs: 4,
      bioFilters: 2,
      compost: 3,
      invasiveSamples: 1,
    },
    selectedPlantId: 'oak',
    waterDebrisCleared: 0,
    waterDebrisTotal: 3,
    waterFiltered: false,
    invasivesCleared: 0,
    invasivesTotal: 4,
    habitatSheltersBuilt: 0,
    habitatSheltersTotal: 2,
    plantedPlots: [], // { id, plantId, kind }
    speciesObserved: [],
    stationVisited: false,
    waterQuality: 28,
    soilHealth: 36,
    vegetationCover: 32,
    habitatQuality: 30,
    biodiversity: 26,
    invasiveLoad: 24,
    elapsedSeconds: 0,
    completedNotified: false,
    lastEvent: 'Follow the arrow to Silver Creek',
  });
}

export function recomputeIndicators(state) {
  const nativeTrees = state.plantedPlots.filter((p) => p.kind === 'native_tree').length;
  const nativeFlora = state.plantedPlots.filter((p) => p.kind === 'native_flora').length;
  const activeInvasivePlots = state.plantedPlots.filter((p) => p.kind === 'invasive').length;
  const remainingWorldInvasives = Math.max(0, state.invasivesTotal - state.invasivesCleared);
  const totalInvasives = remainingWorldInvasives + activeInvasivePlots * 1.5;

  const waterBase = 24 + (state.waterDebrisCleared / state.waterDebrisTotal) * 44 + (state.waterFiltered ? 26 : 0);
  const waterQuality = clampPct(waterBase + Math.min(8, nativeTrees * 2) - activeInvasivePlots * 5);

  const soilBase =
    30 +
    (state.invasivesCleared / state.invasivesTotal) * 20 +
    nativeTrees * 6 +
    nativeFlora * 4 +
    state.habitatSheltersBuilt * 5 -
    activeInvasivePlots * 12;
  const soilHealth = clampPct(soilBase);

  const vegBase = 26 + nativeTrees * 11 + nativeFlora * 8 - remainingWorldInvasives * 3 - activeInvasivePlots * 8;
  const vegetationCover = clampPct(vegBase);

  const habitatBase =
    22 +
    (state.habitatSheltersBuilt / state.habitatSheltersTotal) * 34 +
    waterQuality * 0.22 +
    vegetationCover * 0.24 -
    activeInvasivePlots * 10;
  const habitatQuality = clampPct(habitatBase);

  const varietyBonus = (nativeTrees > 0 ? 8 : 0) + (nativeFlora > 0 ? 8 : 0) + (state.waterFiltered ? 6 : 0);
  const biodiversity = clampPct(
    (waterQuality * 0.26 + soilHealth * 0.24 + vegetationCover * 0.26 + habitatQuality * 0.24) +
      varietyBonus -
      totalInvasives * 3.5
  );

  const invasiveLoad = clampPct(totalInvasives * 6);

  return {
    ...state,
    waterQuality,
    soilHealth,
    vegetationCover,
    habitatQuality,
    biodiversity,
    invasiveLoad,
  };
}

export function collectResource(state, resourceKey, amount = 1, label = resourceKey) {
  const next = {
    ...state,
    inventory: {
      ...state.inventory,
      [resourceKey]: (state.inventory[resourceKey] || 0) + amount,
    },
    lastEvent: `+${amount} ${label}`,
  };
  return recomputeIndicators(next);
}

export function clearRiverDebris(state) {
  if (state.waterDebrisCleared >= state.waterDebrisTotal) return state;
  const next = {
    ...state,
    waterDebrisCleared: state.waterDebrisCleared + 1,
    inventory: {
      ...state.inventory,
      compost: state.inventory.compost + 1,
    },
    lastEvent: 'Creek cleared! +1 Compost',
  };
  return recomputeIndicators(next);
}

export function applyWaterFilter(state) {
  if (state.waterFiltered) return state;
  if ((state.inventory.bioFilters || 0) < 1) {
    return { ...state, lastEvent: 'Need 1 Filter' };
  }
  const next = {
    ...state,
    waterFiltered: true,
    inventory: {
      ...state.inventory,
      bioFilters: state.inventory.bioFilters - 1,
    },
    lastEvent: 'Silver Creek filtered!',
  };
  return recomputeIndicators(next);
}

export function clearInvasivePatch(state) {
  if (state.invasivesCleared >= state.invasivesTotal) return state;
  const next = {
    ...state,
    invasivesCleared: state.invasivesCleared + 1,
    inventory: {
      ...state.inventory,
      treeSeeds: state.inventory.treeSeeds + 1,
      flowerBulbs: state.inventory.flowerBulbs + 1,
    },
    lastEvent: 'Weed cleared! +1 Seed & Bulb',
  };
  return recomputeIndicators(next);
}

export function plantOnPlot(state, plotId, plantId) {
  const plant = NATIVE_PLANTS.find((p) => p.id === plantId);
  if (!plant) return { state, ok: false, reason: 'Unknown species' };

  const existing = state.plantedPlots.find((p) => p.id === plotId);
  if (existing) return { state, ok: false, reason: 'Already planted' };

  for (const [k, need] of Object.entries(plant.cost)) {
    if ((state.inventory[k] || 0) < need) {
      return { state, ok: false, reason: 'Not enough supplies' };
    }
  }

  const nextInv = { ...state.inventory };
  for (const [k, need] of Object.entries(plant.cost)) {
    nextInv[k] -= need;
  }

  const next = {
    ...state,
    inventory: nextInv,
    plantedPlots: [...state.plantedPlots, { id: plotId, plantId: plant.id, kind: plant.kind }],
    lastEvent:
      plant.kind === 'invasive'
        ? 'Invasive weed harmed balance!'
        : `Planted ${plant.name}!`,
  };
  return { state: recomputeIndicators(next), ok: true };
}

export function removePlantedPlot(state, plotId) {
  const target = state.plantedPlots.find((p) => p.id === plotId);
  if (!target) return state;
  const next = {
    ...state,
    plantedPlots: state.plantedPlots.filter((p) => p.id !== plotId),
    lastEvent: target.kind === 'invasive' ? 'Invasive removed!' : 'Native plant removed (-Bio)',
  };
  return recomputeIndicators(next);
}

export function buildHabitatShelter(state) {
  if (state.habitatSheltersBuilt >= state.habitatSheltersTotal) return state;
  if ((state.inventory.compost || 0) < 1) {
    return { ...state, lastEvent: 'Need 1 Compost' };
  }
  const next = {
    ...state,
    habitatSheltersBuilt: state.habitatSheltersBuilt + 1,
    inventory: {
      ...state.inventory,
      compost: state.inventory.compost - 1,
    },
    lastEvent: 'Wildlife den restored!',
  };
  return recomputeIndicators(next);
}

export function observeSpecies(state, speciesId) {
  if (state.speciesObserved.includes(speciesId)) return state;
  const sp = SPECIES_CATALOG.find((s) => s.id === speciesId);
  const next = {
    ...state,
    speciesObserved: [...state.speciesObserved, speciesId],
    lastEvent: sp ? `Observed ${sp.name}!` : 'Observed!',
  };
  return next;
}

export function isSpeciesActive(state, species) {
  const r = species.requirements;
  if (r.minWater && state.waterQuality < r.minWater) return false;
  if (r.minVeg && state.vegetationCover < r.minVeg) return false;
  if (r.minSoil && state.soilHealth < r.minSoil) return false;
  if (r.minHabitat && state.habitatQuality < r.minHabitat) return false;
  if (r.minBio && state.biodiversity < r.minBio) return false;
  return state.invasiveLoad <= 18;
}

export function getMissionStatus(state) {
  const nativeCount = state.plantedPlots.filter((p) => p.kind !== 'invasive').length;
  const hasInvasivePlant = state.plantedPlots.some((p) => p.kind === 'invasive');

  const waterDone =
    state.waterDebrisCleared >= state.waterDebrisTotal && state.waterFiltered && state.waterQuality >= 75;
  const vegDone = nativeCount >= 4 && !hasInvasivePlant && state.vegetationCover >= 65;
  const habitatDone =
    state.habitatSheltersBuilt >= state.habitatSheltersTotal &&
    state.invasivesCleared >= 3 &&
    state.habitatQuality >= 68;

  const missions = [
    {
      id: 'water',
      title: 'Clean Creek',
      detail: `Debris ${state.waterDebrisCleared}/${state.waterDebrisTotal} · Filter ${state.waterFiltered ? 1 : 0}/1`,
      progress: Math.min(1, (state.waterDebrisCleared + (state.waterFiltered ? 1 : 0)) / (state.waterDebrisTotal + 1)),
      done: waterDone,
    },
    {
      id: 'vegetation',
      title: 'Plant Flora',
      detail: `${Math.min(4, nativeCount)}/4 Native${hasInvasivePlant ? ' · Clear weed!' : ''}`,
      progress: Math.min(1, nativeCount / 4),
      done: vegDone,
    },
    {
      id: 'habitat',
      title: 'Rebuild Dens',
      detail: `Dens ${state.habitatSheltersBuilt}/${state.habitatSheltersTotal} · Weeds ${Math.min(3, state.invasivesCleared)}/3`,
      progress: Math.min(1, (state.habitatSheltersBuilt + Math.min(3, state.invasivesCleared)) / 5),
      done: habitatDone,
    },
  ];

  const allComplete = missions.every((m) => m.done);
  return { missions, allComplete, nativeCount };
}
