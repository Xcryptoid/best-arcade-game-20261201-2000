// A tiny seeded random source, so a screenshot scene staged from a seed
// always plays out the same way. mulberry32: small, fast, and good
// enough for spawn rolls and star placement.

export function makeRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick an index from `weights` (an array of numbers) using `rand`.
export function weightedIndex(rand, weights) {
  let total = 0;
  for (const w of weights) total += w;
  let roll = rand() * total;
  for (let i = 0; i < weights.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return i;
  }
  return weights.length - 1;
}
