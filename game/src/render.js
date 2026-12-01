// World rendering: ground, resources, structures, creatures, the survivor,
// weather and the day-night light. All art is drawn in code — no images.

import { CREATURES, PLAYER, VIEW, WORLD } from './config.js';
import { clamp } from './random.js';

const lightCanvas = document.createElement('canvas');
lightCanvas.width = VIEW.width;
lightCanvas.height = VIEW.height;
const lightCtx = lightCanvas.getContext('2d');

export function cameraFor(state) {
  return {
    x: clamp(state.player.x - VIEW.width / 2, 0, WORLD.width - VIEW.width),
    y: clamp(state.player.y - VIEW.height / 2, 0, WORLD.height - VIEW.height),
  };
}

function groundTone(state) {
  if (state.phase === 'night') return ['#24382c', '#1c2e24'];
  if (state.phase === 'dusk') return ['#4d5a33', '#3e4c2c'];
  if (state.phase === 'dawn') return ['#5d6b3a', '#4c5a31'];
  return ['#66803f', '#56703a'];
}

export function drawWorld(ctx, state, camera) {
  const [top, bottom] = groundTone(state);
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  // Worn camp clearing.
  ctx.fillStyle = 'rgba(146,116,72,0.3)';
  ctx.beginPath();
  ctx.ellipse(WORLD.campX, WORLD.campY, 215, 150, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const ruin of state.world.ruins) {
    ctx.save();
    ctx.translate(ruin.x, ruin.y);
    ctx.rotate(ruin.tilt);
    ctx.fillStyle = 'rgba(120,124,128,0.55)';
    ctx.fillRect(-ruin.w / 2, -ruin.h / 2, ruin.w, ruin.h);
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(70,92,52,0.8)';
  for (const tuft of state.world.tufts) {
    if (!onScreen(tuft.x, tuft.y, camera, 30)) continue;
    ctx.strokeStyle = tuft.tone > 0.5 ? 'rgba(122,156,84,0.9)' : 'rgba(88,120,64,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tuft.x, tuft.y);
    ctx.lineTo(tuft.x + tuft.lean * 10, tuft.y - 9);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(140,146,150,0.7)';
  for (const stone of state.world.stones) {
    if (!onScreen(stone.x, stone.y, camera, 20)) continue;
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, stone.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const sorted = [...state.world.resources].sort((a, b) => a.y - b.y);
  for (const resource of sorted) {
    if (!onScreen(resource.x, resource.y, camera, 90)) continue;
    drawResource(ctx, state, resource);
  }

  for (const structure of state.structures) drawStructure(ctx, state, structure);
  if (state.placing) drawPlacementGhost(ctx, state, camera);

  for (const creature of state.creatures) {
    if (onScreen(creature.x, creature.y, camera, 80)) drawCreature(ctx, state, creature);
  }

  drawSurvivor(ctx, state);
  drawFx(ctx, state);
  ctx.restore();

  drawLighting(ctx, state, camera);
  drawWeather(ctx, state);
  drawDangerArrows(ctx, state, camera);
}

function onScreen(x, y, camera, pad) {
  return x > camera.x - pad && x < camera.x + VIEW.width + pad && y > camera.y - pad && y < camera.y + VIEW.height + pad;
}

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawResource(ctx, state, resource) {
  const depleted = resource.hitsLeft <= 0;
  const sway = Math.sin(state.time * 1.4 + resource.wobble) * 1.5;
  ctx.save();
  ctx.translate(resource.x, resource.y);
  ctx.scale(resource.scale, resource.scale);
  shadow(ctx, 0, 10, 26, 8);

  if (resource.kind === 'tree') {
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(-4, -8, 8, 20);
    if (depleted) {
      ctx.fillStyle = '#8a6a45';
      ctx.fillRect(-7, -2, 14, 6);
    } else {
      ctx.fillStyle = '#2e5d33';
      ctx.beginPath();
      ctx.arc(sway, -30, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a7040';
      ctx.beginPath();
      ctx.arc(sway - 12, -20, 18, 0, Math.PI * 2);
      ctx.arc(sway + 13, -22, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4c8a52';
      ctx.beginPath();
      ctx.arc(sway - 5, -38, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (resource.kind === 'rock') {
    ctx.fillStyle = depleted ? '#7d858d' : '#99a2ab';
    ctx.beginPath();
    ctx.moveTo(-20, 10);
    ctx.lineTo(-12, -12);
    ctx.lineTo(4, -20);
    ctx.lineTo(20, -6);
    ctx.lineTo(16, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(-12, -12);
    ctx.lineTo(4, -20);
    ctx.lineTo(8, -8);
    ctx.lineTo(-4, -4);
    ctx.closePath();
    ctx.fill();
  } else if (resource.kind === 'bush') {
    ctx.fillStyle = '#38603a';
    ctx.beginPath();
    ctx.arc(0, -6, 20, 0, Math.PI * 2);
    ctx.arc(-13, 2, 13, 0, Math.PI * 2);
    ctx.arc(13, 2, 13, 0, Math.PI * 2);
    ctx.fill();
    if (!depleted) {
      ctx.fillStyle = '#d45a76';
      for (const [bx, by] of [[-10, -10], [4, -16], [11, -4], [-3, -2], [7, 4]]) {
        ctx.beginPath();
        ctx.arc(bx, by, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (resource.kind === 'grass') {
    ctx.strokeStyle = depleted ? '#7a8a5a' : '#a9c46a';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 6, 8);
      ctx.quadraticCurveTo(i * 6 + sway, -8, i * 8 + sway * 1.6, -20 - Math.abs(i) * -2);
      ctx.stroke();
    }
  } else if (resource.kind === 'crystal') {
    if (!depleted) {
      const pulse = 0.75 + Math.sin(state.time * 2.4 + resource.wobble) * 0.25;
      ctx.fillStyle = `rgba(255,154,60,${0.35 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, -12, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(9, -8);
      ctx.lineTo(2, 6);
      ctx.lineTo(-7, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd28a';
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(4, -12);
      ctx.lineTo(-2, -10);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#8a6a4a';
      ctx.fillRect(-6, -2, 12, 8);
    }
  }
  ctx.restore();
}

function drawStructure(ctx, state, structure) {
  ctx.save();
  ctx.translate(structure.x, structure.y);
  shadow(ctx, 0, 12, 30, 9);
  if (structure.kind === 'campfire') {
    ctx.fillStyle = '#6f777f';
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 17, Math.sin(a) * 10 + 4, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#5a3a1e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-13, 6);
    ctx.lineTo(12, -2);
    ctx.moveTo(-11, -2);
    ctx.lineTo(13, 6);
    ctx.stroke();
    const flicker = 1 + Math.sin(state.time * 9 + structure.x) * 0.12;
    ctx.fillStyle = 'rgba(255,140,40,0.9)';
    ctx.beginPath();
    ctx.ellipse(0, -8, 10 * flicker, 17 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,214,120,0.95)';
    ctx.beginPath();
    ctx.ellipse(0, -6, 5.5, 10 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (structure.kind === 'wall') {
    ctx.fillStyle = '#7a5230';
    for (let i = -2; i <= 2; i += 1) {
      ctx.fillRect(i * 11 - 5, -22, 10, 34);
      ctx.beginPath();
      ctx.moveTo(i * 11 - 5, -22);
      ctx.lineTo(i * 11, -32);
      ctx.lineTo(i * 11 + 5, -22);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#96683c';
    ctx.fillRect(-28, -10, 56, 5);
    drawHealthPip(ctx, structure, -28, -40, 56);
  } else if (structure.kind === 'shelter') {
    ctx.fillStyle = '#8a5f36';
    ctx.beginPath();
    ctx.moveTo(-38, 14);
    ctx.lineTo(0, -34);
    ctx.lineTo(38, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6d4827';
    ctx.beginPath();
    ctx.moveTo(-14, 14);
    ctx.lineTo(0, -12);
    ctx.lineTo(14, 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a87c48';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-38, 14);
    ctx.lineTo(0, -34);
    ctx.lineTo(38, 14);
    ctx.stroke();
    drawHealthPip(ctx, structure, -34, -44, 68);
  } else if (structure.kind === 'ward') {
    ctx.fillStyle = '#7d858d';
    ctx.fillRect(-7, -34, 14, 44);
    const pulse = 0.7 + Math.sin(state.time * 3 + structure.y) * 0.3;
    ctx.fillStyle = `rgba(255,154,60,${pulse})`;
    ctx.beginPath();
    ctx.arc(0, -42, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe2a8';
    ctx.beginPath();
    ctx.arc(0, -42, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHealthPip(ctx, structure, x, y, width) {
  if (structure.health >= structure.maxHealth) return;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x, y, width, 5);
  ctx.fillStyle = '#9fd67a';
  ctx.fillRect(x, y, width * clamp(structure.health / structure.maxHealth, 0, 1), 5);
}

function drawPlacementGhost(ctx, state, camera) {
  const x = state.mouseWorld.x;
  const y = state.mouseWorld.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.65;
  ctx.fillStyle = '#ffd28a';
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.placing, 0, 4);
  ctx.restore();
  void camera;
}

function drawCreature(ctx, state, creature) {
  const spec = CREATURES[creature.kind];
  const hurt = state.time - creature.hurtAt < 0.18;
  ctx.save();
  ctx.translate(creature.x, creature.y);
  shadow(ctx, 0, 12, spec.radius + 6, 8);
  ctx.rotate(creature.angle);

  if (creature.kind === 'wolf') {
    ctx.fillStyle = hurt ? '#e8e8e8' : '#55636f';
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(22, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b333e';
    ctx.beginPath();
    ctx.moveTo(16, -8);
    ctx.lineTo(20, -18);
    ctx.lineTo(24, -8);
    ctx.moveTo(16, 8);
    ctx.lineTo(20, 18);
    ctx.lineTo(24, 8);
    ctx.fill();
    ctx.strokeStyle = '#39424e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.quadraticCurveTo(-34, -6, -38, -14);
    ctx.stroke();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(25, -4, 2.2, 0, Math.PI * 2);
    ctx.arc(25, 4, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#59636e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -9);
    ctx.lineTo(-2, -16);
    ctx.moveTo(2, -10);
    ctx.lineTo(8, -17);
    ctx.stroke();
  } else if (creature.kind === 'wraith') {
    const sway = Math.sin(state.time * 2.2 + creature.seed) * 3;
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = hurt ? '#ffffff' : '#5a4a86';
    ctx.beginPath();
    ctx.moveTo(-6, -26 + sway);
    ctx.quadraticCurveTo(18, -20 + sway, 16, 4);
    ctx.quadraticCurveTo(10, 22, 2, 14);
    ctx.quadraticCurveTo(-6, 24, -10, 12);
    ctx.quadraticCurveTo(-18, 20, -16, 0);
    ctx.quadraticCurveTo(-16, -18 + sway, -6, -26 + sway);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#cfc4ff';
    ctx.beginPath();
    ctx.arc(4, -10 + sway, 2.6, 0, Math.PI * 2);
    ctx.arc(12, -8 + sway, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = hurt ? '#f2e2cc' : '#7a5a3a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 25, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(22, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d4228';
    ctx.beginPath();
    ctx.arc(30, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8dcc8';
    ctx.beginPath();
    ctx.moveTo(26, -8);
    ctx.lineTo(34, -13);
    ctx.lineTo(28, -4);
    ctx.moveTo(26, 8);
    ctx.lineTo(34, 13);
    ctx.lineTo(28, 4);
    ctx.fill();
    ctx.fillStyle = '#2b2118';
    ctx.beginPath();
    ctx.arc(23, -5, 2, 0, Math.PI * 2);
    ctx.arc(23, 5, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (creature.health < creature.maxHealth) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(creature.x - 22, creature.y - 34, 44, 5);
    ctx.fillStyle = '#ff9a7a';
    ctx.fillRect(creature.x - 22, creature.y - 34, 44 * clamp(creature.health / creature.maxHealth, 0, 1), 5);
  }
}

function drawSurvivor(ctx, state) {
  const player = state.player;
  const hurt = state.time - player.hurtAt < 0.2;
  const bob = Math.sin(player.walkCycle * 10) * 1.6;
  ctx.save();
  ctx.translate(player.x, player.y);
  shadow(ctx, 0, 14, 20, 7);

  const swinging = state.time - player.swingAt < 0.34;
  const swingT = swinging ? (state.time - player.swingAt) / 0.34 : 0;

  ctx.rotate(player.aimAngle);
  ctx.strokeStyle = '#8a5f36';
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (player.hasSpear) {
    const reach = swinging ? 20 + Math.sin(swingT * Math.PI) * 30 : 26;
    ctx.moveTo(8, 6);
    ctx.lineTo(reach, 10);
    ctx.stroke();
    ctx.fillStyle = '#c8d2da';
    ctx.beginPath();
    ctx.moveTo(reach, 10);
    ctx.lineTo(reach + 10, 7);
    ctx.lineTo(reach + 2, 14);
    ctx.closePath();
    ctx.fill();
  } else {
    const reach = swinging ? 14 + Math.sin(swingT * Math.PI) * 16 : 18;
    ctx.moveTo(8, 6);
    ctx.lineTo(reach, 10);
    ctx.stroke();
  }
  ctx.rotate(-player.aimAngle);

  ctx.fillStyle = hurt ? '#ffffff' : '#31556e';
  ctx.beginPath();
  ctx.ellipse(0, 2 + bob * 0.3, 13, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a066';
  ctx.beginPath();
  ctx.arc(0, -13 + bob * 0.3, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a3b2e';
  ctx.beginPath();
  ctx.arc(0, -16 + bob * 0.3, 9.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c94f3d';
  ctx.fillRect(-9, -7 + bob * 0.3, 18, 4);
  ctx.fillStyle = '#22303c';
  ctx.beginPath();
  ctx.arc(player.facing * 3, -12 + bob * 0.3, 1.6, 0, Math.PI * 2);
  ctx.fill();

  if (player.torchOn) {
    const flicker = 1 + Math.sin(state.time * 11) * 0.15;
    ctx.fillStyle = 'rgba(255,170,60,0.95)';
    ctx.beginPath();
    ctx.ellipse(-player.facing * 14, -8, 5 * flicker, 9 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFx(ctx, state) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px Arial, sans-serif';
  for (const fx of state.fx) {
    ctx.globalAlpha = clamp(fx.life, 0, 1);
    ctx.fillStyle = fx.color;
    ctx.fillText(fx.text, fx.x, fx.y - (1.2 - fx.life) * 18);
  }
  ctx.globalAlpha = 1;
}

function darknessAlpha(state) {
  if (state.phase === 'night') return 0.62;
  if (state.phase === 'dusk') return 0.34;
  if (state.phase === 'dawn') return 0.22;
  return 0;
}

function drawLighting(ctx, state, camera) {
  const alpha = darknessAlpha(state);
  if (alpha <= 0) return;
  lightCtx.clearRect(0, 0, VIEW.width, VIEW.height);
  lightCtx.globalCompositeOperation = 'source-over';
  lightCtx.fillStyle = `rgba(7,10,28,${alpha})`;
  lightCtx.fillRect(0, 0, VIEW.width, VIEW.height);
  lightCtx.globalCompositeOperation = 'destination-out';

  const punch = (x, y, radius, strength) => {
    const gradient = lightCtx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(0,0,0,${strength})`);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    lightCtx.fillStyle = gradient;
    lightCtx.beginPath();
    lightCtx.arc(x, y, radius, 0, Math.PI * 2);
    lightCtx.fill();
  };

  for (const structure of state.structures) {
    const radius =
      structure.kind === 'campfire' ? PLAYER.fireLight : structure.kind === 'ward' ? PLAYER.wardLight : 0;
    if (radius > 0) punch(structure.x - camera.x, structure.y - camera.y, radius, 0.95);
  }
  if (state.player.torchOn) {
    punch(state.player.x - camera.x, state.player.y - camera.y, PLAYER.torchLight, 0.9);
  }
  punch(state.player.x - camera.x, state.player.y - camera.y, 86, 0.45);
  ctx.drawImage(lightCanvas, 0, 0);
}

function drawWeather(ctx, state) {
  if (state.weather !== 'Rain' && state.weather !== 'Storm') return;
  ctx.strokeStyle = state.weather === 'Storm' ? 'rgba(190,205,230,0.5)' : 'rgba(170,195,225,0.38)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 70; i += 1) {
    const x = ((i * 173 + state.time * 420) % (VIEW.width + 80)) - 40;
    const y = (i * 97 + state.time * 640) % VIEW.height;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 15);
  }
  ctx.stroke();
}

function drawDangerArrows(ctx, state, camera) {
  for (const creature of state.creatures) {
    const sx = creature.x - camera.x;
    const sy = creature.y - camera.y;
    if (sx > 0 && sx < VIEW.width && sy > 0 && sy < VIEW.height) continue;
    const cx = clamp(sx, 36, VIEW.width - 36);
    const cy = clamp(sy, 90, VIEW.height - 90);
    const angle = Math.atan2(sy - cy, sx - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(255,110,90,0.92)';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
