// Personnages en pied (16 x 28 pixels), assemblés à partir d'une description :
// carrure, coupe de cheveux, barbe, lunettes, haut, chaussures…

const WIDTH = 16;
const HEIGHT = 28;

function makeGrid() {
  return Array.from({ length: HEIGHT }, () => Array(WIDTH).fill('.'));
}

function fill(grid, x0, x1, y0, y1, key) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (y >= 0 && y < HEIGHT && x >= 0 && x < WIDTH) grid[y][x] = key;
    }
  }
}

// ---------- Corps ----------

function drawTorso(grid, { build, top, back }) {
  const torso = { normal: [4, 11], slim: [5, 10], muscular: [3, 12] }[build];
  const arms = { normal: [[2, 3], [12, 13]], slim: [[3, 4], [11, 12]], muscular: [[0, 2], [13, 15]] }[build];
  const armBottom = build === 'muscular' ? 16 : 17;

  // Bras (peau), manches ensuite selon le haut
  arms.forEach(([x0, x1]) => fill(grid, x0, x1, 10, armBottom, 's'));
  arms.forEach(([x0, x1]) => fill(grid, x0, x1, armBottom + 1, armBottom + 1, 'z'));
  if (top === 'tshirt') arms.forEach(([x0, x1]) => fill(grid, x0, x1, 10, 12, 't'));
  if (top === 'hoodie' || top === 'coat') arms.forEach(([x0, x1]) => fill(grid, x0, x1, 10, armBottom, 't'));

  // Tronc
  fill(grid, torso[0], torso[1], 10, 18, 't');
  if (build === 'muscular') {
    fill(grid, 3, 3, 16, 18, '.');
    fill(grid, 12, 12, 16, 18, '.');
    fill(grid, 5, 10, 13, 13, 'u'); // pectoraux
    fill(grid, 7, 8, 14, 17, 'u'); // abdos
  }
  if (top === 'tank') {
    fill(grid, 6, 9, 10, 10, 's');
    fill(grid, torso[0], torso[0], 10, 11, 's');
    fill(grid, torso[1], torso[1], 10, 11, 's');
  }
  if (top === 'hoodie') {
    fill(grid, 5, 10, 15, 16, 'u'); // poche
    if (!back) {
      fill(grid, 7, 7, 11, 13, 'w'); // cordons
      fill(grid, 8, 8, 11, 13, 'w');
    }
  }
  if (top === 'coat') {
    fill(grid, 3, 12, 17, 22, 't'); // le manteau descend sur les jambes
    fill(grid, 4, 11, 16, 16, 'u'); // ceinture
    fill(grid, 7, 8, 10, 22, 'u'); // revers
  }
}

function drawLegs(grid, { legs }) {
  if (legs === 'skirt') {
    fill(grid, 3, 12, 19, 21, 'p');
    fill(grid, 5, 6, 22, 25, 'q');
    fill(grid, 9, 10, 22, 25, 'q');
    return;
  }
  fill(grid, 4, 7, 19, 25, 'p');
  fill(grid, 8, 11, 19, 25, 'p');
  fill(grid, 7, 8, 21, 25, 'q');
}

function drawShoes(grid, { shoes }) {
  if (shoes === 'clown') {
    fill(grid, 3, 6, 25, 25, 'o');
    fill(grid, 9, 12, 25, 25, 'o');
    fill(grid, 1, 7, 26, 26, 'o');
    fill(grid, 8, 14, 26, 26, 'o');
    fill(grid, 0, 7, 27, 27, 'o');
    fill(grid, 8, 15, 27, 27, 'o');
    fill(grid, 1, 2, 26, 26, 'r');
    fill(grid, 13, 14, 26, 26, 'r');
    return;
  }
  if (shoes === 'heels') {
    fill(grid, 5, 6, 26, 26, 'o');
    fill(grid, 9, 10, 26, 26, 'o');
    fill(grid, 5, 5, 27, 27, 'o');
    fill(grid, 10, 10, 27, 27, 'o');
    return;
  }
  fill(grid, 4, 7, 26, 27, 'o');
  fill(grid, 8, 11, 26, 27, 'o');
  fill(grid, 3, 3, 27, 27, 'o');
  fill(grid, 12, 12, 27, 27, 'o');
}

// ---------- Tête ----------

function drawHead(grid) {
  fill(grid, 4, 11, 2, 8, 's');
  fill(grid, 3, 3, 5, 6, 'z');
  fill(grid, 12, 12, 5, 6, 'z');
  fill(grid, 6, 9, 9, 9, 's');
}

function drawFace(grid, { beard, glasses }) {
  grid[5][6] = 'e';
  grid[5][9] = 'e';
  fill(grid, 7, 8, 7, 7, 'm');
  if (beard) {
    fill(grid, 4, 4, 5, 8, 'b');
    fill(grid, 11, 11, 5, 8, 'b');
    fill(grid, 4, 6, 7, 7, 'b');
    fill(grid, 9, 11, 7, 7, 'b');
    fill(grid, 5, 10, 8, 8, 'b');
    fill(grid, 6, 9, 6, 6, 'b'); // moustache
    fill(grid, 7, 8, 7, 7, 'm');
  }
  if (glasses) {
    // Deux montures carrées avec un verre clair au-dessus de l'œil
    [5, 8].forEach((x) => {
      fill(grid, x, x + 2, 4, 4, 'g');
      fill(grid, x, x + 2, 6, 6, 'g');
      grid[5][x] = 'g';
      grid[5][x + 2] = 'g';
    });
    grid[4][6] = 'l';
    grid[4][9] = 'l';
  }
}

function drawHair(grid, { hair }) {
  switch (hair) {
    case 'short':
      fill(grid, 4, 11, 1, 2, 'h');
      fill(grid, 3, 3, 2, 4, 'h');
      fill(grid, 12, 12, 2, 4, 'h');
      fill(grid, 4, 8, 3, 3, 'h');
      break;
    case 'buzz':
      fill(grid, 5, 10, 1, 1, 'h');
      fill(grid, 4, 11, 2, 2, 'h');
      fill(grid, 4, 4, 3, 4, 'h');
      fill(grid, 11, 11, 3, 4, 'h');
      break;
    case 'bald':
      fill(grid, 5, 10, 1, 1, 's');
      fill(grid, 4, 4, 3, 5, 'h');
      fill(grid, 11, 11, 3, 5, 'h');
      grid[2][6] = 'w'; // reflet sur le crâne
      break;
    case 'curly':
      [4, 5, 7, 8, 10, 11].forEach((x) => { grid[0][x] = 'h'; });
      fill(grid, 3, 12, 1, 1, 'h');
      fill(grid, 2, 13, 2, 2, 'h');
      fill(grid, 2, 4, 3, 3, 'h');
      fill(grid, 11, 13, 3, 3, 'h');
      fill(grid, 2, 3, 4, 4, 'h');
      fill(grid, 12, 13, 4, 4, 'h');
      [[5, 1], [9, 1], [3, 2], [7, 2], [12, 2], [3, 4]].forEach(([x, y]) => { grid[y][x] = 'H'; });
      break;
    case 'longWavy':
      fill(grid, 5, 10, 0, 0, 'h');
      fill(grid, 4, 11, 1, 1, 'h');
      fill(grid, 3, 12, 2, 2, 'h');
      fill(grid, 3, 7, 3, 3, 'h');
      fill(grid, 11, 12, 3, 3, 'h');
      for (let y = 4; y <= 16; y++) {
        const wave = Math.floor(y / 2) % 2;
        fill(grid, 2 + wave, 3 + wave, y, y, 'h');
        fill(grid, 12 - wave, 13 - wave, y, y, 'h');
      }
      break;
    case 'bun':
      fill(grid, 6, 9, 0, 0, 'h');
      fill(grid, 4, 11, 1, 2, 'h');
      fill(grid, 3, 3, 2, 4, 'h');
      fill(grid, 12, 12, 2, 4, 'h');
      break;
    default:
      break;
  }
}

function drawHeadphones(grid) {
  fill(grid, 4, 11, 0, 0, 'x');
  fill(grid, 3, 3, 1, 2, 'x');
  fill(grid, 12, 12, 1, 2, 'x');
  fill(grid, 2, 3, 3, 6, 'x');
  fill(grid, 12, 13, 3, 6, 'x');
}

function drawBag(grid) {
  grid[15][13] = 'c';
  grid[15][15] = 'c';
  fill(grid, 13, 15, 16, 19, 'c');
  grid[17][14] = 'r';
}

// ---------- Assemblage ----------

export function buildCharacter(look, { back = false } = {}) {
  const grid = makeGrid();
  drawLegs(grid, look);
  drawShoes(grid, look);
  drawTorso(grid, { ...look, back });
  drawHead(grid);
  if (back) {
    // Vu de dos : cheveux à la place du visage, capuche pour un sweat
    fill(grid, 4, 11, 1, 7, look.hair === 'bald' ? 's' : 'h');
    if (look.top === 'hoodie') fill(grid, 4, 11, 8, 10, 'u');
  } else {
    drawFace(grid, look);
  }
  drawHair(grid, look);
  if (look.headphones) drawHeadphones(grid);
  if (look.bag) drawBag(grid);

  const rows = grid.map((line) => line.join(''));
  const palette = {
    s: look.skin,
    z: look.skinShade || look.skin,
    h: look.hairColor,
    H: look.hairLight || look.hairColor,
    e: look.eyes || '#1b1b2a',
    m: look.mouth || '#8a4a3a',
    b: look.beardColor || look.hairColor,
    g: '#1b1b2a',
    l: '#bfe3f0',
    w: look.white || '#f3efe6',
    t: look.topColor,
    u: look.topShade || look.topColor,
    p: look.pantsColor,
    q: look.legsShade || look.pantsColor,
    o: look.shoeColor,
    r: look.shoeAccent || look.shoeColor,
    c: look.bagColor || '#7a2a4a',
    x: look.headphonesColor || '#e94f64',
  };
  return { rows, palette };
}

// ---------- Les gens du jeu ----------

export const LOOKS = {
  sam: {
    build: 'normal', skin: '#6b4430', skinShade: '#5a3826', eyes: '#f3efe6', mouth: '#4a2a1e',
    hair: 'short', hairColor: '#141018', headphones: true,
    top: 'tank', topColor: '#2f6fd6', pantsColor: '#2b2f4a', legs: 'pants', shoes: 'normal', shoeColor: '#f2f2f2',
  },
  reda: {
    build: 'normal', skin: '#c89270', skinShade: '#b07c5c',
    hair: 'curly', hairColor: '#24160e', hairLight: '#3e2a1c', beard: true,
    top: 'tshirt', topColor: '#6b3fa0', pantsColor: '#34495e', legsShade: '#2c3e50', legs: 'pants', shoes: 'normal', shoeColor: '#f2f2f2',
  },
  abel: {
    build: 'normal', skin: '#f0c8a8', skinShade: '#dcb090',
    hair: 'curly', hairColor: '#5a3a22', hairLight: '#7a5232', beard: true, beardColor: '#4a2e1a', glasses: true,
    top: 'tshirt', topColor: '#c8463c', pantsColor: '#2b2f4a', legsShade: '#22263c', legs: 'pants',
    shoes: 'clown', shoeColor: '#e03a3a', shoeAccent: '#ffcf4a',
  },
  jerem: {
    build: 'muscular', skin: '#f0c8a8', skinShade: '#dcb090',
    hair: 'bald', hairColor: '#6b4a2a', beard: true, beardColor: '#6b4a2a', white: '#ffe8d6',
    top: 'tank', topColor: '#3a3a4a', topShade: '#2c2c3a', pantsColor: '#2b2f4a', legsShade: '#22263c', legs: 'pants', shoes: 'normal', shoeColor: '#f2f2f2',
  },
  nico: {
    build: 'normal', skin: '#ecc2a0', skinShade: '#d8ac8a',
    hair: 'short', hairColor: '#2a1a10',
    top: 'tank', topColor: '#2a9d8f', topShade: '#1f7368', pantsColor: '#2b2f4a', legsShade: '#22263c', legs: 'pants', shoes: 'normal', shoeColor: '#f2f2f2',
  },
  mother: {
    build: 'normal', skin: '#6b4430', skinShade: '#5a3826', eyes: '#f3efe6', mouth: '#4a2a1e',
    hair: 'bun', hairColor: '#1b1210',
    top: 'tshirt', topColor: '#c0392b', pantsColor: '#c0392b', legsShade: '#6b4430', legs: 'skirt', shoes: 'normal', shoeColor: '#2a1a14',
  },
  noe: {
    build: 'slim', skin: '#f0c8a8', skinShade: '#dcb090',
    hair: 'buzz', hairColor: '#6b5644',
    top: 'hoodie', topColor: '#1b1b22', topShade: '#2a2a34', pantsColor: '#2b2f4a', legsShade: '#22263c', legs: 'pants', shoes: 'normal', shoeColor: '#f2f2f2',
  },
};

const cache = new Map();

export function character(name, options = {}) {
  const key = `${name}-${options.back ? 'back' : 'front'}`;
  if (!cache.has(key)) cache.set(key, buildCharacter(LOOKS[name], options));
  return cache.get(key);
}

export const CHARACTER_SIZE = { width: WIDTH, height: HEIGHT };
