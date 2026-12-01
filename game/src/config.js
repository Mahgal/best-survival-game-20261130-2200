// Ashen Vale: Last Hearth — tuning constants, items, recipes and creatures.
// One place for every number the rest of the game reads, so balance changes
// never hide inside drawing or input code.

export const VIEW = { width: 1280, height: 720 };

export const WORLD = { width: 2600, height: 1800, campX: 1300, campY: 900 };

export const DAY = {
  cycleSeconds: 220,
  duskStart: 0.44,
  nightStart: 0.54,
  dawnStart: 0.9,
  nightsToWin: 3,
};

export const PLAYER = {
  radius: 15,
  walkSpeed: 178,
  sprintSpeed: 268,
  swingSeconds: 0.34,
  gatherRange: 62,
  attackRange: 74,
  handDamage: 9,
  spearDamage: 24,
  torchLight: 118,
  fireLight: 176,
  wardLight: 150,
};

export const ITEM_ORDER = ['wood', 'stone', 'berry', 'fiber', 'ember', 'meal', 'bandage'];

export const ITEMS = {
  wood: { label: 'Wood', color: '#b07a3f' },
  stone: { label: 'Stone', color: '#9aa3ad' },
  berry: { label: 'Berries', color: '#c94f6d' },
  fiber: { label: 'Fiber', color: '#8fbf6a' },
  ember: { label: 'Ember', color: '#ff9a3c' },
  meal: { label: 'Meal', color: '#e0b45c' },
  bandage: { label: 'Bandage', color: '#e8e2d4' },
};

export const RECIPES = [
  {
    id: 'campfire',
    label: 'Campfire',
    kind: 'build',
    cost: { wood: 3, stone: 2 },
    blurb: 'Warmth, light and cooking. Wolves fear its glow.',
  },
  {
    id: 'wall',
    label: 'Log Wall',
    kind: 'build',
    cost: { wood: 2 },
    blurb: 'Blocks wolves. They will chew through given time.',
  },
  {
    id: 'shelter',
    label: 'Lean-to',
    kind: 'build',
    cost: { wood: 4, fiber: 2 },
    blurb: 'A roofed rest spot that restores health and warmth.',
  },
  {
    id: 'ward',
    label: 'Ember Ward',
    kind: 'build',
    cost: { stone: 2, ember: 1, fiber: 1 },
    blurb: 'A standing ember stone. Gloom wraiths will not cross it.',
  },
  {
    id: 'spear',
    label: 'Spear',
    kind: 'tool',
    cost: { wood: 2, stone: 1, fiber: 1 },
    blurb: 'Long reach, heavy hits. The answer to teeth.',
  },
  {
    id: 'torch',
    label: 'Torch',
    kind: 'tool',
    cost: { wood: 1, fiber: 1 },
    blurb: 'Carried light for night gathering. Press T.',
  },
  {
    id: 'meal',
    label: 'Berry Meal',
    kind: 'food',
    cost: { berry: 3 },
    needsFire: true,
    blurb: 'Cooked at a campfire. Restores much hunger.',
  },
  {
    id: 'bandage',
    label: 'Bandage',
    kind: 'food',
    cost: { fiber: 2 },
    blurb: 'Woven fiber dressing. Press F to heal.',
  },
];

export const CREATURES = {
  wolf: {
    label: 'Thornwolf',
    radius: 16,
    health: 34,
    speed: 128,
    damage: 9,
    score: 30,
    fearsFire: true,
  },
  wraith: {
    label: 'Gloom Wraith',
    radius: 18,
    health: 52,
    speed: 82,
    damage: 14,
    score: 60,
    fearsFire: true,
    fearsWard: true,
  },
  boar: {
    label: 'Bramble Boar',
    radius: 17,
    health: 44,
    speed: 104,
    damage: 7,
    score: 25,
    fearsFire: false,
  },
};

export const RESOURCE_KINDS = {
  tree: { label: 'Pine', hits: 3, item: 'wood', amount: 3, respawn: 95 },
  rock: { label: 'Boulder', hits: 3, item: 'stone', amount: 2, respawn: 110 },
  bush: { label: 'Berry Bush', hits: 1, item: 'berry', amount: 2, respawn: 70 },
  grass: { label: 'Fiber Grass', hits: 1, item: 'fiber', amount: 2, respawn: 55 },
  crystal: { label: 'Ember Crystal', hits: 2, item: 'ember', amount: 1, respawn: 160 },
};

export const WEATHERS = ['Clear', 'Breeze', 'Rain', 'Storm'];

export const OBJECTIVES = [
  { id: 'gather', label: 'Gather wood + stone' },
  { id: 'fire', label: 'Build a campfire' },
  { id: 'spear', label: 'Craft a spear' },
  { id: 'night1', label: 'Survive Night 1' },
  { id: 'ward', label: 'Raise an Ember Ward' },
  { id: 'win', label: 'Reach Day 4 dawn' },
];
