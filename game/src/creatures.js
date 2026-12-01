// Threats of the vale. Thornwolves hunt in packs at night, gloom wraiths
// drift in with storms, and bramble boars guard the berry ground by day.
// Firelight and ember wards shape where each of them dares to walk.

import { CREATURES, PLAYER, WORLD } from './config.js';
import { clamp, distance, range } from './random.js';
import { lightRadiusAt } from './survival.js';

export function createCreature(kind, x, y, random) {
  const spec = CREATURES[kind];
  return {
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    health: spec.health,
    maxHealth: spec.health,
    angle: range(random, 0, Math.PI * 2),
    biteAt: 0,
    hurtAt: -10,
    seed: random() * 100,
  };
}

export function spawnNightPack(state) {
  const night = state.nightCount;
  const wolves = 2 + night;
  for (let i = 0; i < wolves; i += 1) {
    const angle = range(state.random, 0, Math.PI * 2);
    const dist = range(state.random, 520, 720);
    state.creatures.push(
      createCreature(
        'wolf',
        clamp(state.player.x + Math.cos(angle) * dist, 60, WORLD.width - 60),
        clamp(state.player.y + Math.sin(angle) * dist, 60, WORLD.height - 60),
        state.random,
      ),
    );
  }
  if (night >= 2 || state.weather === 'Storm') {
    state.creatures.push(
      createCreature(
        'wraith',
        clamp(state.player.x + range(state.random, -600, 600), 60, WORLD.width - 60),
        clamp(state.player.y - 520, 60, WORLD.height - 60),
        state.random,
      ),
    );
  }
}

export function spawnDayBoars(state) {
  for (let i = 0; i < 3; i += 1) {
    state.creatures.push(
      createCreature(
        'boar',
        clamp(state.player.x + range(state.random, -700, 700), 80, WORLD.width - 80),
        clamp(state.player.y + range(state.random, -500, 500), 80, WORLD.height - 80),
        state.random,
      ),
    );
  }
}

function blockedByStructure(state, creature, nextX, nextY) {
  for (const structure of state.structures) {
    if (structure.kind !== 'wall' && structure.kind !== 'shelter') continue;
    const reach = structure.kind === 'wall' ? 26 : 40;
    if (distance(nextX, nextY, structure.x, structure.y) < reach + CREATURES[creature.kind].radius) {
      return structure;
    }
  }
  return null;
}

export function updateCreatures(state, dt) {
  const player = state.player;
  const survivors = [];
  for (const creature of state.creatures) {
    const spec = CREATURES[creature.kind];
    const toPlayer = distance(creature.x, creature.y, player.x, player.y);
    const lit = lightRadiusAt(state, creature.x, creature.y) > 0;
    const wardNear = state.structures.some(
      (s) => s.kind === 'ward' && distance(creature.x, creature.y, s.x, s.y) < PLAYER.wardLight,
    );

    let wantX = player.x;
    let wantY = player.y;
    if (creature.kind === 'boar' && toPlayer > 210) {
      wantX = creature.x + Math.cos(creature.seed + state.time * 0.3) * 40;
      wantY = creature.y + Math.sin(creature.seed + state.time * 0.3) * 40;
    }
    if (spec.fearsFire && lit && toPlayer > 46) {
      const away = Math.atan2(creature.y - player.y, creature.x - player.x);
      wantX = creature.x + Math.cos(away) * 120;
      wantY = creature.y + Math.sin(away) * 120;
    }
    if (spec.fearsWard && wardNear) {
      const away = Math.atan2(creature.y - player.y, creature.x - player.x);
      wantX = creature.x + Math.cos(away) * 200;
      wantY = creature.y + Math.sin(away) * 200;
    }

    const angle = Math.atan2(wantY - creature.y, wantX - creature.x);
    creature.angle = angle;
    const speed = spec.speed * (creature.kind === 'wolf' && state.phase === 'night' ? 1.12 : 1);
    const nextX = creature.x + Math.cos(angle) * speed * dt;
    const nextY = creature.y + Math.sin(angle) * speed * dt;

    const blocker = blockedByStructure(state, creature, nextX, nextY);
    if (blocker && toPlayer < 240) {
      if (state.time - creature.biteAt > 0.9) {
        creature.biteAt = state.time;
        blocker.health -= spec.damage;
        state.fx.push({ kind: 'text', x: blocker.x, y: blocker.y - 34, text: 'Wall gnawed', life: 1.1, color: '#ffd28a' });
      }
    } else {
      creature.x = clamp(nextX, 30, WORLD.width - 30);
      creature.y = clamp(nextY, 30, WORLD.height - 30);
    }

    if (toPlayer < spec.radius + PLAYER.radius + 4 && state.time - creature.biteAt > 0.85) {
      creature.biteAt = state.time;
      player.health = clamp(player.health - spec.damage, 0, 100);
      player.hurtAt = state.time;
      const push = Math.atan2(player.y - creature.y, player.x - creature.x);
      player.x = clamp(player.x + Math.cos(push) * 18, 30, WORLD.width - 30);
      player.y = clamp(player.y + Math.sin(push) * 18, 30, WORLD.height - 30);
      state.fx.push({
        kind: 'text',
        x: player.x,
        y: player.y - 36,
        text: `-${spec.damage} ${spec.label}`,
        life: 1.2,
        color: '#ff8f7a',
      });
      state.events.push('hurt');
    }

    if (creature.health > 0) survivors.push(creature);
    else {
      player.kills += 1;
      state.score += spec.score;
      state.fx.push({
        kind: 'text',
        x: creature.x,
        y: creature.y - 30,
        text: `${spec.label} driven off`,
        life: 1.4,
        color: '#bfe8a8',
      });
      state.events.push('kill');
    }
  }
  state.creatures = survivors;
  state.structures = state.structures.filter((s) => s.health > 0);
}

export function strikeCreatures(state, angle) {
  const player = state.player;
  const reach = player.hasSpear ? PLAYER.attackRange + 18 : PLAYER.attackRange;
  const damage = player.hasSpear ? PLAYER.spearDamage : PLAYER.handDamage;
  let hit = false;
  for (const creature of state.creatures) {
    const d = distance(player.x, player.y, creature.x, creature.y);
    const facing = Math.abs(normalizeAngle(Math.atan2(creature.y - player.y, creature.x - player.x) - angle));
    if (d < reach + CREATURES[creature.kind].radius && facing < 1.15) {
      creature.health -= damage;
      creature.hurtAt = state.time;
      const push = Math.atan2(creature.y - player.y, creature.x - player.x);
      creature.x = clamp(creature.x + Math.cos(push) * 22, 30, WORLD.width - 30);
      creature.y = clamp(creature.y + Math.sin(push) * 22, 30, WORLD.height - 30);
      state.fx.push({
        kind: 'text',
        x: creature.x,
        y: creature.y - 28,
        text: `-${damage}`,
        life: 0.9,
        color: '#ffe9a8',
      });
      hit = true;
    }
  }
  return hit;
}

function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
