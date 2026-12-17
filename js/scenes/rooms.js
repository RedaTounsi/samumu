// Chez Sam : le salon avec sa mère, et la chapelle derrière la porte.

import { game } from '../game.js';
import { drawSprite, PERSON_FRAMES, GIRL_FRAMES, HERO_PALETTE } from '../pixel.js';
import * as ui from '../ui.js';
import { sfx } from '../audio.js';
import { save, persist } from '../storage.js';
import { MOTHER, CHAPEL, DOORS } from '../content.js';

const MOTHER_PALETTE = { h: '#1b1210', s: '#6b4430', e: '#f3efe6', t: '#c0392b', l: '#c0392b', b: '#2a1a14' };
const MOTHER_SCALE = 4;
const HERO_SCALE = 3;

let time = 0;
let motherLineIndex = 0;
let motherBounce = 0;
let stainSparkle = 0;

function isInside(x, y, rect, margin = 0) {
  return x >= rect.x - margin && x <= rect.x + rect.w + margin && y >= rect.y - margin && y <= rect.y + rect.h + margin;
}

// Flèche qui rebondit au-dessus de ce qu'on peut toucher.
function drawHintArrow(ctx, centerX, bottomY) {
  const y = Math.round(bottomY - 8 - Math.abs(Math.sin(time * 4)) * 4);
  ctx.fillStyle = '#ffcf4a';
  ctx.fillRect(centerX - 3, y, 7, 2);
  ctx.fillRect(centerX - 2, y + 2, 5, 2);
  ctx.fillRect(centerX - 1, y + 4, 3, 2);
  ctx.fillRect(centerX, y + 6, 1, 1);
}

function drawHero(ctx, x, feetY, flip) {
  const height = PERSON_FRAMES[0].length * HERO_SCALE;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x + 3, feetY - 2, 24, 4);
  drawSprite(ctx, PERSON_FRAMES[0], HERO_PALETTE, x, feetY - height, { scale: HERO_SCALE, flip });
}

// =====================================================================
// Le salon
// =====================================================================

function houseLayout() {
  const wallBottom = Math.round(game.height * 0.56);
  const motherHeight = GIRL_FRAMES[0].length * MOTHER_SCALE;
  const motherFeet = wallBottom + 56;
  return {
    wallBottom,
    door: { x: 120, y: wallBottom - 72, w: 38, h: 72 },
    mother: { x: 30, y: motherFeet - motherHeight, w: 40, h: motherHeight },
    motherFeet,
  };
}

function drawHouseRoom(ctx, l) {
  // Mur
  ctx.fillStyle = '#e8d8b8';
  ctx.fillRect(0, 0, game.width, l.wallBottom);
  ctx.fillStyle = '#dcc9a4';
  for (let x = 4; x < game.width; x += 10) ctx.fillRect(x, 0, 3, l.wallBottom);
  ctx.fillStyle = '#8a6a3a';
  ctx.fillRect(0, l.wallBottom - 4, game.width, 4);
  // Sol
  ctx.fillStyle = '#a8743f';
  ctx.fillRect(0, l.wallBottom, game.width, game.height - l.wallBottom);
  ctx.fillStyle = '#93622f';
  for (let y = l.wallBottom + 8; y < game.height; y += 10) {
    ctx.fillRect(0, y, game.width, 1);
    const offset = ((y / 10) % 2) * 20;
    for (let x = offset; x < game.width; x += 40) ctx.fillRect(x, y - 9, 1, 9);
  }
  // Fenêtre
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(14, l.wallBottom - 140, 42, 40);
  ctx.fillStyle = '#8fd0f0';
  ctx.fillRect(17, l.wallBottom - 137, 36, 34);
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(34, l.wallBottom - 137, 2, 34);
  ctx.fillRect(17, l.wallBottom - 121, 36, 2);
  // Cadre au mur
  ctx.fillStyle = '#c8a24a';
  ctx.fillRect(70, l.wallBottom - 132, 28, 22);
  ctx.fillStyle = '#5fa05a';
  ctx.fillRect(72, l.wallBottom - 130, 24, 18);
  ctx.fillStyle = '#ffcf4a';
  ctx.fillRect(86, l.wallBottom - 127, 5, 5);
  // Table avec la lunchbox et les fruits
  const tableY = l.wallBottom + 34;
  ctx.fillStyle = '#6b4220';
  ctx.fillRect(112, tableY + 6, 4, 26);
  ctx.fillRect(164, tableY + 6, 4, 26);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(106, tableY, 68, 7);
  ctx.fillStyle = '#3b7dd8';
  ctx.fillRect(116, tableY - 9, 18, 9);
  ctx.fillStyle = '#2f6fd6';
  ctx.fillRect(116, tableY - 9, 18, 2);
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(146, tableY - 3, 18, 3);
  ctx.fillStyle = '#e94f64';
  ctx.fillRect(149, tableY - 6, 4, 3);
  ctx.fillStyle = '#ffcf4a';
  ctx.fillRect(155, tableY - 6, 4, 3);
  // Panier de linge plié
  const basketY = game.height - 70;
  ctx.fillStyle = '#c8a26a';
  ctx.fillRect(130, basketY, 36, 18);
  ctx.fillStyle = '#a8824a';
  for (let x = 132; x < 166; x += 4) ctx.fillRect(x, basketY + 2, 2, 16);
  ctx.fillStyle = '#4fc3e9';
  ctx.fillRect(133, basketY - 5, 30, 5);
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(135, basketY - 9, 26, 4);
}

function drawChapelDoor(ctx, l) {
  const d = l.door;
  ctx.fillStyle = '#6b4220';
  ctx.fillRect(d.x - 3, d.y - 3, d.w + 6, d.h + 3);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(d.x, d.y, d.w, d.h);
  ctx.fillStyle = '#7a4c22';
  ctx.fillRect(d.x + 4, d.y + 6, d.w - 8, 26);
  ctx.fillRect(d.x + 4, d.y + 38, d.w - 8, 28);
  ctx.fillStyle = '#ffcf4a';
  ctx.fillRect(d.x + d.w - 8, d.y + 36, 3, 3);
  // Petite croix au-dessus de la porte
  ctx.fillRect(d.x + d.w / 2 - 1, d.y - 16, 2, 10);
  ctx.fillRect(d.x + d.w / 2 - 4, d.y - 13, 8, 2);
  drawHintArrow(ctx, d.x + d.w / 2, d.y - 18);
}

function drawMother(ctx, l) {
  const jump = motherBounce > 0 ? Math.round(Math.sin((motherBounce / 0.3) * Math.PI) * 5) : 0;
  const frame = Math.floor(time * 1.5) % 2;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(l.mother.x + 4, l.motherFeet - 2, 32, 4);
  drawSprite(ctx, GIRL_FRAMES[frame], MOTHER_PALETTE, l.mother.x, l.mother.y - jump, { scale: MOTHER_SCALE });
  // Chignon
  ctx.fillStyle = MOTHER_PALETTE.h;
  ctx.fillRect(l.mother.x + 14, l.mother.y - 6 - jump, 12, 6);
  // Bulle « … » pour donner envie de lui parler
  const bubbleX = l.mother.x + 30;
  const bubbleY = l.mother.y - 18 + Math.round(Math.sin(time * 3) * 2);
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(bubbleX, bubbleY, 20, 11);
  ctx.fillRect(bubbleX + 2, bubbleY + 11, 3, 3);
  ctx.fillStyle = '#1b1b2a';
  for (let i = 0; i < 3; i++) {
    const visible = Math.floor(time * 3) % 4 > i;
    if (visible) ctx.fillRect(bubbleX + 4 + i * 5, bubbleY + 5, 2, 2);
  }
}

async function talkToMother() {
  motherBounce = 0.3;
  sfx.tap();
  const text = MOTHER.lines[motherLineIndex % MOTHER.lines.length];
  motherLineIndex++;
  await ui.dialogue([{ who: MOTHER.name, text }]);
}

export const houseScene = {
  enter() {
    time = 0;
    ui.showHud({ title: DOORS[6].name, info: '', onBack: () => game.go('hub', { door: '6' }) });
  },

  exit() {
    ui.hideHud();
  },

  pointerDown(x, y) {
    if (ui.isBusy()) return;
    const l = houseLayout();
    if (isInside(x, y, l.mother, 6)) talkToMother();
    else if (isInside(x, y, l.door, 6)) {
      sfx.select();
      game.go('chapel');
    }
  },

  update(dt) {
    time += dt;
    motherBounce = Math.max(0, motherBounce - dt);
  },

  draw(ctx) {
    const l = houseLayout();
    drawHouseRoom(ctx, l);
    drawChapelDoor(ctx, l);
    drawMother(ctx, l);
    drawHero(ctx, 80, game.height - 40, true);
  },
};

// =====================================================================
// La chapelle
// =====================================================================

function chapelLayout() {
  const wallBottom = Math.round(game.height * 0.52);
  return {
    wallBottom,
    stain: { x: game.width / 2 - 14, y: wallBottom + 62, w: 28, h: 14 },
  };
}

function drawCandle(ctx, x, baseY, height) {
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(x, baseY - height, 3, height);
  const flicker = Math.sin(time * 18 + x) > 0 ? 1 : 0;
  const glow = ctx.createRadialGradient(x + 1.5, baseY - height - 4, 0, x + 1.5, baseY - height - 4, 8);
  glow.addColorStop(0, 'rgba(255, 200, 80, 0.45)');
  glow.addColorStop(1, 'rgba(255, 200, 80, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 7, baseY - height - 12, 17, 17);
  ctx.fillStyle = '#ffcf4a';
  ctx.fillRect(x, baseY - height - 5 - flicker, 3, 4);
  ctx.fillStyle = '#ff8a3d';
  ctx.fillRect(x + 1, baseY - height - 3, 1, 2);
}

function drawPortrait(ctx, x, y) {
  ctx.fillStyle = '#c8a24a';
  ctx.fillRect(x, y, 30, 36);
  ctx.fillStyle = '#2f4a7a';
  ctx.fillRect(x + 2, y + 2, 26, 32);
  // Auréole, visage, cheveux, barbe, robe
  ctx.fillStyle = '#ffcf4a';
  ctx.fillRect(x + 9, y + 4, 12, 2);
  ctx.fillRect(x + 7, y + 6, 2, 8);
  ctx.fillRect(x + 21, y + 6, 2, 8);
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(x + 9, y + 7, 12, 12);
  ctx.fillStyle = '#e0b08a';
  ctx.fillRect(x + 11, y + 9, 8, 7);
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(x + 11, y + 15, 8, 4);
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(x + 7, y + 20, 16, 14);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x + 7, y + 20, 4, 14);
}

function drawChapelRoom(ctx, l) {
  ctx.fillStyle = '#3a2f4a';
  ctx.fillRect(0, 0, game.width, l.wallBottom);
  ctx.fillStyle = '#332941';
  for (let y = 6; y < l.wallBottom; y += 12) {
    const offset = (y / 12) % 2 ? 0 : 12;
    for (let x = offset; x < game.width; x += 24) ctx.fillRect(x, y, 22, 1);
  }
  // Vitrail
  const glassX = game.width / 2 - 16;
  const colors = ['#e94f64', '#4fc3e9', '#ffcf4a', '#5fd38d'];
  ctx.fillStyle = '#1b1b2a';
  ctx.fillRect(glassX - 2, 26, 36, 50);
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillStyle = colors[(row + col) % colors.length];
      ctx.globalAlpha = 0.65 + 0.2 * Math.sin(time * 1.5 + row + col);
      ctx.fillRect(glassX + col * 8, 28 + row * 8, 7, 7);
    }
  }
  ctx.globalAlpha = 1;
  // Portraits
  drawPortrait(ctx, 14, 40);
  drawPortrait(ctx, game.width - 44, 40);
  // Croix au-dessus de l'autel
  ctx.fillStyle = '#ffcf4a';
  ctx.fillRect(game.width / 2 - 2, l.wallBottom - 66, 5, 30);
  ctx.fillRect(game.width / 2 - 10, l.wallBottom - 58, 21, 5);
  // Sol en dalles
  ctx.fillStyle = '#5a5468';
  ctx.fillRect(0, l.wallBottom, game.width, game.height - l.wallBottom);
  ctx.fillStyle = '#4c475a';
  for (let y = l.wallBottom; y < game.height; y += 16) ctx.fillRect(0, y, game.width, 1);
  for (let x = 0; x < game.width; x += 22) ctx.fillRect(x, l.wallBottom, 1, game.height - l.wallBottom);
  // Autel
  const altarX = game.width / 2 - 36;
  const altarY = l.wallBottom - 20;
  ctx.fillStyle = '#6b4220';
  ctx.fillRect(altarX, altarY, 72, 30);
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(altarX - 2, altarY, 76, 12);
  ctx.fillStyle = '#ffcf4a';
  ctx.fillRect(altarX - 2, altarY + 11, 76, 2);
  ctx.fillRect(altarX + 34, altarY + 2, 4, 8);
  // Bougies sur l'autel et par terre
  [altarX + 4, altarX + 14, altarX + 56, altarX + 66].forEach((x, i) => drawCandle(ctx, x, altarY, 10 + (i % 2) * 4));
  [12, 20, 28, game.width - 32, game.width - 24, game.width - 16].forEach((x, i) => drawCandle(ctx, x, l.wallBottom + 14 + (i % 3) * 3, 6 + (i % 3) * 3));
}

function drawStain(ctx, l) {
  const s = l.stain;
  const cx = s.x + s.w / 2;
  const cy = s.y + s.h / 2;
  // Halo qui pulse pour attirer l'œil
  const pulse = 0.25 + Math.sin(time * 3) * 0.15;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
  glow.addColorStop(0, `rgba(255, 255, 255, ${pulse})`);
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 30, cy - 30, 60, 60);
  // La tâche
  ctx.fillStyle = '#f7f5ee';
  ctx.fillRect(s.x + 4, s.y + 3, 18, 8);
  ctx.fillRect(s.x + 2, s.y + 5, 24, 5);
  ctx.fillRect(s.x + 8, s.y + 1, 9, 12);
  ctx.fillRect(s.x + 22, s.y + 2, 3, 3);
  ctx.fillRect(s.x, s.y + 11, 3, 2);
  // Étincelle qui tourne
  const size = 2 + Math.round(Math.abs(Math.sin(time * 4)) * 3);
  const sparkleX = Math.round(s.x + 20);
  const sparkleY = Math.round(s.y - 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sparkleX - size, sparkleY, size * 2 + 1, 1);
  ctx.fillRect(sparkleX, sparkleY - size, 1, size * 2 + 1);
  if (stainSparkle > 0) {
    ctx.globalAlpha = stainSparkle;
    ctx.fillStyle = '#ffcf4a';
    ctx.fillRect(cx - 20, cy, 41, 1);
    ctx.fillRect(cx, cy - 20, 1, 41);
    ctx.globalAlpha = 1;
  }
}

async function inspectStain() {
  stainSparkle = 1;
  const firstTime = !save.stainFound;
  if (firstTime) {
    save.stainFound = true;
    persist();
    sfx.win();
  } else {
    sfx.select();
  }
  await ui.dialogue([{ who: '', text: CHAPEL.stain }]);
}

export const chapelScene = {
  enter() {
    time = 0;
    ui.showHud({ title: CHAPEL.door, info: '', onBack: () => game.go('house') });
  },

  exit() {
    ui.hideHud();
  },

  pointerDown(x, y) {
    if (ui.isBusy()) return;
    if (isInside(x, y, chapelLayout().stain, 14)) inspectStain();
  },

  update(dt) {
    time += dt;
    stainSparkle = Math.max(0, stainSparkle - dt * 1.5);
  },

  draw(ctx) {
    const l = chapelLayout();
    drawChapelRoom(ctx, l);
    drawStain(ctx, l);
    drawHero(ctx, 26, game.height - 34, false);
  },
};
