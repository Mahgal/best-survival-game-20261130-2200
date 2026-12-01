// Heads-up display in the same wood-and-ember art as the world: vitals,
// the day clock, inventory, objectives, minimap, crafting and end screens.
// Readouts carry words as well as bars so a still frame tells the story.

import { ITEMS, ITEM_ORDER, OBJECTIVES, RECIPES, VIEW, WORLD } from './config.js';
import { clamp } from './random.js';
import { canAfford, costText } from './survival.js';

const PANEL = 'rgba(24,20,16,0.82)';
const EDGE = '#c98a3f';
const INK = '#f3e7cf';
const DIM = '#d8c49a';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, value, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, 16);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, (w - 4) * clamp(value / 100, 0, 1), 12);
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${Math.round(value)}`, x + 6, y + 12.5);
}

export function drawHud(ctx, state) {
  drawVitals(ctx, state);
  drawClock(ctx, state);
  drawMinimap(ctx, state);
  drawObjectives(ctx, state);
  drawInventory(ctx, state);
  drawControls(ctx, state);
  drawToasts(ctx, state);
  if (state.craftOpen) drawCraftMenu(ctx, state);
  if (state.placing) {
    ctx.fillStyle = INK;
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Placing: ${state.placing} — click to build, Esc to cancel`, VIEW.width / 2, VIEW.height - 96);
  }
}

function drawVitals(ctx, state) {
  panel(ctx, 16, 16, 252, 128);
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ASHEN VALE', 30, 38);
  const p = state.player;
  bar(ctx, 30, 48, 224, p.health, '#d85a4a', 'Health');
  bar(ctx, 30, 68, 224, p.hunger, '#e0a83c', 'Hunger');
  bar(ctx, 30, 88, 224, p.warmth, '#6db3d8', 'Warmth');
  bar(ctx, 30, 108, 224, p.stamina, '#8fbf6a', 'Stamina');
}

function clockText(state) {
  // The cycle starts at 06:00, so dusk lands near 18:00 and night after it.
  const minutes = Math.floor(((state.cycleT * 24 + 6) % 24) * 60);
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  const phaseName =
    state.phase === 'night' ? `Night ${state.nightCount}` : state.phase === 'dusk' ? 'Dusk' : state.phase === 'dawn' ? 'Dawn' : `Day ${state.dayCount}`;
  return `${phaseName} · ${hh}:${mm}`;
}

function drawClock(ctx, state) {
  panel(ctx, VIEW.width / 2 - 150, 16, 300, 62);
  const cx = VIEW.width / 2 - 112;
  const cy = 47;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, Math.PI * 2);
  ctx.stroke();
  const angle = state.cycleT * Math.PI * 2 - Math.PI / 2;
  const sx = cx + Math.cos(angle) * 20;
  const sy = cy + Math.sin(angle) * 20;
  if (state.phase === 'night') {
    ctx.fillStyle = '#dfe6f5';
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PANEL;
    ctx.beginPath();
    ctx.arc(sx + 3, sy - 2, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = INK;
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(clockText(state), cx + 32, 44);
  ctx.font = '13px Arial, sans-serif';
  ctx.fillStyle = '#d8c49a';
  ctx.fillText(`Weather: ${state.weather} · Score ${state.score}`, cx + 32, 64);
}

function drawMinimap(ctx, state) {
  const x = VIEW.width - 176;
  const y = 16;
  const w = 160;
  const h = 112;
  panel(ctx, x, y, w, h);
  const sx = (wx) => x + 8 + (wx / WORLD.width) * (w - 16);
  const sy = (wy) => y + 8 + (wy / WORLD.height) * (h - 16);
  ctx.fillStyle = '#3d5a34';
  ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
  for (const structure of state.structures) {
    ctx.fillStyle = structure.kind === 'campfire' ? '#ffb347' : '#e8dcc8';
    ctx.fillRect(sx(structure.x) - 2, sy(structure.y) - 2, 4, 4);
  }
  for (const creature of state.creatures) {
    ctx.fillStyle = creature.kind === 'wraith' ? '#b7a6ff' : '#ff7a5c';
    ctx.beginPath();
    ctx.arc(sx(creature.x), sy(creature.y), 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(state.player.x), sy(state.player.y), 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MAP · red = threat', x + 10, y + h - 6);
}

function drawObjectives(ctx, state) {
  const x = VIEW.width - 176;
  const y = 138;
  panel(ctx, x, y, 160, 132);
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SURVIVE', x + 10, y + 20);
  ctx.font = '11px Arial, sans-serif';
  OBJECTIVES.forEach((objective, i) => {
    const done = state.objectivesDone.has(objective.id);
    ctx.fillStyle = done ? '#9fd67a' : '#e6d7b8';
    ctx.fillText(`${done ? '✓' : '○'} ${objective.label}`, x + 10, y + 40 + i * 15);
  });
}

function drawItemIcon(ctx, item, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (item === 'wood') {
    ctx.fillStyle = '#b07a3f';
    ctx.fillRect(-11, -4, 22, 8);
    ctx.fillStyle = '#d8a86a';
    ctx.beginPath();
    ctx.arc(-11, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'stone') {
    ctx.fillStyle = '#9aa3ad';
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.lineTo(-6, -6);
    ctx.lineTo(5, -8);
    ctx.lineTo(11, 2);
    ctx.lineTo(7, 7);
    ctx.closePath();
    ctx.fill();
  } else if (item === 'berry') {
    ctx.fillStyle = '#c94f6d';
    for (const [bx, by] of [[-5, 2], [4, -3], [5, 5]]) {
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#5d8a4a';
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(3, -10, 8, -11);
    ctx.stroke();
  } else if (item === 'fiber') {
    ctx.strokeStyle = '#8fbf6a';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 6, 8);
      ctx.quadraticCurveTo(i * 6 + 3, -4, i * 7 + 4, -11);
      ctx.stroke();
    }
  } else if (item === 'ember') {
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(7, 4);
    ctx.lineTo(0, 9);
    ctx.lineTo(-7, 4);
    ctx.closePath();
    ctx.fill();
  } else if (item === 'meal') {
    ctx.fillStyle = '#e0b45c';
    ctx.beginPath();
    ctx.arc(0, 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c94f6d';
    ctx.beginPath();
    ctx.arc(-3, -2, 3, 0, Math.PI * 2);
    ctx.arc(4, 1, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#e8e2d4';
    ctx.fillRect(-11, -4, 22, 9);
    ctx.fillStyle = '#c94f3d';
    ctx.fillRect(-2, -3, 4, 7);
    ctx.fillRect(-5, -1, 10, 3);
  }
  ctx.restore();
}

function drawInventory(ctx, state) {
  const slotW = 86;
  const totalW = slotW * ITEM_ORDER.length + 16;
  const x = VIEW.width / 2 - totalW / 2;
  const y = VIEW.height - 78;
  panel(ctx, x, y, totalW, 64);
  ITEM_ORDER.forEach((item, i) => {
    const sx = x + 8 + i * slotW;
    ctx.strokeStyle = 'rgba(201,138,63,0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx + 3, y + 6, slotW - 6, 52);
    drawItemIcon(ctx, item, sx + slotW / 2, y + 24);
    ctx.fillStyle = INK;
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${ITEMS[item].label} ×${state.player.inventory[item]}`, sx + slotW / 2, y + 52);
  });
  if (state.player.hasSpear || state.player.hasTorch) {
    ctx.fillStyle = '#ffd28a';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textAlign = 'center';
    const gear = [state.player.hasSpear ? 'Spear' : null, state.player.torchOn ? 'Torch lit' : state.player.hasTorch ? 'Torch' : null]
      .filter(Boolean)
      .join(' · ');
    ctx.fillText(`Gear: ${gear}`, VIEW.width / 2, y - 8);
  }
}

function drawControls(ctx, state) {
  panel(ctx, 16, VIEW.height - 78, 300, 64);
  ctx.fillStyle = INK;
  ctx.font = '12px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD move · Shift sprint · Click swing', 28, VIEW.height - 52);
  ctx.fillText('E gather · Q eat · F bandage · C craft', 28, VIEW.height - 34);
  ctx.fillText('T torch · P pause', 28, VIEW.height - 16);
  void state;
}

function drawToasts(ctx, state) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px Arial, sans-serif';
  state.toasts.forEach((toast, i) => {
    const y = state.craftOpen ? 112 + i * 24 : VIEW.height - 128 - i * 24;
    ctx.globalAlpha = clamp(toast.life, 0, 1);
    ctx.fillStyle = 'rgba(24,20,16,0.78)';
    const w = ctx.measureText(toast.text).width + 28;
    ctx.beginPath();
    ctx.roundRect(VIEW.width / 2 - w / 2, y - 17, w, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(toast.text, VIEW.width / 2, y);
  });
  ctx.globalAlpha = 1;
}

function drawCraftMenu(ctx, state) {
  const w = 560;
  const h = 470;
  const x = VIEW.width / 2 - w / 2;
  const y = VIEW.height / 2 - h / 2;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = INK;
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CRAFT & BUILD', x + 24, y + 38);
  ctx.font = '13px Arial, sans-serif';
  ctx.fillStyle = '#d8c49a';
  ctx.fillText('Click a recipe. Buildings are placed with the mouse. C closes.', x + 24, y + 60);

  RECIPES.forEach((recipe, i) => {
    const ry = y + 78 + i * 48;
    const afford = canAfford(state.player, recipe.cost);
    ctx.fillStyle = afford ? 'rgba(120,84,40,0.45)' : 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.roundRect(x + 20, ry, w - 40, 42, 8);
    ctx.fill();
    ctx.fillStyle = afford ? INK : '#9b8f78';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillText(recipe.label, x + 34, ry + 19);
    ctx.font = '12px Arial, sans-serif';
    ctx.fillText(`${costText(recipe.cost)} — ${recipe.blurb}`, x + 34, ry + 35);
    ctx.textAlign = 'right';
    ctx.fillText(afford ? 'CRAFT' : 'NEED MORE', x + w - 34, ry + 25);
    ctx.textAlign = 'left';
  });
}

export function craftRecipeAt(state, mx, my) {
  if (!state.craftOpen) return null;
  const w = 560;
  const h = 470;
  const x = VIEW.width / 2 - w / 2;
  const y = VIEW.height / 2 - h / 2;
  for (let i = 0; i < RECIPES.length; i += 1) {
    const ry = y + 78 + i * 48;
    if (mx >= x + 20 && mx <= x + w - 20 && my >= ry && my <= ry + 42) return RECIPES[i];
  }
  return null;
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,14,10,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 330, 120, 660, 430);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd28a';
  ctx.font = 'bold 46px Arial, sans-serif';
  ctx.fillText('ASHEN VALE', VIEW.width / 2, 205);
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText('Last Hearth', VIEW.width / 2, 238);
  ctx.font = '16px Arial, sans-serif';
  ctx.fillStyle = '#e6d7b8';
  const lines = [
    'Gather by day. Build a fire before dark.',
    'Craft a spear, raise walls, and keep the hearth lit',
    'through three nights of thornwolves and gloom.',
    '',
    'WASD move · Click swing · E gather · C craft',
    'Q eat · F bandage · T torch · Shift sprint',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 286 + i * 26));
  ctx.fillStyle = '#ffd28a';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('Press Enter or click to begin Day 1', VIEW.width / 2, 500);
  void state;
}

export function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(8,8,14,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 300, 170, 600, 360);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.won ? '#ffd28a' : '#ff9a7a';
  ctx.font = 'bold 40px Arial, sans-serif';
  ctx.fillText(state.won ? 'DAWN OF DAY 4' : 'THE HEARTH WENT COLD', VIEW.width / 2, 245);
  ctx.fillStyle = INK;
  ctx.font = '17px Arial, sans-serif';
  const p = state.player;
  const lines = [
    state.won ? 'You kept the last hearth burning. The vale is yours.' : 'The vale claims another survivor.',
    `Nights survived: ${state.nightsSurvived} · Score: ${state.score}`,
    `Gathered: ${p.gathered} · Crafted: ${p.crafted} · Threats driven off: ${p.kills}`,
    '',
    'Press R to try the vale again',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 300 + i * 30));
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(8,8,14,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = INK;
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED — P to resume', VIEW.width / 2, VIEW.height / 2);
}
