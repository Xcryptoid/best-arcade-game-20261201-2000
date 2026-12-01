// Aurora Harvest — the loop. Wires input, world, renderer and sound
// together, steps the world on a fixed 1/60 clock, and, when the page
// was opened with ?shot=, stages one screenshot scene and raises
// window.__shotReady once its frame is drawn.

import { STEP } from './config.js';
import { makeWorld, EVENT_CAUGHT, EVENT_WRONG, EVENT_OVER, EVENT_WAVE_CLEAR } from './world.js';
import { makeRenderer } from './render.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1);
const shotName = params.get('shot');
const world = makeWorld(seed);
const renderer = makeRenderer(canvas, world.stars);
const input = makeInput(canvas);
const audio = makeAudio();

function sizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
sizeCanvas();
window.addEventListener('resize', sizeCanvas);

try {
  const saved = Number(window.localStorage.getItem('aurora-harvest-best') || 0);
  if (saved > 0) world.setBest(saved);
} catch {
  // Storage may be unavailable (file://, private mode); best is just 0.
}

function saveBest() {
  try {
    window.localStorage.setItem('aurora-harvest-best', String(world.state.best));
  } catch {
    // Best score is a nicety; losing it changes nothing.
  }
}

function handleEvents(events) {
  if (events & EVENT_CAUGHT) audio.catchNote(world.state.streak);
  if (events & EVENT_WRONG) audio.wrongNote();
  if (events & EVENT_WAVE_CLEAR) audio.waveClear();
  if (events & EVENT_OVER) {
    audio.gameOver();
    saveBest();
  }
}

if (shotName) {
  // Screenshot mode: stage the scene, draw one frame, signal readiness.
  const staged = stageShot(shotName, world);
  world.state.screen = staged.screen;
  renderer.draw(world.state);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const state = world.state;
    if (input.pressed('Enter') && state.screen === 'title') {
      audio.unlock();
      world.start();
    }
    if (input.pressed('KeyR') && (state.screen === 'over' || state.screen === 'play')) {
      world.reset();
      world.start();
    }
    if (input.pressed('KeyP') && state.screen === 'play') state.paused = !state.paused;
    if (input.pressed('KeyM')) audio.toggleMute();
    if (input.pressed('Space') || input.pressed('ArrowLeft') || input.pressed('ArrowRight')) audio.unlock();
    if (!state.paused) {
      acc += dt;
      while (acc >= STEP) {
        const events = world.step(STEP, input.axis(state.keeperX));
        handleEvents(events);
        acc -= STEP;
      }
    }
    renderer.draw(state);
    input.endStep();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
