// Sprites en pixel art, décrits ligne par ligne. Un caractère = un pixel, '.' = vide.

export const HERO_PALETTE = {
  h: '#141018', // cheveux
  p: '#e94f64', // casque audio
  s: '#6b4430', // peau
  e: '#f3efe6', // yeux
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

// Filles : cheveux longs et jupe.
const GIRL_TOP = [
  '...hhhh...',
  '..hhhhhh..',
  '.hhhhhhhh.',
  '.hssssssh.',
  '.hsessesh.',
  '.hssssssh.',
  '.hhsssshh.',
  '.tttttttt.',
  'stttttttts',
  's.tttttt.s',
  '.llllllll.',
];

export const GIRL_FRAMES = [
  [...GIRL_TOP, '..ss..ss..', '..bb..bb..'],
  [...GIRL_TOP, '..ss..ss..', '.bb....bb.'],
];

// Merlin : chapeau pointu, longue barbe blanche. Deuxième image : choqué.
const MERLIN_BASE = [
  '.....b....',
  '....bb....',
  '...bbby...',
  '..bbbbbb..',
  '.bbbbbbbb.',
  '..ssssss..',
  '..sesses..',
  '..wwssww..',
  '.wwwwwwww.',
  '.rwwwwwwr.',
  'rrwwwwwwrr',
  'rrrwwwwrrr',
  'rrrrwwrrrr',
  'rrrrrrrrrr',
  '.kk....kk.',
];
const MERLIN_SHOCKED = MERLIN_BASE.map((line, row) => {
  if (row === 6) return '..eesees..';
  if (row === 8) return '.wwwkkwww.';
  return line;
});
export const MERLIN_FRAMES = [MERLIN_BASE, MERLIN_SHOCKED];
export const MERLIN_PALETTE = {
  b: '#3b4fa8',
  y: '#ffcf4a',
  s: '#e0b08a',
  e: '#1b1b2a',
  w: '#f3efe6',
  r: '#5b3c8c',
  k: '#3a2a1e',
};

// Filles de la carte : cheveux longs ondulés, avec options (lunettes, manteau, sac, talons).
export function girlFrames({ glasses = false, bag = false, heels = false } = {}) {
  const top = [
    '...hhhh...',
    '..hhhhhh..',
    '.hhhhhhhh.',
    '.hssssssh.',
    glasses ? '.hgeggegh.' : '.hsessesh.',
    'hhsssssshh',
    '.hhsssshh.',
    'htttttttth',
    'hhtttttthh',
    's.tttttt.s',
    bag ? '.llllllllk' : '.llllllll.',
    bag ? '..ss..ss.k' : '..ss..ss..',
  ];
  const feet = heels ? ['..b....b..', '.b....b...'] : ['..bb..bb..', '.bb....bb.'];
  return [[...top, feet[0]], [...top, feet[1]]];
}

export const HEART = [
  '.rr.rr.',
  'rrrrrrr',
  'rrrrrrr',
  '.rrrrr.',
  '..rrr..',
  '...r...',
];

// Bouteille de rhum arrangé : bouchon, verre, rhum ambré, fruits et vanille.
export const BOTTLE = [
  '......cccc......',
  '......cccc......',
  '......gggg......',
  '......gwag......',
  '......gwag......',
  '.....gwaaag.....',
  '....gwaaaaag....',
  '...gwaaaaaaag...',
  '..gwaaooaaaaag..',
  '..gwaooooayaag..',
  '..gwaaooaayyag..',
  '..gllllllllllg..',
  '..glrrrrrrrrlg..',
  '..gllllllllllg..',
  '..gwavaaaoaaag..',
  '..gwaavaaooaag..',
  '..gwayavaooaag..',
  '..gwyyaavaaaag..',
  '..gwaaaaavaoag..',
  '..gwaooaaaaaag..',
  '..gwaaaayyaaag..',
  '...gaaaaaaaag...',
  '....gggggggg....',
];

export const BOTTLE_PALETTE = {
  c: '#8a5a2b',
  g: '#cfe3ea',
  w: '#ffffff',
  a: '#d4881e',
  o: '#ff9f1c',
  y: '#ffd23f',
  v: '#3a2010',
  l: '#f3e6c4',
  r: '#c0392b',
};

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
