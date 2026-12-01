// The vale itself: resource placement, ground decoration and respawn.
// Everything is placed from the seeded generator, away from the camp
// clearing where the survivor starts.

import { RESOURCE_KINDS, WORLD } from './config.js';
import { createRandom, range } from './random.js';

function scatter(random, count, kind, minCampDistance) {
  const placed = [];
  let guard = 0;
  while (placed.length < count && guard < count * 40) {
    guard += 1;
    const x = range(random, 90, WORLD.width - 90);
    const y = range(random, 90, WORLD.height - 90);
    if (Math.hypot(x - WORLD.campX, y - WORLD.campY) < minCampDistance) continue;
    if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < 54)) continue;
    const spec = RESOURCE_KINDS[kind];
    placed.push({
      kind,
      x,
      y,
      hitsLeft: spec.hits,
      respawnAt: 0,
      wobble: random() * Math.PI * 2,
      scale: range(random, 0.85, 1.2),
    });
  }
  return placed;
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const resources = [
    ...scatter(random, 46, 'tree', 150),
    ...scatter(random, 26, 'rock', 170),
    ...scatter(random, 22, 'bush', 130),
    ...scatter(random, 30, 'grass', 120),
    ...scatter(random, 7, 'crystal', 420),
  ];
  const tufts = [];
  for (let i = 0; i < 260; i += 1) {
    tufts.push({
      x: range(random, 30, WORLD.width - 30),
      y: range(random, 30, WORLD.height - 30),
      lean: range(random, -0.4, 0.4),
      tone: random(),
    });
  }
  const stones = [];
  for (let i = 0; i < 70; i += 1) {
    stones.push({
      x: range(random, 40, WORLD.width - 40),
      y: range(random, 40, WORLD.height - 40),
      r: range(random, 3, 9),
    });
  }
  const ruins = [];
  for (let i = 0; i < 9; i += 1) {
    ruins.push({
      x: WORLD.campX + range(random, -560, 560),
      y: WORLD.campY + range(random, -420, 420),
      w: range(random, 26, 70),
      h: range(random, 14, 30),
      tilt: range(random, -0.2, 0.2),
    });
  }
  return { resources, tufts, stones, ruins };
}

export function updateWorld(world, now) {
  for (const resource of world.resources) {
    if (resource.hitsLeft <= 0 && now >= resource.respawnAt) {
      resource.hitsLeft = RESOURCE_KINDS[resource.kind].hits;
    }
  }
}

export function nearestResource(world, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const resource of world.resources) {
    if (resource.hitsLeft <= 0) continue;
    const d = Math.hypot(resource.x - x, resource.y - y);
    if (d < bestDistance) {
      best = resource;
      bestDistance = d;
    }
  }
  return best;
}
