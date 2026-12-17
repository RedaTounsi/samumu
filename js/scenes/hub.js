// La carte vue de dessus : on touche une case pour s'y rendre, une porte pour entrer.

import { game, formatTime } from '../game.js';
import { drawSprite, PERSON_FRAMES, GIRL_FRAMES, HERO_PALETTE, HEART, hash } from '../pixel.js';
import * as ui from '../ui.js';
import { sfx } from '../audio.js';
import { save, persist, allDone } from '../storage.js';
import { INTRO, NPCS, DOORS, GATE_CLOSED } from '../content.js';

const TILE = 14;

// T arbre, . herbe, = chemin, f fleurs, ~ eau, R toit, W mur, 1-3 portes, G grille, a-c filles, S départ
const MAP = [
  'TTTTTTTTTTTTT',
  'TTTTTTGTTTTTT',
  'Tf...===...fT',
  'T...=====...T',
  'T...=...=...T',
  'TRRR=RRR=RRRT',
  'TRRR=RRR=RRRT',
  'TW1W=W2W=W3WT',
  'T.=.=.=.=.=.T',
  'T.=========.T',
  'T.....=.....T',
  'Tf.b..=.....T',
  'T.....=..c.fT',
  'T..~~.=.....T',
  'T.~~~~=..f..T',
  'T..~~.=.....T',
  'T...a.=.....T',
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

const BUILDINGS = {
  club: { doorCol: 2, roof: '#6b3fa0', roofDark: '#4f2d78', icon: 'note' },
  kart: { doorCol: 6, roof: '#c8463c', roofDark: '#93302a', icon: 'flag' },
  gym: { doorCol: 10, roof: '#4a6b8a', roofDark: '#344d66', icon: 'dumbbell' },
};
const DOOR_ROW = 7;
const DOOR_NUMBER = { club: '1', kart: '2', gym: '3' };

// a Loline, b Lila, c Auriane
const NPC_LETTERS = ['a', 'b', 'c'];
const NPC_PALETTES = {
  a: { h: '#3b2416', s: '#e8b48a', e: '#1b1b2a', t: '#e94f64', l: '#7a2a4a', b: '#f2f2f2' },
  b: { h: '#e0b04a', s: '#f0c49c', e: '#1b1b2a', t: '#4fc3e9', l: '#2b2f4a', b: '#f2f2f2' },
  c: { h: '#7a3b1e', s: '#d9a07a', e: '#1b1b2a', t: '#9b59d0', l: '#2b2f4a', b: '#1b1b2a' },
};
let floatingHearts = [];

const ICONS = {
  note: ['...kk', '...kk', '...k.', '...k.', '.kkk.', 'kkkk.', '.kk..'],
  flag: ['kwkwk', 'wkwkw', 'kwkwk', 'k....', 'k....', 'k....', 'k....'],
  dumbbell: ['.....', 'k...k', 'k...k', 'kkkkk', 'k...k', 'k...k', '.....'],
};

let mapCanvas = null;
const hero = { x: 0, y: 0, col: 0, row: 0, path: [], action: null, flip: false, walkTime: 0, stepCount: 0 };
let cameraY = 0;
let time = 0;
let marker = null;
let gateGlow = 0;

function tileAt(col, row) {
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return 'T';
  return MAP[row][col];
}

function buildingOfCol(col) {
  if (col <= 3) return 'club';
  if (col <= 7) return 'kart';
  return 'gym';
}

// ---------- Rendu de la carte (une seule fois) ----------

function drawGrass(g, x, y, col, row, dark = false) {
  g.fillStyle = dark ? '#3d7a41' : '#4e9a52';
  g.fillRect(x, y, TILE, TILE);
  for (let i = 0; i < 4; i++) {
    const h = hash(col * 7 + i, row * 13 + i);
    const px = x + Math.floor(h * (TILE - 1));
    const py = y + Math.floor(hash(col + i * 3, row - i) * (TILE - 2));
    g.fillStyle = h > 0.5 ? '#62b062' : '#43884a';
    g.fillRect(px, py, 1, 2);
  }
}

function drawPath(g, x, y, col, row) {
  g.fillStyle = '#caa572';
  g.fillRect(x, y, TILE, TILE);
  for (let i = 0; i < 3; i++) {
    const px = x + Math.floor(hash(col * 5 + i, row * 3) * (TILE - 2));
    const py = y + Math.floor(hash(col * 2, row * 9 + i) * (TILE - 2));
    g.fillStyle = i % 2 ? '#b38e5c' : '#dcbb8a';
    g.fillRect(px, py, 2, 1);
  }
}

function drawTree(g, x, y, col, row) {
  drawGrass(g, x, y, col, row, true);
  g.fillStyle = '#5a3a1e';
  g.fillRect(x + 6, y + 10, 3, 4);
  g.fillStyle = '#24502d';
  g.fillRect(x + 2, y, 10, 11);
  g.fillRect(x, y + 2, 14, 7);
  g.fillStyle = '#33743f';
  g.fillRect(x + 3, y + 1, 6, 4);
  g.fillRect(x + 2, y + 3, 3, 3);
  g.fillStyle = '#4a9254';
  g.fillRect(x + 4, y + 2, 2, 1);
}

function drawFlowers(g, x, y, col, row) {
  drawGrass(g, x, y, col, row);
  const colors = ['#ffcf4a', '#f3efe6', '#e94f64'];
  for (let i = 0; i < 3; i++) {
    const px = x + 2 + Math.floor(hash(col + i, row * 7) * 9);
    const py = y + 2 + Math.floor(hash(col * 11, row + i) * 9);
    g.fillStyle = colors[i];
    g.fillRect(px, py, 2, 2);
  }
}

function drawWater(g, x, y) {
  g.fillStyle = '#3a7cc2';
  g.fillRect(x, y, TILE, TILE);
}

function drawRoof(g, x, y, col, row) {
  const building = BUILDINGS[buildingOfCol(col)];
  g.fillStyle = building.roof;
  g.fillRect(x, y, TILE, TILE);
  g.fillStyle = building.roofDark;
  for (let line = 2; line < TILE; line += 4) g.fillRect(x, y + line, TILE, 1);
  if (tileAt(col, row - 1) !== 'R') {
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.fillRect(x, y, TILE, 2);
  }
}

function drawWall(g, x, y) {
  g.fillStyle = '#e3d2a8';
  g.fillRect(x, y, TILE, TILE);
  g.fillStyle = '#c8b484';
  for (let line = 3; line < TILE; line += 4) g.fillRect(x, y + line, TILE, 1);
  g.fillRect(x + 4, y, 1, 3);
  g.fillRect(x + 10, y + 4, 1, 3);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(x, y, TILE, 2);
}

function drawDoor(g, x, y) {
  drawWall(g, x, y);
  g.fillStyle = '#8a6a3a';
  g.fillRect(x + 2, y + 2, 10, 12);
  g.fillStyle = '#1e140d';
  g.fillRect(x + 3, y + 3, 8, 11);
  g.fillRect(x + 4, y + 2, 6, 1);
}

function drawTile(g, tile, x, y, col, row) {
  switch (tile) {
    case 'T': return drawTree(g, x, y, col, row);
    case '=': case 'S': case 'G': return drawPath(g, x, y, col, row);
    case 'f': return drawFlowers(g, x, y, col, row);
    case '~': return drawWater(g, x, y);
    case 'R': return drawRoof(g, x, y, col, row);
    case 'W': return drawWall(g, x, y);
    case '1': case '2': case '3': return drawDoor(g, x, y);
    default: return drawGrass(g, x, y, col, row);
  }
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
}

// Une case touchée devient soit une destination, soit une action (porte, pote, grille).
function targetFromTile(col, row) {
  const tile = tileAt(col, row);
  if (WALKABLE.has(tile)) return { goals: [[col, row]], action: null };
  if ('123'.includes(tile)) return { goals: [[col, row + 1]], action: { type: 'door', number: tile } };
  if ((tile === 'R' || tile === 'W') && row >= 5 && row <= DOOR_ROW) {
    const building = buildingOfCol(col);
    const doorCol = BUILDINGS[building].doorCol;
    return { goals: [[doorCol, DOOR_ROW + 1]], action: { type: 'door', number: DOOR_NUMBER[building] } };
  }
  if (NPC_LETTERS.includes(tile)) return { goals: walkableNeighbours(col, row), action: { type: 'npc', id: tile, col, row } };
  if (tile === 'G') return { goals: [[col, row + 1]], action: { type: 'gate' } };
  return null;
}

function onTap(x, y) {
  const mapY = y + cameraY;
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
  const [goalCol, goalRow] = path.length ? path[path.length - 1] : [fromCol, fromRow];
  marker = { col: goalCol, row: goalRow, age: 0 };
  if (!hero.path.length && hero.action) runAction();
}

// ---------- Actions ----------

function bestText(key) {
  const best = save.best[key];
  if (key === 'club') return best ? `${best} % de précision` : '';
  if (key === 'kart') return best ? formatTime(best) : '';
  if (key === 'gym') return best ? `${best} kg` : '';
  return '';
}

async function runAction() {
  const action = hero.action;
  hero.action = null;
  marker = null;

  if (action.type === 'door') {
    const door = DOORS[action.number];
    const best = bestText(door.key);
    const status = save.done[door.key] ? 'Sceau obtenu.' : '';
    const extra = [status, best && `Record : ${best}`].filter(Boolean).join('  ·  ');
    const choice = await ui.dialogue(
      [{ who: door.name, text: door.text + (extra ? `\n${extra}` : '') }],
      [{ label: 'Plus tard', value: false }, { label: 'Entrer', value: true, primary: true }],
    );
    if (choice) game.go(door.scene, { door: action.number });
  }

  if (action.type === 'npc') {
    const npc = NPCS[action.id];
    hero.flip = action.col < hero.col;
    if (npc.hearts) ui.startHeartRain();
    await ui.dialogue(npc.lines.map((text) => ({ who: npc.name, text })));
    if (npc.hearts) ui.stopHeartRain();
  }

  if (action.type === 'gate') {
    if (allDone()) {
      sfx.gate();
      await ui.dialogue([{ who: '', text: 'Les trois sceaux brillent. La grille s\'ouvre.' }]);
      game.go('ending');
    } else {
      const count = Object.values(save.done).filter(Boolean).length;
      await ui.dialogue([{ who: '', text: `${GATE_CLOSED} (${count}/3)` }]);
    }
  }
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
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(Math.round(x - 4), Math.round(y + 5), 8, 2);
  drawSprite(ctx, frames[frame], palette, x - 5, y + TILE / 2 - 14, { flip });
}

// Petits cœurs qui montent autour des filles marquées « hearts ».
function updateHearts(dt) {
  for (const letter of NPC_LETTERS) {
    if (!NPCS[letter].hearts) continue;
    const row = MAP.findIndex((line) => line.includes(letter));
    const col = MAP[row].indexOf(letter);
    if (Math.random() < dt * 2.2) {
      floatingHearts.push({
        x: col * TILE + TILE / 2 + (Math.random() - 0.5) * 14,
        y: row * TILE,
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

function drawIconBadge(ctx, building, done) {
  const info = BUILDINGS[building];
  const x = info.doorCol * TILE + 2;
  const y = 5 * TILE + 3 - cameraY;
  ctx.fillStyle = '#1b1b2a';
  ctx.fillRect(x - 1, y - 1, 12, 12);
  ctx.fillStyle = done ? '#ffcf4a' : '#f3efe6';
  ctx.fillRect(x, y, 10, 10);
  drawSprite(ctx, ICONS[info.icon], { k: '#1b1b2a', w: '#f3efe6' }, x + 3, y + 2);
}

function drawGate(ctx) {
  const x = 6 * TILE;
  const y = 1 * TILE - cameraY;
  ctx.fillStyle = '#6d6a7c';
  ctx.fillRect(x - 2, y - 4, 2, TILE + 4);
  ctx.fillRect(x + TILE, y - 4, 2, TILE + 4);
  if (allDone()) {
    const pulse = 0.5 + Math.sin(time * 4) * 0.25;
    ctx.fillStyle = `rgba(255, 207, 74, ${pulse})`;
    ctx.fillRect(x, y, TILE, TILE);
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
  const count = Object.values(save.done).filter(Boolean).length;
  return `Sceaux ${count}/3`;
}

export const hubScene = {
  async enter(params) {
    if (!mapCanvas) mapCanvas = buildMapCanvas();
    if (params.door) {
      const building = DOORS[params.door].key;
      placeHero(BUILDINGS[building].doorCol, DOOR_ROW + 1);
    } else {
      const spawnRow = MAP.findIndex((line) => line.includes('S'));
      placeHero(MAP[spawnRow].indexOf('S'), spawnRow);
    }
    updateCamera(0, true);
    if (params.preview) return; // décor derrière l'écran titre
    ui.showHud({ title: '', info: hudInfo() });

    if (!save.seenIntro) {
      await ui.dialogue(INTRO);
      save.seenIntro = true;
      persist();
    } else if (params.justFinished && allDone()) {
      sfx.gate();
      await ui.dialogue([{ who: '', text: 'Un grondement au nord… La grille s\'est ouverte.' }]);
    }
  },

  exit() {
    ui.hideHud();
  },

  pointerDown(x, y) {
    if (ui.isBusy()) return;
    onTap(x, y);
  },

  update(dt) {
    time += dt;
    gateGlow += dt;
    updateHero(dt);
    updateHearts(dt);
    updateCamera(dt);
  },

  draw(ctx) {
    ctx.drawImage(mapCanvas, 0, Math.round(-PAD_ROWS * TILE - cameraY));
    drawWaterShimmer(ctx);
    drawGate(ctx);
    Object.keys(BUILDINGS).forEach((building) => drawIconBadge(ctx, building, save.done[building]));
    drawMarker(ctx);

    const idleFrame = Math.floor(time * 1.5) % 2;
    const people = [];
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const tile = MAP[row][col];
        if (!NPC_LETTERS.includes(tile)) continue;
        const x = col * TILE + TILE / 2;
        const y = row * TILE + TILE / 2;
        people.push({ y, draw: () => drawPerson(ctx, NPC_PALETTES[tile], x, y - cameraY, idleFrame, hero.x < x, GIRL_FRAMES) });
      }
    }
    const heroFrame = hero.path.length ? Math.floor(hero.walkTime * 8) % 2 : 0;
    people.push({ y: hero.y, draw: () => drawPerson(ctx, HERO_PALETTE, hero.x, hero.y - cameraY, heroFrame, hero.flip) });
    people.sort((a, b) => a.y - b.y).forEach((person) => person.draw());
    drawHearts(ctx);
  },
};
