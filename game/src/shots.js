// Screenshot scenes behind ?shot=title|play|wave|over. Each one plays the
// real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot, so the frame is what a real game looks
// like and the same seed always gives the same frame. The play pilot
// chases the lowest matching mote and sidesteps wrong-coloured ones; the
// over pilot chases wrong-coloured motes on purpose, so it loses its
// lanterns the way a careless player would.

import { FIELD, KEEPER, STEP } from './config.js';
import { EVENT_OVER, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const TITLE_SECONDS = 6;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 40;
const OVER_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** The lowest mote the keeper could catch, preferring `wanted` colours. */
function lowestMote(state, wanted) {
  let best = null;
  for (const mote of state.motes) {
    if (!mote.active) continue;
    if (wanted(mote) && (best === null || mote.y > best.y)) best = mote;
  }
  return best;
}

/** Steer toward `targetX`, unless a wrong-coloured mote is about to land on us. */
function steer(state, targetX) {
  const me = state.keeperX;
  for (const mote of state.motes) {
    if (!mote.active || mote.comet || mote.colour === state.skyIndex) continue;
    if (mote.y > FIELD.catchTop - 130 && Math.abs(mote.x - me) < KEEPER.width / 2 + mote.r + 14) {
      return mote.x > me ? -1 : 1;
    }
  }
  const diff = targetX - me;
  if (Math.abs(diff) < 10) return 0;
  return diff > 0 ? 1 : -1;
}

function playPilot(state) {
  const match = lowestMote(state, (m) => m.comet || m.colour === state.skyIndex);
  if (match === null) return steer(state, FIELD.width / 2);
  return steer(state, match.x);
}

function overPilot(state) {
  const wrong = lowestMote(state, (m) => !m.comet && m.colour !== state.skyIndex);
  if (wrong === null) return 0;
  const diff = wrong.x - state.keeperX;
  if (Math.abs(diff) < 10) return 0;
  return diff > 0 ? 1 : -1;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * `title` shows the title screen over a world that has already been
 * playing for a few seconds; `wave` is a busy mid-game frame in a later
 * wave; `over` plays until the keeper runs out of lanterns. The play and
 * wave scenes retry once from a fresh world if the pilot happens to lose
 * all three lanterns mid-staging, so they never come out as a game-over
 * frame by accident.
 */
export function stageShot(name, world) {
  const state = world.state;
  // Play a scene forward for `seconds` with `pilot`; true when the
  // keeper ran out of lanterns before the time was up.
  function simulate(seconds, pilot) {
    for (let i = 0; i < seconds / STEP; i += 1) {
      if (world.step(STEP, pilot(state)) & EVENT_OVER) return true;
    }
    return false;
  }
  if (name !== 'play' && name !== 'wave' && name !== 'over') {
    world.start();
    simulate(TITLE_SECONDS, playPilot);
    state.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }
  world.start();
  if (name === 'wave') {
    // Stop mid-wave-2, once the field is full: a wave that just cleared
    // leaves an empty sky, which is a dull frame.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      for (let i = 0; i < WAVE_SECONDS / STEP; i += 1) {
        if (world.step(STEP, playPilot(state)) & EVENT_OVER) break;
        if (state.wave === 2 && state.spawned >= 12 && state.motes.length >= 6) break;
      }
      if (!state.over) break;
      world.reset();
      world.start();
    }
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  const limit = name === 'over' ? OVER_LIMIT_SECONDS : PLAY_SECONDS;
  const pilot = name === 'over' ? overPilot : playPilot;
  for (let attempt = 0; attempt < 2 && name === 'play'; attempt += 1) {
    if (simulate(limit, pilot)) {
      world.reset();
      world.start();
      continue;
    }
    break;
  }
  if (name === 'over') simulate(limit, pilot);
  return { screen: state.lives === 0 ? SCREEN_OVER : SCREEN_PLAY };
}
