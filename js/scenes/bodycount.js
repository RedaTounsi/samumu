// Écran « +1 bodycount » : Sam et la personne se rapprochent, un rideau tombe… censuré.

import { game } from '../game.js';
import { drawSprite, girlFrames, HEART } from '../pixel.js';
import { character, CHARACTER_SIZE } from '../characters.js';
import * as ui from '../ui.js';
import { sfx } from '../audio.js';
import { save, persist, bodycount, BODYCOUNT_KEYS } from '../storage.js';
import { DOORS, NPCS, CHAPEL, COUNTER_NAME, BODYCOUNT_TEXT } from '../content.js';

const SCALE = 4;
const APPROACH_END = 1.4; // les deux persos se rejoignent
const CURTAIN_DOWN = 1.9; // le rideau est tombé
const CURTAIN_UP = 4.2; // le rideau se relève
const LOLINE_PALETTE = { h: '#3b2416', s: '#e8b48a', e: '#1b1b2a', t: '#e94f64', l: '#7a2a4a', b: '#f2f2f2' };
const LOLINE_FRAMES = girlFrames();

let partner = null;
let returnScene = 'hub';
let returnParams = {};
let again = false; // rebelote dans la chapelle : ne compte pas de bodycount
let time = 0;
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
    ui.showPrize(CHAPEL.againTitle, CHAPEL.againSubtitle);
  } else {
    ui.showPrize(BODYCOUNT_TEXT(partner.name), `${COUNTER_NAME} ${bodycount()}/${BODYCOUNT_KEYS.length}`);
  }
  for (let i = 0; i < 40; i++) spawnHeart(game.width / 2, game.height * 0.55, true);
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
    returnScene = again ? 'chapel' : 'hub';
    if (again) returnParams = { afterKen: true };
    else returnParams = params.key === 'loline' ? { afterBodycount: true } : { door: params.door, afterBodycount: true };
    time = 0;
    hearts = [];
    revealed = false;
    lastBoing = 0;
    ui.hideHud();
  },

  exit() {
    ui.hidePrize();
    ui.hideStamp();
    ui.hideAction();
  },

  update(dt) {
    const before = time;
    time += dt;

    if (before < CURTAIN_DOWN && time >= CURTAIN_DOWN) ui.showStamp('Censuré');
    if (time > CURTAIN_DOWN && time < CURTAIN_UP && time - lastBoing > 0.32) {
      lastBoing = time;
      sfx.boing();
    }
    if (before < CURTAIN_UP && time >= CURTAIN_UP) reveal();

    if (time < CURTAIN_UP && Math.random() < dt * (time > CURTAIN_DOWN ? 25 : 6)) {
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
    // Fond tamisé
    ctx.fillStyle = partner.color;
    ctx.fillRect(0, 0, game.width, game.height);
    ctx.fillStyle = 'rgba(233, 79, 100, 0.15)';
    for (let y = 0; y < game.height; y += 20) ctx.fillRect(0, y, game.width, 10);
    const floorY = Math.round(game.height * 0.72);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(0, floorY, game.width, game.height - floorY);

    // Les deux se rapprochent
    const approach = easeOut(time / APPROACH_END);
    const gap = revealed ? 22 : 70 - approach * 48;
    const hop = revealed ? Math.round(Math.abs(Math.sin(time * 6)) * 5) : 0;
    drawSam(ctx, game.width / 2 - gap, floorY - hop);
    partner.draw(ctx, game.width / 2 + gap, floorY, true);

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
  },
};
