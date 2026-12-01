// Keyboard and mouse state. Arrow keys or A/D steer the keeper; the
// mouse steers too when it moves over the canvas. R restarts instantly,
// P pauses, M mutes, Enter starts. The game loop reads `axis` each step
// (-1, 0, 1) and polls the edge-triggered keys through `pressed()`.

export function makeInput(canvas) {
  const keys = new Set();
  const tapped = new Set();
  let mouseX = null;

  function codeOf(e) {
    return e.code;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) tapped.add(codeOf(e));
    keys.add(codeOf(e));
  });
  window.addEventListener('keyup', (e) => keys.delete(codeOf(e)));
  window.addEventListener('blur', () => {
    keys.clear();
    mouseX = null;
  });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - rect.left) / rect.width) * 960;
  });
  canvas.addEventListener('mouseleave', () => {
    mouseX = null;
  });

  return {
    // -1 for left, +1 for right, 0 for still; mouse wins when present.
    axis(keeperX) {
      if (mouseX !== null) {
        const diff = mouseX - keeperX;
        if (Math.abs(diff) < 6) return 0;
        return diff > 0 ? 1 : -1;
      }
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    pressed(code) {
      return tapped.has(code);
    },
    endStep() {
      tapped.clear();
    },
  };
}
