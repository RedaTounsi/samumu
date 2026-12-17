// Le Sous-Sol : on frappe le Videur en tapant sur les notes, pile sur le beat.

import { game, seededRandom } from '../game.js';
import { drawSprite, BOUNCER, BOUNCER_PALETTE } from '../pixel.js';
import * as ui from '../ui.js';
import { drums, sfx, now, heardTime } from '../audio.js';
import { save, persist } from '../storage.js';

const LANE_COUNT = 3;
const LANE_COLORS = ['#e94f64', '#ffcf4a', '#4fc3e9'];
const TRAVEL_TIME = 1.5; // secondes entre l'apparition d'une note et la ligne de frappe
const PERFECT_WINDOW = 0.06;
const GOOD_WINDOW = 0.14;
const COUNT_IN_BEATS = 4;
const SECTIONS = [
  { bpm: 96, beats: 16, extraNoteChance: 0 },
  { bpm: 112, beats: 16, extraNoteChance: 0.35 },
  { bpm: 128, beats: 24, extraNoteChance: 0.6 },
];
const BASS_LINE = [110, 110, 130.8, 98];
// Accord de chaque mesure (la mineur, la mineur, do, sol) : chaque piste joue une note de l'accord.
const CHORDS = [
  [440, 523.3, 659.3],
  [440, 523.3, 659.3],
  [523.3, 659.3, 784],
  [392, 493.9, 587.3],
];
const PLAYER_LIVES = 10;

let beats = [];
let notes = [];
let songStart = 0;
let songEnd = 0;
let scheduledBeats = 0;
let state = 'playing';
let bossHp = 0;
let bossMaxHp = 0;
let lives = 0;
let combo = 0;
let counts = { perfect: 0, good: 0, miss: 0 };
let lanePress = [0, 0, 0];
let bossFlash = 0;
let shake = 0;
let lastVisibleBeat = -1;
let beatPulse = 0;
let bossFall = 0;
let clockOffset = null; // écart lissé entre performance.now et la musique entendue

// ---------- Partition ----------

function buildSong() {
  const random = seededRandom(1219);
  beats = [];
  notes = [];
  let time = 0;

  for (let i = 0; i < COUNT_IN_BEATS; i++) {
    beats.push({ time, bpm: SECTIONS[0].bpm, countIn: true, section: 0 });
    time += 60 / SECTIONS[0].bpm;
  }

  let lastLane = -1;
  let repeats = 0;
  const pickLane = () => {
    let lane = Math.floor(random() * LANE_COUNT);
    if (lane === lastLane && ++repeats >= 2) {
      lane = (lane + 1 + Math.floor(random() * 2)) % LANE_COUNT;
      repeats = 0;
    } else if (lane !== lastLane) {
      repeats = 0;
    }
    lastLane = lane;
    return lane;
  };

  SECTIONS.forEach((section, sectionIndex) => {
    const beatLength = 60 / section.bpm;
    for (let i = 0; i < section.beats; i++) {
      beats.push({ time, bpm: section.bpm, countIn: false, section: sectionIndex });
      notes.push({ time, lane: pickLane(), state: 'pending' });
      const isLastBeat = sectionIndex === SECTIONS.length - 1 && i === section.beats - 1;
      if (!isLastBeat && random() < section.extraNoteChance) {
        notes.push({ time: time + beatLength / 2, lane: pickLane(), state: 'pending' });
      }
      time += beatLength;
    }
  });
  songEnd = time + 0.8;
}

function scheduleBeat(index) {
  const beat = beats[index];
  const time = songStart + beat.time;
  const half = 30 / beat.bpm;

  if (beat.countIn) {
    drums.stab(time, index === COUNT_IN_BEATS - 1 ? 1320 : 880);
    return;
  }
  const n = index - COUNT_IN_BEATS;
  const bassNote = BASS_LINE[Math.floor(n / 4) % BASS_LINE.length];
  drums.kick(time);
  drums.hat(time + half, beat.section > 0 && n % 2 === 1);
  if (n % 4 === 1 || n % 4 === 3) drums.snare(time);
  drums.bass(time + half, bassNote, half * 0.8);
  if (beat.section === 2) drums.stab(time + half, bassNote * 4);
}

// Temps de la chanson tel qu'on l'entend, pour un instant performance.now donné.
// L'écart est lissé pour que les notes défilent sans à-coups.
function updateClock() {
  const perf = performance.now();
  const raw = heardTime(perf) - perf / 1000;
  if (clockOffset === null || Math.abs(raw - clockOffset) > 0.05) clockOffset = raw;
  else clockOffset += (raw - clockOffset) * 0.05;
}

function songTime(perfMs = performance.now()) {
  if (clockOffset === null) updateClock();
  return perfMs / 1000 + clockOffset - songStart;
}

function chordAt(t) {
  let beatIndex = 0;
  while (beatIndex + 1 < beats.length && beats[beatIndex + 1].time <= t + 0.1) beatIndex++;
  const n = Math.max(0, beatIndex - COUNT_IN_BEATS);
  return CHORDS[Math.floor(n / 4) % CHORDS.length];
}

// ---------- Jeu ----------

function judge(note, delta) {
  note.state = 'hit';
  const perfect = Math.abs(delta) <= PERFECT_WINDOW;
  counts[perfect ? 'perfect' : 'good']++;
  combo++;
  bossHp -= perfect ? 2 : 1;
  bossFlash = 0.12;
  ui.pop(perfect ? 'Parfait' : 'Bien', perfect ? 'perfect' : 'good');
  ui.setHudInfo(`Combo ${combo}`);
  if (bossHp <= 0) finish(true);
}

function registerMiss(note) {
  note.state = 'missed';
  counts.miss++;
  combo = 0;
  lives--;
  shake = 0.2;
  sfx.miss();
  ui.pop('Raté', 'bad');
  ui.setHudInfo('Combo 0');
  if (lives <= 0) finish(false, 'Trop de notes ratées. Le Videur te raccompagne dehors.');
}

function accuracy() {
  const judged = counts.perfect + counts.good + counts.miss;
  if (!judged) return 0;
  return Math.round((100 * (counts.perfect + counts.good * 0.6)) / judged);
}

async function finish(won, reason = '') {
  if (state !== 'playing') return;
  state = won ? 'won' : 'lost';
  const score = accuracy();
  const details = `Parfait : <strong>${counts.perfect}</strong> · Bien : <strong>${counts.good}</strong> · Raté : <strong>${counts.miss}</strong>`;

  if (won) {
    sfx.win();
    const firstTime = !save.done.club;
    const record = score > save.best.club;
    save.done.club = true;
    save.best.club = Math.max(save.best.club, score);
    persist();
    const choice = await ui.showScreen({
      title: 'Le Videur est KO',
      body: `${firstTime ? '+1 bodycount.\n' : ''}<span class="big-number">${score} %</span>de précision${record ? ' · nouveau record' : ''}\n\n${details}`,
      buttons: [
        { label: 'Retour à la carte', value: 'hub', primary: true },
        { label: 'Rejouer', value: 'again' },
      ],
    });
    if (choice === 'again') game.go('rhythm', { door: '1' });
    else game.go('hub', { door: '1', justFinished: firstTime });
  } else {
    sfx.lose();
    const choice = await ui.showScreen({
      title: 'Recalé',
      body: `${reason}\n\n${details}`,
      buttons: [
        { label: 'Réessayer', value: 'again', primary: true },
        { label: 'Retour à la carte', value: 'hub' },
      ],
    });
    if (choice === 'again') game.go('rhythm', { door: '1' });
    else game.go('hub', { door: '1' });
  }
}

// ---------- Dessin ----------

function layout() {
  const hitY = game.height - 44;
  return { spawnY: 96, hitY, laneWidth: game.width / LANE_COUNT };
}

function drawBackground(ctx, t) {
  ctx.fillStyle = '#120f1c';
  ctx.fillRect(0, 0, game.width, game.height);
  // Faisceaux de lumière qui changent de couleur à chaque temps.
  const color = LANE_COLORS[Math.max(0, lastVisibleBeat) % LANE_COLORS.length];
  ctx.globalAlpha = 0.08 + beatPulse * 0.12;
  ctx.fillStyle = color;
  const sway = Math.sin(t * 0.8) * 20;
  ctx.beginPath();
  ctx.moveTo(game.width / 2 - 6, 0);
  ctx.lineTo(game.width / 2 + 6, 0);
  ctx.lineTo(game.width / 2 + 50 + sway, game.height);
  ctx.lineTo(game.width / 2 - 50 + sway, game.height);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawBoss(ctx) {
  const scale = 3;
  const width = BOUNCER[0].length * scale;
  const bounce = beatPulse > 0.5 ? -2 : 0;
  const x = game.width / 2 - width / 2;
  const y = 34 + bounce + bossFall * 120;
  ctx.globalAlpha = 1 - Math.min(1, bossFall);
  drawSprite(ctx, BOUNCER, BOUNCER_PALETTE, x, y, { scale, tint: bossFlash > 0 ? '#ffffff' : null });
  ctx.globalAlpha = 1;

  // Barre de vie du Videur
  const barX = 24;
  const barWidth = game.width - 48;
  ctx.fillStyle = '#000';
  ctx.fillRect(barX - 1, 25, barWidth + 2, 6);
  ctx.fillStyle = '#3a2030';
  ctx.fillRect(barX, 26, barWidth, 4);
  ctx.fillStyle = '#e94f64';
  ctx.fillRect(barX, 26, Math.max(0, Math.round((barWidth * bossHp) / bossMaxHp)), 4);
}

function drawLanes(ctx, t) {
  const { spawnY, hitY, laneWidth } = layout();
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let lane = 1; lane < LANE_COUNT; lane++) ctx.fillRect(Math.round(lane * laneWidth), spawnY, 1, hitY - spawnY + 20);

  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(6, hitY, game.width - 12, 1);

  // Notes
  for (const note of notes) {
    if (note.state === 'hit') continue;
    const untilHit = note.time - t;
    if (untilHit > TRAVEL_TIME || untilHit < -0.3) continue;
    const progress = 1 - untilHit / TRAVEL_TIME;
    const y = Math.round(spawnY + progress * (hitY - spawnY));
    const centerX = Math.round((note.lane + 0.5) * laneWidth);
    ctx.globalAlpha = note.state === 'missed' ? 0.3 : 1;
    ctx.fillStyle = '#000';
    ctx.fillRect(centerX - 13, y - 5, 26, 10);
    ctx.fillStyle = LANE_COLORS[note.lane];
    ctx.fillRect(centerX - 12, y - 4, 24, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(centerX - 12, y - 4, 24, 2);
    ctx.globalAlpha = 1;
  }

  // Platines (zones de frappe)
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    const centerX = (lane + 0.5) * laneWidth;
    const pressed = lanePress[lane] > 0;
    const radius = pressed ? 15 : 17;
    ctx.fillStyle = '#0a0910';
    ctx.beginPath();
    ctx.arc(centerX, hitY, radius + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pressed ? LANE_COLORS[lane] : '#2a2638';
    ctx.beginPath();
    ctx.arc(centerX, hitY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = LANE_COLORS[lane];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, hitY, radius - 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f3efe6';
    ctx.fillRect(Math.round(centerX) - 1, hitY - 1, 2, 2);
  }
}

function drawLives(ctx) {
  const y = game.height - 12;
  const size = 6;
  const total = PLAYER_LIVES * (size + 2) - 2;
  const startX = Math.round(game.width / 2 - total / 2);
  for (let i = 0; i < PLAYER_LIVES; i++) {
    ctx.fillStyle = i < lives ? '#5fd38d' : '#2a2638';
    ctx.fillRect(startX + i * (size + 2), y, size, 3);
  }
}

// ---------- Scène ----------

function backToMap() {
  state = 'quit';
  game.go('hub', { door: '1' });
}

export const rhythmScene = {
  enter() {
    buildSong();
    bossMaxHp = Math.round(notes.length * 0.85); // tout en « Bien » suffit de justesse
    bossHp = bossMaxHp;
    lives = PLAYER_LIVES;
    combo = 0;
    counts = { perfect: 0, good: 0, miss: 0 };
    lanePress = [0, 0, 0];
    bossFall = 0;
    lastVisibleBeat = -1;
    state = 'playing';
    scheduledBeats = 0;
    clockOffset = null;
    songStart = now() + 0.8;
    ui.showHud({ title: 'Musique', info: 'Combo 0', onBack: backToMap });
    ui.pop('Prêt ?');
  },

  exit() {
    state = 'quit';
    ui.hideHud();
    ui.hideScreen();
  },

  pointerDown(x, y, id, eventTime) {
    if (state !== 'playing') return;
    const lane = Math.min(LANE_COUNT - 1, Math.max(0, Math.floor(x / (game.width / LANE_COUNT))));
    lanePress[lane] = 0.12;
    const t = songTime(eventTime || performance.now());
    let best = null;
    for (const note of notes) {
      if (note.state !== 'pending' || note.lane !== lane) continue;
      const delta = t - note.time;
      if (Math.abs(delta) <= GOOD_WINDOW && (!best || Math.abs(delta) < Math.abs(best.delta))) best = { note, delta };
    }
    drums.lead(chordAt(t)[lane], Boolean(best));
    if (best) judge(best.note, best.delta);
  },

  update(dt) {
    lanePress = lanePress.map((value) => Math.max(0, value - dt));
    bossFlash = Math.max(0, bossFlash - dt);
    shake = Math.max(0, shake - dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (state === 'won') bossFall = Math.min(1.2, bossFall + dt * 1.5);
    if (state !== 'playing') return;

    while (scheduledBeats < beats.length && songStart + beats[scheduledBeats].time < now() + 0.25) {
      scheduleBeat(scheduledBeats);
      scheduledBeats++;
    }

    updateClock();
    const t = songTime();
    while (lastVisibleBeat + 1 < beats.length && beats[lastVisibleBeat + 1].time <= t) {
      lastVisibleBeat++;
      beatPulse = 1;
    }

    for (const note of notes) {
      if (note.state === 'pending' && t - note.time > GOOD_WINDOW) {
        registerMiss(note);
        if (state !== 'playing') return;
      }
    }

    if (t > songEnd) finish(false, 'La musique s\'arrête et le Videur tient encore debout.');
  },

  draw(ctx) {
    const t = state === 'playing' ? songTime() : songEnd;
    ctx.save();
    if (shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * 4), 0);
    drawBackground(ctx, now());
    drawBoss(ctx);
    drawLanes(ctx, t);
    drawLives(ctx);
    ctx.restore();
  },
};
