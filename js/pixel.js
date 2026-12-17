// Sprites en pixel art, décrits ligne par ligne. Un caractère = un pixel, '.' = vide.

export const HERO_PALETTE = {
  h: '#2b1d14', // cheveux
  p: '#e94f64', // casque audio
  s: '#e0a77c', // peau
  e: '#1b1b2a', // yeux
  t: '#2f6fd6', // débardeur
  l: '#2b2f4a', // short
  b: '#f2f2f2', // baskets
};

const PERSON_TOP = [
  '...hhhh...',
  '..hhhhhh..',
  '.phhhhhhp.',
  '.pssssssp.',
  '.psessesp.',
  '..ssssss..',
  '...ssss...',
  '.tttttttt.',
  'stttttttts',
  's.tttttt.s',
  '..llllll..',
];

export const PERSON_FRAMES = [
  [...PERSON_TOP, '..ll..ll..', '..bb..bb..'],
  [...PERSON_TOP, '..ll..ll..', '.bb....bb.'],
];

export const BOUNCER = [
  '.....ssssss.....',
  '....ssssssss....',
  '...gggggggggg...',
  '...sgggssgggs...',
  '....ssssssss....',
  '....sskkkkss....',
  '.....ssssss.....',
  '..tttttttttttt..',
  '.tttyyyyyyyyttt.',
  '.ttttyyyyyytttt.',
  '.tttttyyyyttttt.',
  'ss.tttttttttt.ss',
  'ss.tttttttttt.ss',
  'ss.llllllllll.ss',
  '...llll..llll...',
  '...kkkk..kkkk...',
];

export const BOUNCER_PALETTE = {
  s: '#c98d63',
  g: '#101014',
  k: '#1b1b2a',
  t: '#25222f',
  y: '#f2c94c',
  l: '#3a3a4a',
};

export function drawSprite(ctx, rows, palette, x, y, { scale = 1, flip = false, tint = null } = {}) {
  const width = rows[0].length;
  for (let row = 0; row < rows.length; row++) {
    const line = rows[row];
    for (let col = 0; col < line.length; col++) {
      const key = line[col];
      if (key === '.') continue;
      ctx.fillStyle = tint || palette[key] || '#ff00ff';
      const drawCol = flip ? width - 1 - col : col;
      ctx.fillRect(Math.round(x + drawCol * scale), Math.round(y + row * scale), scale, scale);
    }
  }
}

// Bruit déterministe par case, pour varier l'herbe sans scintillement.
export function hash(a, b) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
