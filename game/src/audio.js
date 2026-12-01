// Small WebAudio blips: a catch chime that climbs with the streak, a low
// buzz for a wrong catch, a little arpeggio when a wave clears, and a
// falling line for game over. No audio files, no network; everything is
// synthesized. Audio only starts after the first key or click, and M
// mutes it.

export function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx === null) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, when, length, kind, loudness) {
    const ac = ensure();
    if (ac === null || muted) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = kind;
    osc.frequency.value = freq;
    const start = ac.currentTime + when;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(loudness, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + length + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    catchNote(streak) {
      const step = Math.min(streak, 12);
      tone(520 * Math.pow(1.059, step), 0, 0.14, 'sine', 0.16);
      tone(780 * Math.pow(1.059, step), 0.05, 0.12, 'sine', 0.1);
    },
    wrongNote() {
      tone(140, 0, 0.25, 'sawtooth', 0.14);
      tone(98, 0.08, 0.3, 'sawtooth', 0.12);
    },
    waveClear() {
      tone(523, 0, 0.12, 'triangle', 0.14);
      tone(659, 0.09, 0.12, 'triangle', 0.14);
      tone(784, 0.18, 0.2, 'triangle', 0.14);
    },
    gameOver() {
      tone(392, 0, 0.22, 'triangle', 0.15);
      tone(311, 0.2, 0.22, 'triangle', 0.15);
      tone(233, 0.4, 0.4, 'triangle', 0.15);
    },
    skyShift() {
      tone(880, 0, 0.1, 'sine', 0.08);
      tone(1174, 0.07, 0.14, 'sine', 0.08);
    },
  };
}
