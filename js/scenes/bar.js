// Le bar de Noé : boire un max en 30 s, mais jamais quand Noé regarde.

import { game } from '../game.js';
import { drawSprite } from '../pixel.js';
import { character, CHARACTER_SIZE } from '../characters.js';
import * as ui from '../ui.js';
import { sfx } from '../audio.js';
import { save, persist, gainBodycount } from '../storage.js';
import { unlockTrophy } from '../trophies.js';
import { BAR, DOORS } from '../content.js';

const GAME_DURATION = 30;
const SECONDS_PER_GLASS = 1.3;
const REFILL_DURATION = 0.35;
const WATCH_GRACE = 0.12; // petit délai avant que Noé « voie » vraiment

const NOE_SCALE = 3;
const BOTTLE_COLORS = ['#c0392b', '#2a9d8f', '#ffcf4a', '#8e44ad', '#3b7dd8', '#d4881e', '#5fd38d'];

let state = 'playing'; // playing → caught | over
let timeLeft = GAME_DURATION;
let glasses = 0;
let glassLevel = 1;
let refill = 0;
let holding = false;
let noe = { mode: 'back', timer: 2 };
let time = 0;
let gulpTimer = 0;
let caughtFlash = 0;
let twoPintsShown = false;
let celebrationFlash = 0;

function hudInfo() {
  return `${Math.ceil(timeLeft)} s · ${glasses} pinte${glasses > 1 ? 's' : ''}`;
}

// ---------- Noé ----------

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function updateNoe(dt) {
  noe.timer -= dt;
  if (noe.timer > 0) return;
  if (noe.mode === 'back') {
    noe = { mode: 'turning', timer: 0.45, fake: Math.random() < 0.2 };
    sfx.hmm();
  } else if (noe.mode === 'turning') {
    noe = noe.fake ? { mode: 'back', timer: randomBetween(0.6, 1.4) } : { mode: 'watching', timer: randomBetween(1.0, 2.0), age: 0 };
  } else {
    noe = { mode: 'back', timer: randomBetween(1.2, 3.0) };
  }
}

function noeSeesYou() {
  return noe.mode === 'watching' && noe.age > WATCH_GRACE && holding && refill === 0;
}

// ---------- Jeu ----------

function setHolding(pressed) {
  holding = pressed && state === 'playing';
}

function drink(dt) {
  if (refill > 0) {
    refill = Math.max(0, refill - dt);
    if (refill === 0) glassLevel = 1;
    return;
  }
  if (!holding) return;
  glassLevel -= dt / SECONDS_PER_GLASS;
  gulpTimer -= dt;
  if (gulpTimer <= 0) {
    sfx.gulp();
    gulpTimer = 0.32;
  }
  if (glassLevel <= 0) {
    glasses++;
    glassLevel = 0;
    refill = REFILL_DURATION;
    sfx.hit(true);
    ui.pop(`${glasses}`, 'good');
    ui.setHudInfo(hudInfo());
    if (glasses === 2 && !twoPintsShown) celebrateTwoPints();
  }
}

// Clin d'œil : pour Sam, deux pintes d'affilée c'est un exploit.
// Pendant le jeu : juste un son et un flash. Le haut fait s'affiche en sortant du bar.
function celebrateTwoPints() {
  twoPintsShown = true;
  celebrationFlash = 0.9;
  sfx.win();
  ui.pop('🍺🍺', 'big');
  unlockTrophy('pints');
}

async function finish(caught) {
  state = caught ? 'caught' : 'over';
  holding = false;
  ui.hidePrize();
  ui.hideAction();
  const needed = BAR.glassesNeeded;
  const success = !caught && glasses >= needed;
  const record = glasses > (save.best.bar || 0);
  if (!caught) {
    save.best.bar = Math.max(save.best.bar || 0, glasses);
    persist();
  }

  if (caught) {
    sfx.lose();
    caughtFlash = 1;
    ui.pop('Grillé !', 'big bad');
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }

  const firstTime = success && gainBodycount('bar');
  if (success) sfx.win();
  else if (!caught) sfx.lose();

  const body = caught
    ? `${BAR.barman} t'a vu boire.\n\n<span class="big-number">${glasses}</span>pinte${glasses > 1 ? 's' : ''} avant de te faire griller`
    : `<span class="big-number">${glasses}</span>pinte${glasses > 1 ? 's' : ''} en 30 secondes${record && glasses ? ' · nouveau record' : ''}\n\n${success
      ? (firstTime ? '+1 bodycount.' : 'Toujours aussi efficace.')
      : `Il en fallait ${needed} pour le bodycount.`}`;

  const choice = await ui.showScreen({
    title: caught ? 'Grillé' : success ? 'Santé !' : 'Pas assez',
    body,
    buttons: [
      { label: success ? 'Retour à la carte' : 'Réessayer', value: success ? 'hub' : 'again', primary: true },
      { label: success ? 'Rejouer' : 'Retour à la carte', value: success ? 'again' : 'hub' },
    ],
  });
  if (choice === 'again') game.go('bar');
  else game.go('hub', { door: '5', justFinished: firstTime });
}

// ---------- Dessin ----------

function layout() {
  const counterY = Math.round(game.height * 0.42);
  return { counterY, glass: { x: game.width / 2 - 26, y: game.height - 190, w: 52, h: 84 } };
}

function drawBarRoom(ctx, l) {
  ctx.fillStyle = '#2a1a14';
  ctx.fillRect(0, 0, game.width, l.counterY);
  // Étagères et bouteilles
  [34, 66, 98].forEach((shelfY, shelf) => {
    if (shelfY > l.counterY - 30) return;
    ctx.fillStyle = '#6b4220';
    ctx.fillRect(6, shelfY, game.width - 12, 3);
    for (let i = 0; i < 12; i++) {
      const x = 10 + i * 14 + (shelf % 2) * 5;
      if (x > game.width - 14) continue;
      ctx.fillStyle = BOTTLE_COLORS[(i + shelf * 3) % BOTTLE_COLORS.length];
      ctx.fillRect(x, shelfY - 14, 7, 14);
      ctx.fillRect(x + 2, shelfY - 19, 3, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(x + 1, shelfY - 12, 1, 9);
    }
  });
  // Néon
  ctx.fillStyle = '#e94f64';
  ctx.globalAlpha = 0.7 + Math.sin(time * 6) * 0.1;
  ctx.fillRect(20, 12, game.width - 40, 2);
  ctx.globalAlpha = 1;
}

function drawNoe(ctx, l) {
  const sprite = character('noe', { back: noe.mode === 'back' });
  const width = CHARACTER_SIZE.width * NOE_SCALE;
  const x = Math.round(game.width / 2 - width / 2);
  const wobble = noe.mode === 'turning' ? Math.round(Math.sin(time * 40)) : 0;
  const y = l.counterY - 19 * NOE_SCALE + 6; // la taille arrive au niveau du comptoir
  drawSprite(ctx, sprite.rows, sprite.palette, x + wobble, y, { scale: NOE_SCALE });

  // Bras qui essuie les bouteilles quand il est de dos
  if (noe.mode === 'back') {
    const armX = x + width - 8 + Math.round(Math.sin(time * 8) * 4);
    ctx.fillStyle = sprite.palette.t;
    ctx.fillRect(armX, y + 30, 7, 9);
    ctx.fillStyle = sprite.palette.s;
    ctx.fillRect(armX, y + 24, 7, 6);
    ctx.fillStyle = '#f3efe6';
    ctx.fillRect(armX - 1, y + 19, 9, 6);
  }

  // Bulle « ? » pendant qu'il se retourne, « ! » quand il regarde
  if (noe.mode !== 'back') {
    const bubbleX = x + width + 2;
    const bubbleY = y - 6;
    ctx.fillStyle = '#f3efe6';
    ctx.fillRect(bubbleX, bubbleY, 12, 14);
    ctx.fillStyle = noe.mode === 'turning' ? '#3b7dd8' : '#e94f64';
    if (noe.mode === 'turning') {
      ctx.fillRect(bubbleX + 3, bubbleY + 2, 6, 2);
      ctx.fillRect(bubbleX + 7, bubbleY + 4, 2, 3);
      ctx.fillRect(bubbleX + 5, bubbleY + 7, 2, 2);
      ctx.fillRect(bubbleX + 5, bubbleY + 10, 2, 2);
    } else {
      ctx.fillRect(bubbleX + 5, bubbleY + 2, 2, 7);
      ctx.fillRect(bubbleX + 5, bubbleY + 10, 2, 2);
    }
  }
}

function drawCounter(ctx, l) {
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(0, l.counterY, game.width, 14);
  ctx.fillStyle = '#a8743f';
  ctx.fillRect(0, l.counterY, game.width, 3);
  ctx.fillStyle = '#5e3a1a';
  ctx.fillRect(0, l.counterY + 14, game.width, game.height - l.counterY - 14);
  ctx.fillStyle = '#4e3016';
  for (let x = 0; x < game.width; x += 18) ctx.fillRect(x, l.counterY + 14, 1, game.height);
}

function drawGlass(ctx, l) {
  const g = l.glass;
  const slide = refill > 0 ? Math.round((refill / REFILL_DURATION) * 60) : 0;
  const x = g.x + slide;
  const tilt = holding && refill === 0 && state === 'playing' ? -4 : 0;
  const y = g.y + tilt;
  // Verre
  ctx.fillStyle = 'rgba(220, 240, 250, 0.25)';
  ctx.fillRect(x, y, g.w, g.h);
  // Liquide
  const level = refill > 0 ? 1 : Math.max(0, glassLevel);
  const liquidHeight = Math.round((g.h - 6) * level);
  ctx.fillStyle = '#d4881e';
  ctx.fillRect(x + 3, y + g.h - 3 - liquidHeight, g.w - 6, liquidHeight);
  ctx.fillStyle = '#f3efe6';
  if (liquidHeight > 4) ctx.fillRect(x + 3, y + g.h - 3 - liquidHeight, g.w - 6, 4);
  // Bords et reflet
  ctx.fillStyle = '#cfe3ea';
  ctx.fillRect(x, y, 2, g.h);
  ctx.fillRect(x + g.w - 2, y, 2, g.h);
  ctx.fillRect(x, y + g.h - 2, g.w, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(x + 6, y + 6, 3, g.h - 20);
}

// ---------- Scène ----------

export const barScene = {
  enter() {
    state = 'playing';
    timeLeft = GAME_DURATION;
    glasses = 0;
    glassLevel = 1;
    refill = 0;
    holding = false;
    caughtFlash = 0;
    twoPintsShown = false;
    celebrationFlash = 0;
    noe = { mode: 'back', timer: randomBetween(2, 3) };
    ui.showHud({ title: DOORS[5].name, info: hudInfo(), onBack: () => game.go('hub', { door: '5' }) });
    ui.showHoldAction('Boire', setHolding);
    ui.pop('Maintiens pour boire');
  },

  exit() {
    state = 'quit';
    holding = false;
    ui.hideHud();
    ui.hideAction();
    ui.hideScreen();
    ui.hidePrize();
  },

  pointerDown() {
    setHolding(true);
  },

  pointerUp() {
    setHolding(false);
  },

  update(dt) {
    time += dt;
    caughtFlash = Math.max(0, caughtFlash - dt);
    celebrationFlash = Math.max(0, celebrationFlash - dt);
    if (state !== 'playing') return;
    timeLeft -= dt;
    updateNoe(dt);
    if (noe.mode === 'watching') noe.age += dt;
    drink(dt);
    ui.setHudInfo(hudInfo());
    if (noeSeesYou()) finish(true);
    else if (timeLeft <= 0) {
      timeLeft = 0;
      finish(false);
    }
  },

  draw(ctx) {
    const l = layout();
    drawBarRoom(ctx, l);
    drawNoe(ctx, l);
    drawCounter(ctx, l);
    drawGlass(ctx, l);
    if (celebrationFlash > 0) {
      ctx.fillStyle = `rgba(255, 207, 74, ${celebrationFlash * 0.4})`;
      ctx.fillRect(0, 0, game.width, game.height);
    }
    if (caughtFlash > 0) {
      ctx.fillStyle = `rgba(233, 79, 100, ${caughtFlash * 0.5})`;
      ctx.fillRect(0, 0, game.width, game.height);
    }
  },
};
