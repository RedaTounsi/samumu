// Derrière la grille : un coffre, le mug qui monte, puis le mot du copain.

import { game, formatTime } from '../game.js';
import { drawSprite, PERSON_FRAMES, HERO_PALETTE, MUG as PRIZE_SPRITE, MUG_PALETTE as PRIZE_PALETTE } from '../pixel.js';
import * as ui from '../ui.js';
import { chestMusic, playSound } from '../audio.js';
import { SOUND_FILES } from '../audio-files.js';
import { save, resetProgress } from '../storage.js';
import { ENDING, PRIZE } from '../content.js';

const SHAKE_DURATION = 0.9;
const RISE_DURATION = 3.2;
const PRIZE_SCALE = 3;
const PRIZE_WIDTH = PRIZE_SPRITE[0].length * PRIZE_SCALE;
const PRIZE_HEIGHT = PRIZE_SPRITE.length * PRIZE_SCALE;
const SPARKLE_COLORS = ['#ffcf4a', '#fff4c2', '#ffffff', '#ff9f1c'];

let state = 'waiting'; // waiting → shaking → rising → revealed
let stateTime = 0;
let time = 0;
let chestFromFile = false;
let flash = 0;
let sparkles = [];
let stars = [];

function setState(next) {
  state = next;
  stateTime = 0;
}

function layout() {
  const chestTop = Math.round(game.height * 0.64);
  return {
    centerX: game.width / 2,
    chestTop,
    bottleStartY: chestTop + 6,
    bottleEndY: Math.round(game.height * 0.3),
  };
}

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function bottleY(l) {
  if (state === 'waiting' || state === 'shaking') return l.bottleStartY;
  if (state === 'rising') return l.bottleStartY + (l.bottleEndY - l.bottleStartY) * easeInOut(Math.min(1, stateTime / RISE_DURATION));
  return l.bottleEndY + Math.sin(time * 2) * 2; // flotte doucement
}

// ---------- Déroulé ----------

function openChest() {
  if (state !== 'waiting') return;
  ui.hidePrize();
  // Un fichier « chest » remplace les trois temps de la musique du coffre
  chestFromFile = Boolean(SOUND_FILES.chest);
  if (chestFromFile) playSound('chest');
  else chestMusic.rumble();
  setState('shaking');
}

function onShakeEnd() {
  flash = 0.35;
  if (!chestFromFile) chestMusic.rise();
  setState('rising');
}

function onRiseEnd() {
  flash = 0.6;
  if (!chestFromFile) chestMusic.fanfare();
  burstSparkles(60);
  ui.showPrize(PRIZE.title, PRIZE.subtitle);
  setState('revealed');
  setTimeout(() => {
    if (state === 'revealed') ui.showAction(ENDING.button, showMessage);
  }, 1600);
}

async function showMessage() {
  const postscriptText = save.trophies.sin ? ENDING.chapelPostscript.done : ENDING.chapelPostscript.missed;
  const postscript = `\n\n${ui.escapeHtml(postscriptText)}`;
  ui.hideAction();
  ui.hidePrize();
  const records = [
    save.best.club ? `Musique : <strong>${save.best.club} %</strong>` : '',
    save.best.kart ? `Kart : <strong>${formatTime(save.best.kart)}</strong>` : '',
    save.best.gym ? `Sport : <strong>${save.best.gym} kg</strong>` : '',
    save.best.frisbee !== null ? `Frisbee : <strong>${save.best.frisbee} point${save.best.frisbee > 1 ? 's' : ''} encaissé${save.best.frisbee > 1 ? 's' : ''}</strong>` : '',
    save.best.bar ? `Bar : <strong>${save.best.bar} pintes</strong>` : '',
  ].filter(Boolean).join('\n');

  const choice = await ui.showScreen({
    title: ENDING.title,
    body: `<div class="letter">${ui.escapeHtml(ENDING.message)}\n\n— ${ui.escapeHtml(ENDING.from)}${postscript}</div>\n${records}`,
    buttons: [
      { label: 'Retour à la carte', value: 'hub', primary: true },
      { label: 'Nouvelle partie', value: 'new' },
    ],
  });

  if (choice === 'new') {
    if (await ui.confirmNewGame()) {
      resetProgress();
      game.go('hub', {});
    } else {
      showMessage();
    }
    return;
  }
  game.go('hub', {});
}

// ---------- Effets ----------

function burstSparkles(count) {
  const l = layout();
  const centerY = l.bottleEndY + PRIZE_HEIGHT / 2;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 90;
    sparkles.push({
      x: l.centerX,
      y: centerY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0,
      duration: 0.8 + Math.random() * 0.8,
      color: SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
    });
  }
}

function updateSparkles(dt, l) {
  // Pendant la montée et après, des étincelles naissent autour du mug.
  if (state === 'rising' || state === 'revealed') {
    const rate = state === 'rising' ? 14 : 8;
    if (Math.random() < dt * rate) {
      const y = bottleY(l);
      sparkles.push({
        x: l.centerX + (Math.random() - 0.5) * PRIZE_WIDTH * 1.6,
        y: y + Math.random() * PRIZE_HEIGHT,
        vx: 0,
        vy: -10 - Math.random() * 10,
        life: 0,
        duration: 0.6 + Math.random() * 0.6,
        color: SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
      });
    }
  }
  for (const sparkle of sparkles) {
    sparkle.life += dt;
    sparkle.x += sparkle.vx * dt;
    sparkle.y += sparkle.vy * dt;
    sparkle.vx *= 0.96;
    sparkle.vy *= 0.96;
  }
  sparkles = sparkles.filter((sparkle) => sparkle.life < sparkle.duration);
}

function resetStars() {
  stars = Array.from({ length: 45 }, () => ({
    x: Math.floor(Math.random() * game.width),
    y: Math.floor(Math.random() * game.height * 0.75),
    phase: Math.random() * Math.PI * 2,
  }));
}

// ---------- Dessin ----------

function drawBackground(ctx) {
  ctx.fillStyle = '#0f0d1a';
  ctx.fillRect(0, 0, game.width, game.height);
  for (const star of stars) {
    ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(time * 1.5 + star.phase));
    ctx.fillStyle = '#f3efe6';
    ctx.fillRect(star.x, star.y, 1, 1);
  }
  ctx.globalAlpha = 1;
}

function drawLight(ctx, l) {
  if (state === 'waiting' || state === 'shaking') return;
  const strength = state === 'rising' ? Math.min(1, stateTime / 0.6) : 1;
  const centerY = bottleY(l) + PRIZE_HEIGHT / 2;

  // Rayons qui tournent
  ctx.save();
  ctx.translate(l.centerX, centerY);
  ctx.rotate(time * 0.4);
  ctx.fillStyle = `rgba(255, 207, 74, ${0.16 * strength})`;
  const rays = 12;
  for (let i = 0; i < rays; i++) {
    const angle = (i / rays) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle - 0.12) * 260, Math.sin(angle - 0.12) * 260);
    ctx.lineTo(Math.cos(angle + 0.12) * 260, Math.sin(angle + 0.12) * 260);
    ctx.fill();
  }
  ctx.restore();

  // Halo
  const glow = ctx.createRadialGradient(l.centerX, centerY, 4, l.centerX, centerY, 70);
  glow.addColorStop(0, `rgba(255, 240, 180, ${0.55 * strength})`);
  glow.addColorStop(1, 'rgba(255, 207, 74, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, game.width, game.height);

  // Colonne de lumière qui sort du coffre
  ctx.fillStyle = `rgba(255, 230, 150, ${0.25 * strength})`;
  ctx.fillRect(l.centerX - 18, 0, 36, l.chestTop);
}

function drawChestBack(ctx, l, shakeX) {
  const x = Math.round(l.centerX - 22 + shakeX);
  const open = state !== 'waiting' && state !== 'shaking';
  if (open) {
    // Couvercle ouvert, basculé vers l'arrière
    ctx.fillStyle = '#5e3a1a';
    ctx.fillRect(x, l.chestTop - 14, 44, 10);
    ctx.fillStyle = '#ffcf4a';
    ctx.fillRect(x, l.chestTop - 14, 44, 2);
    ctx.fillStyle = '#1a0f08';
    ctx.fillRect(x + 2, l.chestTop - 4, 40, 4);
  }
}

function drawChestFront(ctx, l, shakeX) {
  const x = Math.round(l.centerX - 22 + shakeX);
  const y = l.chestTop;
  const open = state !== 'waiting' && state !== 'shaking';

  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x - 2, y + 24, 48, 3);
  // Caisse
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x, y, 44, 24);
  ctx.fillStyle = '#6b4220';
  for (let line = 6; line < 24; line += 6) ctx.fillRect(x, y + line, 44, 1);
  ctx.fillStyle = '#ffcf4a';
  ctx.fillRect(x, y, 3, 24);
  ctx.fillRect(x + 41, y, 3, 24);
  ctx.fillRect(x, y, 44, 2);
  // Serrure
  ctx.fillStyle = '#ffcf4a';
  ctx.fillRect(x + 18, y + 2, 8, 9);
  ctx.fillStyle = '#3a2010';
  ctx.fillRect(x + 21, y + 5, 2, 3);

  if (!open) {
    // Couvercle fermé
    ctx.fillStyle = '#9b6632';
    ctx.fillRect(x - 1, y - 11, 46, 11);
    ctx.fillStyle = '#ffcf4a';
    ctx.fillRect(x - 1, y - 11, 46, 2);
    ctx.fillRect(x - 1, y - 11, 3, 11);
    ctx.fillRect(x + 42, y - 11, 3, 11);
    if (state === 'waiting') {
      // Lueur qui s'échappe pour donner envie de toucher
      const pulse = 0.35 + Math.sin(time * 4) * 0.25;
      ctx.fillStyle = `rgba(255, 230, 150, ${pulse})`;
      ctx.fillRect(x + 2, y - 1, 40, 2);
    }
  }
}

function drawHero(ctx, l) {
  const jump = state === 'revealed' ? Math.abs(Math.sin(time * 5)) * 6 : 0;
  const frame = state === 'revealed' ? Math.floor(time * 6) % 2 : 0;
  drawSprite(ctx, PERSON_FRAMES[frame], HERO_PALETTE, l.centerX - 58, l.chestTop - 2 - jump, { scale: 2 });
}

function drawSparkles(ctx) {
  for (const sparkle of sparkles) {
    const fade = 1 - sparkle.life / sparkle.duration;
    ctx.globalAlpha = fade;
    ctx.fillStyle = sparkle.color;
    const x = Math.round(sparkle.x);
    const y = Math.round(sparkle.y);
    ctx.fillRect(x, y - 1, 1, 3);
    ctx.fillRect(x - 1, y, 3, 1);
  }
  ctx.globalAlpha = 1;
}

// ---------- Scène ----------

export const endingScene = {
  enter() {
    time = 0;
    flash = 0;
    sparkles = [];
    resetStars();
    setState('waiting');
    ui.hideHud();
    ui.showPrize('Un coffre…', 'Touche-le pour l\'ouvrir.');
  },

  exit() {
    state = 'done';
    ui.hidePrize();
    ui.hideAction();
    ui.hideScreen();
  },

  pointerDown() {
    openChest();
  },

  update(dt) {
    time += dt;
    stateTime += dt;
    flash = Math.max(0, flash - dt);
    if (state === 'shaking' && stateTime >= SHAKE_DURATION) onShakeEnd();
    if (state === 'rising' && stateTime >= RISE_DURATION) onRiseEnd();
    updateSparkles(dt, layout());
  },

  draw(ctx) {
    const l = layout();
    const shakeX = state === 'shaking' ? Math.round(Math.sin(stateTime * 50) * (1 + stateTime * 2)) : 0;

    drawBackground(ctx);
    drawLight(ctx, l);
    drawChestBack(ctx, l, shakeX);
    // Le mug n'est visible qu'au-dessus du bord du coffre.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, game.width, l.chestTop);
    ctx.clip();
    drawSprite(ctx, PRIZE_SPRITE, PRIZE_PALETTE, l.centerX - PRIZE_WIDTH / 2 + 7, bottleY(l), { scale: PRIZE_SCALE });
    ctx.restore();
    drawChestFront(ctx, l, shakeX);
    drawHero(ctx, l);
    drawSparkles(ctx);

    if (flash > 0) {
      ctx.fillStyle = `rgba(255, 250, 230, ${Math.min(1, flash * 1.6)})`;
      ctx.fillRect(0, 0, game.width, game.height);
    }
  },
};
