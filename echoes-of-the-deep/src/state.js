export function createExpedition(totalDiscoveries = 6) {
  return {
    found: [],
    pearls: [],
    totalDiscoveries,
    oxygen: 100,
    score: 0,
    combo: 1,
    comboTimer: 0,
    hitsTaken: 0,
    status: 'PLAYING', // PLAYING | VICTORY | GAME_OVER
  };
}

export function scanDiscovery(state, id) {
  if (!state || state.status !== 'PLAYING' || state.found.includes(id)) return null;
  const found = [...state.found, id];
  const oxygen = Math.min(100, state.oxygen + 25);
  const score = state.score + 500;
  const complete = found.length >= (state.totalDiscoveries || 4);
  return {
    id,
    complete,
    state: {
      ...state,
      found,
      oxygen,
      score,
      status: complete ? 'VICTORY' : 'PLAYING',
    },
  };
}

export function collectPearl(state, id) {
  if (!state || state.status !== 'PLAYING' || state.pearls.includes(id)) return null;
  const points = 100 * state.combo;
  const nextCombo = Math.min(4, state.combo + 1);
  return {
    points,
    combo: state.combo,
    state: {
      ...state,
      pearls: [...state.pearls, id],
      score: state.score + points,
      combo: nextCombo,
      comboTimer: 4.5,
      oxygen: Math.min(100, state.oxygen + 6),
    },
  };
}

export function refillOxygen(state, amount) {
  if (!state || state.status !== 'PLAYING') return state;
  return {
    ...state,
    oxygen: Math.min(100, state.oxygen + amount),
  };
}

export function applyHazardHit(state, damage = 18) {
  if (!state || state.status !== 'PLAYING') return state;
  const oxygen = Math.max(0, state.oxygen - damage);
  return {
    ...state,
    oxygen,
    combo: 1,
    comboTimer: 0,
    hitsTaken: state.hitsTaken + 1,
    status: oxygen <= 0 ? 'GAME_OVER' : state.status,
  };
}

export function stepExpeditionTimers(state, dtSeconds, o2DrainRate) {
  if (!state || state.status !== 'PLAYING') return state;
  let combo = state.combo;
  let comboTimer = Math.max(0, state.comboTimer - dtSeconds);
  if (comboTimer <= 0) combo = 1;

  const oxygen = Math.max(0, state.oxygen - o2DrainRate * dtSeconds);
  return {
    ...state,
    combo,
    comboTimer,
    oxygen,
    status: oxygen <= 0 ? 'GAME_OVER' : state.status,
  };
}

export function computeFinalSummary(state, elapsedSeconds) {
  const o2Bonus = Math.round(state.oxygen * 10);
  const speedBonus = Math.max(0, Math.round((150 - elapsedSeconds) * 8));
  const noHitBonus = state.hitsTaken === 0 ? 400 : 0;
  const totalScore = state.score + o2Bonus + speedBonus + noHitBonus;
  let rank = 'B';
  if (totalScore >= 4600) rank = 'S';
  else if (totalScore >= 3600) rank = 'A';

  return {
    totalScore,
    o2Bonus,
    speedBonus,
    noHitBonus,
    rank,
    elapsedSeconds: Math.round(elapsedSeconds),
    pearls: state.pearls.length,
    discoveries: state.found.length,
  };
}
