// Duel de frisbee contre Nico : premier à 5 points.
// Lancer : glisser le doigt vers le haut. Rattraper : glisser à gauche ou à droite.

import { game } from '../game.js';
import { drawSprite, PERSON_FRAMES, HERO_PALETTE } from '../pixel.js';
import * as ui from '../ui.js';
import { sfx } from '../audio.js';
import { save, persist, gainBodycount } from '../storage.js';
import { FRISBEE, DOORS } from '../content.js';

const WINNING_SCORE = 5;
const FIELD_MARGIN = 10;
const CATCH_RADIUS = 13;
const SAM_SPEED = 135;
const NICO_BASE_SPEED = 58;
const NICO_REACTION = 0.18;
const POINT_PAUSE = 1.1;
const SCALE = 2;

const NICO_PALETTE = { h: '#2b1d14', p: '#2b1d14', s: '#e0a77c', e: '#1b1b2a', t: '#27ae60', l: '#2b2f4a', b: '#f2f2f2' };

let phase = 'aim'; // aim → toNico → nicoWindup → toSam → point → …
let phaseTime = 0;
let scores = { sam: 0, nico: 0 };
let sam = { x: 0, y: 0 };
let nico = { x: 0, y: 0 };
let disc = null;
let swipe = null;
let fingerX = null;
let nextServer = 'sam';
let time = 0;

function setPhase(next) {
  phase = next;
  phaseTime = 0;
}

function hudInfo() {
  return `Toi ${scores.sam} – ${scores.nico} ${FRISBEE.rival}`;
}

const fieldLeft = () => FIELD_MARGIN;
const fieldRight = () => game.width - FIELD_MARGIN;

// ---------- Trajectoire ----------

function launch(from, toX, toY, duration, curve, thrower) {
  disc = {
    from: { x: from.x, y: from.y },
    to: { x: toX, y: toY },
    control: { x: (from.x + toX) / 2 + curve, y: (from.y + toY) / 2 },
    t: 0,
    duration,
    thrower,
  };
  sfx.whoosh();
}

function discPosition() {
  const t = disc.t;
  const a = (1 - t) * (1 - t);
  const b = 2 * (1 - t) * t;
  const c = t * t;
  return {
    x: a * disc.from.x + b * disc.control.x + c * disc.to.x,
    y: a * disc.from.y + b * disc.control.y + c * disc.to.y,
    height: Math.sin(Math.PI * t) * 22,
  };
}

// ---------- Points ----------

function scorePoint(winner, message) {
  scores[winner]++;
  ui.setHudInfo(hudInfo());
  if (winner === 'sam') {
    sfx.hit(true);
    ui.pop(message, 'perfect');
  } else {
    sfx.miss();
    ui.pop(message, 'bad');
  }
  disc = null;
  nextServer = winner === 'sam' ? 'nico' : 'sam';
  if (scores[winner] >= WINNING_SCORE) {
    setPhase('over');
    setTimeout(() => finish(winner === 'sam'), 900);
  } else {
    setPhase('point');
  }
}

function startServe() {
  if (nextServer === 'sam') setPhase('aim');
  else setPhase('nicoWindup');
}

// Nico vise loin de Sam, avec un effet.
function nicoThrow() {
  const minDistance = 34;
  let targetX = fieldLeft() + 8 + Math.random() * (fieldRight() - fieldLeft() - 16);
  if (Math.abs(targetX - sam.x) < minDistance) targetX = sam.x + (targetX < sam.x ? -minDistance : minDistance);
  targetX = Math.min(fieldRight() - 8, Math.max(fieldLeft() + 8, targetX));
  const rally = scores.sam + scores.nico;
  const duration = Math.max(0.85, 1.35 - rally * 0.04);
  const curve = (Math.random() < 0.5 ? -1 : 1) * (15 + Math.random() * 30);
  launch(nico, targetX, sam.y, duration, curve, 'nico');
  setPhase('toSam');
}

function samThrow(dx, swipeDuration) {
  const targetX = sam.x + dx * 1.1;
  const duration = Math.min(1.3, Math.max(0.75, 0.6 + swipeDuration));
  launch(sam, targetX, nico.y, duration, -dx * 0.2, 'sam');
  setPhase('toNico');
}

function landDisc() {
  const landingX = disc.to.x;
  if (disc.thrower === 'sam') {
    if (landingX < fieldLeft() || landingX > fieldRight()) return scorePoint('nico', 'Dehors !');
    if (Math.abs(nico.x - landingX) <= CATCH_RADIUS) {
      sfx.catchDisc();
      disc = null;
      setPhase('nicoWindup');
      return;
    }
    return scorePoint('sam', 'Point !');
  }
  if (Math.abs(sam.x - landingX) <= CATCH_RADIUS) {
    sfx.catchDisc();
    ui.pop('Attrapé', 'good');
    disc = null;
    setPhase('aim');
    return;
  }
  scorePoint('nico', `Point ${FRISBEE.rival}`);
}

async function finish(won) {
  const conceded = scores.nico;
  const firstTime = won && gainBodycount('frisbee');
  if (won) {
    if (save.best.frisbee === null || conceded < save.best.frisbee) save.best.frisbee = conceded;
    persist();
    sfx.win();
  } else {
    sfx.lose();
  }
  const choice = await ui.showScreen({
    title: won ? `${FRISBEE.rival} au tapis` : `${FRISBEE.rival} gagne`,
    body: `<span class="big-number">${scores.sam} – ${scores.nico}</span>${won ? (firstTime ? '+1 bodycount.' : 'Encore une leçon de frisbee.') : 'Il veut sa revanche… enfin, toi surtout.'}`,
    buttons: [
      { label: won ? 'Retour à la carte' : 'Revanche', value: won ? 'hub' : 'again', primary: true },
      { label: won ? 'Rejouer' : 'Retour à la carte', value: won ? 'again' : 'hub' },
    ],
  });
  if (choice === 'again') game.go('frisbee');
  else game.go('hub', { door: '4', justFinished: firstTime });
}

// ---------- Dessin ----------

function drawField(ctx) {
  ctx.fillStyle = '#4e9a52';
  ctx.fillRect(0, 0, game.width, game.height);
  ctx.fillStyle = '#56a35a';
  for (let y = 0; y < game.height; y += 28) ctx.fillRect(0, y, game.width, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(fieldLeft() - 1, 30, 1, game.height - 50);
  ctx.fillRect(fieldRight(), 30, 1, game.height - 50);
  ctx.fillRect(fieldLeft() - 1, game.height / 2, fieldRight() - fieldLeft() + 2, 1);
}

function drawPlayer(ctx, palette, player, moving) {
  const frame = moving ? Math.floor(time * 10) % 2 : 0;
  const width = PERSON_FRAMES[0][0].length * SCALE;
  const height = PERSON_FRAMES[0].length * SCALE;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(Math.round(player.x - 8), Math.round(player.y + 2), 16, 3);
  drawSprite(ctx, PERSON_FRAMES[frame], palette, player.x - width / 2, player.y - height + 3, { scale: SCALE });
}

function drawDiscAt(ctx, x, y, height) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(Math.round(x - 5), Math.round(y), 10, 3);
  const size = 10 + Math.round(height / 6);
  const discY = Math.round(y - 6 - height);
  ctx.fillStyle = '#e94f64';
  ctx.fillRect(Math.round(x - size / 2), discY, size, 4);
  ctx.fillRect(Math.round(x - size / 2 + 2), discY - 1, size - 4, 6);
  ctx.fillStyle = '#ffffff';
  const spin = Math.floor(time * 20) % 3;
  ctx.fillRect(Math.round(x - size / 2 + 2 + spin * 2), discY + 1, 2, 1);
}

function drawAimHint(ctx) {
  const y = Math.round(sam.y - 46 - (phaseTime * 30) % 18);
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#ffcf4a';
  ctx.fillRect(sam.x - 1, y, 3, 14);
  ctx.fillRect(sam.x - 4, y + 3, 9, 2);
  ctx.fillRect(sam.x - 3, y + 1, 7, 2);
  ctx.globalAlpha = 1;
}

// ---------- Scène ----------

export const frisbeeScene = {
  enter() {
    scores = { sam: 0, nico: 0 };
    sam = { x: game.width / 2, y: game.height - 80 };
    nico = { x: game.width / 2, y: 84 };
    disc = null;
    swipe = null;
    fingerX = null;
    nextServer = 'sam';
    setPhase('aim');
    ui.showHud({ title: 'Frisbee', info: hudInfo(), onBack: () => game.go('hub', { door: '4' }) });
    ui.pop('Glisse vers le haut');
  },

  exit() {
    phase = 'quit';
    ui.hideHud();
    ui.hideScreen();
  },

  pointerDown(x, y) {
    fingerX = x;
    if (phase === 'aim') swipe = { x, y, start: performance.now() };
  },

  pointerMove(x) {
    if (fingerX !== null) fingerX = x;
  },

  pointerUp(x, y) {
    fingerX = null;
    if (phase !== 'aim' || !swipe) return;
    const dy = swipe.y - y;
    const dx = x - swipe.x;
    const duration = (performance.now() - swipe.start) / 1000;
    swipe = null;
    if (dy < 20) return; // pas un vrai lancer
    samThrow(dx, duration);
  },

  update(dt) {
    time += dt;
    phaseTime += dt;

    if (disc) {
      disc.t = Math.min(1, disc.t + dt / disc.duration);
      if (disc.t >= 1) landDisc();
    }

    // Nico court vers le point de chute
    if (phase === 'toNico' && disc && phaseTime > NICO_REACTION) {
      const speed = NICO_BASE_SPEED + scores.sam * 6;
      const targetX = Math.min(fieldRight(), Math.max(fieldLeft(), disc.to.x));
      const step = Math.sign(targetX - nico.x) * Math.min(Math.abs(targetX - nico.x), speed * dt);
      nico.x += step;
    }

    // Sam suit le doigt
    if (phase === 'toSam' && fingerX !== null) {
      const step = Math.sign(fingerX - sam.x) * Math.min(Math.abs(fingerX - sam.x), SAM_SPEED * dt);
      sam.x = Math.min(fieldRight() - 4, Math.max(fieldLeft() + 4, sam.x + step));
    }

    if (phase === 'nicoWindup' && phaseTime > 0.7) nicoThrow();
    if (phase === 'point' && phaseTime > POINT_PAUSE) startServe();
  },

  draw(ctx) {
    drawField(ctx);
    drawPlayer(ctx, NICO_PALETTE, nico, phase === 'toNico');
    drawPlayer(ctx, HERO_PALETTE, sam, phase === 'toSam' && fingerX !== null);

    if (disc) {
      const position = discPosition();
      drawDiscAt(ctx, position.x, position.y, position.height);
    } else if (phase === 'aim') {
      drawDiscAt(ctx, sam.x + 10, sam.y - 8, 0);
      drawAimHint(ctx);
    } else if (phase === 'nicoWindup') {
      const swing = Math.sin(phaseTime * 12) * 4;
      drawDiscAt(ctx, nico.x + 10 + swing, nico.y - 8, 0);
    }
  },
};
