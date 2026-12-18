// Musiques de fond : un morceau original par lieu, joué en boucle en Web Audio.
// Chaque morceau décrit ses mesures ; le lecteur les programme un peu en avance.
// Un fichier configuré dans audio-files.js (MUSIC_FILES) passe avant le morceau composé.

import { getAudio, getMaster, now, tone, noise, audioEntry, loadAudioFile, startBuffer, forgetAudioFile } from './audio.js';
import { MUSIC_FILES } from './audio-files.js';

// ---------- Notes ----------

const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// « F#4 » → fréquence en Hz
function hz(name) {
  const match = /^([A-G])([#b]?)(\d)$/.exec(name);
  const semitone = SEMITONES[match[1]] + (match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0);
  const midi = 12 * (Number(match[3]) + 1) + semitone;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// ---------- Instruments ----------

const kick = (out, time, volume = 0.6) => tone({ freq: 140, endFreq: 45, type: 'sine', time, volume, attack: 0.002, release: 0.2, output: out });
const snare = (out, time, volume = 0.18) => noise({ time, volume, release: 0.12, filterType: 'bandpass', filterFreq: 1800, output: out });
const hat = (out, time, volume = 0.05, open = false) => noise({ time, volume, release: open ? 0.12 : 0.03, output: out });
const clap = (out, time, volume = 0.16) => {
  [0, 0.012, 0.024].forEach((delay) => noise({ time: time + delay, volume, release: 0.05, filterType: 'bandpass', filterFreq: 1400, output: out }));
};
const bass = (out, note, time, length, volume = 0.3, type = 'triangle') => tone({ freq: hz(note), type, time, volume, attack: 0.01, release: length, output: out });
const pluck = (out, note, time, volume = 0.08, length = 0.3) => tone({ freq: hz(note), type: 'triangle', time, volume, attack: 0.003, release: length, output: out });
const lead = (out, note, time, length, volume = 0.07) => {
  tone({ freq: hz(note), type: 'square', time, volume, attack: 0.01, release: length * 0.9, output: out });
  tone({ freq: hz(note) * 1.004, type: 'triangle', time, volume: volume * 1.2, attack: 0.01, release: length, output: out });
};
const bell = (out, note, time, volume = 0.06, length = 1.2) => {
  tone({ freq: hz(note), type: 'sine', time, volume, attack: 0.002, release: length, output: out });
  tone({ freq: hz(note) * 2.76, type: 'sine', time, volume: volume * 0.3, attack: 0.002, release: length * 0.5, output: out });
};

// Accord tenu façon orgue : plusieurs ondes légèrement désaccordées
function organ(out, notes, time, length, volume = 0.035) {
  notes.forEach((note) => {
    [1, 1.003, 2].forEach((ratio, i) => tone({
      freq: hz(note) * ratio, type: i === 2 ? 'sine' : 'square', time, volume: i === 2 ? volume * 0.5 : volume, attack: 0.25, release: length, output: out,
    }));
  });
}

// Chœur « aah » : source riche passée dans les formants de la voyelle a
function choir(out, note, time, length, volume = 0.18) {
  const ctx = getAudio();
  const source = ctx.createOscillator();
  source.type = 'sawtooth';
  source.frequency.value = hz(note);
  const vibrato = ctx.createOscillator();
  const depth = ctx.createGain();
  vibrato.frequency.value = 5;
  depth.gain.value = hz(note) * 0.008;
  vibrato.connect(depth).connect(source.frequency);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(volume, time + length * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
  [[800, 6, 1], [1200, 8, 0.5], [2800, 10, 0.1]].forEach(([freq, q, level]) => {
    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.value = freq;
    formant.Q.value = q;
    const formantGain = ctx.createGain();
    formantGain.gain.value = level;
    source.connect(formant).connect(formantGain).connect(gain);
  });
  gain.connect(out);
  source.start(time);
  vibrato.start(time);
  source.stop(time + length + 0.05);
  vibrato.stop(time + length + 0.05);
}

// Guitare « wah » : dents de scie dans un filtre qui s'ouvre et se ferme
function wah(out, note, time, length, volume = 0.06) {
  const ctx = getAudio();
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.value = hz(note);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 6;
  filter.frequency.setValueAtTime(350, time);
  filter.frequency.exponentialRampToValueAtTime(1800, time + length * 0.5);
  filter.frequency.exponentialRampToValueAtTime(400, time + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(volume, time + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
  osc.connect(filter).connect(gain).connect(out);
  osc.start(time);
  osc.stop(time + length + 0.05);
}

// Mélodie d'une mesure : [[note, durée en temps], …], null = silence
function melody(out, notes, start, beat, play = lead) {
  let offset = 0;
  for (const [note, length] of notes) {
    if (note) play(out, note, start + offset * beat, length * beat);
    offset += length;
  }
}

// ---------- Les morceaux ----------

const TRACKS = {
  // La carte : aventure, ré majeur avec un do bécarre pour le côté épique
  map: {
    bpm: 108,
    volume: 0.32,
    bars: [
      { bass: 'D3', chord: ['D4', 'F#4', 'A4'], tune: [['A4', 1.5], ['D5', 0.5], ['F#5', 1], ['E5', 1]] },
      { bass: 'C3', chord: ['C4', 'E4', 'G4'], tune: [['G5', 1.5], ['E5', 0.5], ['C5', 1], ['D5', 1]] },
      { bass: 'G2', chord: ['G4', 'B4', 'D5'], tune: [['B4', 1], ['D5', 1], ['G5', 1.5], ['F#5', 0.5]] },
      { bass: 'D3', chord: ['D4', 'F#4', 'A4'], tune: [['E5', 1], ['D5', 1], ['A4', 2]] },
      { bass: 'B2', chord: ['B3', 'D4', 'F#4'], tune: [['F#5', 1.5], ['G5', 0.5], ['A5', 1], ['F#5', 1]] },
      { bass: 'G2', chord: ['G4', 'B4', 'D5'], tune: [['G5', 1], ['B5', 1], ['A5', 1], ['G5', 1]] },
      { bass: 'A2', chord: ['A3', 'C#4', 'E4'], tune: [['F#5', 1], ['E5', 1], ['C#5', 1], ['E5', 1]] },
      { bass: 'A2', chord: ['A3', 'C#4', 'E4'], tune: [['A5', 3], [null, 1]] },
    ],
    play(out, bar, start, beat) {
      bass(out, bar.bass, start, beat * 1.6, 0.35);
      bass(out, bar.bass, start + beat * 2, beat * 1.4, 0.3);
      for (let i = 0; i < 8; i++) pluck(out, bar.chord[[0, 1, 2, 1][i % 4]], start + (i * beat) / 2, 0.07, beat * 0.9);
      [1, 3].forEach((b) => snare(out, start + b * beat, 0.05));
      melody(out, bar.tune, start, beat);
    },
  },

  // Kart : course rapide et joyeuse, sol majeur, basse qui saute d'octave
  kart: {
    bpm: 156,
    volume: 0.26,
    bars: [
      { root: 'G2', chord: ['G4', 'B4', 'D5'], tune: [['D5', 0.5], ['G5', 0.5], ['B5', 0.5], ['A5', 0.5], ['G5', 1], ['D5', 1]] },
      { root: 'E2', chord: ['E4', 'G4', 'B4'], tune: [['E5', 0.5], ['G5', 0.5], ['B5', 1], ['A5', 0.5], ['G5', 0.5], ['E5', 1]] },
      { root: 'C3', chord: ['C5', 'E5', 'G5'], tune: [['C5', 0.5], ['E5', 0.5], ['G5', 0.5], ['A5', 0.5], ['G5', 1], ['E5', 1]] },
      { root: 'D3', chord: ['D5', 'F#5', 'A5'], tune: [['F#5', 1], ['A5', 0.5], ['F#5', 0.5], ['D5', 1], [null, 1]] },
      { root: 'G2', chord: ['G4', 'B4', 'D5'], tune: [['D5', 0.5], ['G5', 0.5], ['B5', 0.5], ['A5', 0.5], ['G5', 1], ['B5', 1]] },
      { root: 'E2', chord: ['E4', 'G4', 'B4'], tune: [['E5', 0.5], ['G5', 0.5], ['B5', 0.5], ['D6', 0.5], ['B5', 1], ['G5', 1]] },
      { root: 'C3', chord: ['C5', 'E5', 'G5'], tune: [['C6', 1], ['B5', 0.5], ['A5', 0.5], ['A5', 0.5], ['F#5', 0.5], ['D5', 1]] },
      { root: 'D3', chord: ['D5', 'F#5', 'A5'], tune: [['G5', 2], ['D5', 0.5], ['E5', 0.5], ['F#5', 1]] },
    ],
    play(out, bar, start, beat) {
      for (let b = 0; b < 4; b++) {
        const t = start + b * beat;
        if (b % 2 === 0) kick(out, t, 0.5);
        else snare(out, t, 0.14);
        hat(out, t + beat / 2, 0.04, b === 3);
        // Basse funky : fondamentale puis octave
        bass(out, bar.root, t, beat * 0.4, 0.28, 'square');
        bass(out, bar.root.replace(/\d/, (o) => Number(o) + 1), t + beat / 2, beat * 0.35, 0.2, 'square');
      }
      // Petits accords piqués sur les contretemps
      [0.5, 1.5, 2.5, 3.5].forEach((b) => bar.chord.forEach((note) => pluck(out, note, start + b * beat, 0.025, beat * 0.25)));
      melody(out, bar.tune, start, beat, (o, note, time, length) => lead(o, note, time, length, 0.06));
    },
  },

  // Sport : électro de salle, kick à chaque temps, basse qui pompe
  gym: {
    bpm: 126,
    volume: 0.26,
    bars: [
      { root: 'A2', chord: ['A4', 'C5', 'E5'] },
      { root: 'F2', chord: ['F4', 'A4', 'C5'] },
      { root: 'C3', chord: ['G4', 'C5', 'E5'] },
      { root: 'G2', chord: ['G4', 'B4', 'D5'] },
    ],
    play(out, bar, start, beat) {
      for (let b = 0; b < 4; b++) {
        const t = start + b * beat;
        kick(out, t, 0.6);
        if (b % 2 === 1) clap(out, t, 0.12);
        hat(out, t + beat / 2, 0.07, true);
        bass(out, bar.root, t + beat / 2, beat * 0.4, 0.3, 'sawtooth');
      }
      // Arpège rapide en doubles croches
      for (let i = 0; i < 16; i++) {
        const note = bar.chord[[0, 1, 2, 1][i % 4]];
        pluck(out, note, start + (i * beat) / 4, i % 4 === 0 ? 0.05 : 0.03, beat * 0.2);
      }
    },
  },

  // Frisbee : ambiance plage, contretemps à la reggae, mélodie façon steel drum
  frisbee: {
    bpm: 96,
    volume: 0.3,
    bars: [
      { root: 'C3', fifth: 'G3', chord: ['C4', 'E4', 'G4'], tune: [['E5', 1], ['G5', 0.5], ['E5', 0.5], ['C5', 1], ['D5', 1]] },
      { root: 'A2', fifth: 'E3', chord: ['A3', 'C4', 'E4'], tune: [['E5', 1.5], ['D5', 0.5], ['C5', 1], ['A4', 1]] },
      { root: 'F2', fifth: 'C3', chord: ['F4', 'A4', 'C5'], tune: [['F5', 1], ['A5', 0.5], ['G5', 0.5], ['F5', 1], ['C5', 1]] },
      { root: 'G2', fifth: 'D3', chord: ['G4', 'B4', 'D5'], tune: [['D5', 1], ['E5', 0.5], ['F5', 0.5], ['G5', 2]] },
    ],
    play(out, bar, start, beat) {
      bass(out, bar.root, start, beat * 1.4, 0.32);
      bass(out, bar.fifth, start + beat * 2, beat * 0.9, 0.26);
      bass(out, bar.root, start + beat * 3, beat * 0.9, 0.26);
      for (let b = 0; b < 4; b++) {
        bar.chord.forEach((note) => pluck(out, note, start + (b + 0.5) * beat, 0.04, beat * 0.25));
        for (let s = 0; s < 4; s++) hat(out, start + (b + s / 4) * beat, s === 2 ? 0.04 : 0.02);
      }
      kick(out, start + 2 * beat, 0.4);
      melody(out, bar.tune, start, beat, (o, note, time) => bell(o, note, time, 0.08, 0.5));
    },
  },

  // Bar : jazz lounge, contrebasse qui marche, piano électrique, balais
  bar: {
    bpm: 92,
    volume: 0.22,
    bars: [
      { walk: ['D2', 'F2', 'A2', 'C3'], chord: ['F4', 'A4', 'C5', 'E5'] },
      { walk: ['G2', 'B2', 'D3', 'F3'], chord: ['F4', 'B4', 'D5', 'G4'] },
      { walk: ['C3', 'E3', 'G2', 'B2'], chord: ['E4', 'G4', 'B4', 'D5'] },
      { walk: ['A2', 'C#3', 'E3', 'G3'], chord: ['G4', 'C#5', 'E5', 'A4'] },
    ],
    play(out, bar, start, beat) {
      bar.walk.forEach((note, b) => bass(out, note, start + b * beat, beat * 0.9, 0.3));
      // Swing de la ride : 1, 2, (et 2 en retard), 3, 4, (et 4)
      [0, 1, 1.66, 2, 3, 3.66].forEach((b) => hat(out, start + b * beat, 0.03, true));
      [1, 3].forEach((b) => noise({ time: start + b * beat, volume: 0.04, release: 0.15, filterType: 'bandpass', filterFreq: 900, output: out }));
      [0, 1.66].forEach((b) => bar.chord.forEach((note) => tone({
        freq: hz(note), type: 'sine', time: start + b * beat, volume: 0.035, attack: 0.01, release: beat * 1.2, output: out,
      })));
    },
  },

  // Maison de Sam : boîte à musique douce, en trois temps
  home: {
    bpm: 84,
    beatsPerBar: 3,
    volume: 0.3,
    bars: [
      { bass: 'F2', notes: ['A4', 'C5', 'F5'], tune: [['C6', 1.5], ['A5', 0.5], ['F5', 1]] },
      { bass: 'C3', notes: ['G4', 'C5', 'E5'], tune: [['G5', 2], ['E5', 1]] },
      { bass: 'Bb2', notes: ['F4', 'Bb4', 'D5'], tune: [['F5', 1], ['D5', 1], ['Bb4', 1]] },
      { bass: 'C3', notes: ['E4', 'G4', 'C5'], tune: [['C5', 2], [null, 1]] },
    ],
    play(out, bar, start, beat) {
      bass(out, bar.bass, start, beat * 2.5, 0.2);
      [1, 2].forEach((b) => bar.notes.forEach((note) => tone({ freq: hz(note), type: 'sine', time: start + b * beat, volume: 0.02, release: beat * 0.6, output: out })));
      melody(out, bar.tune, start, beat, (o, note, time) => bell(o, note, time, 0.07, 1.0));
    },
  },

  // Chapelle : orgue, chœur et cloche, très lent et mystique
  chapel: {
    bpm: 52,
    volume: 0.45,
    echo: true,
    bars: [
      { chord: ['D3', 'A3', 'F4'], voice: 'A4', bell: 'D5' },
      { chord: ['Bb2', 'F3', 'D4'], voice: 'F4' },
      { chord: ['F3', 'C4', 'A4'], voice: 'C5', bell: 'A5' },
      { chord: ['A2', 'E3', 'C#4'], voice: 'E4' },
    ],
    play(out, bar, start, beat) {
      organ(out, bar.chord, start, beat * 4.2);
      choir(out, bar.voice, start + beat * 0.5, beat * 3.4, 0.12);
      if (bar.bell) bell(out, bar.bell, start, 0.05, 3);
    },
  },

  // Quand Sam « ken » : groove lent et suggestif, guitare wah et saxo
  ken: {
    bpm: 80,
    volume: 0.3,
    bars: [
      { root: 'E2', chord: ['E3', 'G3', 'D4'], tune: [['B4', 1.5], ['D5', 0.5], ['E5', 2]] },
      { root: 'A2', chord: ['A3', 'C#4', 'G4'], tune: [['G4', 1], ['A4', 1], ['B4', 1], ['G4', 1]] },
    ],
    play(out, bar, start, beat) {
      kick(out, start, 0.4);
      kick(out, start + 2.5 * beat, 0.3);
      [1, 3].forEach((b) => snare(out, start + b * beat, 0.08));
      bass(out, bar.root, start, beat * 1.4, 0.32);
      bass(out, bar.root, start + 2.5 * beat, beat * 0.8, 0.26);
      // « Wah-wah » sur les doubles croches syncopées
      [0.5, 0.75, 1.5, 2.25, 2.5, 3.5].forEach((b) => wah(out, bar.chord[Math.floor(b * 2) % 3], start + b * beat, beat * 0.4));
      melody(out, bar.tune, start, beat, (o, note, time, length) => {
        tone({ freq: hz(note), type: 'sawtooth', time, volume: 0.035, attack: 0.06, release: length, output: o });
        tone({ freq: hz(note) * 1.006, type: 'triangle', time, volume: 0.05, attack: 0.06, release: length, output: o });
      });
    },
  },
};

// ---------- Lecteur ----------

let current = null; // la musique en cours (ou qui charge)
let outgoing = null; // l'ancienne, qui continue tant que la nouvelle n'est pas prête
let prepared = null; // url d'une musique décodée à l'avance
let muted = false;

function createBus(volume, echo, fadeIn = 1) {
  const ctx = getAudio();
  const bus = ctx.createGain();
  bus.gain.value = 0.0001;
  bus.gain.setValueAtTime(0.0001, now());
  if (!muted) bus.gain.linearRampToValueAtTime(volume, now() + fadeIn);
  if (echo) {
    // Écho de chapelle : la musique repasse en boucle, de plus en plus faible
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.38;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.45;
    bus.connect(delay).connect(feedback).connect(delay);
    feedback.connect(getMaster());
  }
  bus.connect(getMaster());
  return bus;
}

// Coupe une musique en fondu et libère son fichier s'il ne sert plus.
function release(playing, fadeOut = 0.12) {
  if (!playing) return;
  clearInterval(playing.timer);
  if (playing.source) playing.source.stop(now() + fadeOut * 6);
  if (playing.bus) {
    playing.bus.gain.cancelScheduledValues(now());
    playing.bus.gain.setTargetAtTime(0.0001, now(), fadeOut);
    setTimeout(() => playing.bus.disconnect(), fadeOut * 6000 + 200);
  }
  const stillUsed = [current, outgoing].some((other) => other && other !== playing && other.url === playing.url);
  if (playing.url && !stillUsed && playing.url !== prepared) forgetAudioFile(playing.url);
}

function playComposed(name, fadeIn) {
  const track = TRACKS[name];
  if (!track) return;
  const beat = 60 / track.bpm;
  const barLength = beat * (track.beatsPerBar || 4);
  const bus = createBus(track.volume, track.echo, fadeIn);
  let barIndex = 0;
  let barTime = now() + 0.15;
  const timer = setInterval(() => {
    while (barTime < now() + 0.5) {
      track.play(bus, track.bars[barIndex], barTime, beat);
      barIndex = (barIndex + 1) % track.bars.length;
      barTime += barLength;
    }
  }, 100);
  current = { name, bus, timer, volume: track.volume };
}

// Fichier en boucle. L'ancienne musique continue pendant le chargement,
// puis les deux se croisent en fondu. Fichier illisible : morceau composé.
function playFile(name, file, fadeIn) {
  const volume = 0.6 * file.volume;
  const playing = { name, bus: null, timer: null, volume, source: null, url: file.url };
  current = playing;
  if (prepared === file.url) prepared = null;
  loadAudioFile(file.url).then((buffer) => {
    if (current !== playing) return;
    const previous = outgoing;
    outgoing = null;
    if (!buffer) {
      release(previous);
      current = null;
      playComposed(name, fadeIn);
      return;
    }
    playing.bus = createBus(volume, false, fadeIn);
    playing.source = startBuffer(buffer, { output: playing.bus, loop: true }).source;
    release(previous, 0.25);
  });
}

export const music = {
  get playing() {
    return current ? current.name : null;
  },

  // fadeIn : durée de la montée du volume, en secondes
  play(name, { fadeIn = 1 } = {}) {
    if (current && current.name === name) return;
    const file = audioEntry('musiques', MUSIC_FILES[name]);
    // Même fichier sous un autre nom (écran de Noé puis le bar) : la musique continue
    if (current && file && current.url === file.url) {
      current.name = name;
      return;
    }
    if (!getAudio()) return;
    if (file) {
      // L'ancienne musique reste en fond jusqu'à ce que la nouvelle soit prête
      if (current && current.bus) {
        release(outgoing);
        outgoing = current;
      } else {
        release(current);
      }
      playFile(name, file, fadeIn);
    } else {
      this.stop();
      playComposed(name, fadeIn);
    }
  },

  // Décode à l'avance la musique qui va sûrement suivre (une seule à la fois)
  prepare(name) {
    const file = audioEntry('musiques', MUSIC_FILES[name]);
    if (!file || !getAudio() || file.url === prepared) return;
    const inUse = (url) => [current, outgoing].some((playing) => playing && playing.url === url);
    if (prepared && !inUse(prepared)) forgetAudioFile(prepared);
    prepared = inUse(file.url) ? null : file.url;
    loadAudioFile(file.url);
  },

  stop() {
    const playing = current;
    const previous = outgoing;
    current = null;
    outgoing = null;
    release(previous);
    release(playing);
  },

  setMuted(value) {
    muted = value;
    for (const playing of [current, outgoing]) {
      if (!playing || !playing.bus) continue;
      playing.bus.gain.cancelScheduledValues(now());
      playing.bus.gain.setTargetAtTime(muted ? 0.0001 : playing.volume, now(), 0.1);
    }
  },
};

// Musique de l'écran de présentation d'une maison : son fichier s'il y en a un, sinon celle de l'épreuve.
export function introTrackFor(door) {
  const introTrack = `intro${door.key[0].toUpperCase()}${door.key.slice(1)}`;
  return audioEntry('musiques', MUSIC_FILES[introTrack]) ? introTrack : SCENE_TRACKS[door.scene];
}

// Morceau de chaque scène (la maison de la musique a déjà sa propre musique)
export const SCENE_TRACKS = {
  hub: 'map',
  kart: 'kart',
  bench: 'gym',
  frisbee: 'frisbee',
  bar: 'bar',
  house: 'home',
  chapel: 'chapel',
  bodycount: 'ken',
};
