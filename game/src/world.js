// Aurora Harvest — the world: spawning, falling, catching, waves, lives.
// A world is plain data plus one `step` function; the renderer draws
// whatever the world holds, and the screenshot stager drives `step` with
// an autopilot instead of a human. Nothing here touches the DOM.

import { FIELD, KEEPER, SKY_COLOURS, COMET, SCORING, RULES, STEP } from './config.js';
import { makeRandom, weightedIndex } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

// The scoring hook, in one place: the game pays for nerve, not for
// patience. A mote caught high is worth 10; the same mote caught in the
// last-second band, just before it hits the ridge, is worth 25, because
// waiting that long means a wrong-coloured mote can slip in and cost a
// lantern instead. Comets ignore the sky colour and pay 50, so they are
// worth chasing even when the sky is against you. A streak of five
// matching catches doubles everything after it, and ten triples it, so
// the best runs are the ones that never flinch at a wrong colour.
export const EVENT_NONE = 0;
export const EVENT_CAUGHT = 1;
export const EVENT_WRONG = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE_CLEAR = 8;

export function makeWorld(seed) {
  const rand = makeRandom(seed);
  const state = freshState();
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({ x: rand() * FIELD.width, y: rand() * 300, r: 0.6 + rand() * 1.5, tw: rand() * Math.PI * 2 });
  }

  function freshState() {
    return {
      screen: SCREEN_TITLE,
      score: 0,
      best: 0,
      lives: RULES.lives,
      wave: 1,
      streak: 0,
      multiplier: 1,
      keeperX: FIELD.width / 2,
      skyIndex: 0,
      skyTimer: RULES.baseSkyShift,
      skyFlash: 0,
      spawnTimer: 0.8,
      spawned: 0,
      motes: [],
      particles: [],
      shake: 0,
      flashRed: 0,
      banner: '',
      bannerTimer: 0,
      time: 0,
      over: false,
      paused: false,
      lastCatchLabel: '',
      lastCatchTimer: 0,
    };
  }

  function skyShiftGap() {
    return Math.max(RULES.minSkyShift, RULES.baseSkyShift - (state.wave - 1) * RULES.skyShiftPerWave);
  }

  function fallSpeed() {
    return Math.min(RULES.maxFallSpeed, RULES.baseFallSpeed + (state.wave - 1) * RULES.fallPerWave);
  }

  function spawnGap() {
    return Math.max(RULES.minSpawnGap, RULES.baseSpawnGap - (state.wave - 1) * RULES.spawnGapPerWave);
  }

  function spawnMote() {
    const isComet = rand() < RULES.cometChance;
    const weights = SKY_COLOURS.map((_, i) => (i === state.skyIndex ? RULES.matchBias : (1 - RULES.matchBias) / (SKY_COLOURS.length - 1)));
    const colour = isComet ? -1 : weightedIndex(rand, weights);
    const speed = fallSpeed() * (0.85 + rand() * 0.4) * (isComet ? 1.7 : 1);
    state.motes.push({
      x: 30 + rand() * (FIELD.width - 60),
      y: -18,
      r: isComet ? 13 : 9 + rand() * 4,
      speed,
      sway: 14 + rand() * 22,
      phase: rand() * Math.PI * 2,
      colour,
      comet: isComet,
      active: true,
    });
    state.spawned += 1;
  }

  function burst(x, y, colour, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = rand() * Math.PI * 2;
      const speed = 40 + rand() * 130;
      state.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40, life: 0.5 + rand() * 0.3, max: 0.8, colour });
    }
  }

  function catchMote(mote) {
    const sky = SKY_COLOURS[state.skyIndex];
    const lastSecond = mote.y >= FIELD.lastSecondY;
    let points;
    let label;
    if (mote.comet) {
      points = SCORING.comet;
      label = `COMET +${points}`;
    } else if (mote.colour === state.skyIndex) {
      points = lastSecond ? SCORING.lastSecond : SCORING.match;
      label = lastSecond ? `LAST SECOND +${points}` : `+${points}`;
    } else {
      state.lives -= 1;
      state.streak = 0;
      state.multiplier = 1;
      state.shake = 0.35;
      state.flashRed = 0.5;
      burst(mote.x, mote.y, '#ff5d5d', 14);
      state.lastCatchLabel = 'WRONG COLOUR';
      state.lastCatchTimer = 1.2;
      return EVENT_WRONG | (state.lives <= 0 ? EVENT_OVER : EVENT_NONE);
    }
    points *= state.multiplier;
    state.score += points;
    state.streak += 1;
    if (state.streak >= SCORING.streakForDouble) state.multiplier = 2;
    if (state.streak >= SCORING.streakForDouble * 2) state.multiplier = 3;
    state.lastCatchLabel = state.multiplier > 1 ? `${label}  x${state.multiplier}` : label;
    state.lastCatchTimer = 1.0;
    burst(mote.x, mote.y, mote.comet ? COMET.main : sky.main, mote.comet ? 22 : 12);
    return EVENT_CAUGHT;
  }

  function step(dt, axis) {
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flashRed > 0) state.flashRed = Math.max(0, state.flashRed - dt);
    if (state.skyFlash > 0) state.skyFlash = Math.max(0, state.skyFlash - dt);
    if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    if (state.lastCatchTimer > 0) state.lastCatchTimer = Math.max(0, state.lastCatchTimer - dt);
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    if (state.screen !== SCREEN_PLAY) return EVENT_NONE;

    // The keeper steers.
    state.keeperX += axis * KEEPER.speed * dt;
    state.keeperX = Math.min(KEEPER.maxX, Math.max(KEEPER.minX, state.keeperX));

    // The sky shifts colour on its own clock.
    state.skyTimer -= dt;
    if (state.skyTimer <= 0) {
      let next = state.skyIndex;
      while (next === state.skyIndex) next = Math.floor(rand() * SKY_COLOURS.length);
      state.skyIndex = next;
      state.skyTimer = skyShiftGap();
      state.skyFlash = RULES.skyShiftFlash;
      state.banner = `SKY TURNS ${SKY_COLOURS[next].name}`;
      state.bannerTimer = RULES.skyShiftFlash;
    }

    // Spawn the wave's motes, then wait for the field to clear.
    if (state.spawned < RULES.motesPerWave) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnMote();
        state.spawnTimer = spawnGap();
      }
    }

    let events = EVENT_NONE;
    for (const mote of state.motes) {
      if (!mote.active) continue;
      mote.y += mote.speed * dt;
      mote.x += Math.sin(state.time * 1.6 + mote.phase) * mote.sway * dt;
      const inLane = Math.abs(mote.x - state.keeperX) < KEEPER.width / 2 + mote.r;
      if (inLane && mote.y > FIELD.catchTop && mote.y < FIELD.catchBottom) {
        mote.active = false;
        events |= catchMote(mote);
      } else if (mote.y > FIELD.groundY + 6) {
        mote.active = false;
      }
    }
    state.motes = state.motes.filter((m) => m.active);

    if (events & EVENT_OVER) {
      state.screen = SCREEN_OVER;
      state.over = true;
      if (state.score > state.best) state.best = state.score;
      return events;
    }
    if (state.spawned >= RULES.motesPerWave && state.motes.length === 0) {
      state.score += SCORING.waveClear;
      state.wave += 1;
      state.spawned = 0;
      state.spawnTimer = 1.2;
      state.skyTimer = skyShiftGap();
      state.banner = `WAVE ${state.wave}`;
      state.bannerTimer = 1.6;
      events |= EVENT_WAVE_CLEAR;
    }
    return events;
  }

  return {
    state,
    stars,
    step,
    reset() {
      const keepBest = state.best;
      Object.assign(state, freshState());
      state.best = keepBest;
    },
    start() {
      state.screen = SCREEN_PLAY;
      state.banner = 'CATCH THE SKY COLOUR';
      state.bannerTimer = 1.8;
    },
    setBest(best) {
      state.best = best;
    },
  };
}
