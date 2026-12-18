// Circuit des Pins : trois tours au chrono. Doigt à gauche ou à droite pour tourner.

import { game, formatTime } from '../game.js';
import { hash } from '../pixel.js';
import * as ui from '../ui.js';
import { sfx, createEngine, playSound } from '../audio.js';
import { SOUND_FILES } from '../audio-files.js';
import { music } from '../music.js';
import { save, persist } from '../storage.js';

const WORLD_MARGIN = 220; // décor autour du circuit, pour ne jamais voir le bord
const CONTROL_POINTS = [
  [210, 640], [330, 630], [380, 560], [360, 470], [290, 420], [300, 340],
  [370, 280], [370, 160], [300, 80], [190, 70], [100, 110], [70, 210],
  [130, 290], [150, 370], [80, 440], [60, 540], [100, 620],
].map(([x, y]) => [x + WORLD_MARGIN, y + WORLD_MARGIN]);
const SAMPLES_PER_SEGMENT = 16;
const WORLD_WIDTH = 440 + WORLD_MARGIN * 2;
const WORLD_HEIGHT = 720 + WORLD_MARGIN * 2;
const HALF_WIDTH = 22;
const LAPS = 3;
const ROAD_SPEED = 115;
const GRASS_SPEED = 45;
const BOOST_SPEED = 170;
const ACCELERATION = 90;
const TURN_RATE = 2.9;
const BOOST_PADS = [0.3, 0.62]; // position le long du circuit (0 → 1)

let track = [];
let trackLength = 0;
let worldCanvas = null;
let boostPads = [];

const kart = { x: 0, y: 0, angle: 0, speed: 0, trackIndex: 0, boostTime: 0, onRoad: true };
let camera = { x: 0, y: 0 };
let state = 'countdown';
let countdown = 0;
let startFromFile = false; // le fichier de départ remplace les bips
let startSoundPlaying = null;
let raceTime = 0;
let lap = 1;
let passedHalfway = false;
let lapTimes = [];
let lapStart = 0;
let engine = null;
const pointers = new Map(); // pointerId → 'left' | 'right'
let dust = [];

// ---------- Circuit ----------

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const coord = (i) => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3);
  return [coord(0), coord(1)];
}

function buildTrack() {
  const count = CONTROL_POINTS.length;
  track = [];
  for (let i = 0; i < count; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + count) % count];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % count];
    const p3 = CONTROL_POINTS[(i + 2) % count];
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s++) track.push(catmullRom(p0, p1, p2, p3, s / SAMPLES_PER_SEGMENT));
  }
  trackLength = 0;
  for (let i = 0; i < track.length; i++) {
    const [ax, ay] = track[i];
    const [bx, by] = track[(i + 1) % track.length];
    trackLength += Math.hypot(bx - ax, by - ay);
  }
  boostPads = BOOST_PADS.map((ratio) => {
    const index = Math.floor(ratio * track.length);
    const [x, y] = track[index];
    const [nx, ny] = track[(index + 1) % track.length];
    return { x, y, angle: Math.atan2(ny - y, nx - x) };
  });
}

function tracePath(g) {
  g.beginPath();
  track.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
}

function buildWorldCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_WIDTH;
  canvas.height = WORLD_HEIGHT;
  const g = canvas.getContext('2d');

  g.fillStyle = '#3f8a46';
  g.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = hash(i, 3) > 0.5 ? '#4b9a52' : '#367a3d';
    g.fillRect(Math.floor(hash(i, 1) * WORLD_WIDTH), Math.floor(hash(i, 2) * WORLD_HEIGHT), 1, 2);
  }
  // Quelques pins autour du circuit
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(hash(i, 11) * WORLD_WIDTH);
    const y = Math.floor(hash(i, 12) * WORLD_HEIGHT);
    if (distanceToTrack(x, y) < HALF_WIDTH + 14) continue;
    g.fillStyle = '#5a3a1e';
    g.fillRect(x - 1, y + 4, 2, 3);
    g.fillStyle = '#24502d';
    g.fillRect(x - 4, y - 2, 8, 6);
    g.fillRect(x - 2, y - 5, 4, 3);
  }

  g.lineJoin = 'round';
  g.lineCap = 'round';
  tracePath(g);
  g.lineWidth = HALF_WIDTH * 2 + 6;
  g.strokeStyle = '#f3efe6';
  g.stroke();
  g.setLineDash([6, 6]);
  g.strokeStyle = '#d63c3c';
  g.stroke();
  g.setLineDash([]);
  g.lineWidth = HALF_WIDTH * 2;
  g.strokeStyle = '#575463';
  g.stroke();
  g.setLineDash([8, 10]);
  g.lineWidth = 1;
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.stroke();
  g.setLineDash([]);

  // Ligne de départ en damier
  const [sx, sy] = track[0];
  const [nx, ny] = track[1];
  g.save();
  g.translate(sx, sy);
  g.rotate(Math.atan2(ny - sy, nx - sx));
  for (let i = -HALF_WIDTH; i < HALF_WIDTH; i += 3) {
    for (let j = 0; j < 2; j++) {
      g.fillStyle = (Math.floor(i / 3) + j) % 2 ? '#111' : '#fff';
      g.fillRect(j * 3 - 3, i, 3, 3);
    }
  }
  g.restore();

  // Flèches de turbo
  boostPads.forEach((pad) => {
    g.save();
    g.translate(pad.x, pad.y);
    g.rotate(pad.angle);
    g.fillStyle = '#ffcf4a';
    for (let k = 0; k < 3; k++) {
      const offset = -8 + k * 6;
      g.beginPath();
      g.moveTo(offset, -7);
      g.lineTo(offset + 5, 0);
      g.lineTo(offset, 7);
      g.lineTo(offset - 2, 7);
      g.lineTo(offset + 3, 0);
      g.lineTo(offset - 2, -7);
      g.fill();
    }
    g.restore();
  });
  return canvas;
}

function distanceToTrack(x, y) {
  let best = Infinity;
  for (const [tx, ty] of track) best = Math.min(best, Math.hypot(tx - x, ty - y));
  return best;
}

// Cherche le point du circuit le plus proche, autour du dernier connu.
function nearestTrackIndex(x, y, around) {
  let bestIndex = around;
  let bestDistance = Infinity;
  for (let offset = -30; offset <= 30; offset++) {
    const index = (around + offset + track.length) % track.length;
    const [tx, ty] = track[index];
    const distance = Math.hypot(tx - x, ty - y);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  }
  return { index: bestIndex, distance: bestDistance };
}

// ---------- Course ----------

// Temps cibles en secondes. Le pilote automatique de test boucle en 41,8 s.
const MEDALS = [
  { name: 'Or', color: '#ffcf4a', time: 42.5 },
  { name: 'Argent', color: '#d7d7e0', time: 47 },
  { name: 'Bronze', color: '#d08a4e', time: 54 },
];

function medalFor(time) {
  return MEDALS.find((medal) => time <= medal.time) || null;
}

function hudText() {
  return `Tour ${Math.min(lap, LAPS)}/${LAPS} · ${formatTime(raceTime)}`;
}

function updateLaps() {
  const index = kart.trackIndex;
  const total = track.length;
  if (index > total * 0.4 && index < total * 0.6) passedHalfway = true;
}

function crossedFinishLine(previousIndex, index) {
  const total = track.length;
  return passedHalfway && previousIndex > total * 0.85 && index < total * 0.15;
}

async function finishRace() {
  state = 'finished';
  if (engine) engine.stop();
  engine = null;
  sfx.win();

  const firstTime = !save.done.kart;
  const record = !save.best.kart || raceTime < save.best.kart;
  save.done.kart = true;
  if (record) save.best.kart = raceTime;
  persist();

  const medal = medalFor(raceTime);
  const medalText = medal ? `Médaille <strong style="color:${medal.color}">${medal.name}</strong>` : 'Pas de médaille cette fois';
  const laps = lapTimes.map((time, i) => `T${i + 1} ${formatTime(time)}`).join(' · ');
  const choice = await ui.showScreen({
    title: 'Arrivée',
    body: `${firstTime ? '+1 bodycount.\n' : ''}<span class="big-number">${formatTime(raceTime)}</span>${medalText}${record ? ' · nouveau record' : ''}\n\n${laps}`,
    buttons: [
      { label: 'Retour à la carte', value: 'hub', primary: true },
      { label: 'Recommencer', value: 'again' },
    ],
  });
  if (choice === 'again') game.go('kart', { door: '2' });
  else game.go('hub', { door: '2', justFinished: firstTime });
}

function steering() {
  let left = false;
  let right = false;
  pointers.forEach((side) => {
    if (side === 'left') left = true;
    else right = true;
  });
  return { left, right, value: (right ? 1 : 0) - (left ? 1 : 0) };
}

function updateKart(dt) {
  const steer = steering().value;
  const maxSpeed = kart.boostTime > 0 ? BOOST_SPEED : kart.onRoad ? ROAD_SPEED : GRASS_SPEED;
  if (kart.speed < maxSpeed) kart.speed = Math.min(maxSpeed, kart.speed + ACCELERATION * dt);
  else kart.speed = Math.max(maxSpeed, kart.speed - 160 * dt);

  kart.angle += steer * TURN_RATE * dt * Math.min(1, kart.speed / 50);
  kart.x += Math.cos(kart.angle) * kart.speed * dt;
  kart.y += Math.sin(kart.angle) * kart.speed * dt;
  kart.x = Math.min(WORLD_WIDTH - 4, Math.max(4, kart.x));
  kart.y = Math.min(WORLD_HEIGHT - 4, Math.max(4, kart.y));

  const previousIndex = kart.trackIndex;
  const nearest = nearestTrackIndex(kart.x, kart.y, kart.trackIndex);
  kart.trackIndex = nearest.index;
  kart.onRoad = nearest.distance <= HALF_WIDTH;
  kart.boostTime = Math.max(0, kart.boostTime - dt);

  for (const pad of boostPads) {
    if (kart.boostTime < 0.3 && Math.hypot(pad.x - kart.x, pad.y - kart.y) < 12) {
      kart.boostTime = 0.9;
      sfx.boost();
    }
  }

  if (!kart.onRoad && kart.speed > 20 && Math.random() < 0.6) {
    dust.push({ x: kart.x, y: kart.y, life: 0.4 });
  }

  updateLaps();
  if (crossedFinishLine(previousIndex, kart.trackIndex)) {
    lapTimes.push(raceTime - lapStart);
    lapStart = raceTime;
    passedHalfway = false;
    lap++;
    if (lap > LAPS) {
      finishRace();
      return;
    }
    sfx.beep(false);
    ui.pop(lap === LAPS ? 'Dernier tour' : `Tour ${lap}`);
  }
  if (engine) engine.setSpeed(kart.speed / BOOST_SPEED);
}

function updateCamera(dt, instant = false) {
  const lookAhead = 26;
  const targetX = kart.x + Math.cos(kart.angle) * lookAhead - game.width / 2;
  const targetY = kart.y + Math.sin(kart.angle) * lookAhead - game.height / 2;
  const blend = instant ? 1 : Math.min(1, dt * 5);
  camera.x += (targetX - camera.x) * blend;
  camera.y += (targetY - camera.y) * blend;
}

// ---------- Dessin ----------

function drawKart(ctx) {
  ctx.save();
  ctx.translate(Math.round(kart.x - camera.x), Math.round(kart.y - camera.y));
  ctx.rotate(kart.angle);
  if (kart.boostTime > 0) {
    ctx.fillStyle = Math.random() < 0.5 ? '#ffcf4a' : '#ff8a3d';
    ctx.fillRect(-10 - Math.random() * 3, -2, 4, 4);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(-6, -4, 13, 9);
  ctx.fillStyle = '#16141f';
  ctx.fillRect(-6, -6, 4, 2);
  ctx.fillRect(2, -6, 4, 2);
  ctx.fillRect(-6, 4, 4, 2);
  ctx.fillRect(2, 4, 4, 2);
  ctx.fillStyle = '#e94f64';
  ctx.fillRect(-6, -4, 12, 8);
  ctx.fillStyle = '#b8324a';
  ctx.fillRect(5, -3, 3, 6);
  ctx.fillStyle = '#2f6fd6';
  ctx.fillRect(-3, -2, 4, 4);
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(0, -1, 1, 2);
  ctx.restore();
}

function drawDust(ctx, dt) {
  dust = dust.filter((particle) => (particle.life -= dt) > 0);
  for (const particle of dust) {
    ctx.fillStyle = `rgba(160, 130, 90, ${particle.life * 2})`;
    ctx.fillRect(Math.round(particle.x - camera.x), Math.round(particle.y - camera.y), 2, 2);
  }
}

function drawControls(ctx) {
  const { left, right } = steering();
  const y = game.height - 34;
  const drawArrow = (centerX, direction, active) => {
    ctx.fillStyle = active ? 'rgba(255, 207, 74, 0.9)' : 'rgba(20, 18, 31, 0.55)';
    ctx.beginPath();
    ctx.arc(centerX, y, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = active ? '#241a05' : '#f3efe6';
    ctx.beginPath();
    ctx.moveTo(centerX + direction * 7, y);
    ctx.lineTo(centerX - direction * 5, y - 8);
    ctx.lineTo(centerX - direction * 5, y + 8);
    ctx.fill();
  };
  drawArrow(28, -1, left);
  drawArrow(game.width - 28, 1, right);
}

// ---------- Scène ----------

function backToMap() {
  game.go('hub', { door: '2' });
}

export const kartScene = {
  enter() {
    if (!track.length) buildTrack();
    if (!worldCanvas) worldCanvas = buildWorldCanvas();
    const [sx, sy] = track[0];
    const [nx, ny] = track[1];
    Object.assign(kart, { x: sx - 10 * Math.cos(Math.atan2(ny - sy, nx - sx)), y: sy, angle: Math.atan2(ny - sy, nx - sx), speed: 0, trackIndex: 0, boostTime: 0, onRoad: true });
    kart.y = sy - 10 * Math.sin(kart.angle);
    state = 'countdown';
    // « 3 » s'affiche quand countdown passe 3,6 : on le cale sur le premier bip du fichier
    const startSound = SOUND_FILES.kartStart;
    startFromFile = Boolean(startSound && startSound.file);
    countdown = startFromFile ? (startSound.firstBeep || 0) + 3.6 : 4;
    if (startFromFile) {
      // La musique de course attend le départ, pour ne pas couvrir le son
      music.stop();
      music.prepare('kart'); // prête pour le « Partez ! »
      startSoundPlaying = playSound('kartStart');
    }
    raceTime = 0;
    lap = 1;
    lapStart = 0;
    lapTimes = [];
    passedHalfway = false;
    dust = [];
    pointers.clear();
    updateCamera(0, true);
    engine = createEngine();
    ui.showHud({ title: 'Kart', info: hudText(), onBack: backToMap });
  },

  exit() {
    if (startSoundPlaying) startSoundPlaying.fadeOut(0.3);
    startSoundPlaying = null;
    if (engine) engine.stop();
    engine = null;
    state = 'quit';
    ui.hideHud();
    ui.hideScreen();
  },

  pointerDown(x, y, id) {
    pointers.set(id, x < game.width / 2 ? 'left' : 'right');
  },

  pointerMove(x, y, id) {
    if (pointers.has(id)) pointers.set(id, x < game.width / 2 ? 'left' : 'right');
  },

  pointerUp(x, y, id) {
    pointers.delete(id);
  },

  update(dt) {
    if (state === 'countdown') {
      const before = Math.ceil(countdown - 0.6);
      countdown -= dt;
      const after = Math.ceil(countdown - 0.6);
      if (after !== before && after >= 0 && after <= 3) {
        if (after > 0) {
          if (!startFromFile) sfx.beep(false);
          ui.pop(String(after), 'big');
        } else {
          if (!startFromFile) sfx.beep(true);
          else {
            // Le son de départ s'efface pendant que la musique de course monte doucement
            if (startSoundPlaying) startSoundPlaying.fadeOut(1.5);
            music.play('kart', { fadeIn: 3 });
          }
          ui.pop('Partez !', 'big perfect');
          state = 'racing';
        }
      }
      updateCamera(dt);
      return;
    }
    if (state !== 'racing') return;
    raceTime += dt;
    updateKart(dt);
    updateCamera(dt);
    if (state === 'racing') ui.setHudInfo(hudText());
  },

  draw(ctx, dt) {
    ctx.fillStyle = '#2f6b35';
    ctx.fillRect(0, 0, game.width, game.height);
    ctx.drawImage(worldCanvas, Math.round(-camera.x), Math.round(-camera.y));
    drawDust(ctx, dt);
    drawKart(ctx);
    if (state === 'racing' || state === 'countdown') drawControls(ctx);
  },
};

// Pour les tests dans la console.
export function debugState() {
  return { kart, track, state };
}
