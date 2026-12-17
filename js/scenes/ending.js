// Derrière la grille : le mot du groupe et les records.

import { game, formatTime } from '../game.js';
import { drawSprite, PERSON_FRAMES, HERO_PALETTE } from '../pixel.js';
import * as ui from '../ui.js';
import { save, resetProgress } from '../storage.js';
import { ENDING } from '../content.js';

const CONFETTI_COLORS = ['#ffcf4a', '#e94f64', '#4fc3e9', '#5fd38d', '#f3efe6'];
let confetti = [];
let time = 0;

function resetConfetti() {
  confetti = Array.from({ length: 70 }, () => ({
    x: Math.random() * game.width,
    y: Math.random() * -game.height,
    speed: 20 + Math.random() * 30,
    sway: Math.random() * Math.PI * 2,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
  }));
}

async function showMessage() {
  const records = [
    save.best.club ? `Le Sous-Sol : <strong>${save.best.club} %</strong>` : '',
    save.best.kart ? `Circuit des Pins : <strong>${formatTime(save.best.kart)}</strong>` : '',
    save.best.gym ? `La Fonte : <strong>${save.best.gym} kg</strong>` : '',
  ].filter(Boolean).join('\n');

  const choice = await ui.showScreen({
    title: ENDING.title,
    body: `<div class="letter">${ui.escapeHtml(ENDING.message)}\n\n— ${ui.escapeHtml(ENDING.from)}</div>\n${records}`,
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

export const endingScene = {
  enter() {
    time = 0;
    resetConfetti();
    ui.hideHud();
    showMessage();
  },

  exit() {
    ui.hideScreen();
  },

  update(dt) {
    time += dt;
    for (const piece of confetti) {
      piece.y += piece.speed * dt;
      piece.x += Math.sin(time * 2 + piece.sway) * 0.3;
      if (piece.y > game.height) piece.y = -4;
    }
  },

  draw(ctx) {
    ctx.fillStyle = '#1d1a2b';
    ctx.fillRect(0, 0, game.width, game.height);
    const frame = Math.floor(time * 3) % 2;
    drawSprite(ctx, PERSON_FRAMES[frame], HERO_PALETTE, game.width / 2 - 10, game.height - 60, { scale: 2 });
    for (const piece of confetti) {
      ctx.fillStyle = piece.color;
      ctx.fillRect(Math.round(piece.x), Math.round(piece.y), 2, 3);
    }
  },
};
