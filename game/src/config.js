// Aurora Harvest — tuning constants. One place for every number the
// game balances on, so a wave or a speed can be changed without hunting
// through the world or the renderer.

export const FIELD = {
  width: 960,
  height: 540,
  groundY: 500,
  catchTop: 442,
  catchBottom: 492,
  lastSecondY: 468,
};

export const KEEPER = {
  width: 46,
  height: 58,
  y: 452,
  speed: 360,
  minX: 36,
  maxX: 924,
};

// The four sky colours. Each mote is one of these; the sky itself is
// always one of them, and only motes of that colour are safe to catch.
export const SKY_COLOURS = [
  { name: 'TEAL', main: '#2dd4bf', glow: 'rgba(45, 212, 191, 0.55)' },
  { name: 'MAGENTA', main: '#f472b6', glow: 'rgba(244, 114, 182, 0.55)' },
  { name: 'GOLD', main: '#fbbf24', glow: 'rgba(251, 191, 36, 0.55)' },
  { name: 'VIOLET', main: '#a78bfa', glow: 'rgba(167, 139, 250, 0.55)' },
];

export const COMET = { main: '#fff7d6', glow: 'rgba(255, 214, 90, 0.8)' };

export const SCORING = {
  match: 10,
  lastSecond: 25,
  comet: 50,
  waveClear: 50,
  streakForDouble: 5,
};

export const RULES = {
  lives: 3,
  motesPerWave: 18,
  cometChance: 0.06,
  matchBias: 0.45,
  baseFallSpeed: 95,
  fallPerWave: 12,
  maxFallSpeed: 250,
  baseSpawnGap: 0.8,
  minSpawnGap: 0.4,
  spawnGapPerWave: 0.06,
  baseSkyShift: 9,
  minSkyShift: 4.5,
  skyShiftPerWave: 0.7,
  skyShiftFlash: 1.1,
};

export const STEP = 1 / 60;
