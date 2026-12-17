// Chez Sam : le salon avec sa mère, et la chapelle derrière la porte.

import { game } from '../game.js';
import { drawSprite, GIRL_FRAMES, girlFrames } from '../pixel.js';
import { character, CHARACTER_SIZE } from '../characters.js';
import * as ui from '../ui.js';
import { sfx } from '../audio.js';
import { save, persist } from '../storage.js';
import { MOTHER, CHAPEL, DOORS } from '../content.js';

const SCALE = 3;
const PERSON_WIDTH = CHARACTER_SIZE.width * SCALE;
const PERSON_HEIGHT = CHARACTER_SIZE.height * SCALE;
const WALK_SPEED = 75;
// La maman comme dans la première version : sprite simple agrandi, avec un chignon.
const MOTHER_PALETTE = { h: '#1b1210', s: '#6b4430', e: '#f3efe6', t: '#c0392b', l: '#c0392b', b: '#2a1a14' };
const MOTHER_SCALE = 4;
const MOTHER_WIDTH = GIRL_FRAMES[0][0].length * MOTHER_SCALE;
const MOTHER_HEIGHT = GIRL_FRAMES[0].length * MOTHER_SCALE;

let time = 0;
let motherLineIndex = 0;
let motherBounce = 0;
let motherWalkAway = null; // décalage en x pendant que Josi s'en va
let stainSparkle = 0;
const hero = { x: 0, y: 0, targetX: 0, targetY: 0, flip: false, onArrive: null };

// Une fois les 6 bodycounts : Loline suit Sam aussi dans la maison
const LOLINE_PALETTE = { h: '#3b2416', s: '#e8b48a', e: '#1b1b2a', t: '#e94f64', l: '#7a2a4a', b: '#f2f2f2' };
const LOLINE_FRAMES = girlFrames();
const LOLINE_SCALE = 5;
const loline = { x: 0, y: 0 };

function placeLoline() {
  loline.x = hero.x - 30;
  loline.y = hero.y;
}

function updateLoline(dt) {
  const targetX = hero.x + (hero.flip ? 30 : -30);
  const blend = Math.min(1, dt * 3);
  loline.x += (targetX - loline.x) * blend;
  loline.y += (hero.y - 2 - loline.y) * blend;
}

function lolineEntry(ctx) {
  if (!save.lolineFollows) return [];
  const height = LOLINE_FRAMES[0].length * LOLINE_SCALE;
  const frame = Math.floor(time * 2) % 2;
  return [{
    y: loline.y,
    draw: () => drawSprite(ctx, LOLINE_FRAMES[frame], LOLINE_PALETTE, Math.round(loline.x - 25), Math.round(loline.y - height), { scale: LOLINE_SCALE, flip: hero.x < loline.x }),
  }];
}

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

// x : milieu du perso, feetY : bas des pieds.
function drawPerson(ctx, name, x, feetY, { flip = false, bob = 0 } = {}) {
  const sprite = character(name);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(Math.round(x - PERSON_WIDTH / 2 + 6), Math.round(feetY - 2), PERSON_WIDTH - 12, 4);
  drawSprite(ctx, sprite.rows, sprite.palette, Math.round(x - PERSON_WIDTH / 2), Math.round(feetY - PERSON_HEIGHT - bob), { scale: SCALE, flip });
}

// ---------- Sam qui marche dans la pièce ----------

function walkTo(x, y, onArrive = null) {
  hero.targetX = x;
  hero.targetY = y;
  hero.onArrive = onArrive;
}

function updateWalk(dt) {
  const dx = hero.targetX - hero.x;
  const dy = hero.targetY - hero.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) {
    if (hero.onArrive) {
      const action = hero.onArrive;
      hero.onArrive = null;
      action();
    }
    return false;
  }
  const step = Math.min(distance, WALK_SPEED * dt);
  hero.x += (dx / distance) * step;
  hero.y += (dy / distance) * step;
  if (Math.abs(dx) > 1) hero.flip = dx < 0;
  return true;
}

function heroBob() {
  const walking = Math.hypot(hero.targetX - hero.x, hero.targetY - hero.y) >= 1;
  return walking ? Math.round(Math.abs(Math.sin(time * 12)) * 2) : 0;
}

// =====================================================================
// Le salon
// =====================================================================

function houseLayout() {
  const wallBottom = Math.round(game.height * 0.56);
  const motherFeet = wallBottom + 52;
  const motherX = 46;
  return {
    wallBottom,
    door: { x: 120, y: wallBottom - 72, w: 38, h: 72 },
    mother: { x: motherX - MOTHER_WIDTH / 2, y: motherFeet - MOTHER_HEIGHT, w: MOTHER_WIDTH, h: MOTHER_HEIGHT },
    motherX,
    motherFeet,
    floor: { top: wallBottom + 12, bottom: game.height - 10 },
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
  const leaving = motherWalkAway !== null;
  const x = Math.round(l.mother.x + (motherWalkAway || 0));
  const frame = Math.floor(time * (leaving ? 8 : 1.5)) % 2;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x + 4, l.motherFeet - 2, MOTHER_WIDTH - 8, 4);
  drawSprite(ctx, GIRL_FRAMES[frame], MOTHER_PALETTE, x, l.mother.y - jump, { scale: MOTHER_SCALE, flip: hero.x < l.motherX });
  ctx.fillStyle = MOTHER_PALETTE.h;
  ctx.fillRect(x + 14, l.mother.y - 6 - jump, 12, 6); // chignon
  if (leaving) return;
  // Bulle « … » pour donner envie de lui parler
  const bubbleX = l.motherX + 18;
  const bubbleY = l.mother.y - 14 + Math.round(Math.sin(time * 3) * 2);
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(bubbleX, bubbleY, 20, 11);
  ctx.fillRect(bubbleX + 2, bubbleY + 11, 3, 3);
  ctx.fillStyle = '#1b1b2a';
  for (let i = 0; i < 3; i++) {
    const visible = Math.floor(time * 3) % 4 > i;
    if (visible) ctx.fillRect(bubbleX + 4 + i * 5, bubbleY + 5, 2, 2);
  }
}

// Josi découvre la deuxième tâche… et quitte la maison
async function motherIsOutraged() {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (game.currentName !== 'house') return;
  motherBounce = 0.3;
  sfx.miss();
  await ui.dialogue([{ who: MOTHER.name, text: MOTHER.outraged }]);
  motherWalkAway = 0;
}

async function talkToMother() {
  motherBounce = 0.3;
  sfx.tap();
  const text = MOTHER.lines[motherLineIndex % MOTHER.lines.length];
  motherLineIndex++;
  await ui.dialogue([{ who: MOTHER.name, text }]);
}

export const houseScene = {
  enter(params = {}) {
    time = 0;
    const l = houseLayout();
    // En revenant de la chapelle, on ressort devant sa porte.
    const fromChapel = params.from === 'chapel';
    hero.x = fromChapel ? l.door.x + l.door.w / 2 : 110;
    hero.y = fromChapel ? l.floor.top + 4 : game.height - 30;
    walkTo(hero.x, fromChapel ? l.floor.top + 24 : hero.y);
    placeLoline();
    motherWalkAway = null;
    ui.showHud({ title: DOORS[6].name, info: '', onBack: () => game.go('hub', { door: '6' }) });
    if (fromChapel && save.secondStain && !save.motherLeft) motherIsOutraged();
  },

  exit() {
    ui.hideHud();
  },

  pointerDown(x, y) {
    if (ui.isBusy()) return;
    const l = houseLayout();
    const motherHere = !save.motherLeft && motherWalkAway === null;
    if (motherHere && isInside(x, y, l.mother, 6)) {
      walkTo(l.motherX + 30, l.motherFeet + 6, talkToMother);
    } else if (isInside(x, y, l.door, 6)) {
      walkTo(l.door.x + l.door.w / 2, l.floor.top + 2, () => {
        sfx.select();
        game.go('chapel');
      });
    } else {
      sfx.tap();
      const clampedX = Math.min(game.width - 16, Math.max(16, x));
      const clampedY = Math.min(l.floor.bottom, Math.max(l.floor.top, y));
      walkTo(clampedX, clampedY);
    }
  },

  update(dt) {
    time += dt;
    motherBounce = Math.max(0, motherBounce - dt);
    if (motherWalkAway !== null && !save.motherLeft) {
      motherWalkAway -= 70 * dt;
      if (motherWalkAway < -110) {
        save.motherLeft = true;
        persist();
      }
    }
    if (!ui.isBusy()) updateWalk(dt);
    updateLoline(dt);
  },

  draw(ctx) {
    const l = houseLayout();
    drawHouseRoom(ctx, l);
    drawChapelDoor(ctx, l);
    // Le plus proche de l'écran est dessiné en dernier
    const people = [
      ...(save.motherLeft ? [] : [{ y: l.motherFeet, draw: () => drawMother(ctx, l) }]),
      { y: hero.y, draw: () => drawPerson(ctx, 'sam', hero.x, hero.y, { flip: hero.flip, bob: heroBob() }) },
      ...lolineEntry(ctx),
    ];
    people.sort((a, b) => a.y - b.y).forEach((person) => person.draw());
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
    secondStain: { x: 26, y: wallBottom + 96, w: 28, h: 14 },
    floor: { top: wallBottom + 18, bottom: game.height - 10 },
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

function drawStain(ctx, s) {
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

async function inspectSecondStain() {
  stainSparkle = 1;
  sfx.select();
  await ui.dialogue([{ who: '', text: CHAPEL.secondStain }]);
}

export const chapelScene = {
  enter(params = {}) {
    // Retour à la chapelle avec Loline : la cinématique se rejoue, et laisse une deuxième tâche
    if (save.lolineFollows && !save.secondStain && !params.afterKen) {
      game.go('bodycount', { key: 'loline', again: true });
      return;
    }
    time = 0;
    hero.x = game.width - 40;
    hero.y = game.height - 20;
    walkTo(hero.x, game.height - 40);
    placeLoline();
    ui.showHud({ title: CHAPEL.door, info: '', onBack: () => game.go('house', { from: 'chapel' }) });
  },

  exit() {
    ui.hideHud();
  },

  pointerDown(x, y) {
    if (ui.isBusy()) return;
    const l = chapelLayout();
    if (isInside(x, y, l.stain, 14)) {
      walkTo(l.stain.x - 12, l.stain.y + l.stain.h + 4, inspectStain);
      return;
    }
    if (save.secondStain && isInside(x, y, l.secondStain, 14)) {
      walkTo(l.secondStain.x - 12, l.secondStain.y + l.secondStain.h + 4, inspectSecondStain);
      return;
    }
    sfx.tap();
    walkTo(Math.min(game.width - 16, Math.max(16, x)), Math.min(l.floor.bottom, Math.max(l.floor.top, y)));
  },

  update(dt) {
    time += dt;
    stainSparkle = Math.max(0, stainSparkle - dt * 1.5);
    if (!ui.isBusy()) updateWalk(dt);
    updateLoline(dt);
  },

  draw(ctx) {
    const l = chapelLayout();
    drawChapelRoom(ctx, l);
    drawStain(ctx, l.stain); // au sol, donc toujours sous Sam
    if (save.secondStain) drawStain(ctx, l.secondStain);
    const people = [
      { y: hero.y, draw: () => drawPerson(ctx, 'sam', hero.x, hero.y, { flip: hero.flip, bob: heroBob() }) },
      ...lolineEntry(ctx),
    ];
    people.sort((a, b) => a.y - b.y).forEach((person) => person.draw());
  },
};
