// Écran « +1 bodycount » : Sam et la personne se rapprochent, un rideau tombe… censuré.
// Pour Loline après la tâche, la même scène se joue comme un souvenir, dans une bulle au-dessus de Sam.

import { game } from '../game.js';
import { drawSprite, girlFrames, HEART } from '../pixel.js';
import { character, CHARACTER_SIZE } from '../characters.js';
import * as ui from '../ui.js';
import { sfx, playSound } from '../audio.js';
import { music } from '../music.js';
import { save, persist, bodycount, BODYCOUNT_KEYS } from '../storage.js';
import { DOORS, NPCS, CHAPEL, COUNTER_NAME, BODYCOUNT_TEXT, MEMORY } from '../content.js';
import { unlockTrophy } from '../trophies.js';
import { drawChapelScenery, drawDivineLight } from './rooms.js';

const SCALE = 4;
const APPROACH_END = 1.4; // les deux persos se rejoignent
const CURTAIN_DOWN = 1.9; // le rideau est tombé
const CURTAIN_UP = 4.2; // le rideau se relève
const MEMORY_INTRO = 1.6; // le temps que les bulles montent et que le souvenir s'ouvre
const LOLINE_PALETTE = { h: '#3b2416', s: '#e8b48a', e: '#1b1b2a', t: '#e94f64', l: '#7a2a4a', b: '#f2f2f2' };
const LOLINE_FRAMES = girlFrames();

let partner = null;
let returnScene = 'hub';
let returnParams = {};
let again = false; // rebelote dans la chapelle : ne compte pas de bodycount
let memory = false; // Loline après la tâche : un souvenir
let sceneTime = 0; // depuis l'entrée dans la scène
let time = 0; // horloge de la scène de ken (décalée pendant l'intro du souvenir)
let kenCanvas = null; // la scène de ken, dessinée à part pour la mettre dans la bulle
let hearts = [];
let revealed = false;
let lastBoing = 0;

function partnerFor(params) {
  if (params.key === 'loline') {
    return {
      name: NPCS.a.name,
      color: '#7a2a4a',
      draw: (ctx, x, feetY, flip) => {
        const height = LOLINE_FRAMES[0].length * 5;
        drawSprite(ctx, LOLINE_FRAMES[0], LOLINE_PALETTE, x - 25, feetY - height, { scale: 5, flip });
      },
    };
  }
  const door = DOORS[params.door];
  return {
    name: door.hostName,
    color: '#3a1f3a',
    draw: (ctx, x, feetY, flip) => {
      const sprite = character(door.host);
      drawSprite(ctx, sprite.rows, sprite.palette, x - (CHARACTER_SIZE.width * SCALE) / 2, feetY - CHARACTER_SIZE.height * SCALE, { scale: SCALE, flip });
    },
  };
}

function drawSam(ctx, x, feetY) {
  const sprite = character('sam');
  drawSprite(ctx, sprite.rows, sprite.palette, x - (CHARACTER_SIZE.width * SCALE) / 2, feetY - CHARACTER_SIZE.height * SCALE, { scale: SCALE });
}

const easeOut = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

// ---------- Déroulé ----------

function reveal() {
  revealed = true;
  ui.hideStamp();
  sfx.win();
  if (again) {
    save.secondStain = true;
    persist();
    unlockTrophy('sin'); // annoncé en revenant dans la chapelle
    ui.showPrize(CHAPEL.againTitle, CHAPEL.againSubtitle);
  } else if (memory) {
    ui.showPrize(MEMORY.title(partner.name), `${MEMORY.label} · ${COUNTER_NAME} ${bodycount()}/${BODYCOUNT_KEYS.length}`);
  } else {
    ui.showPrize(BODYCOUNT_TEXT(partner.name), `${COUNTER_NAME} ${bodycount()}/${BODYCOUNT_KEYS.length}`);
  }
  if (!memory) for (let i = 0; i < 40; i++) spawnHeart(game.width / 2, game.height * 0.55, true);
  setTimeout(() => {
    if (game.currentName === 'bodycount') ui.showAction('Continuer', () => game.go(returnScene, returnParams));
  }, 1200);
}

function spawnHeart(x, y, burst = false) {
  const angle = Math.random() * Math.PI * 2;
  const speed = burst ? 40 + Math.random() * 80 : 10 + Math.random() * 15;
  hearts.push({
    x,
    y,
    vx: burst ? Math.cos(angle) * speed : (Math.random() - 0.5) * 10,
    vy: burst ? Math.sin(angle) * speed - 20 : -speed,
    life: 0,
    duration: 1.2 + Math.random() * 1.2,
  });
}

// ---------- Dessin ----------

function drawCurtain(ctx, progress, shake) {
  const height = Math.round(game.height * 0.78 * progress);
  if (height <= 0) return;
  const x = shake;
  ctx.fillStyle = '#b8324a';
  ctx.fillRect(x, 0, game.width, height);
  ctx.fillStyle = '#9a2840';
  for (let fold = 6; fold < game.width; fold += 14) ctx.fillRect(x + fold, 0, 4, height);
  // Bas du rideau en festons
  ctx.fillStyle = '#ffcf4a';
  ctx.fillRect(x, height - 3, game.width, 3);
  for (let i = 0; i < game.width; i += 12) ctx.fillRect(x + i + 3, height, 6, 3);
}

// ---------- Scène ----------

export const bodycountScene = {
  enter(params) {
    partner = partnerFor(params);
    again = Boolean(params.again);
    memory = Boolean(params.memory);
    sceneTime = 0;
    returnScene = again ? 'chapel' : 'hub';
    if (again) returnParams = { afterKen: true };
    else returnParams = params.key === 'loline' ? { afterBodycount: true } : { door: params.door, afterBodycount: true };
    time = memory ? -MEMORY_INTRO : 0;
    hearts = [];
    revealed = false;
    lastBoing = 0;
    ui.hideHud();
    // Avec Loline (souvenir ou rebelote), on est dans la chapelle : on garde sa musique
    if (memory || again) music.play('chapel');
    playSound('bodycount');
  },

  exit() {
    ui.hidePrize();
    ui.hideStamp();
    ui.hideAction();
  },

  update(dt) {
    const before = time;
    time += dt;
    sceneTime += dt;

    if (before < CURTAIN_DOWN && time >= CURTAIN_DOWN) ui.showStamp('Censuré');
    if (time > CURTAIN_DOWN && time < CURTAIN_UP && time - lastBoing > 0.32) {
      lastBoing = time;
      sfx.boing();
    }
    if (before < CURTAIN_UP && time >= CURTAIN_UP) reveal();

    if (time > 0 && time < CURTAIN_UP && Math.random() < dt * (time > CURTAIN_DOWN ? 25 : 6)) {
      spawnHeart(game.width / 2 + (Math.random() - 0.5) * 80, game.height * 0.6);
    }
    for (const heart of hearts) {
      heart.life += dt;
      heart.x += heart.vx * dt;
      heart.y += heart.vy * dt;
    }
    hearts = hearts.filter((heart) => heart.life < heart.duration);
  },

  draw(ctx) {
    if (!memory) {
      drawKen(ctx);
      return;
    }
    if (!kenCanvas || kenCanvas.width !== game.width || kenCanvas.height !== game.height) {
      kenCanvas = document.createElement('canvas');
      kenCanvas.width = game.width;
      kenCanvas.height = game.height;
    }
    const kenCtx = kenCanvas.getContext('2d');
    kenCtx.imageSmoothingEnabled = false;
    drawKen(kenCtx);
    drawMemory(ctx);
  },
};

// ---------- Le souvenir ----------

// Une bulle de pensée : un nuage fait de cercles.
function cloudPath(ctx, cx, cy, w, h) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
  const puffs = 10;
  for (let i = 0; i < puffs; i++) {
    const angle = (i / puffs) * Math.PI * 2;
    const px = cx + Math.cos(angle) * (w / 2 - 6);
    const py = cy + Math.sin(angle) * (h / 2 - 6);
    ctx.moveTo(px + 14, py);
    ctx.arc(px, py, 14, 0, Math.PI * 2);
  }
}

function drawMemory(ctx) {
  // Fond rêveur
  ctx.fillStyle = '#231d36';
  ctx.fillRect(0, 0, game.width, game.height);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  for (let i = 0; i < 30; i++) {
    const x = (i * 53) % game.width;
    const y = (i * 97 + sceneTime * 6) % game.height;
    ctx.fillRect(x, game.height - y, 1, 1);
  }

  // Sam en bas, qui se remémore
  const samX = Math.round(game.width * 0.28);
  const samFeet = game.height + 8; // un peu coupé en bas, la bulle prend la place
  const sway = Math.round(Math.sin(sceneTime * 1.5) * 1);
  drawSam(ctx, samX, samFeet + sway);
  const headX = samX + 14;
  const headY = samFeet - CHARACTER_SIZE.height * SCALE - 4;

  // Le nuage du souvenir
  const cloud = { cx: game.width / 2, cy: game.height * 0.43, w: game.width - 24, h: game.height * 0.37 };
  const grow = easeOut((sceneTime - 0.9) / 0.6);

  // Les petites bulles qui montent de sa tête
  const bubbles = [
    { t: 0.1, r: 3, x: headX + 6, y: headY - 6 },
    { t: 0.4, r: 5, x: headX + 14, y: headY - 20 },
    { t: 0.7, r: 8, x: headX + 22, y: headY - 38 },
  ];
  for (const bubble of bubbles) {
    const appear = easeOut((sceneTime - bubble.t) / 0.3);
    if (appear <= 0) continue;
    const bob = Math.sin(sceneTime * 2 + bubble.r) * 1.5;
    ctx.fillStyle = 'rgba(246, 240, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(bubble.x, bubble.y + bob, bubble.r * appear, 0, Math.PI * 2);
    ctx.fill();
  }
  if (grow <= 0) return;

  ctx.save();
  ctx.translate(cloud.cx, cloud.cy);
  ctx.scale(grow, grow);
  ctx.translate(-cloud.cx, -cloud.cy);
  // Bord blanc du nuage
  ctx.fillStyle = '#f6f0ff';
  cloudPath(ctx, cloud.cx, cloud.cy, cloud.w + 6, cloud.h + 6);
  ctx.fill();
  // Le souvenir à l'intérieur, en plus petit et un peu passé
  ctx.save();
  cloudPath(ctx, cloud.cx, cloud.cy, cloud.w, cloud.h);
  ctx.clip();
  // On cadre la scène autour des deux persos, sans la déformer
  const sourceH = game.width * (cloud.h / cloud.w);
  const sourceY = game.height * 0.72 - sourceH * 0.9; // assez haut pour voir la croix et l'autel
  ctx.drawImage(kenCanvas, 0, sourceY, game.width, sourceH, cloud.cx - cloud.w / 2, cloud.cy - cloud.h / 2, cloud.w, cloud.h);
  ctx.fillStyle = 'rgba(255, 214, 170, 0.22)'; // teinte sépia
  ctx.fillRect(0, 0, game.width, game.height);
  // Halo blanc sur les bords, comme un rêve
  const haze = ctx.createRadialGradient(cloud.cx, cloud.cy, cloud.h * 0.25, cloud.cx, cloud.cy, cloud.w * 0.6);
  haze.addColorStop(0, 'rgba(255, 255, 255, 0)');
  haze.addColorStop(1, 'rgba(255, 255, 255, 0.55)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, game.width, game.height);
  ctx.restore();
  ctx.restore();
}

// ---------- La scène de ken ----------

function drawKen(ctx) {
  {
    const floorY = Math.round(game.height * 0.72);
    // Avec Loline après la tâche (souvenir ou rebelote), ça se passe dans la chapelle
    const inChapel = memory || again;
    if (inChapel) {
      drawChapelScenery(ctx, sceneTime);
    } else {
      // Fond tamisé
      ctx.fillStyle = partner.color;
      ctx.fillRect(0, 0, game.width, game.height);
      ctx.fillStyle = 'rgba(233, 79, 100, 0.15)';
      for (let y = 0; y < game.height; y += 20) ctx.fillRect(0, y, game.width, 10);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(0, floorY, game.width, game.height - floorY);
    }

    // Les deux se rapprochent
    const approach = easeOut(time / APPROACH_END);
    const gap = revealed ? 22 : 70 - approach * 48;
    const hop = revealed ? Math.round(Math.abs(Math.sin(time * 6)) * 5) : 0;
    drawSam(ctx, game.width / 2 - gap, floorY - hop);
    partner.draw(ctx, game.width / 2 + gap, floorY, true);
    if (inChapel) drawDivineLight(ctx, game.width / 2, floorY, 1, sceneTime);

    // Rideau qui tombe puis remonte, et qui tremble pendant…
    const down = easeOut((time - APPROACH_END) / (CURTAIN_DOWN - APPROACH_END));
    const up = easeOut((time - CURTAIN_UP) / 0.5);
    const shake = time > CURTAIN_DOWN && time < CURTAIN_UP ? Math.round(Math.sin(time * 30) * 2) : 0;
    drawCurtain(ctx, Math.max(0, down - up), shake);

    for (const heart of hearts) {
      ctx.globalAlpha = 1 - heart.life / heart.duration;
      drawSprite(ctx, HEART, { r: '#ff5a7a' }, heart.x - 3, heart.y - 3);
    }
    ctx.globalAlpha = 1;
  }
}
