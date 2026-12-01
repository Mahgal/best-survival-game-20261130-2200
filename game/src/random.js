// Seeded randomness. The whole simulation draws from one generator so a
// fixed seed always builds the same vale and staged screenshots repeat.

export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(random, low, high) {
  return low + random() * (high - low);
}

export function pick(random, list) {
  return list[Math.floor(random() * list.length) % list.length];
}

export function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}
