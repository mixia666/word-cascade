// A tiny seeded RNG (mulberry32) so a screenshot seed always deals the
// same grid and the same rain of letters, and a real game can pick a
// fresh seed from the clock.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one element of `items` with the rng. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/** An integer in [0, n). */
export function intBelow(rng, n) {
  return Math.floor(rng() * n);
}
