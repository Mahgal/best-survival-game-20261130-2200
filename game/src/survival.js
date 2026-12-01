// The survivor: vitals, inventory, crafting and placed structures.
// Gathering feeds crafting, crafting answers the night, and the vitals
// make every trip away from the fire a trade.

import { ITEM_ORDER, PLAYER, RECIPES } from './config.js';
import { clamp, distance } from './random.js';

export function createSurvivor(x, y) {
  const inventory = {};
  for (const item of ITEM_ORDER) inventory[item] = 0;
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    facing: 1,
    aimAngle: 0,
    health: 100,
    hunger: 86,
    stamina: 100,
    warmth: 100,
    inventory,
    hasSpear: false,
    hasTorch: false,
    torchOn: false,
    swingAt: -10,
    hurtAt: -10,
    walkCycle: 0,
    gathered: 0,
    crafted: 0,
    kills: 0,
  };
}

export function addItem(survivor, item, amount) {
  survivor.inventory[item] += amount;
  survivor.gathered += amount;
}

export function canAfford(survivor, cost) {
  return Object.entries(cost).every(([item, n]) => survivor.inventory[item] >= n);
}

export function spendCost(survivor, cost) {
  for (const [item, n] of Object.entries(cost)) survivor.inventory[item] -= n;
}

export function costText(cost) {
  return Object.entries(cost)
    .map(([item, n]) => `${n} ${item}`)
    .join(' + ');
}

export function nearestFireDistance(state) {
  let best = Infinity;
  for (const structure of state.structures) {
    if (structure.kind !== 'campfire') continue;
    best = Math.min(best, distance(state.player.x, state.player.y, structure.x, structure.y));
  }
  return best;
}

export function lightRadiusAt(state, x, y) {
  let glow = 0;
  for (const structure of state.structures) {
    const reach =
      structure.kind === 'campfire' ? PLAYER.fireLight : structure.kind === 'ward' ? PLAYER.wardLight : 0;
    if (reach > 0 && distance(x, y, structure.x, structure.y) < reach) glow = Math.max(glow, reach);
  }
  if (state.player.torchOn && distance(x, y, state.player.x, state.player.y) < PLAYER.torchLight) {
    glow = Math.max(glow, PLAYER.torchLight);
  }
  return glow;
}

export function craftRecipe(state, recipe) {
  const survivor = state.player;
  if (!canAfford(survivor, recipe.cost)) return 'Not enough materials';
  if (recipe.needsFire && nearestFireDistance(state) > 130) return 'Stand by a campfire to cook';
  if (recipe.id === 'spear' && survivor.hasSpear) return 'Spear already crafted';
  if (recipe.id === 'torch' && survivor.hasTorch) return 'Torch already crafted';
  spendCost(survivor, recipe.cost);
  survivor.crafted += 1;
  if (recipe.kind === 'build') {
    state.placing = recipe.id;
    return `Place the ${recipe.label} — click to set it down`;
  }
  if (recipe.id === 'spear') survivor.hasSpear = true;
  if (recipe.id === 'torch') {
    survivor.hasTorch = true;
    survivor.torchOn = true;
  }
  if (recipe.id === 'meal') survivor.inventory.meal += 1;
  if (recipe.id === 'bandage') survivor.inventory.bandage += 1;
  return `${recipe.label} ready`;
}

export function placeStructure(state, kind, x, y) {
  const health = kind === 'wall' ? 120 : kind === 'shelter' ? 160 : 200;
  state.structures.push({ kind, x, y, health, maxHealth: health, bornAt: state.time });
  state.placing = null;
}

export function eatFood(state) {
  const survivor = state.player;
  if (survivor.inventory.meal > 0) {
    survivor.inventory.meal -= 1;
    survivor.hunger = clamp(survivor.hunger + 46, 0, 100);
    survivor.health = clamp(survivor.health + 8, 0, 100);
    return 'Ate a berry meal (+46 hunger)';
  }
  if (survivor.inventory.berry > 0) {
    survivor.inventory.berry -= 1;
    survivor.hunger = clamp(survivor.hunger + 13, 0, 100);
    return 'Ate raw berries (+13 hunger)';
  }
  return 'No food — gather berries';
}

export function useBandage(state) {
  const survivor = state.player;
  if (survivor.inventory.bandage <= 0) return 'No bandage — craft one from fiber';
  survivor.inventory.bandage -= 1;
  survivor.health = clamp(survivor.health + 28, 0, 100);
  return 'Bandage applied (+28 health)';
}

export function updateVitals(state, dt, sprinting) {
  const survivor = state.player;
  const night = state.phase === 'night';
  const nearFire = nearestFireDistance(state) < PLAYER.fireLight;
  const nearShelter = state.structures.some(
    (s) => s.kind === 'shelter' && distance(survivor.x, survivor.y, s.x, s.y) < 110,
  );

  survivor.hunger = clamp(survivor.hunger - dt * (sprinting ? 0.62 : 0.34), 0, 100);
  if (sprinting && survivor.stamina > 0) survivor.stamina = clamp(survivor.stamina - dt * 16, 0, 100);
  else survivor.stamina = clamp(survivor.stamina + dt * 11, 0, 100);

  if (nearFire || nearShelter) survivor.warmth = clamp(survivor.warmth + dt * 4.2, 0, 100);
  else if (night) survivor.warmth = clamp(survivor.warmth - dt * (state.weather === 'Storm' ? 1.7 : 1.15), 0, 100);
  else survivor.warmth = clamp(survivor.warmth + dt * 1.2, 0, 100);

  if (survivor.hunger <= 0) survivor.health -= dt * 0.85;
  if (survivor.warmth <= 0) survivor.health -= dt * 1.05;
  if (survivor.hunger > 55 && survivor.warmth > 45) survivor.health += dt * 0.55;
  if (nearShelter) survivor.health += dt * 0.8;
  survivor.health = clamp(survivor.health, 0, 100);
}

export function recipeById(id) {
  return RECIPES.find((recipe) => recipe.id === id);
}
