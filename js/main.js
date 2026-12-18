// Démarrage : canvas, boucle de jeu, entrées tactiles, écran titre.

import { game, VIEW_WIDTH } from './game.js';
import { unlockAudio } from './audio.js';
import * as ui from './ui.js';
import { hubScene } from './scenes/hub.js';
import { rhythmScene } from './scenes/rhythm.js';
import { kartScene } from './scenes/kart.js';
import { benchScene } from './scenes/bench.js';
import { endingScene } from './scenes/ending.js';
import { houseScene, chapelScene } from './scenes/rooms.js';
import { barScene } from './scenes/bar.js';
import { frisbeeScene } from './scenes/frisbee.js';
import { introScene } from './scenes/intro.js';
import { bodycountScene } from './scenes/bodycount.js';
import { HERO_NAME } from './content.js';
import { allDone, resetProgress, save, persist, TEST_SAVES, loadTestSave } from './storage.js';
import { music } from './music.js';

const app = document.getElementById('app');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
game.canvas = canvas;
game.ctx = ctx;
game.scenes = {
  hub: hubScene,
  rhythm: rhythmScene,
  kart: kartScene,
  bench: benchScene,
  frisbee: frisbeeScene,
  bar: barScene,
  house: houseScene,
  chapel: chapelScene,
  intro: introScene,
  bodycount: bodycountScene,
  ending: endingScene,
};

// ---------- Taille : largeur logique fixe, hauteur selon l'écran ----------

function resize() {
  const rect = app.getBoundingClientRect();
  game.width = VIEW_WIDTH;
  game.height = Math.round((VIEW_WIDTH * rect.height) / rect.width);
  canvas.width = game.width;
  canvas.height = game.height;
  ctx.imageSmoothingEnabled = false;
}

// iPhone, appli de l'écran d'accueil : après la fermeture du clavier (prénom
// pour Merlin), iOS garde un écran raccourci, d'où une bande noire en bas.
// Masquer puis réafficher le jeu force iOS à remesurer la hauteur.
let tallestHeight = window.innerHeight;

function healIphoneHeight() {
  if (tallestHeight - window.innerHeight <= 4) return;
  app.style.display = 'none';
  void app.offsetHeight;
  app.style.display = '';
  resize();
}

window.addEventListener('resize', () => {
  tallestHeight = Math.max(tallestHeight, window.innerHeight);
  resize();
});
document.addEventListener('focusout', () => setTimeout(healIphoneHeight, 150));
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
  if (game.current && game.current.pointerDown) game.current.pointerDown(x, y, event.pointerId, event.timeStamp);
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

// Raccourci secret pour tester la fin : toucher 5 fois le titre « Samumu ».
// À RETIRER avant d'offrir le jeu (mettre SECRET_TAPS à 0).
const SECRET_TAPS = 5;

function watchSecretTaps() {
  const titleEl = document.querySelector('.screen-title');
  let taps = 0;
  let lastTap = 0;
  titleEl.onpointerdown = () => {
    const now = performance.now();
    taps = now - lastTap < 600 ? taps + 1 : 1;
    lastTap = now;
    if (SECRET_TAPS && taps >= SECRET_TAPS) {
      titleEl.onpointerdown = null;
      ui.closeScreen('secret');
    }
  };
  return () => { titleEl.onpointerdown = null; };
}

async function start() {
  game.go('hub', { preview: true });

  // Jeu fini : on propose de continuer ou de repartir à zéro.
  while (true) {
    const finished = allDone();
    const stopWatching = watchSecretTaps();
    const choice = await ui.showScreen({
      title: HERO_NAME,
      body: finished
        ? 'Les 6 bodycounts sont à toi.\n<strong>La grille est ouverte.</strong>'
        : '6 bodycounts. Une grille à ouvrir.\n<strong>Monte le son.</strong>',
      buttons: finished
        ? [{ label: 'Continuer', value: 'play', primary: true }, { label: 'Nouvelle partie', value: 'new' }]
        : [{ label: 'Jouer', value: 'play', primary: true }],
      className: 'title-screen',
    });
    stopWatching();
    unlockAudio();
    if (choice === 'secret') {
      const test = await ui.showScreen({
        title: 'Tests',
        body: 'Charger une partie :',
        buttons: [
          ...Object.entries(TEST_SAVES).map(([value, label]) => ({ label, value })),
          { label: 'Aller au coffre de fin', value: 'ending' },
          { label: 'Annuler', value: 'cancel' },
        ],
      });
      if (test === 'ending') {
        game.go('ending');
        return;
      }
      if (test !== 'cancel') {
        loadTestSave(test);
        break;
      }
      continue;
    }
    if (choice !== 'new') break;
    if (await ui.confirmNewGame()) {
      resetProgress();
      break;
    }
  }
  game.go('hub', {});
}

// Bouton ♪ : coupe ou remet la musique partout, et s'en souvient
music.setMuted(save.musicOff);
ui.setupMusicButton(save.musicOff, (muted) => {
  save.musicOff = muted;
  persist();
  music.setMuted(muted);
});

requestAnimationFrame(frame);
start();

// ---------- Hors ligne ----------

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
