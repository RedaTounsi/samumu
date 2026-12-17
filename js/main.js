// Démarrage : canvas, boucle de jeu, entrées tactiles, écran titre.

import { game, VIEW_WIDTH } from './game.js';
import { unlockAudio } from './audio.js';
import * as ui from './ui.js';
import { hubScene } from './scenes/hub.js';
import { rhythmScene } from './scenes/rhythm.js';
import { kartScene } from './scenes/kart.js';
import { benchScene } from './scenes/bench.js';
import { endingScene } from './scenes/ending.js';
import { HERO_NAME } from './content.js';

const app = document.getElementById('app');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
game.canvas = canvas;
game.ctx = ctx;
game.scenes = { hub: hubScene, rhythm: rhythmScene, kart: kartScene, bench: benchScene, ending: endingScene };

// ---------- Taille : largeur logique fixe, hauteur selon l'écran ----------

function resize() {
  const rect = app.getBoundingClientRect();
  game.width = VIEW_WIDTH;
  game.height = Math.round((VIEW_WIDTH * rect.height) / rect.width);
  canvas.width = game.width;
  canvas.height = game.height;
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);
resize();

// ---------- Entrées ----------

function toGameCoordinates(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * game.width,
    y: ((event.clientY - rect.top) / rect.height) * game.height,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  unlockAudio();
  const { x, y } = toGameCoordinates(event);
  if (game.current && game.current.pointerDown) game.current.pointerDown(x, y, event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  const { x, y } = toGameCoordinates(event);
  if (game.current && game.current.pointerMove) game.current.pointerMove(x, y, event.pointerId);
});
const release = (event) => {
  const { x, y } = toGameCoordinates(event);
  if (game.current && game.current.pointerUp) game.current.pointerUp(x, y, event.pointerId);
};
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('pointerleave', release);
document.addEventListener('contextmenu', (event) => event.preventDefault());

// ---------- Boucle ----------

let lastFrame = performance.now();

function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastFrame) / 1000);
  lastFrame = timestamp;
  if (game.current) {
    game.current.update(dt);
    ctx.imageSmoothingEnabled = false;
    game.current.draw(ctx, dt);
  }
  requestAnimationFrame(frame);
}

// ---------- Écran titre ----------

async function start() {
  game.go('hub', { preview: true });
  await ui.showScreen({
    title: HERO_NAME,
    body: 'Trois épreuves. Une grille à ouvrir.\n<strong>Monte le son.</strong>',
    buttons: [{ label: 'Jouer', value: 'play', primary: true }],
    className: 'title-screen',
  });
  unlockAudio();
  game.go('hub', {});
}

requestAnimationFrame(frame);
start();

// ---------- Hors ligne ----------

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
