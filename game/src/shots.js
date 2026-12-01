// Staged screenshot states. Each scene arranges the real simulation —
// real structures, creatures, inventory and vitals — then lets it run a
// few fixed steps so flames, weather and text settle naturally.

import { WORLD } from './config.js';
import { createCreature } from './creatures.js';
import { placeStructure } from './survival.js';

function stockCamp(state) {
  const p = state.player;
  p.inventory.wood = 7;
  p.inventory.stone = 4;
  p.inventory.berry = 5;
  p.inventory.fiber = 3;
  p.inventory.ember = 1;
  p.inventory.meal = 1;
  p.inventory.bandage = 1;
  p.hasSpear = true;
  p.hasTorch = true;
  p.torchOn = true;
}

function buildCamp(state) {
  placeStructure(state, 'campfire', WORLD.campX, WORLD.campY + 30);
  placeStructure(state, 'shelter', WORLD.campX - 170, WORLD.campY - 60);
  placeStructure(state, 'wall', WORLD.campX + 190, WORLD.campY + 10);
  placeStructure(state, 'wall', WORLD.campX + 190, WORLD.campY + 90);
  placeStructure(state, 'ward', WORLD.campX + 90, WORLD.campY - 120);
  state.objectivesDone.add('gather');
  state.objectivesDone.add('fire');
  state.objectivesDone.add('spear');
  state.objectivesDone.add('ward');
}

export function applyShot(state, name) {
  state.screen = 'play';
  if (name === 'cover') {
    stockCamp(state);
    buildCamp(state);
    state.phase = 'night';
    state.cycleT = 0.68;
    state.nightCount = 1;
    state.dayCount = 1;
    state.weather = 'Clear';
    state.player.x = WORLD.campX - 40;
    state.player.y = WORLD.campY + 6;
    state.player.health = 82;
    state.player.hunger = 64;
    state.player.warmth = 88;
    state.player.aimAngle = -0.4;
    state.player.facing = 1;
    state.creatures.push(createCreature('wolf', WORLD.campX + 300, WORLD.campY - 40, state.random));
    state.creatures.push(createCreature('wolf', WORLD.campX + 330, WORLD.campY + 110, state.random));
    state.toasts.push({ text: 'Gathered +3 Wood · Campfire built', life: 2.4 });
    state.fx.push({ kind: 'text', x: WORLD.campX - 60, y: WORLD.campY - 60, text: '+3 Wood', life: 2.2, color: '#ffe9a8' });
    state.score = 145;
  } else if (name === 'gather') {
    state.phase = 'day';
    state.cycleT = 0.22;
    state.dayCount = 1;
    state.weather = 'Breeze';
    state.player.x = WORLD.campX - 520;
    state.player.y = WORLD.campY - 260;
    state.player.inventory.wood = 2;
    state.player.inventory.berry = 3;
    state.player.inventory.fiber = 2;
    state.player.health = 96;
    state.player.hunger = 78;
    state.player.aimAngle = -0.8;
    state.player.swingAt = 0.55;
    const tree = state.world.resources.find((r) => r.kind === 'tree');
    if (tree) {
      tree.x = state.player.x + 74;
      tree.y = state.player.y - 30;
      tree.hitsLeft = 2;
    }
    const bush = state.world.resources.find((r) => r.kind === 'bush');
    if (bush) {
      bush.x = state.player.x - 90;
      bush.y = state.player.y + 70;
    }
    state.creatures.push(createCreature('boar', state.player.x + 260, state.player.y + 90, state.random));
    state.objectivesDone.add('gather');
    state.toasts.push({ text: 'Gathered +3 Wood from Pine', life: 2.4 });
    state.fx.push({ kind: 'text', x: state.player.x + 40, y: state.player.y - 60, text: '+3 Wood', life: 2.2, color: '#ffe9a8' });
    state.score = 40;
  } else if (name === 'craft') {
    stockCamp(state);
    buildCamp(state);
    state.phase = 'dusk';
    state.cycleT = 0.49;
    state.dayCount = 1;
    state.weather = 'Clear';
    state.player.x = WORLD.campX - 30;
    state.player.y = WORLD.campY + 40;
    state.player.health = 90;
    state.player.hunger = 71;
    state.craftOpen = true;
    state.toasts.push({ text: 'Dusk falls — craft before the wolves come', life: 2.4 });
    state.score = 120;
  } else if (name === 'storm') {
    stockCamp(state);
    buildCamp(state);
    state.phase = 'night';
    state.cycleT = 0.8;
    state.nightCount = 2;
    state.dayCount = 2;
    state.weather = 'Storm';
    state.player.x = WORLD.campX + 30;
    state.player.y = WORLD.campY + 10;
    state.player.health = 57;
    state.player.hunger = 38;
    state.player.warmth = 61;
    state.player.aimAngle = 0.3;
    state.player.swingAt = 0.55;
    state.creatures.push(createCreature('wolf', WORLD.campX + 280, WORLD.campY + 40, state.random));
    state.creatures.push(createCreature('wraith', WORLD.campX - 260, WORLD.campY - 90, state.random));
    state.objectivesDone.add('night1');
    state.toasts.push({ text: 'Storm night — the ward holds the gloom back', life: 2.4 });
    state.fx.push({ kind: 'text', x: WORLD.campX + 250, y: WORLD.campY - 20, text: '-24', life: 2.2, color: '#ffe9a8' });
    state.score = 310;
  }
  // The staged phase is the settled one: no transition spawns or toasts.
  state.lastPhase = state.phase;
}
