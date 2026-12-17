// Tous les sons sont générés ici (Web Audio), aucun fichier audio.

let audioCtx = null;
let master = null;
let noiseBuffer = null;

export function unlockAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
    master = audioCtx.createGain();
    master.gain.value = 0.7;
    master.connect(audioCtx.destination);
    noiseBuffer = createNoiseBuffer();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

export function getAudio() {
  return audioCtx;
}

export function now() {
  return audioCtx ? audioCtx.currentTime : 0;
}

// Décalage entre le moment où on programme un son et celui où on l'entend.
export function outputLatency() {
  if (!audioCtx) return 0;
  return (audioCtx.outputLatency || 0) + (audioCtx.baseLatency || 0);
}

// Moment de la musique qui sort des haut-parleurs à l'instant perfMs (horloge performance.now).
// getOutputTimestamp tient compte de la vraie latence du téléphone, quand le navigateur la donne.
export function heardTime(perfMs = performance.now()) {
  if (!audioCtx) return 0;
  const stamp = audioCtx.getOutputTimestamp ? audioCtx.getOutputTimestamp() : null;
  if (stamp && stamp.contextTime > 0 && stamp.performanceTime > 0) {
    return stamp.contextTime + (perfMs - stamp.performanceTime) / 1000;
  }
  return audioCtx.currentTime - outputLatency() + (perfMs - performance.now()) / 1000;
}

// Voyelle « o » : une source riche (dents de scie) passée dans les formants de la voix (≈ 450 et 800 Hz).
function vowelO(time, pitch, duration) {
  if (!audioCtx) return;
  // Le « h » : un petit souffle avant la voyelle
  noise({ time, volume: 0.06, release: 0.07, filterType: 'bandpass', filterFreq: 1100 });

  const source = audioCtx.createOscillator();
  source.type = 'sawtooth';
  source.frequency.setValueAtTime(pitch * 1.06, time + 0.04);
  source.frequency.exponentialRampToValueAtTime(pitch * 0.92, time + 0.04 + duration);
  // Léger tremblement de la voix
  const vibrato = audioCtx.createOscillator();
  const vibratoDepth = audioCtx.createGain();
  vibrato.frequency.value = 6;
  vibratoDepth.gain.value = pitch * 0.02;
  vibrato.connect(vibratoDepth).connect(source.frequency);

  const output = audioCtx.createGain();
  output.gain.setValueAtTime(0.0001, time + 0.04);
  output.gain.exponentialRampToValueAtTime(0.5, time + 0.08);
  output.gain.exponentialRampToValueAtTime(0.0001, time + 0.04 + duration);
  [[450, 7, 1], [800, 9, 0.5], [2600, 12, 0.08]].forEach(([freq, q, level]) => {
    const formant = audioCtx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.value = freq;
    formant.Q.value = q;
    const formantGain = audioCtx.createGain();
    formantGain.gain.value = level;
    source.connect(formant).connect(formantGain).connect(output);
  });
  output.connect(master);
  source.start(time + 0.04);
  vibrato.start(time + 0.04);
  source.stop(time + 0.1 + duration);
  vibrato.stop(time + 0.1 + duration);
}

function createNoiseBuffer() {
  const length = audioCtx.sampleRate;
  const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function envelope(gainNode, time, peak, attack, release) {
  gainNode.gain.setValueAtTime(0.0001, time);
  gainNode.gain.exponentialRampToValueAtTime(peak, time + attack);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, time + attack + release);
}

function tone({ freq, endFreq = freq, type = 'square', time = now(), volume = 0.2, attack = 0.005, release = 0.12, output = master }) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, time);
  if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(endFreq, time + attack + release);
  envelope(gain, time, volume, attack, release);
  osc.connect(gain).connect(output);
  osc.start(time);
  osc.stop(time + attack + release + 0.05);
}

function noise({ time = now(), volume = 0.2, release = 0.1, filterType = 'highpass', filterFreq = 6000, output = master }) {
  if (!audioCtx) return;
  const source = audioCtx.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = filterFreq;
  const gain = audioCtx.createGain();
  envelope(gain, time, volume, 0.002, release);
  source.connect(filter).connect(gain).connect(output);
  source.start(time, Math.random() * 0.5);
  source.stop(time + release + 0.05);
}

// ---------- Batterie (pour l'épreuve de rythme) ----------

export const drums = {
  kick(time) {
    tone({ freq: 150, endFreq: 40, type: 'sine', time, volume: 0.9, attack: 0.002, release: 0.22 });
  },
  snare(time) {
    noise({ time, volume: 0.35, release: 0.14, filterType: 'bandpass', filterFreq: 1800 });
    tone({ freq: 220, endFreq: 140, type: 'triangle', time, volume: 0.25, release: 0.08 });
  },
  hat(time, open = false) {
    noise({ time, volume: open ? 0.12 : 0.07, release: open ? 0.12 : 0.03 });
  },
  bass(time, freq, duration) {
    tone({ freq, type: 'sawtooth', time, volume: 0.16, attack: 0.01, release: duration });
  },
  // Note jouée par le joueur quand il tape une piste.
  lead(freq, strong) {
    const time = now();
    tone({ freq, type: 'triangle', time, volume: strong ? 0.28 : 0.12, attack: 0.003, release: 0.25 });
    tone({ freq: freq * 2, type: 'square', time, volume: strong ? 0.05 : 0.02, attack: 0.003, release: 0.12 });
  },
  stab(time, freq) {
    tone({ freq, type: 'square', time, volume: 0.06, attack: 0.005, release: 0.09 });
    tone({ freq: freq * 1.5, type: 'square', time, volume: 0.04, attack: 0.005, release: 0.09 });
  },
};

// ---------- Effets ----------

export const sfx = {
  tap() { tone({ freq: 660, type: 'square', volume: 0.06, release: 0.05 }); },
  select() { tone({ freq: 520, endFreq: 780, type: 'square', volume: 0.08, release: 0.08 }); },
  talk() { tone({ freq: 300 + Math.random() * 80, type: 'square', volume: 0.025, release: 0.03 }); },
  // « Ho ho ho » de vieil homme : voix synthétisée (souffle + voyelle « o » filtrée)
  hoHoHo() {
    const t = now();
    [128, 116, 104].forEach((pitch, i) => vowelO(t + i * 0.3, pitch, 0.24));
  },
  clap() {
    const t = now();
    for (let i = 0; i < 6; i++) noise({ time: t + i * 0.16 + Math.random() * 0.04, volume: 0.18, release: 0.05, filterType: 'bandpass', filterFreq: 1500 });
  },
  boing() { tone({ freq: 140, endFreq: 260, type: 'triangle', volume: 0.12, release: 0.15 }); },
  gateOpen() {
    const t = now();
    // Grincement métallique qui monte, puis le choc de la grille en butée
    tone({ freq: 180, endFreq: 260, type: 'sawtooth', time: t, volume: 0.06, attack: 0.1, release: 1.1 });
    tone({ freq: 190, endFreq: 275, type: 'square', time: t + 0.05, volume: 0.03, attack: 0.1, release: 1.0 });
    noise({ time: t, volume: 0.05, release: 1.2, filterType: 'bandpass', filterFreq: 900 });
    noise({ time: t + 1.25, volume: 0.3, release: 0.25, filterType: 'bandpass', filterFreq: 2200 });
    tone({ freq: 1700, endFreq: 1600, type: 'triangle', time: t + 1.25, volume: 0.08, release: 0.6 });
  },
  step() { noise({ volume: 0.03, release: 0.03, filterType: 'lowpass', filterFreq: 900 }); },
  hit(perfect) {
    tone({ freq: perfect ? 1046 : 784, type: 'square', volume: 0.08, release: 0.07 });
    noise({ volume: 0.08, release: 0.05, filterType: 'bandpass', filterFreq: 3000 });
  },
  miss() { tone({ freq: 160, endFreq: 90, type: 'sawtooth', volume: 0.12, release: 0.18 }); },
  beep(high) { tone({ freq: high ? 1320 : 660, type: 'square', volume: 0.1, release: high ? 0.35 : 0.12 }); },
  boost() { tone({ freq: 300, endFreq: 1200, type: 'sawtooth', volume: 0.07, release: 0.3 }); },
  lift() { tone({ freq: 200, endFreq: 420, type: 'triangle', volume: 0.2, release: 0.25 }); },
  clank() {
    noise({ volume: 0.25, release: 0.2, filterType: 'bandpass', filterFreq: 2400 });
    tone({ freq: 1800, endFreq: 1700, type: 'triangle', volume: 0.06, release: 0.4 });
  },
  win() {
    const t = now();
    [523, 659, 784, 1046].forEach((freq, i) => tone({ freq, type: 'square', time: t + i * 0.1, volume: 0.09, release: 0.22 }));
  },
  lose() {
    const t = now();
    [392, 330, 262].forEach((freq, i) => tone({ freq, type: 'triangle', time: t + i * 0.16, volume: 0.16, release: 0.25 }));
  },
  gulp() { tone({ freq: 180, endFreq: 110, type: 'sine', volume: 0.18, release: 0.1 }); },
  hmm() { tone({ freq: 220, endFreq: 330, type: 'triangle', volume: 0.2, attack: 0.02, release: 0.3 }); },
  whoosh() { noise({ volume: 0.12, release: 0.25, filterType: 'bandpass', filterFreq: 1200 }); },
  catchDisc() { tone({ freq: 880, type: 'square', volume: 0.08, release: 0.06 }); noise({ volume: 0.1, release: 0.05, filterType: 'bandpass', filterFreq: 2500 }); },
  gate() {
    const t = now();
    [262, 330, 392, 523, 659, 784, 1046].forEach((freq, i) => tone({ freq, type: 'triangle', time: t + i * 0.07, volume: 0.12, release: 0.3 }));
  },
};

// ---------- Roulement du kart ----------
// Un souffle doux de pneus sur la route (bruit filtré), plus fort quand ça va vite.

export function createEngine() {
  if (!audioCtx) return { setSpeed() {}, stop() {} };
  const source = audioCtx.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 250;
  filter.Q.value = 0.4;
  const gain = audioCtx.createGain();
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(master);
  source.start();
  return {
    setSpeed(ratio) {
      gain.gain.setTargetAtTime(0.012 + ratio * 0.05, now(), 0.1);
      filter.frequency.setTargetAtTime(220 + ratio * 520, now(), 0.1);
    },
    stop() {
      gain.gain.setTargetAtTime(0, now(), 0.08);
      source.stop(now() + 0.5);
    },
  };
}

// ---------- Coffre de fin (musique originale) ----------

export const chestMusic = {
  // Le coffre tremble.
  rumble() {
    const t = now();
    for (let i = 0; i < 6; i++) noise({ time: t + i * 0.12, volume: 0.18, release: 0.1, filterType: 'lowpass', filterFreq: 400 });
  },

  // Montée : trémolo sur des accords qui grimpent, de plus en plus fort (≈ 3,2 s).
  rise() {
    const t = now();
    const chords = [[196, 247, 294], [220, 262, 330], [247, 294, 370], [262, 330, 392], [294, 370, 440], [330, 415, 494]];
    const stepLength = 0.54;
    chords.forEach((chord, step) => {
      for (let i = 0; i < 8; i++) {
        const freq = chord[i % 3] * 2;
        const volume = 0.03 + step * 0.012;
        tone({ freq, type: 'square', time: t + step * stepLength + i * (stepLength / 8), volume, release: 0.06 });
      }
      tone({ freq: chord[0] / 2, type: 'triangle', time: t + step * stepLength, volume: 0.12, release: stepLength });
    });
    noise({ time: t, volume: 0.02, release: 3.2, filterType: 'highpass', filterFreq: 8000 });
  },

  // Arrivée : fanfare en do majeur, accord tenu et étincelles.
  fanfare() {
    const t = now();
    const melody = [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3], [988, 0.55], [1047, 0.68]];
    melody.forEach(([freq, delay], i) => {
      const last = i === melody.length - 1;
      tone({ freq, type: 'square', time: t + delay, volume: 0.1, release: last ? 1.6 : 0.16 });
    });
    [262, 330, 392, 523].forEach((freq) => tone({ freq, type: 'triangle', time: t + 0.68, volume: 0.1, attack: 0.02, release: 1.8 }));
    for (let i = 0; i < 10; i++) tone({ freq: 1568 + i * 220, type: 'sine', time: t + 0.8 + i * 0.06, volume: 0.04, release: 0.2 });
    noise({ time: t + 0.68, volume: 0.12, release: 1.2, filterType: 'highpass', filterFreq: 7000 });
  },
};

// ---------- Musique de la carte (composition originale, ambiance aventure) ----------

const NOTE = { A3: 220, B3: 246.9, 'C#4': 277.2, D4: 293.7, E4: 329.6, 'F#4': 370, G4: 392, A4: 440, B4: 493.9, C5: 523.3, 'C#5': 554.4, D5: 587.3, E5: 659.3, 'F#5': 740, G5: 784, A5: 880, B5: 987.8 };
const MUSIC_BPM = 108;
// Accord de chaque mesure : basse + notes pour l'arpège
const MUSIC_CHORDS = [
  { bass: 'D4', notes: ['D4', 'F#4', 'A4'] },
  { bass: 'C5', notes: ['C5', 'E4', 'G4'] },
  { bass: 'G4', notes: ['G4', 'B4', 'D5'] },
  { bass: 'D4', notes: ['D4', 'F#4', 'A4'] },
  { bass: 'B3', notes: ['B3', 'D4', 'F#4'] },
  { bass: 'G4', notes: ['G4', 'B4', 'D5'] },
  { bass: 'A3', notes: ['A3', 'C#4', 'E4'] },
  { bass: 'A3', notes: ['A3', 'C#4', 'E4'] },
];
// Mélodie : [note, durée en temps], une ligne par mesure (4 temps)
const MUSIC_MELODY = [
  [['A4', 1.5], ['D5', 0.5], ['F#5', 1], ['E5', 1]],
  [['G5', 1.5], ['E5', 0.5], ['C5', 1], ['D5', 1]],
  [['B4', 1], ['D5', 1], ['G5', 1.5], ['F#5', 0.5]],
  [['E5', 1], ['D5', 1], ['A4', 2]],
  [['F#5', 1.5], ['G5', 0.5], ['A5', 1], ['F#5', 1]],
  [['G5', 1], ['B5', 1], ['A5', 1], ['G5', 1]],
  [['F#5', 1], ['E5', 1], ['C#5', 1], ['E5', 1]],
  [['A5', 3], [null, 1]],
];

let musicBus = null;
let musicTimer = null;
let musicNextBar = 0;
let musicBarTime = 0;
let musicMuted = false;

function scheduleMusicBar(barIndex, start) {
  const beat = 60 / MUSIC_BPM;
  const chord = MUSIC_CHORDS[barIndex];
  // Basse : temps 1 et 3, avec une note de passage
  tone({ freq: NOTE[chord.bass] / 2, type: 'triangle', time: start, volume: 0.35, attack: 0.01, release: beat * 1.6, output: musicBus });
  tone({ freq: NOTE[chord.bass] / 2, type: 'triangle', time: start + beat * 2, volume: 0.3, attack: 0.01, release: beat * 1.4, output: musicBus });
  tone({ freq: NOTE[chord.notes[2]] / 2, type: 'triangle', time: start + beat * 3.5, volume: 0.2, attack: 0.01, release: beat * 0.4, output: musicBus });
  // Arpège façon harpe en croches
  for (let i = 0; i < 8; i++) {
    const note = chord.notes[[0, 1, 2, 1][i % 4]];
    tone({ freq: NOTE[note], type: 'triangle', time: start + i * beat / 2, volume: 0.07, attack: 0.004, release: beat * 0.9, output: musicBus });
  }
  // Petits coups de caisse claire en marche
  [1, 3].forEach((b) => noise({ time: start + b * beat, volume: 0.05, release: 0.06, filterType: 'bandpass', filterFreq: 2500, output: musicBus }));
  noise({ time: start + 3.75 * beat, volume: 0.03, release: 0.04, filterType: 'bandpass', filterFreq: 2500, output: musicBus });
  // Mélodie
  let offset = 0;
  for (const [note, length] of MUSIC_MELODY[barIndex]) {
    if (note) {
      const time = start + offset * beat;
      tone({ freq: NOTE[note], type: 'square', time, volume: 0.08, attack: 0.01, release: length * beat * 0.9, output: musicBus });
      tone({ freq: NOTE[note] * 1.003, type: 'triangle', time, volume: 0.1, attack: 0.01, release: length * beat * 0.95, output: musicBus });
    }
    offset += length;
  }
}

export const music = {
  start() {
    if (!audioCtx || musicTimer) return;
    musicBus = audioCtx.createGain();
    musicBus.gain.value = musicMuted ? 0 : 0.0001;
    if (!musicMuted) musicBus.gain.exponentialRampToValueAtTime(0.32, now() + 1.2);
    musicBus.connect(master);
    musicNextBar = 0;
    musicBarTime = now() + 0.15;
    const barLength = (60 / MUSIC_BPM) * 4;
    musicTimer = setInterval(() => {
      while (musicBarTime < now() + 0.4) {
        scheduleMusicBar(musicNextBar, musicBarTime);
        musicNextBar = (musicNextBar + 1) % MUSIC_CHORDS.length;
        musicBarTime += barLength;
      }
    }, 100);
  },
  stop() {
    if (!musicTimer) return;
    clearInterval(musicTimer);
    musicTimer = null;
    const bus = musicBus;
    bus.gain.cancelScheduledValues(now());
    bus.gain.setTargetAtTime(0, now(), 0.15);
    setTimeout(() => bus.disconnect(), 1200);
    musicBus = null;
  },
  setMuted(muted) {
    musicMuted = muted;
    if (musicBus) {
      musicBus.gain.cancelScheduledValues(now());
      musicBus.gain.setTargetAtTime(muted ? 0 : 0.32, now(), 0.1);
    }
  },
};
