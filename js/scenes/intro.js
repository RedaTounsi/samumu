// Écran d'intro avant chaque épreuve : en haut le pote qui t'attend, en bas Sam.

import { game, formatTime } from '../game.js';
import { drawSprite, girlFrames } from '../pixel.js';
import { character, CHARACTER_SIZE } from '../characters.js';
import * as ui from '../ui.js';
import { sfx } from '../audio.js';
import { MUSIC_FILES } from '../audio-files.js';
import { music, SCENE_TRACKS } from '../music.js';
import { save } from '../storage.js';
import { DOORS, COUNTER_NAME } from '../content.js';

const HOST_SCALE = 5;
const SAM_SCALE = 4;
const SLIDE_DURATION = 0.4;
const LOLINE_PALETTE = { h: '#3b2416', s: '#e8b48a', e: '#1b1b2a', t: '#e94f64', l: '#7a2a4a', b: '#f2f2f2' };
const LOLINE_FRAMES = girlFrames();
const HOUSE_COLORS = { club: '#6b3fa0', kart: '#c8463c', gym: '#4a6b8a', frisbee: '#2a9d8f', bar: '#8a5a2b' };

let door = null;
let doorNumber = '1';
let time = 0;

function recordText(key) {
  const best = save.best[key];
  if (key === 'club' && best) return `${best} % de précision`;
  if (key === 'kart' && best) return formatTime(best);
  if (key === 'gym' && best) return `${best} kg`;
  if (key === 'frisbee' && best !== null && best !== undefined) return `gagné en n'encaissant que ${best} point${best > 1 ? 's' : ''}`;
  if (key === 'bar' && best) return `${best} pintes`;
  return '';
}

const easeOut = (t) => 1 - Math.pow(1 - Math.min(1, t), 3);

function layout() {
  const splitY = Math.round(game.height * 0.5);
  return { splitY };
}

async function talk() {
  const lines = door.intro.map((text) => ({ who: door.hostName, text }));
  const record = recordText(door.key);
  const status = [save.done[door.key] ? `${COUNTER_NAME} obtenu` : '', record && `Record : ${record}`].filter(Boolean).join(' · ');
  if (status) lines[lines.length - 1] = { ...lines[lines.length - 1], text: `${lines[lines.length - 1].text}\n${status}` };

  const choice = await ui.dialogue(lines, [
    { label: 'Plus tard', value: false },
    { label: 'C\'est parti', value: true, primary: true },
  ]);
  if (game.currentName !== 'intro') return;
  if (choice) game.go(door.scene, { door: doorNumber });
  else game.go('hub', { door: doorNumber });
}

// ---------- Dessin ----------

function drawTopPanel(ctx, l) {
  const color = HOUSE_COLORS[door.key] || '#3a3557';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, game.width, l.splitY);
  // Bandes en diagonale qui défilent
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  const offset = (time * 20) % 24;
  for (let x = -game.height; x < game.width; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x + offset, 0);
    ctx.lineTo(x + offset + 10, 0);
    ctx.lineTo(x + offset + 10 + l.splitY, l.splitY);
    ctx.lineTo(x + offset + l.splitY, l.splitY);
    ctx.fill();
  }
  // Sol
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, l.splitY - 14, game.width, 14);
}

function drawBottomPanel(ctx, l) {
  ctx.fillStyle = '#1d1a2b';
  ctx.fillRect(0, l.splitY, game.width, game.height - l.splitY);
  ctx.fillStyle = '#252238';
  for (let y = l.splitY + 8; y < game.height; y += 16) ctx.fillRect(0, y, game.width, 1);
  // Séparation en biais, façon face-à-face
  ctx.fillStyle = '#ffcf4a';
  ctx.beginPath();
  ctx.moveTo(0, l.splitY + 6);
  ctx.lineTo(game.width, l.splitY - 6);
  ctx.lineTo(game.width, l.splitY - 2);
  ctx.lineTo(0, l.splitY + 10);
  ctx.fill();
}

function drawCharacter(ctx, sprite, x, feetY, scale, bob) {
  const height = CHARACTER_SIZE.height * scale;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(Math.round(x + 2 * scale), Math.round(feetY - 2), (CHARACTER_SIZE.width - 4) * scale, 4);
  drawSprite(ctx, sprite.rows, sprite.palette, x, feetY - height - bob, { scale });
}

// ---------- Scène ----------

export const introScene = {
  enter(params) {
    doorNumber = params.door;
    door = DOORS[doorNumber];
    time = 0;
    // Musique propre à l'écran si un fichier est configuré, sinon celle de l'épreuve
    const introTrack = `intro${door.key[0].toUpperCase()}${door.key.slice(1)}`;
    const introFile = MUSIC_FILES[introTrack];
    if (introFile && (typeof introFile === 'string' || introFile.file)) music.play(introTrack);
    else if (SCENE_TRACKS[door.scene]) music.play(SCENE_TRACKS[door.scene]);
    ui.hideHud();
    sfx.select();
    setTimeout(() => {
      if (game.currentName !== 'intro') return;
      ui.showVersus(door.hostName, door.name);
      talk();
    }, 350);
  },

  exit() {
    ui.hideVersus();
  },

  update(dt) {
    time += dt;
  },

  draw(ctx) {
    const l = layout();
    drawTopPanel(ctx, l);
    drawBottomPanel(ctx, l);

    const slide = easeOut(time / SLIDE_DURATION);
    const hostWidth = CHARACTER_SIZE.width * HOST_SCALE;
    const hostX = Math.round(-hostWidth + (14 + hostWidth) * slide);
    const hostBob = Math.round(Math.abs(Math.sin(time * 2.5)) * 2);
    drawCharacter(ctx, character(door.host), hostX, l.splitY - 8, HOST_SCALE, hostBob);

    const samWidth = CHARACTER_SIZE.width * SAM_SCALE;
    const samTargetX = game.width - samWidth - 14;
    const samX = Math.round(game.width + (samTargetX - game.width) * slide);
    drawCharacter(ctx, character('sam'), samX, l.splitY + 120, SAM_SCALE, 0);
    if (save.lolineFollows) {
      // Loline ne quitte plus Sam
      const lolineScale = 5;
      const lolineHeight = LOLINE_FRAMES[0].length * lolineScale;
      const lolineX = samX - 10 * lolineScale + 6;
      const bob = Math.round(Math.abs(Math.sin(time * 3)) * 2);
      drawSprite(ctx, LOLINE_FRAMES[0], LOLINE_PALETTE, lolineX, l.splitY + 120 - lolineHeight - bob, { scale: lolineScale, flip: true });
    }
  },
};
