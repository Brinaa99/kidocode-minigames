/**
 * Pure JavaScript game state, scoring, combo, health, and suit definitions
 * for Skyhop Heroes (Shadow Blade 2D). Zero Phaser imports for Node testing.
 */

export const HERO_SUITS = [
  { id: 'green', name: 'Emerald Suit', frameStart: 0, accent: '#4ade80' },
  { id: 'blue', name: 'Cobalt Suit', frameStart: 2, accent: '#38bdf8' },
  { id: 'pink', name: 'Coral Suit', frameStart: 4, accent: '#f472b6' },
  { id: 'gold', name: 'Solar Suit', frameStart: 6, accent: '#facc15' },
];

export function createRunState(level) {
  return {
    levelId: level.id,
    hearts: 3,
    maxHearts: 3,
    score: 0,
    coins: 0,
    gems: 0,
    hasKey: false,
    combo: 1,
    comboTimer: 0,
    elapsed: 0,
    status: 'PLAYING', // PLAYING | VICTORY | GAME_OVER
  };
}

export function collectCoin(state) {
  if (!state || state.status !== 'PLAYING') return state;
  const gained = 50 * state.combo;
  return {
    ...state,
    coins: state.coins + 1,
    score: state.score + gained,
    combo: Math.min(4, state.combo + 1),
    comboTimer: 3.5,
  };
}

export function collectGem(state) {
  if (!state || state.status !== 'PLAYING') return state;
  const gained = 200 * state.combo;
  return {
    ...state,
    gems: state.gems + 1,
    score: state.score + gained,
    combo: Math.min(4, state.combo + 1),
    comboTimer: 4.0,
  };
}

export function collectHeart(state) {
  if (!state || state.status !== 'PLAYING') return state;
  if (state.hearts >= state.maxHearts) {
    return { ...state, score: state.score + 100 };
  }
  return { ...state, hearts: state.hearts + 1 };
}

export function collectKey(state) {
  if (!state || state.status !== 'PLAYING') return state;
  return { ...state, hasKey: true, score: state.score + 150 };
}

export function stompEnemy(state) {
  if (!state || state.status !== 'PLAYING') return state;
  const gained = 150 * state.combo;
  return {
    ...state,
    score: state.score + gained,
    combo: Math.min(5, state.combo + 1),
    comboTimer: 4.0,
  };
}

export function takeDamage(state, amount = 1) {
  if (!state || state.status !== 'PLAYING') return state;
  const hearts = Math.max(0, state.hearts - amount);
  return {
    ...state,
    hearts,
    combo: 1,
    comboTimer: 0,
    status: hearts <= 0 ? 'GAME_OVER' : state.status,
  };
}

export function tickRunState(state, dtSeconds) {
  if (!state || state.status !== 'PLAYING') return state;
  const comboTimer = Math.max(0, state.comboTimer - dtSeconds);
  return {
    ...state,
    elapsed: state.elapsed + dtSeconds,
    comboTimer,
    combo: comboTimer <= 0 ? 1 : state.combo,
  };
}

export function completeStage(state) {
  if (!state || state.status !== 'PLAYING') return null;
  const heartBonus = state.hearts * 250;
  const speedBonus = Math.max(0, Math.round((90 - state.elapsed) * 10));
  const totalScore = state.score + 500 + heartBonus + speedBonus;
  let stars = 1;
  if (state.hearts >= 3 && totalScore >= 1600) stars = 3;
  else if (state.hearts >= 2 || totalScore >= 1200) stars = 2;

  return {
    state: { ...state, score: totalScore, status: 'VICTORY' },
    summary: {
      totalScore,
      heartBonus,
      speedBonus,
      stars,
      coins: state.coins,
      gems: state.gems,
      elapsed: Math.round(state.elapsed),
    },
  };
}
