// Ashen Vale: Last Hearth — game flow and the fixed-step loop.
// Day gathers, dusk warns, night tests what the day built.

import { DAY, PLAYER, RESOURCE_KINDS, VIEW, WEATHERS, WORLD } from './config.js';
import { armAudio, playSfx } from './audio.js';
import { spawnDayBoars, spawnNightPack, strikeCreatures, updateCreatures } from './creatures.js';
import { craftRecipeAt, drawEnd, drawHud, drawPause, drawTitle } from './hud.js';
import { createInput } from './input.js';
import { clamp, createRandom, distance } from './random.js';
import { cameraFor, drawWorld } from './render.js';
import { applyShot } from './shots.js';
import {
  addItem,
  craftRecipe,
  createSurvivor,
  eatFood,
  placeStructure,
  updateVitals,
  useBandage,
} from './survival.js';
import { createWorld, nearestResource, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');

function freshState() {
  return {
    screen: 'title',
    time: 0,
    cycleT: 0.08,
    phase: 'day',
    dayCount: 1,
    nightCount: 0,
    nightsSurvived: 0,
    weather: 'Clear',
    weatherAt: 0,
    score: 0,
    won: false,
    paused: false,
    craftOpen: false,
    placing: null,
    random: createRandom(seed),
    world: createWorld(seed),
    player: createSurvivor(WORLD.campX, WORLD.campY),
    structures: [],
    creatures: [],
    fx: [],
    toasts: [],
    events: [],
    objectivesDone: new Set(),
    mouseWorld: { x: WORLD.campX, y: WORLD.campY },
    lastPhase: 'day',
  };
}

let state = freshState();
if (shotName) {
  applyShot(state, shotName);
  for (let i = 0; i < 40; i += 1) step(1 / 60, { pressed: new Set(), clicked: false }, true);
  render();
  window.__shotReady = true;
}

function toast(text) {
  state.toasts.push({ text, life: 2.6 });
  if (state.toasts.length > 3) state.toasts.shift();
}

function phaseFor(cycleT) {
  if (cycleT >= DAY.nightStart && cycleT < DAY.dawnStart) return 'night';
  if (cycleT >= DAY.duskStart && cycleT < DAY.nightStart) return 'dusk';
  if (cycleT >= DAY.dawnStart) return 'dawn';
  return 'day';
}

function advanceClock(dt) {
  state.cycleT += dt / DAY.cycleSeconds;
  if (state.cycleT >= 1) {
    state.cycleT -= 1;
    state.dayCount += 1;
    if (state.dayCount > DAY.nightsToWin) {
      state.won = true;
      state.screen = 'end';
      state.score += 500;
    }
  }
  state.phase = phaseFor(state.cycleT);
  if (state.phase !== state.lastPhase) {
    if (state.phase === 'night') {
      state.nightCount += 1;
      spawnNightPack(state);
      toast(`Night ${state.nightCount} — thornwolves are hunting`);
      playSfx('night');
    }
    if (state.phase === 'dusk') toast('Dusk — get to a fire and finish building');
    if (state.phase === 'dawn' && state.lastPhase === 'night') {
      state.nightsSurvived += 1;
      state.score += 120;
      state.creatures = state.creatures.filter((c) => c.kind === 'boar');
      toast(`Dawn — Night ${state.nightsSurvived} survived`);
      playSfx('dawn');
      if (state.nightsSurvived >= 1) state.objectivesDone.add('night1');
    }
    if (state.phase === 'day' && state.lastPhase === 'dawn') spawnDayBoars(state);
    state.lastPhase = state.phase;
  }
  if (state.time - state.weatherAt > 55) {
    state.weatherAt = state.time;
    state.weather = WEATHERS[Math.floor(state.random() * WEATHERS.length) % WEATHERS.length];
    if (state.weather === 'Storm') toast('A storm rolls over the vale');
  }
}

function checkObjectives() {
  const p = state.player;
  if (p.inventory.wood + p.inventory.stone >= 3 || p.gathered >= 5) state.objectivesDone.add('gather');
  if (state.structures.some((s) => s.kind === 'campfire')) state.objectivesDone.add('fire');
  if (p.hasSpear) state.objectivesDone.add('spear');
  if (state.structures.some((s) => s.kind === 'ward')) state.objectivesDone.add('ward');
  if (state.won) state.objectivesDone.add('win');
}

function gatherNearest() {
  const player = state.player;
  const resource = nearestResource(state.world, player.x, player.y, PLAYER.gatherRange + 26);
  if (!resource) {
    toast('Nothing to gather here — stand by a tree, rock or bush');
    return;
  }
  player.swingAt = state.time;
  player.aimAngle = Math.atan2(resource.y - player.y, resource.x - player.x);
  resource.hitsLeft -= 1;
  playSfx('gather');
  if (resource.hitsLeft <= 0) {
    const spec = RESOURCE_KINDS[resource.kind];
    resource.respawnAt = state.time + spec.respawn;
    addItem(player, spec.item, spec.amount);
    state.score += 5;
    state.fx.push({
      kind: 'text',
      x: resource.x,
      y: resource.y - 44,
      text: `+${spec.amount} ${spec.item}`,
      life: 1.2,
      color: '#ffe9a8',
    });
    toast(`Gathered +${spec.amount} ${spec.item} from ${spec.label}`);
  } else {
    state.fx.push({
      kind: 'text',
      x: resource.x,
      y: resource.y - 44,
      text: 'Chop…',
      life: 0.7,
      color: '#e6d7b8',
    });
  }
}

function swing() {
  const player = state.player;
  if (state.time - player.swingAt < PLAYER.swingSeconds) return;
  player.swingAt = state.time;
  const camera = cameraFor(state);
  const worldX = camera.x + input.mouseX;
  const worldY = camera.y + input.mouseY;
  player.aimAngle = Math.atan2(worldY - player.y, worldX - player.x);
  const hitCreature = strikeCreatures(state, player.aimAngle);
  if (hitCreature) {
    playSfx('hit');
    return;
  }
  const resource = nearestResource(state.world, player.x, player.y, PLAYER.gatherRange + 20);
  if (resource) gatherNearest();
}

function handleInput(frame) {
  const { pressed, clicked } = frame;
  if (pressed.size > 0 || clicked) armAudio();

  if (state.screen === 'title') {
    if (pressed.has('enter') || clicked) {
      state.screen = 'play';
      toast('Day 1 — gather wood and stone before dusk');
    }
    return;
  }
  if (state.screen === 'end') {
    if (pressed.has('r')) state = freshState();
    return;
  }

  if (pressed.has('p')) state.paused = !state.paused;
  if (state.paused) return;

  if (pressed.has('c')) state.craftOpen = !state.craftOpen;
  if (pressed.has('escape')) {
    state.craftOpen = false;
    state.placing = null;
  }
  if (pressed.has('e')) gatherNearest();
  if (pressed.has('q')) {
    toast(eatFood(state));
    playSfx('eat');
  }
  if (pressed.has('f')) toast(useBandage(state));
  if (pressed.has('t')) {
    if (state.player.hasTorch) state.player.torchOn = !state.player.torchOn;
    else toast('Craft a torch first (C)');
  }
  if (pressed.has(' ')) swing();

  const camera = cameraFor(state);
  state.mouseWorld = { x: camera.x + input.mouseX, y: camera.y + input.mouseY };
  state.player.aimAngle = Math.atan2(state.mouseWorld.y - state.player.y, state.mouseWorld.x - state.player.x);
  state.player.facing = state.mouseWorld.x >= state.player.x ? 1 : -1;

  if (clicked) {
    if (state.craftOpen) {
      const recipe = craftRecipeAt(state, input.clickX, input.clickY);
      if (recipe) {
        const result = craftRecipe(state, recipe);
        toast(result);
        playSfx('craft');
        if (recipe.kind !== 'build') state.craftOpen = false;
        else state.craftOpen = false;
      }
    } else if (state.placing) {
      const x = clamp(state.mouseWorld.x, 50, WORLD.width - 50);
      const y = clamp(state.mouseWorld.y, 50, WORLD.height - 50);
      if (distance(x, y, state.player.x, state.player.y) < 240) {
        placeStructure(state, state.placing, x, y);
        toast('Built — the vale feels a little safer');
        playSfx('build');
        state.score += 15;
      } else {
        toast('Too far to build — step closer');
      }
    } else {
      swing();
    }
  }
}

function movePlayer(dt) {
  const axis = input.axis();
  const sprinting = input.keys.has('shift') && state.player.stamina > 2;
  const speed = sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  const player = state.player;
  player.x = clamp(player.x + axis.x * speed * dt, 30, WORLD.width - 30);
  player.y = clamp(player.y + axis.y * speed * dt, 30, WORLD.height - 30);
  if (axis.x !== 0 || axis.y !== 0) player.walkCycle += dt * (sprinting ? 1.6 : 1);
  for (const structure of state.structures) {
    if (structure.kind !== 'campfire') continue;
    const d = distance(player.x, player.y, structure.x, structure.y);
    if (d < 24 && d > 0) {
      player.x = structure.x + ((player.x - structure.x) / d) * 24;
      player.y = structure.y + ((player.y - structure.y) / d) * 24;
    }
  }
  return sprinting;
}

function step(dt, frame, staged = false) {
  state.events = [];
  if (!staged) handleInput(frame);
  if (state.screen !== 'play' || state.paused) return;
  state.time += dt;
  advanceClock(dt);
  const sprinting = staged ? false : movePlayer(dt);
  updateVitals(state, dt, sprinting);
  updateWorld(state.world, state.time);
  updateCreatures(state, dt);
  checkObjectives();
  for (const event of state.events) playSfx(event);
  state.fx = state.fx.filter((fx) => (fx.life -= dt) > 0);
  state.toasts = state.toasts.filter((t) => (t.life -= dt) > 0);
  if (state.player.health <= 0) {
    state.screen = 'end';
    state.won = false;
  }
}

function render() {
  const camera = cameraFor(state);
  drawWorld(ctx, state, camera);
  if (state.screen === 'title') drawTitle(ctx, state);
  else {
    drawHud(ctx, state);
    if (state.screen === 'end') drawEnd(ctx, state);
    if (state.paused) drawPause(ctx);
  }
}

let last = performance.now();
let accumulator = 0;
function loop(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= 1 / 60) {
    step(1 / 60, input.consume());
    accumulator -= 1 / 60;
  }
  render();
  requestAnimationFrame(loop);
}
// Staged screenshot scenes render one settled frame and hold it, so the
// capture shows exactly the arranged moment.
if (!shotName) requestAnimationFrame(loop);

void VIEW;
