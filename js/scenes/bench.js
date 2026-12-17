// La Fonte : développé couché. Appuyer quand le curseur est dans la zone verte.

import { game } from '../game.js';
import * as ui from '../ui.js';
import { sfx } from '../audio.js';
import { save, persist } from '../storage.js';

const START_WEIGHT = 60;
const WEIGHT_STEP = 10;
const GOAL_WEIGHT = 140;
const MAX_STRIKES = 3;
const LIFT_DURATION = 0.55;
const LOWER_DURATION = 0.4;
const FAIL_DURATION = 1.0;

let state = 'ready';
let stateTime = 0;
let weight = START_WEIGHT;
let bestLift = 0;
let strikes = 0;
let cursor = 0; // 0 → 1 de bas en haut de la jauge
let cursorDirection = 1;
let zoneCenter = 0.5;
let zoneSize = 0.3;
let goalReachedNow = false;
let time = 0;

function level() {
  return (weight - START_WEIGHT) / WEIGHT_STEP;
}

function cursorSpeed() {
  return 0.55 + level() * 0.12; // hauteurs de jauge par seconde
}

function newZone() {
  zoneSize = Math.max(0.09, 0.32 - level() * 0.03);
  const margin = zoneSize / 2 + 0.05;
  zoneCenter = margin + Math.random() * (1 - margin * 2);
}

function hudInfo() {
  return `${weight} kg · Essais ${MAX_STRIKES - strikes}`;
}

function setState(next) {
  state = next;
  stateTime = 0;
}

// ---------- Actions ----------

function push() {
  if (state !== 'ready') return;
  const offset = Math.abs(cursor - zoneCenter);
  if (offset <= zoneSize / 2) {
    sfx.lift();
    ui.pop(offset < 0.025 ? 'Propre !' : 'Validé', offset < 0.025 ? 'perfect' : 'good');
    setState('lifting');
  } else {
    sfx.miss();
    ui.pop('Bloqué', 'bad');
    strikes++;
    ui.setHudInfo(hudInfo());
    setState('failing');
  }
}

function onLifted() {
  bestLift = Math.max(bestLift, weight);
  sfx.clank();
  if (weight >= GOAL_WEIGHT && !save.done.gym) {
    save.done.gym = true;
    goalReachedNow = true;
    persist();
    sfx.win();
    ui.pop(`${weight} kg !`, 'big perfect');
  }
  weight += WEIGHT_STEP;
  ui.setHudInfo(hudInfo());
  setState('lowering');
}

async function finish() {
  setState('over');
  ui.hideAction();
  const record = bestLift > save.best.gym;
  save.best.gym = Math.max(save.best.gym, bestLift);
  persist();
  if (save.done.gym) sfx.win();
  else sfx.lose();

  const message = bestLift >= GOAL_WEIGHT
    ? (goalReachedNow ? 'Sceau de la salle obtenu.' : 'Toujours aussi solide.')
    : `Encore ${GOAL_WEIGHT - bestLift} kg pour le sceau.`;
  const choice = await ui.showScreen({
    title: bestLift >= GOAL_WEIGHT ? 'Séance validée' : 'Fin de série',
    body: `Charge max\n<span class="big-number">${bestLift} kg</span>${record && bestLift ? 'Nouveau record\n' : ''}\n${message}`,
    buttons: [
      { label: 'Retour à la carte', value: 'hub', primary: true },
      { label: 'Nouvelle série', value: 'again' },
    ],
  });
  if (choice === 'again') game.go('bench', { door: '3' });
  else game.go('hub', { door: '3', justFinished: goalReachedNow });
}

// ---------- Dessin ----------

function layout() {
  const floorY = Math.round(game.height * 0.66);
  const benchTop = floorY - 22;
  const shoulder = { x: 60, y: benchTop - 7 };
  return { floorY, benchTop, shoulder, barLow: benchTop - 16, barHigh: benchTop - 46 };
}

const easeOut = (t) => 1 - (1 - t) * (1 - t);

function barPosition(l) {
  const travel = l.barLow - l.barHigh;
  if (state === 'lifting') return l.barLow - travel * easeOut(Math.min(1, stateTime / LIFT_DURATION));
  if (state === 'lowering') return l.barHigh + travel * easeOut(Math.min(1, stateTime / LOWER_DURATION));
  if (state === 'failing') {
    const t = stateTime / FAIL_DURATION;
    const rise = t < 0.5 ? easeOut(t * 2) * 0.35 : 0.35 * (1 - easeOut((t - 0.5) * 2));
    return l.barLow - travel * rise + Math.sin(stateTime * 60) * (t < 0.6 ? 1 : 0);
  }
  return l.barLow;
}

function drawRoom(ctx, l) {
  ctx.fillStyle = '#1d1a2b';
  ctx.fillRect(0, 0, game.width, l.floorY);
  ctx.fillStyle = '#252238';
  for (let x = 0; x < game.width; x += 24) ctx.fillRect(x, 0, 12, l.floorY);
  // Miroir et néon
  ctx.fillStyle = '#2f3a52';
  ctx.fillRect(14, 40, 110, 70);
  ctx.fillStyle = '#3c4a66';
  ctx.fillRect(18, 44, 30, 62);
  ctx.fillStyle = '#e94f64';
  ctx.fillRect(14, 36, 110, 2);
  // Sol
  ctx.fillStyle = '#2a2430';
  ctx.fillRect(0, l.floorY, game.width, game.height - l.floorY);
  ctx.fillStyle = '#33293a';
  for (let x = 0; x < game.width; x += 16) ctx.fillRect(x, l.floorY, 1, game.height - l.floorY);
}

function drawBench(ctx, l) {
  ctx.fillStyle = '#6d6a7c';
  ctx.fillRect(40, l.benchTop + 4, 3, l.floorY - l.benchTop - 4);
  ctx.fillRect(104, l.benchTop + 4, 3, l.floorY - l.benchTop - 4);
  ctx.fillRect(34, l.floorY - 2, 15, 2);
  ctx.fillRect(98, l.floorY - 2, 15, 2);
  ctx.fillStyle = '#b8324a';
  ctx.fillRect(30, l.benchTop, 84, 5);
  ctx.fillStyle = '#d94a62';
  ctx.fillRect(30, l.benchTop, 84, 1);
  // Montants du rack
  ctx.fillStyle = '#4a4758';
  ctx.fillRect(50, l.barHigh - 10, 3, l.floorY - l.barHigh + 10);
  ctx.fillRect(46, l.barHigh + 2, 8, 2);
}

function drawLifter(ctx, l, barY) {
  const strain = state === 'failing' || (state === 'lifting' && stateTime < 0.3);
  const skin = strain ? '#8a4a33' : '#6b4430';
  // Jambes
  ctx.fillStyle = '#2b2f4a';
  ctx.fillRect(86, l.benchTop - 9, 18, 6);
  ctx.fillRect(100, l.benchTop - 9, 6, l.floorY - l.benchTop + 7);
  ctx.fillStyle = '#f2f2f2';
  ctx.fillRect(100, l.floorY - 3, 9, 3);
  // Torse
  ctx.fillStyle = '#2f6fd6';
  ctx.fillRect(48, l.benchTop - 11, 40, 11);
  // Tête et casque
  ctx.fillStyle = skin;
  ctx.fillRect(36, l.benchTop - 12, 11, 10);
  ctx.fillStyle = '#141018';
  ctx.fillRect(34, l.benchTop - 12, 4, 10);
  ctx.fillRect(36, l.benchTop - 13, 9, 2);
  ctx.fillStyle = '#e94f64';
  ctx.fillRect(38, l.benchTop - 14, 3, 13);
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(44, l.benchTop - 9, 1, 2);
  // Bras : épaule → coude → barre
  const extension = (l.barLow - barY) / (l.barLow - l.barHigh);
  const elbow = { x: l.shoulder.x + 9 * (1 - extension), y: (l.shoulder.y + barY) / 2 };
  ctx.strokeStyle = skin;
  ctx.lineWidth = 4;
  ctx.lineCap = 'square';
  ctx.beginPath();
  ctx.moveTo(l.shoulder.x, l.shoulder.y);
  ctx.lineTo(elbow.x, elbow.y);
  ctx.lineTo(l.shoulder.x, barY + 2);
  ctx.stroke();
}

function drawBarbell(ctx, l, barY) {
  const x = l.shoulder.x;
  const plates = Math.max(1, Math.round((weight - 20) / 20));
  const colors = ['#d63c3c', '#2f6fd6', '#ffcf4a', '#5fd38d'];
  const radius = 8 + plates * 1.6;
  for (let i = 0; i < plates; i++) {
    const r = radius - i * 1.6;
    ctx.fillStyle = '#0d0c14';
    ctx.beginPath();
    ctx.arc(x, barY, r + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(x, barY, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#c9c7d6';
  ctx.beginPath();
  ctx.arc(x, barY, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawGauge(ctx, l) {
  const x = game.width - 30;
  const top = 34;
  const bottom = l.floorY + 40;
  const height = bottom - top;
  ctx.fillStyle = '#0d0c14';
  ctx.fillRect(x - 2, top - 2, 20, height + 4);
  ctx.fillStyle = '#2a2638';
  ctx.fillRect(x, top, 16, height);

  const zoneTop = bottom - (zoneCenter + zoneSize / 2) * height;
  const zoneHeight = zoneSize * height;
  ctx.fillStyle = state === 'failing' ? '#8a3b4a' : '#3fae6a';
  ctx.fillRect(x, Math.round(zoneTop), 16, Math.round(zoneHeight));
  ctx.fillStyle = '#5fd38d';
  ctx.fillRect(x, Math.round(zoneTop + zoneHeight / 2), 16, 1);

  const cursorY = Math.round(bottom - cursor * height);
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(x - 5, cursorY - 1, 26, 3);
  ctx.beginPath();
  ctx.moveTo(x - 9, cursorY - 4);
  ctx.lineTo(x - 3, cursorY);
  ctx.lineTo(x - 9, cursorY + 4);
  ctx.fill();
}

function drawStrikes(ctx, l) {
  for (let i = 0; i < MAX_STRIKES; i++) {
    const x = 16 + i * 12;
    const y = l.floorY + 14;
    ctx.fillStyle = i < MAX_STRIKES - strikes ? '#ffcf4a' : '#3a3557';
    ctx.fillRect(x, y, 8, 8);
  }
}

// ---------- Scène ----------

function backToMap() {
  game.go('hub', { door: '3' });
}

export const benchScene = {
  enter() {
    weight = START_WEIGHT;
    bestLift = 0;
    strikes = 0;
    cursor = 0;
    cursorDirection = 1;
    goalReachedNow = false;
    newZone();
    setState('ready');
    ui.showHud({ title: 'La Fonte', info: hudInfo(), onBack: backToMap });
    ui.showAction('Pousser', push);
  },

  exit() {
    ui.hideHud();
    ui.hideAction();
    ui.hideScreen();
  },

  pointerDown() {
    push();
  },

  update(dt) {
    time += dt;
    stateTime += dt;
    if (state === 'ready') {
      cursor += cursorDirection * cursorSpeed() * dt;
      if (cursor >= 1) { cursor = 1; cursorDirection = -1; }
      if (cursor <= 0) { cursor = 0; cursorDirection = 1; }
    }
    if (state === 'lifting' && stateTime >= LIFT_DURATION) onLifted();
    if (state === 'lowering' && stateTime >= LOWER_DURATION) {
      newZone();
      setState('ready');
    }
    if (state === 'failing' && stateTime >= FAIL_DURATION) {
      if (strikes >= MAX_STRIKES) finish();
      else {
        newZone();
        setState('ready');
      }
    }
  },

  draw(ctx) {
    const l = layout();
    const barY = barPosition(l);
    drawRoom(ctx, l);
    drawBench(ctx, l);
    drawLifter(ctx, l, barY);
    drawBarbell(ctx, l, barY);
    drawGauge(ctx, l);
    drawStrikes(ctx, l);
  },
};
