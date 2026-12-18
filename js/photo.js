// La photo d'Auriane : Sam au milieu, entouré de tous ceux qu'il a ken, joues roses façon kawaii.
// Dessinée dans un canvas à part, en grand, pour pouvoir l'enregistrer dans les photos du téléphone.

import { drawSprite, girlFrames, HEART } from './pixel.js';
import { character, CHARACTER_SIZE } from './characters.js';
import * as ui from './ui.js';
import { PHOTO } from './content.js';

const WIDTH = 720;
const HEIGHT = 960;
const FRAME = 28; // bord blanc façon Polaroid
const BLUSH = '#ff7fa8';
const LOLINE_PALETTE = { h: '#3b2416', s: '#e8b48a', e: '#1b1b2a', t: '#e94f64', l: '#7a2a4a', b: '#f2f2f2' };
const LOLINE_FRAMES = girlFrames();

// Qui, où (centre x, pieds y), à quelle taille. Le rang du fond d'abord.
const POSES = [
  { name: 'reda', x: 118, feet: 590, scale: 8 },
  { name: 'abel', x: 278, feet: 576, scale: 8 },
  { name: 'jerem', x: 442, feet: 576, scale: 8 },
  { name: 'noe', x: 602, feet: 590, scale: 8 },
  { name: 'nico', x: 130, feet: 890, scale: 10 },
  { name: 'loline', x: 592, feet: 890, scale: 16 },
  { name: 'sam', x: 360, feet: 905, scale: 12 },
];

function drawBlush(ctx, x, y, scale) {
  ctx.fillStyle = BLUSH;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(x, y, scale * 2, scale);
  ctx.globalAlpha = 1;
}

function drawFriend(ctx, pose) {
  // Ombre au sol
  ctx.fillStyle = 'rgba(120, 40, 80, 0.18)';
  ctx.beginPath();
  ctx.ellipse(pose.x, pose.feet, pose.scale * 7, pose.scale * 1.6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (pose.name === 'loline') {
    const rows = LOLINE_FRAMES[0];
    const left = Math.round(pose.x - (rows[0].length * pose.scale) / 2);
    const top = Math.round(pose.feet - rows.length * pose.scale);
    drawSprite(ctx, rows, LOLINE_PALETTE, left, top, { scale: pose.scale });
    // Joues : ligne 5 du visage, de part et d'autre
    drawBlush(ctx, left + 2 * pose.scale - pose.scale / 2, top + 5 * pose.scale, pose.scale);
    drawBlush(ctx, left + 6 * pose.scale + pose.scale / 2, top + 5 * pose.scale, pose.scale);
    return;
  }
  const sprite = character(pose.name);
  const left = Math.round(pose.x - (CHARACTER_SIZE.width * pose.scale) / 2);
  const top = Math.round(pose.feet - CHARACTER_SIZE.height * pose.scale);
  drawSprite(ctx, sprite.rows, sprite.palette, left, top, { scale: pose.scale });
  // Joues : sous les yeux (ligne 6), colonnes 4-5 et 10-11
  drawBlush(ctx, left + 4 * pose.scale, top + 6 * pose.scale, pose.scale);
  drawBlush(ctx, left + 10 * pose.scale, top + 6 * pose.scale, pose.scale);
}

function drawBackground(ctx) {
  // Fond rose doux, comme un studio photo
  const backdrop = ctx.createLinearGradient(0, FRAME, 0, HEIGHT - FRAME);
  backdrop.addColorStop(0, '#ffd6e7');
  backdrop.addColorStop(0.62, '#ffeef5');
  backdrop.addColorStop(1, '#f7c6da');
  ctx.fillStyle = backdrop;
  ctx.fillRect(FRAME, FRAME, WIDTH - FRAME * 2, HEIGHT - FRAME * 2);
  // Halo derrière Sam
  const halo = ctx.createRadialGradient(360, 700, 20, 360, 700, 340);
  halo.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(FRAME, FRAME, WIDTH - FRAME * 2, HEIGHT - FRAME * 2);
  // Cœurs et étincelles semés (toujours au même endroit)
  for (let i = 0; i < 22; i++) {
    const x = FRAME + ((i * 151) % (WIDTH - FRAME * 2 - 40)) + 10;
    const y = 190 + ((i * 89) % 700);
    if (i % 3 === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y - 6, 3, 15);
      ctx.fillRect(x - 6, y, 15, 3);
    } else {
      ctx.globalAlpha = 0.55;
      drawSprite(ctx, HEART, { r: i % 2 ? '#ff7fa8' : '#ff5a7a' }, x, y, { scale: 4 });
      ctx.globalAlpha = 1;
    }
  }
}

function drawTitle(ctx) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 62px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText(PHOTO.title, WIDTH / 2, 118);
  ctx.fillStyle = '#d6336c';
  ctx.fillText(PHOTO.title, WIDTH / 2, 118);
  // Petits cœurs de chaque côté du titre
  const titleWidth = ctx.measureText(PHOTO.title).width;
  drawSprite(ctx, HEART, { r: '#ff5a7a' }, WIDTH / 2 - titleWidth / 2 - 50, 104, { scale: 4 });
  drawSprite(ctx, HEART, { r: '#ff5a7a' }, WIDTH / 2 + titleWidth / 2 + 22, 104, { scale: 4 });
}

export function drawHaremPhoto() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawBackground(ctx);
  POSES.forEach((pose) => drawFriend(ctx, pose));
  drawTitle(ctx);

  ctx.font = 'italic 600 24px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = '#9a4a6a';
  ctx.textAlign = 'right';
  ctx.fillText(PHOTO.credit, WIDTH - FRAME - 18, HEIGHT - FRAME - 24);
  return canvas;
}

// Enregistrer : le menu de partage du téléphone (« Enregistrer l'image »), sinon un téléchargement.
async function savePhoto(file, url) {
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: PHOTO.title });
      return;
    } catch (error) {
      if (error && error.name === 'AbortError') return; // annulé par l'utilisateur
    }
  }
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
}

export async function showHaremPhoto() {
  const canvas = drawHaremPhoto();
  const url = canvas.toDataURL('image/png');
  // Fichier prêt d'avance : le partage doit partir tout de suite après le toucher
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const file = new File([blob], 'sam-et-son-harem.png', { type: 'image/png' });

  while (true) {
    const choice = await ui.showScreen({
      title: '',
      body: `<img class="harem-photo" src="${url}" alt="${ui.escapeHtml(PHOTO.title)}"><p class="harem-hint">${ui.escapeHtml(PHOTO.hint)}</p>`,
      buttons: [
        { label: PHOTO.save, value: 'save', primary: true },
        { label: PHOTO.close, value: 'close' },
      ],
      className: 'photo-screen',
    });
    if (choice !== 'save') return;
    await savePhoto(file, url);
  }
}
