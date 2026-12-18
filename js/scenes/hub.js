// La carte vue de dessus : on touche une case pour s'y rendre, une porte pour entrer.

import { game } from '../game.js';
import { drawSprite, PERSON_FRAMES, girlFrames, MERLIN_FRAMES, MERLIN_PALETTE, HERO_PALETTE, HEART, hash } from '../pixel.js';
import * as ui from '../ui.js';
import { sfx, playSound } from '../audio.js';
import { save, persist, allDone, bodycount, gainBodycount, BODYCOUNT_KEYS } from '../storage.js';
import { INTRO, NPCS, DOORS, GATE_CLOSED, MERLIN, COUNTER_NAME, MONEY_LABEL } from '../content.js';
import { announcePendingTrophies, showTrophyBadges } from '../trophies.js';
import { talkToLila, talkToAuriane } from '../talks.js';
import { music, introTrackFor, SCENE_TRACKS } from '../music.js';

const TILE = 14;

// T arbre, . herbe, = chemin, f fleurs, ~ eau, R toit, W mur, 1-6 portes, G grille,
// a-c filles, m Merlin, S départ
const MAP = [
  'TTTTTTTTTTTTT',
  'TTTTTTGTTTTTT',
  'T....===...fT',
  'T...=====...T',
  'Tm..=...=...T',
  'TRRR=RRR=RRRT',
  'TRRR=RRR=RRRT',
  'TW1W=W2W=W3WT',
  'T.=.=.=.=.=.T',
  'T.=========.T',
  'Tf.b..=..c..T',
  'T....===....T',
  'T...=====...T',
  'TRRR=RRR=RRRT',
  'TRRR=RRR=RRRT',
  'TW4W=W5W=W6WT',
  'T.=.=.=.=.=.T',
  'T.=========.T',
  'T....a=.....T',
  'T..~~.=.....T',
  'T.~~~~=..f..T',
  'T..~~.=.....T',
  'Tf....=....fT',
  'T.....S.....T',
  'TTTTTTTTTTTTT',
];
const COLS = MAP[0].length;
const ROWS = MAP.length;
const PAD_ROWS = 16; // forêt dessinée au-dessus et en dessous de la carte
const WALKABLE = new Set(['.', '=', 'f', 'S']);
const DIRECTIONS = [[0, 1], [1, 0], [-1, 0], [0, -1]];
const HERO_SPEED = 58;

// Chaque bâtiment : 3 cases de large, porte au milieu de la rangée du bas.
const BUILDINGS = [
  { door: '1', key: 'club', style: 'club', doorCol: 2, doorRow: 7, roof: '#6b3fa0', roofDark: '#4f2d78', icon: 'note' },
  { door: '2', key: 'kart', style: 'garage', doorCol: 6, doorRow: 7, roof: '#c8463c', roofDark: '#93302a', icon: 'flag' },
  { door: '3', key: 'gym', style: 'gym', doorCol: 10, doorRow: 7, roof: '#4a6b8a', roofDark: '#344d66', icon: 'dumbbell' },
  { door: '4', key: 'frisbee', style: 'beach', doorCol: 2, doorRow: 15, roof: '#2a9d8f', roofDark: '#1f7368', icon: 'disc' },
  { door: '5', key: 'bar', style: 'pub', doorCol: 6, doorRow: 15, roof: '#8a5a2b', roofDark: '#6b4220', icon: 'glass' },
  { door: '6', key: 'home', style: 'home', doorCol: 10, doorRow: 15, roof: '#d9822b', roofDark: '#a8621e', icon: 'house' },
];
const DOOR_TILES = BUILDINGS.map((building) => building.door).join('');

// a Loline, b Lila, c Auriane
const NPC_LETTERS = ['a', 'b', 'c'];
const NPC_SOUNDS = { a: 'loline', b: 'lila', c: 'auriane' }; // noms dans audio-files.js
// Toutes brunes aux cheveux longs ondulés. Lila : manteau, talons, sac. Auriane : lunettes, tout en noir.
const NPC_PALETTES = {
  a: { h: '#3b2416', s: '#e8b48a', e: '#1b1b2a', t: '#e94f64', l: '#7a2a4a', b: '#f2f2f2' },
  b: { h: '#4a2c1a', s: '#f0c49c', e: '#1b1b2a', t: '#b07a45', l: '#b07a45', b: '#1b1b22', k: '#c0392b' },
  c: { h: '#2a1a10', s: '#e8b48a', e: '#1b1b2a', g: '#101014', t: '#1b1b22', l: '#26262e', b: '#101014' },
};
const NPC_FRAMES = {
  a: girlFrames(),
  b: girlFrames({ bag: true, heels: true }),
  c: girlFrames({ glasses: true }),
};
let acrobaticsTime = -1; // Loline fait des galipettes pendant qu'on lui parle
let floatingHearts = [];

// Panneaux des maisons : 10 x 10, chaque icône a ses couleurs.
const ICONS = {
  note: {
    colors: { k: '#3a2160' },
    rows: [
      '...kkkkkkk',
      '...kkkkkkk',
      '...k.....k',
      '...k.....k',
      '...k.....k',
      '...k.....k',
      '.kkk...kkk',
      'kkkk..kkkk',
      'kkkk..kkkk',
      '.kk....kk.',
    ],
  },
  flag: {
    colors: { p: '#5b4a3a', k: '#1b1b2a', w: '#ffffff' },
    rows: [
      'pkkwwkkww.',
      'pkkwwkkww.',
      'pwwkkwwkk.',
      'pwwkkwwkk.',
      'pkkwwkkww.',
      'pkkwwkkww.',
      'p.........',
      'p.........',
      'p.........',
      'p.........',
    ],
  },
  dumbbell: {
    colors: { k: '#2b2b38', g: '#9a9aab' },
    rows: [
      '..........',
      '..........',
      '.k......k.',
      'kkk....kkk',
      'kkkggggkkk',
      'kkkggggkkk',
      'kkk....kkk',
      '.k......k.',
      '..........',
      '..........',
    ],
  },
  disc: {
    colors: { o: '#c8402a', y: '#ff8a4a', h: '#ffd27a' },
    rows: [
      '...oooo...',
      '.oooooooo.',
      '.ooyyyyoo.',
      'ooyhhyyyoo',
      'ooyhyyyyoo',
      'ooyyyyyyoo',
      'ooyyyyyyoo',
      '.ooyyyyoo.',
      '.oooooooo.',
      '...oooo...',
    ],
  },
  glass: {
    colors: { f: '#ffffff', y: '#f0a830', k: '#3b2a1a' },
    rows: [
      '.ffffff...',
      'ffffffff..',
      'kyyyyyyk..',
      'kyyyyyykk.',
      'kyyyyyyk.k',
      'kyyyyyyk.k',
      'kyyyyyykk.',
      'kyyyyyyk..',
      'kkkkkkkk..',
      '..........',
    ],
  },
  house: {
    colors: { r: '#c8463c', k: '#3b2a1a', c: '#fff8ea' },
    rows: [
      '....rr....',
      '...rrrr...',
      '..rrrrrr..',
      '.rrrrrrrr.',
      'rrrrrrrrrr',
      '.kcccccck.',
      '.kcckkcck.',
      '.kcckkcck.',
      '.kcckkcck.',
      '.kkkkkkkk.',
    ],
  },
};
let merlinShockedUntil = 0;

// Après les 6 bodycounts : Loline suit Sam partout, en marchant sur ses pas.
const follower = { x: 0, y: 0, crumbs: [], walkTime: 0, flip: false };
const FOLLOWER_SPEED = 66;
let gateOpening = 1; // 0 → 1 pendant l'ouverture de la grille
let cheerTime = 0; // Lila et Auriane sautent en applaudissant
let lastHeroTile = null;

let mapCanvas = null;
const hero = { x: 0, y: 0, col: 0, row: 0, path: [], action: null, flip: false, walkTime: 0, stepCount: 0 };
let cameraY = 0;
let time = 0;
let marker = null;

function tileAt(col, row) {
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return 'T';
  const tile = MAP[row][col];
  if (tile === 'a' && save.lolineFollows) return '.'; // Loline a quitté sa place pour suivre Sam
  return tile;
}

function tileOf(letter) {
  const row = MAP.findIndex((line) => line.includes(letter));
  return [MAP[row].indexOf(letter), row];
}

function buildingAt(col, row) {
  return BUILDINGS.find((b) => Math.abs(col - b.doorCol) <= 1 && row <= b.doorRow && row >= b.doorRow - 2);
}

function buildingByDoor(door) {
  return BUILDINGS.find((b) => b.door === door);
}

// ---------- Rendu de la carte (une seule fois) ----------

const PATH_TILES = new Set(['=', 'S', 'G']);
const isPath = (col, row) => PATH_TILES.has(tileAt(col, row));
const isWater = (col, row) => tileAt(col, row) === '~';
const isWallLike = (tile) => tile === 'W' || DOOR_TILES.includes(tile);

function drawGrass(g, x, y, col, row, dark = false) {
  g.fillStyle = dark ? '#3d7a41' : '#4e9a52';
  g.fillRect(x, y, TILE, TILE);
  // Touffes en V et quelques brins clairs
  for (let i = 0; i < 3; i++) {
    const px = x + Math.floor(hash(col * 7 + i, row * 13 + i) * (TILE - 3));
    const py = y + 1 + Math.floor(hash(col + i * 3, row - i) * (TILE - 3));
    g.fillStyle = dark ? '#336b38' : '#3f8746';
    g.fillRect(px, py + 1, 1, 1);
    g.fillRect(px + 1, py, 1, 1);
    g.fillRect(px + 2, py + 1, 1, 1);
  }
  for (let i = 0; i < 2; i++) {
    const px = x + Math.floor(hash(col * 3 + i, row * 5) * (TILE - 1));
    const py = y + Math.floor(hash(col * 9, row * 2 + i) * (TILE - 2));
    g.fillStyle = dark ? '#4a8a4e' : '#66b366';
    g.fillRect(px, py, 1, 2);
  }
  if (!dark && hash(col * 17, row * 23) > 0.85) {
    // Petit caillou
    const px = x + 3 + Math.floor(hash(col, row * 31) * 7);
    const py = y + 3 + Math.floor(hash(col * 29, row) * 7);
    g.fillStyle = '#9b9a8f';
    g.fillRect(px, py, 2, 1);
    g.fillStyle = '#c4c2b5';
    g.fillRect(px, py, 1, 1);
  }
}

function drawPath(g, x, y, col, row) {
  g.fillStyle = '#caa572';
  g.fillRect(x, y, TILE, TILE);
  for (let i = 0; i < 4; i++) {
    const px = x + 1 + Math.floor(hash(col * 5 + i, row * 3) * (TILE - 3));
    const py = y + 1 + Math.floor(hash(col * 2, row * 9 + i) * (TILE - 3));
    g.fillStyle = i % 2 ? '#b38e5c' : '#dcbb8a';
    g.fillRect(px, py, 2, 1);
  }
  // Bords : liseré plus sombre et brins d'herbe qui débordent
  const edges = [
    [!isPath(col, row - 1), (i) => [x + i, y]],
    [!isPath(col, row + 1), (i) => [x + i, y + TILE - 1]],
    [!isPath(col - 1, row), (i) => [x, y + i]],
    [!isPath(col + 1, row), (i) => [x + TILE - 1, y + i]],
  ];
  for (const [isEdge, at] of edges) {
    if (!isEdge) continue;
    g.fillStyle = '#b08c58';
    for (let i = 0; i < TILE; i++) {
      const [px, py] = at(i);
      g.fillRect(px, py, 1, 1);
    }
    g.fillStyle = '#4e9a52';
    for (let i = 1; i < TILE - 1; i += 3 + Math.floor(hash(col * 3 + i, row) * 3)) {
      const [px, py] = at(i);
      g.fillRect(px, py, 1, 1);
    }
  }
}

function drawTree(g, x, y, col, row) {
  drawGrass(g, x, y, col, row, true);
  // Deux teintes d'arbres pour casser la répétition
  const variant = hash(col * 13, row * 7) > 0.6;
  const dark = variant ? '#1c4426' : '#1f4a29';
  const mid = variant ? '#2a6236' : '#2f6a38';
  const light = variant ? '#3f7f46' : '#468a4c';
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(x + 2, y + 11, 11, 3);
  g.fillStyle = '#4a2f18';
  g.fillRect(x + 6, y + 10, 3, 4);
  g.fillStyle = '#6b4626';
  g.fillRect(x + 6, y + 10, 1, 4);
  g.fillStyle = dark;
  g.fillRect(x + 3, y, 8, 1);
  g.fillRect(x + 1, y + 1, 12, 1);
  g.fillRect(x, y + 2, 14, 7);
  g.fillRect(x + 1, y + 9, 12, 1);
  g.fillRect(x + 3, y + 10, 8, 1);
  g.fillStyle = mid;
  g.fillRect(x + 3, y + 1, 7, 1);
  g.fillRect(x + 2, y + 2, 9, 5);
  g.fillRect(x + 3, y + 7, 6, 1);
  g.fillStyle = light;
  g.fillRect(x + 4, y + 2, 4, 1);
  g.fillRect(x + 3, y + 3, 3, 2);
  g.fillStyle = '#6aac62';
  g.fillRect(x + 4, y + 2, 2, 1);
}

function drawFlowers(g, x, y, col, row) {
  drawGrass(g, x, y, col, row);
  const colors = ['#ffcf4a', '#f3efe6', '#e94f64'];
  for (let i = 0; i < 3; i++) {
    const px = x + 2 + Math.floor(hash(col + i, row * 7) * 9);
    const py = y + 2 + Math.floor(hash(col * 11, row + i) * 9);
    g.fillStyle = '#2f6a38';
    g.fillRect(px, py + 2, 1, 1);
    g.fillStyle = colors[i];
    g.fillRect(px - 1, py, 3, 1);
    g.fillRect(px, py - 1, 1, 3);
    g.fillStyle = '#ffffff';
    g.fillRect(px, py, 1, 1);
  }
}

function drawWater(g, x, y, col, row) {
  g.fillStyle = '#3a7cc2';
  g.fillRect(x, y, TILE, TILE);
  // Berge : ombre en haut, écume claire sur les côtés
  if (!isWater(col, row - 1)) {
    g.fillStyle = '#2b5f9c';
    g.fillRect(x, y, TILE, 3);
    g.fillStyle = '#6a5236';
    g.fillRect(x, y, TILE, 1);
  }
  g.fillStyle = '#8cc4ee';
  if (!isWater(col, row + 1)) g.fillRect(x, y + TILE - 1, TILE, 1);
  if (!isWater(col - 1, row)) g.fillRect(x, y, 1, TILE);
  if (!isWater(col + 1, row)) g.fillRect(x + TILE - 1, y, 1, TILE);
  // Coins arrondis là où l'étang fait un angle
  const up = isWater(col, row - 1);
  const down = isWater(col, row + 1);
  const left = isWater(col - 1, row);
  const right = isWater(col + 1, row);
  g.fillStyle = '#4e9a52';
  if (!up && !left) { g.fillRect(x, y, 2, 1); g.fillRect(x, y + 1, 1, 1); }
  if (!up && !right) { g.fillRect(x + TILE - 2, y, 2, 1); g.fillRect(x + TILE - 1, y + 1, 1, 1); }
  if (!down && !left) { g.fillRect(x, y + TILE - 1, 2, 1); g.fillRect(x, y + TILE - 2, 1, 1); }
  if (!down && !right) { g.fillRect(x + TILE - 2, y + TILE - 1, 2, 1); g.fillRect(x + TILE - 1, y + TILE - 2, 1, 1); }
}

// ---------- Maisons : chacune son style ----------
// club : boîte de nuit, garage : kart, gym : salle de sport,
// beach : cabane de plage, pub : bar, home : maison de Sam.

function rect(g, color, x, y, w, h) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

function drawRoof(g, x, y, col, row) {
  const building = buildingAt(col, row);
  const isTop = tileAt(col, row - 1) !== 'R';
  const isBottom = tileAt(col, row + 1) !== 'R';
  const isLeft = col === building.doorCol - 1;
  const isRight = col === building.doorCol + 1;
  rect(g, building.roof, x, y, TILE, TILE);

  switch (building.style) {
    case 'club': {
      // Toit plat avec rebord et aérations
      rect(g, building.roofDark, x, y + 5, TILE, 1);
      if (isTop) rect(g, building.roofDark, x, y, TILE, 3);
      if (isBottom) rect(g, building.roofDark, x, y + TILE - 3, TILE, 3);
      if (isLeft) rect(g, building.roofDark, x, y, 3, TILE);
      if (isRight) rect(g, building.roofDark, x + TILE - 3, y, 3, TILE);
      if (isLeft && isTop) { rect(g, '#9a9aab', x + 5, y + 6, 4, 4); rect(g, '#5d5d6c', x + 6, y + 7, 2, 2); }
      if (isRight && isBottom) { rect(g, '#9a9aab', x + 4, y + 4, 4, 4); rect(g, '#5d5d6c', x + 5, y + 5, 2, 2); }
      break;
    }
    case 'gym': {
      // Tôle ondulée
      for (let rib = 1; rib < TILE; rib += 3) rect(g, building.roofDark, x + rib, y, 1, TILE);
      for (let rib = 2; rib < TILE; rib += 3) rect(g, 'rgba(255,255,255,0.18)', x + rib, y, 1, TILE);
      if (isTop) rect(g, '#6d7f92', x, y, TILE, 2);
      if (isBottom) rect(g, 'rgba(0,0,0,0.3)', x, y + TILE - 2, TILE, 2);
      break;
    }
    case 'beach': {
      // Paille en franges
      for (let line = 2; line < TILE; line += 4) {
        for (let i = 0; i < TILE; i += 2) rect(g, building.roofDark, x + i, y + line + (i % 4 ? 1 : 0), 1, 2);
      }
      if (isTop) rect(g, 'rgba(255,255,255,0.25)', x, y, TILE, 2);
      if (isBottom) {
        rect(g, building.roofDark, x, y + TILE - 2, TILE, 2);
        for (let i = 0; i < TILE; i += 2) rect(g, building.roofDark, x + i, y + TILE - 1, 1, 1);
      }
      break;
    }
    default: {
      // Tuiles décalées d'une rangée à l'autre
      for (let line = 3; line < TILE; line += 4) {
        rect(g, building.roofDark, x, y + line, TILE, 1);
        const offset = (line + row * 2) % 8 === 3 ? 2 : 6;
        for (let tick = offset; tick < TILE; tick += 8) rect(g, building.roofDark, x + tick, y + line - 3, 1, 3);
      }
      if (isTop) {
        rect(g, 'rgba(255,255,255,0.3)', x, y, TILE, 2);
        rect(g, 'rgba(0,0,0,0.25)', x, y + 2, TILE, 1);
      }
      if (isBottom) rect(g, 'rgba(0,0,0,0.3)', x, y + TILE - 2, TILE, 2);
    }
  }

  if (building.style === 'garage' && isBottom) {
    // Bande à damier sous le toit du kart
    for (let i = 0; i < TILE; i += 2) {
      rect(g, '#1b1b2a', x + i, y + TILE - 4 + ((i / 2) % 2), 2, 1);
      rect(g, '#ffffff', x + i, y + TILE - 3 - ((i / 2) % 2), 2, 1);
    }
    rect(g, '#1b1b2a', x, y + TILE - 2, TILE, 2);
  }
  if (building.style === 'home' && isRight && isTop) {
    // Cheminée qui fume
    rect(g, '#7a4030', x + 6, y - 4, 5, 8);
    rect(g, '#5a2e22', x + 5, y - 5, 7, 2);
    rect(g, 'rgba(240,240,240,0.7)', x + 8, y - 9, 3, 3);
    rect(g, 'rgba(240,240,240,0.5)', x + 10, y - 13, 3, 3);
  }
  if (building.style !== 'club') {
    if (isLeft) rect(g, 'rgba(0,0,0,0.25)', x, y, 1, TILE);
    if (isRight) rect(g, 'rgba(0,0,0,0.25)', x + TILE - 1, y, 1, TILE);
  }
}

// Fond de façade selon le style
function drawFacade(g, x, y, building) {
  switch (building.style) {
    case 'club':
      rect(g, '#2a2238', x, y, TILE, TILE);
      for (let line = 4; line < TILE; line += 4) rect(g, '#221b2e', x, y + line, TILE, 1);
      rect(g, '#ff4fd8', x, y + 2, TILE, 1); // néon
      rect(g, 'rgba(255,79,216,0.25)', x, y + 3, TILE, 1);
      break;
    case 'garage':
      rect(g, '#b9bcc4', x, y, TILE, TILE);
      for (let rib = 3; rib < TILE; rib += 4) rect(g, '#9a9ea8', x + rib, y, 1, TILE);
      break;
    case 'gym':
      rect(g, '#cfd0d6', x, y, TILE, TILE);
      rect(g, '#b4b6bf', x, y + 6, TILE, 1);
      rect(g, '#b4b6bf', x, y + 11, TILE, 1);
      break;
    case 'beach':
      rect(g, '#e6c48f', x, y, TILE, TILE);
      for (let plank = 2; plank < TILE; plank += 3) rect(g, '#c9a06a', x + plank, y, 1, TILE);
      break;
    case 'pub':
      rect(g, '#9a4a3a', x, y, TILE, TILE);
      for (let line = 3; line < TILE; line += 4) {
        rect(g, '#7a3528', x, y + line, TILE, 1);
        const offset = line % 8 === 3 ? 3 : 7;
        for (let tick = offset; tick < TILE; tick += 7) rect(g, '#7a3528', x + tick, y + line + 1, 1, 3);
      }
      break;
    default:
      rect(g, '#f1e6cc', x, y, TILE, TILE);
      for (let line = 3; line < TILE; line += 4) {
        rect(g, '#d8c9a4', x, y + line, TILE, 1);
        const offset = line % 8 === 3 ? 3 : 7;
        for (let tick = offset; tick < TILE; tick += 7) rect(g, '#d8c9a4', x + tick, y + line + 1, 1, 3);
      }
  }
  rect(g, 'rgba(0,0,0,0.3)', x, y, TILE, 2);
  rect(g, 'rgba(0,0,0,0.25)', x, y + TILE - 1, TILE, 1);
}

// Ce qu'il y a de chaque côté de la porte
function drawSideDecor(g, x, y, building, isLeft) {
  switch (building.style) {
    case 'club': {
      // Enceinte
      rect(g, '#111118', x + 3, y + 3, 8, 10);
      rect(g, '#4a4a58', x + 5, y + 4, 4, 3);
      rect(g, '#4a4a58', x + 4, y + 8, 6, 4);
      rect(g, '#111118', x + 6, y + 9, 2, 2);
      break;
    }
    case 'garage': {
      if (isLeft) {
        // Pile de pneus
        for (let tire = 0; tire < 3; tire++) {
          rect(g, '#1b1b22', x + 3, y + 4 + tire * 3, 8, 3);
          rect(g, '#3a3a44', x + 5, y + 5 + tire * 3, 4, 1);
        }
      } else {
        // Fenêtre d'atelier
        rect(g, '#5d606b', x + 2, y + 4, 10, 6);
        rect(g, '#9fd3f0', x + 3, y + 5, 8, 4);
        rect(g, '#5d606b', x + 6, y + 5, 1, 4);
        rect(g, '#d9482b', x + 2, y + 11, 10, 1);
      }
      break;
    }
    case 'gym': {
      // Grande baie vitrée
      rect(g, '#4a4f5c', x, y + 3, TILE, 8);
      rect(g, '#7fb3e0', x + 1, y + 4, 12, 6);
      rect(g, '#c4e2f7', x + 3, y + 4, 2, 6);
      rect(g, '#c4e2f7', x + 6, y + 4, 1, 6);
      break;
    }
    case 'beach': {
      if (isLeft) {
        // Bouée
        rect(g, '#e94f4f', x + 4, y + 4, 6, 6);
        rect(g, '#ffffff', x + 4, y + 6, 6, 2);
        rect(g, '#ffffff', x + 6, y + 4, 2, 6);
        rect(g, '#e6c48f', x + 6, y + 6, 2, 2);
      } else {
        // Hublot à volets bleus
        rect(g, '#2a9d8f', x + 1, y + 4, 3, 7);
        rect(g, '#2a9d8f', x + 10, y + 4, 3, 7);
        rect(g, '#6b4a2a', x + 4, y + 4, 6, 7);
        rect(g, '#9fd3f0', x + 5, y + 5, 4, 5);
      }
      break;
    }
    case 'pub': {
      // Vitre ambrée
      rect(g, '#2b1a12', x + 2, y + 5, 10, 7);
      rect(g, '#f0a830', x + 3, y + 6, 8, 5);
      rect(g, '#ffd27a', x + 3, y + 6, 3, 2);
      rect(g, '#2b1a12', x + 7, y + 6, 1, 5);
      break;
    }
    default: {
      // Fenêtre à volets verts et jardinière fleurie
      rect(g, '#3f7a4a', x + 1, y + 4, 2, 7);
      rect(g, '#3f7a4a', x + 11, y + 4, 2, 7);
      rect(g, '#6b4a2a', x + 3, y + 4, 8, 7);
      rect(g, '#ffd98a', x + 4, y + 5, 6, 5);
      rect(g, '#fff2c8', x + 4, y + 5, 2, 2);
      rect(g, '#6b4a2a', x + 7, y + 5, 1, 5);
      rect(g, '#8a5a2b', x + 3, y + 11, 8, 2);
      rect(g, '#e94f64', x + 4, y + 10, 1, 1);
      rect(g, '#ffcf4a', x + 6, y + 10, 1, 1);
      rect(g, '#e94f64', x + 8, y + 10, 1, 1);
      rect(g, '#5fd38d', x + 9, y + 10, 1, 1);
    }
  }
}

function drawWall(g, x, y, col, row) {
  const building = buildingAt(col, row);
  drawFacade(g, x, y, building);
  drawSideDecor(g, x, y, building, col < building.doorCol);
  drawAwning(g, x, y, building);
}

function drawDoor(g, x, y, col, row) {
  const building = buildingAt(col, row);
  drawFacade(g, x, y, building);
  const frame = { club: '#ff4fd8', garage: '#5d606b', gym: '#4a4f5c', beach: '#8a6a3a', pub: '#2b1a12', home: '#8a6a3a' }[building.style];
  rect(g, frame, x + 3, y + 2, 8, 12);
  rect(g, frame, x + 2, y + 3, 10, 11);
  rect(g, '#1e140d', x + 4, y + 3, 6, 11);
  rect(g, '#1e140d', x + 3, y + 4, 8, 10);
  rect(g, '#b5ad9a', x + 2, y + TILE - 1, 10, 1); // marche
  if (building.style === 'pub') {
    // Lanterne à côté de la porte
    rect(g, '#2b1a12', x + 12, y + 4, 1, 2);
    rect(g, '#ffd27a', x + 12, y + 6, 2, 2);
  }
  drawAwning(g, x, y, building);
}

// Store rayé sur toute la façade du bar
function drawAwning(g, x, y, building) {
  if (building.style !== 'pub') return;
  for (let i = 0; i < TILE; i++) rect(g, Math.floor(i / 2) % 2 ? '#f3efe6' : '#2f7a4a', x + i, y, 1, 3);
  for (let i = 0; i < TILE; i += 2) rect(g, Math.floor(i / 2) % 2 ? '#f3efe6' : '#2f7a4a', x + i, y + 3, 1, 1);
}

// Ombre portée sur le sol sous les murs et la lisière de la forêt
function drawGroundShadow(g, x, y, col, row) {
  const above = tileAt(col, row - 1);
  if (isWallLike(above)) {
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(x, y, TILE, 3);
  } else if (above === 'T') {
    g.fillStyle = 'rgba(0,0,0,0.15)';
    g.fillRect(x, y, TILE, 2);
  }
}

function drawTile(g, tile, x, y, col, row) {
  switch (tile) {
    case 'T': return drawTree(g, x, y, col, row);
    case 'R': return drawRoof(g, x, y, col, row);
    case 'W': return drawWall(g, x, y, col, row);
    case '1': case '2': case '3': case '4': case '5': case '6': return drawDoor(g, x, y, col, row);
    case '~': return drawWater(g, x, y, col, row);
  }
  if (PATH_TILES.has(tile)) drawPath(g, x, y, col, row);
  else if (tile === 'f') drawFlowers(g, x, y, col, row);
  else drawGrass(g, x, y, col, row);
  drawGroundShadow(g, x, y, col, row);
}

function buildMapCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = COLS * TILE;
  canvas.height = (ROWS + PAD_ROWS * 2) * TILE;
  const g = canvas.getContext('2d');
  for (let row = -PAD_ROWS; row < ROWS + PAD_ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      drawTile(g, tileAt(col, row), col * TILE, (row + PAD_ROWS) * TILE, col, row);
    }
  }
  return canvas;
}

// ---------- Déplacement ----------

function findPath(startCol, startRow, goals) {
  const key = (col, row) => row * COLS + col;
  const startKey = key(startCol, startRow);
  const goalKeys = new Set(goals.map(([col, row]) => key(col, row)));
  const previous = new Map([[startKey, null]]);
  const queue = [[startCol, startRow]];

  while (queue.length) {
    const [col, row] = queue.shift();
    const currentKey = key(col, row);
    if (goalKeys.has(currentKey)) {
      const path = [];
      for (let k = currentKey; k !== startKey; k = previous.get(k)) {
        path.unshift([k % COLS, Math.floor(k / COLS)]);
      }
      return path;
    }
    for (const [dc, dr] of DIRECTIONS) {
      const nextCol = col + dc;
      const nextRow = row + dr;
      if (!WALKABLE.has(tileAt(nextCol, nextRow))) continue;
      const nextKey = key(nextCol, nextRow);
      if (previous.has(nextKey)) continue;
      previous.set(nextKey, currentKey);
      queue.push([nextCol, nextRow]);
    }
  }
  return null;
}

function walkableNeighbours(col, row) {
  return DIRECTIONS
    .map(([dc, dr]) => [col + dc, row + dr])
    .filter(([c, r]) => WALKABLE.has(tileAt(c, r)));
}

function placeHero(col, row) {
  hero.col = col;
  hero.row = row;
  hero.x = col * TILE + TILE / 2;
  hero.y = row * TILE + TILE / 2;
  hero.path = [];
  hero.action = null;
  if (save.lolineFollows) {
    // Loline juste à côté de Sam, sur une case libre
    const [nCol, nRow] = walkableNeighbours(col, row).sort((a, b) => b[1] - a[1])[0] || [col, row];
    follower.x = nCol * TILE + TILE / 2;
    follower.y = nRow * TILE + TILE / 2;
    follower.crumbs = [];
  }
}

function startFollowing() {
  const [col, row] = tileOf('a');
  save.lolineFollows = true;
  persist();
  follower.x = col * TILE + TILE / 2;
  follower.y = row * TILE + TILE / 2;
  follower.crumbs = findPath(col, row, [[hero.col, hero.row]]) || [];
}

function updateFollower(dt) {
  if (!save.lolineFollows) return;
  // Elle s'arrête une case derrière Sam
  if (follower.crumbs.length <= 1) {
    follower.walkTime = 0;
    return;
  }
  const [col, row] = follower.crumbs[0];
  const targetX = col * TILE + TILE / 2;
  const targetY = row * TILE + TILE / 2;
  const dx = targetX - follower.x;
  const dy = targetY - follower.y;
  const distance = Math.hypot(dx, dy);
  const step = FOLLOWER_SPEED * dt;
  if (dx !== 0) follower.flip = dx < 0;
  follower.walkTime += dt;
  if (distance <= step) {
    follower.x = targetX;
    follower.y = targetY;
    follower.crumbs.shift();
  } else {
    follower.x += (dx / distance) * step;
    follower.y += (dy / distance) * step;
  }
}

// Une case touchée devient soit une destination, soit une action (porte, pote, grille).
function targetFromTile(col, row) {
  const tile = tileAt(col, row);
  if (WALKABLE.has(tile)) return { goals: [[col, row]], action: null };
  if (DOOR_TILES.includes(tile)) return { goals: [[col, row + 1]], action: { type: 'door', number: tile } };
  if (tile === 'R' || tile === 'W') {
    const building = buildingAt(col, row);
    if (building) return { goals: [[building.doorCol, building.doorRow + 1]], action: { type: 'door', number: building.door } };
  }
  if (tile === 'm') return { goals: walkableNeighbours(col, row), action: { type: 'merlin', col, row } };
  if (NPC_LETTERS.includes(tile)) return { goals: walkableNeighbours(col, row), action: { type: 'npc', id: tile, col, row } };
  if (tile === 'G') return { goals: [[col, row + 1]], action: { type: 'gate' } };
  return null;
}

function onTap(x, y) {
  const mapY = y + cameraY;
  if (save.lolineFollows && Math.hypot(x - follower.x, mapY - (follower.y - 5)) < 10) {
    hero.action = { type: 'npc', id: 'a', col: Math.floor(follower.x / TILE), row: Math.floor(follower.y / TILE) };
    sfx.tap();
    runAction();
    return;
  }
  const col = Math.floor(x / TILE);
  const row = Math.floor(mapY / TILE);
  const target = targetFromTile(col, row);
  if (!target) return;

  const moving = hero.path.length > 0;
  const [fromCol, fromRow] = moving ? hero.path[0] : [hero.col, hero.row];
  const path = findPath(fromCol, fromRow, target.goals);
  if (!path) return;

  sfx.tap();
  hero.path = moving ? [hero.path[0], ...path] : path;
  hero.action = target.action;
  // Sam part vers une porte : on décode déjà la musique de l'autre côté
  if (hero.action && hero.action.type === 'door') {
    const door = DOORS[hero.action.number];
    music.prepare(door.scene === 'house' ? SCENE_TRACKS.house : introTrackFor(door));
  }
  const [goalCol, goalRow] = path.length ? path[path.length - 1] : [fromCol, fromRow];
  marker = { col: goalCol, row: goalRow, age: 0 };
  if (!hero.path.length && hero.action) runAction();
}

// ---------- Actions ----------

async function runAction() {
  const action = hero.action;
  hero.action = null;
  marker = null;

  if (action.type === 'door') {
    const door = DOORS[action.number];
    playSound('door', sfx.select);
    game.go(door.scene === 'house' ? 'house' : 'intro', { door: action.number });
  }

  if (action.type === 'npc') {
    const npc = NPCS[action.id];
    hero.flip = action.col < hero.col;
    // Lila et Auriane ont leurs propres dialogues (interview, photo)
    if (action.id === 'b' || action.id === 'c') {
      playSound(NPC_SOUNDS[action.id]);
      const moneyBefore = save.money;
      await (action.id === 'b' ? talkToLila() : talkToAuriane());
      if (game.currentName === 'hub') {
        if (save.money > moneyBefore) await ui.celebrateMoney(moneyBefore, save.money, MONEY_LABEL);
        ui.setMoney(save.money, MONEY_LABEL(save.money));
      }
      await announcePendingTrophies();
      if (game.currentName === 'hub') showTrophyBadges();
      return;
    }
    const afterStain = npc.linesAfterStain && save.stainFound;
    const lines = afterStain ? npc.linesAfterStain : npc.lines;
    playSound(NPC_SOUNDS[action.id]);
    if (npc.hearts) {
      ui.startHeartRain();
      acrobaticsTime = 0;
    }
    await ui.dialogue(lines.map((text) => ({ who: npc.name, text })));
    if (npc.hearts) {
      ui.stopHeartRain();
      acrobaticsTime = -1;
    }
    if (afterStain && gainBodycount('loline')) game.go('bodycount', { key: 'loline', memory: true });
  }

  if (action.type === 'merlin') {
    hero.flip = action.col < hero.col;
    const merlinSays = (lines) => ui.dialogue(lines.map((text) => ({ who: MERLIN.name, text })));
    playSound('merlin', sfx.hoHoHo);
    await merlinSays(MERLIN.intro);
    const answer = await ui.askText({ who: MERLIN.name, text: MERLIN.question, placeholder: 'Ton prénom' });
    const name = answer.trim();
    const normalized = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (MERLIN.samNames.includes(normalized)) {
      merlinShockedUntil = time + 4;
      playSound('merlinShocked', sfx.miss);
      await merlinSays(MERLIN.samAnswer);
    } else if (MERLIN.answers[normalized]) {
      await merlinSays(MERLIN.answers[normalized]);
    } else {
      // Toujours la même réponse pour un même prénom, mais différente d'un prénom à l'autre
      const pick = [...normalized].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % MERLIN.otherAnswers.length;
      const [first, ...rest] = MERLIN.otherAnswers[pick];
      await merlinSays([`${name} ? ${first}`, ...rest]);
    }
  }

  if (action.type === 'gate') {
    if (allDone()) {
      sfx.gate();
      await ui.dialogue([{ who: '', text: `${BODYCOUNT_KEYS.length} ${COUNTER_NAME.toLowerCase()}s. La grille s'ouvre.` }]);
      game.go('ending');
    } else {
      await ui.dialogue([{ who: '', text: `${GATE_CLOSED} (${bodycount()}/${BODYCOUNT_KEYS.length})` }]);
    }
  }
}

// Les 6 bodycounts : la grille grince et s'ouvre, Lila et Auriane applaudissent, Loline rejoint Sam.
async function celebrateGate() {
  gateOpening = 0;
  cheerTime = 3.6;
  sfx.gateOpen();
  setTimeout(() => sfx.clap(), 300);
  setTimeout(() => sfx.clap(), 1300);
  ['b', 'c'].forEach((letter, i) => {
    const [col, row] = tileOf(letter);
    [0, 1400].forEach((delay) => setTimeout(() => {
      if (game.currentName === 'hub') ui.showBubble('Bravo !', col * TILE + TILE / 2, row * TILE - 12 - cameraY, 1300);
    }, delay + i * 250));
  });
  startFollowing();
  await new Promise((resolve) => setTimeout(resolve, 2000));
  if (game.currentName !== 'hub') return;
  await ui.dialogue([{ who: '', text: `La grille au nord s'est ouverte ! Et ${NPCS.a.name} ne te lâche plus.` }]);
}

// ---------- Boucle ----------

function updateHero(dt) {
  if (!hero.path.length) {
    hero.walkTime = 0;
    return;
  }
  const [col, row] = hero.path[0];
  const targetX = col * TILE + TILE / 2;
  const targetY = row * TILE + TILE / 2;
  const dx = targetX - hero.x;
  const dy = targetY - hero.y;
  const distance = Math.hypot(dx, dy);
  const stepLength = HERO_SPEED * dt;
  if (dx !== 0) hero.flip = dx < 0;
  hero.walkTime += dt;

  if (distance <= stepLength) {
    hero.x = targetX;
    hero.y = targetY;
    hero.col = col;
    hero.row = row;
    hero.path.shift();
    if (save.lolineFollows) follower.crumbs.push([col, row]);
    hero.stepCount++;
    if (hero.stepCount % 2 === 0) sfx.step();
    if (!hero.path.length && hero.action) runAction();
  } else {
    hero.x += (dx / distance) * stepLength;
    hero.y += (dy / distance) * stepLength;
  }
}

function updateCamera(dt, instant = false) {
  const mapHeight = ROWS * TILE;
  let target;
  if (mapHeight <= game.height) {
    target = (mapHeight - game.height) / 2;
  } else {
    target = Math.min(Math.max(hero.y - game.height / 2, 0), mapHeight - game.height);
  }
  cameraY = instant ? target : cameraY + (target - cameraY) * Math.min(1, dt * 6);
}

function drawPerson(ctx, palette, x, y, frame, flip, frames = PERSON_FRAMES) {
  const sprite = frames[frame];
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(Math.round(x - 4), Math.round(y + 5), 8, 2);
  drawSprite(ctx, sprite, palette, x - 5, y + TILE / 2 - sprite.length - 1, { flip });
}

// Enchaînement de figures : salto, roue, petits sauts, roue dans l'autre sens.
const ACROBATICS = [
  { type: 'flip', duration: 0.9, spin: 1 },
  { type: 'wheel', duration: 1.0, dir: 1 },
  { type: 'hop', duration: 0.8 },
  { type: 'wheel', duration: 1.0, dir: -1 },
  { type: 'flip', duration: 0.9, spin: -2 },
  { type: 'hop', duration: 0.7 },
];
const ACROBATICS_CYCLE = ACROBATICS.reduce((sum, move) => sum + move.duration, 0);

function acrobaticPose(t) {
  let local = t % ACROBATICS_CYCLE;
  const move = ACROBATICS.find((m) => (local -= m.duration) < 0);
  const p = 1 + local / move.duration;
  if (move.type === 'flip') return { dx: 0, dy: -Math.sin(Math.PI * p) * 34, angle: move.spin * Math.PI * 2 * p };
  if (move.type === 'wheel') return { dx: move.dir * Math.sin(Math.PI * p) * 28, dy: -Math.sin(Math.PI * p) * 26, angle: move.dir * Math.PI * 2 * p };
  return { dx: 0, dy: -Math.abs(Math.sin(Math.PI * 2 * p)) * 18, angle: 0 };
}

function drawAcrobat(ctx, letter, x, y) {
  const pose = acrobaticPose(acrobaticsTime);
  const sprite = NPC_FRAMES[letter][0];
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(Math.round(x + pose.dx - 4), Math.round(y + 5), 8, 2);
  ctx.save();
  ctx.translate(Math.round(x + pose.dx), Math.round(y + pose.dy));
  ctx.rotate(pose.angle);
  drawSprite(ctx, sprite, NPC_PALETTES[letter], -5, -7);
  ctx.restore();
}

function drawMerlin(ctx, x, y) {
  const shocked = time < merlinShockedUntil;
  drawPerson(ctx, MERLIN_PALETTE, x, y, shocked ? 1 : 0, hero.x < x, MERLIN_FRAMES);
  if (shocked) {
    const bubbleY = Math.round(y - 22 - Math.abs(Math.sin(time * 8)) * 2);
    ctx.fillStyle = '#f3efe6';
    ctx.fillRect(x - 3, bubbleY, 6, 9);
    ctx.fillStyle = '#e94f64';
    ctx.fillRect(x - 1, bubbleY + 1, 2, 4);
    ctx.fillRect(x - 1, bubbleY + 6, 2, 2);
  }
}

// Petits cœurs qui montent autour des filles marquées « hearts ».
function updateHearts(dt) {
  for (const letter of NPC_LETTERS) {
    if (!NPCS[letter].hearts) continue;
    const [col, row] = tileOf(letter);
    const following = letter === 'a' && save.lolineFollows;
    const baseX = following ? follower.x : col * TILE + TILE / 2;
    const baseY = following ? follower.y - TILE / 2 : row * TILE;
    if (Math.random() < dt * 2.2) {
      floatingHearts.push({
        x: baseX + (Math.random() - 0.5) * 14,
        y: baseY,
        life: 0,
        duration: 1.4 + Math.random() * 0.6,
        sway: Math.random() * Math.PI * 2,
      });
    }
  }
  floatingHearts = floatingHearts.filter((heart) => (heart.life += dt) < heart.duration);
}

function drawHearts(ctx) {
  for (const heart of floatingHearts) {
    const progress = heart.life / heart.duration;
    const x = heart.x + Math.sin(heart.life * 4 + heart.sway) * 3 - 3;
    const y = heart.y - progress * 18 - cameraY;
    ctx.globalAlpha = progress < 0.2 ? progress * 5 : 1 - (progress - 0.2) / 0.8;
    drawSprite(ctx, HEART, { r: '#ff5a7a' }, x, y);
  }
  ctx.globalAlpha = 1;
}

function drawIconBadge(ctx, info, done) {
  const icon = ICONS[info.icon];
  const x = info.doorCol * TILE - 1;
  const y = (info.doorRow - 2) * TILE + 6 - cameraY;
  if (done) drawDoneGlow(ctx, x, y, info.doorCol);
  // Petit panneau en bois, doré une fois l'épreuve réussie
  ctx.fillStyle = '#3b2a1a';
  ctx.fillRect(x, y, 16, 14);
  ctx.fillStyle = done ? '#ffcf4a' : '#e8d6b0';
  ctx.fillRect(x + 1, y + 1, 14, 12);
  ctx.fillStyle = done ? '#c4901a' : '#c9b48a';
  ctx.fillRect(x + 1, y + 12, 14, 1);
  drawSprite(ctx, icon.rows, icon.colors, x + 3, y + 2);
}

// Halo doré qui pulse autour du panneau d'une maison terminée, comme une enseigne allumée
function drawDoneGlow(ctx, x, y, seed) {
  const pulse = 0.5 + Math.sin(time * 3 + seed) * 0.5;
  ctx.fillStyle = `rgba(255, 214, 90, ${0.18 + pulse * 0.22})`;
  ctx.fillRect(x - 3, y - 2, 22, 18);
  ctx.fillStyle = `rgba(255, 214, 90, ${0.25 + pulse * 0.3})`;
  ctx.fillRect(x - 2, y - 1, 20, 16);
}

function drawGate(ctx) {
  const x = 6 * TILE;
  const y = 1 * TILE - cameraY;
  ctx.fillStyle = '#6d6a7c';
  ctx.fillRect(x - 2, y - 4, 2, TILE + 4);
  ctx.fillRect(x + TILE, y - 4, 2, TILE + 4);
  if (allDone()) {
    const pulse = 0.5 + Math.sin(time * 4) * 0.25;
    ctx.fillStyle = `rgba(255, 207, 74, ${pulse * gateOpening})`;
    ctx.fillRect(x, y, TILE, TILE);
    if (gateOpening < 1) {
      // Les barreaux remontent dans le mur
      const lift = Math.round(gateOpening * TILE);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, TILE, TILE);
      ctx.clip();
      ctx.fillStyle = '#9b97ad';
      for (let bar = 1; bar < TILE; bar += 3) ctx.fillRect(x + bar, y - lift, 1, TILE);
      ctx.fillRect(x, y + 3 - lift, TILE, 1);
      ctx.restore();
    }
  } else {
    ctx.fillStyle = '#1a1826';
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = '#9b97ad';
    for (let bar = 1; bar < TILE; bar += 3) ctx.fillRect(x + bar, y, 1, TILE);
    ctx.fillRect(x, y + 3, TILE, 1);
  }
}

function drawWaterShimmer(ctx) {
  ctx.fillStyle = '#6aa6e0';
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (MAP[row][col] !== '~') continue;
      const phase = Math.floor(time * 2 + hash(col, row) * 4) % 4;
      const x = col * TILE + 2 + phase * 2;
      const y = row * TILE + 4 + ((col + row) % 2) * 5 - cameraY;
      ctx.fillRect(x, y, 4, 1);
    }
  }
}

function drawMarker(ctx) {
  if (!marker) return;
  marker.age += 1 / 60;
  const x = marker.col * TILE + TILE / 2;
  const y = marker.row * TILE + TILE / 2 - cameraY;
  const size = 3 + Math.round(Math.sin(marker.age * 10));
  ctx.fillStyle = 'rgba(255, 207, 74, 0.85)';
  ctx.fillRect(x - size, y, size * 2, 1);
  ctx.fillRect(x, y - size, 1, size * 2);
}

function hudInfo() {
  return `${COUNTER_NAME} ${bodycount()}/${BODYCOUNT_KEYS.length}`;
}

export const hubScene = {
  async enter(params) {
    // Épreuve gagnée pour la première fois : d'abord l'écran du bodycount
    if (params.justFinished) {
      game.go('bodycount', { door: params.door });
      return;
    }
    if (!mapCanvas) mapCanvas = buildMapCanvas();
    if (params.afterBodycount && !params.door && lastHeroTile) {
      placeHero(lastHeroTile[0], lastHeroTile[1]);
    } else if (params.door) {
      const building = buildingByDoor(params.door);
      placeHero(building.doorCol, building.doorRow + 1);
    } else {
      const spawnRow = MAP.findIndex((line) => line.includes('S'));
      placeHero(MAP[spawnRow].indexOf('S'), spawnRow);
    }
    updateCamera(0, true);
    if (params.preview) return; // décor derrière l'écran titre
    ui.showHud({ title: '', info: hudInfo() });
    ui.setMoney(save.money, MONEY_LABEL(save.money));
    showTrophyBadges();
    // Haut fait obtenu ailleurs (bar…) : annoncé en revenant sur la carte
    announcePendingTrophies().then(() => {
      if (game.currentName === 'hub') showTrophyBadges();
    });

    if (!save.seenIntro) {
      await ui.dialogue(INTRO);
      save.seenIntro = true;
      persist();
    } else if (allDone() && !save.lolineFollows) {
      await celebrateGate();
    }
  },

  exit() {
    lastHeroTile = [hero.col, hero.row];
    acrobaticsTime = -1;
    ui.stopHeartRain();
    ui.hideHud();
  },

  pointerDown(x, y) {
    if (ui.isBusy()) return;
    onTap(x, y);
  },

  update(dt) {
    time += dt;
    updateHero(dt);
    updateFollower(dt);
    gateOpening = Math.min(1, gateOpening + dt / 1.3);
    cheerTime = Math.max(0, cheerTime - dt);
    updateHearts(dt);
    if (acrobaticsTime >= 0) acrobaticsTime += dt;
    updateCamera(dt);
  },

  draw(ctx) {
    ctx.drawImage(mapCanvas, 0, Math.round(-PAD_ROWS * TILE - cameraY));
    drawWaterShimmer(ctx);
    drawGate(ctx);
    BUILDINGS.forEach((building) => drawIconBadge(ctx, building, building.key === 'home' ? save.stainFound : save.done[building.key]));
    drawMarker(ctx);

    const idleFrame = Math.floor(time * 1.5) % 2;
    const people = [];
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const tile = MAP[row][col];
        const x = col * TILE + TILE / 2;
        const y = row * TILE + TILE / 2;
        if (tile === 'm') people.push({ y, draw: () => drawMerlin(ctx, x, y - cameraY) });
        if (!NPC_LETTERS.includes(tile)) continue;
        if (tile === 'a' && save.lolineFollows) continue;
        const cheering = cheerTime > 0 && (tile === 'b' || tile === 'c');
        const cheerY = cheering ? y - Math.round(Math.abs(Math.sin(time * 10 + (tile === 'c' ? 1 : 0))) * 6) : y;
        const acrobat = acrobaticsTime >= 0 && NPCS[tile].hearts;
        people.push({
          y,
          draw: () => (acrobat
            ? drawAcrobat(ctx, tile, x, y - cameraY)
            : drawPerson(ctx, NPC_PALETTES[tile], x, cheerY - cameraY, idleFrame, hero.x < x, NPC_FRAMES[tile])),
        });
      }
    }
    if (save.lolineFollows) {
      const followerFrame = follower.walkTime > 0 ? Math.floor(follower.walkTime * 8) % 2 : idleFrame;
      people.push({
        y: follower.y,
        draw: () => (acrobaticsTime >= 0
          ? drawAcrobat(ctx, 'a', follower.x, follower.y - cameraY)
          : drawPerson(ctx, NPC_PALETTES.a, follower.x, follower.y - cameraY, followerFrame, follower.flip, NPC_FRAMES.a)),
      });
    }
    const heroFrame = hero.path.length ? Math.floor(hero.walkTime * 8) % 2 : 0;
    people.push({ y: hero.y, draw: () => drawPerson(ctx, HERO_PALETTE, hero.x, hero.y - cameraY, heroFrame, hero.flip) });
    people.sort((a, b) => a.y - b.y).forEach((person) => person.draw());
    drawHearts(ctx);
  },
};
