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

function tone({ freq, endFreq = freq, type = 'square', time = now(), volume = 0.2, attack = 0.005, release = 0.12 }) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, time);
  if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(endFreq, time + attack + release);
  envelope(gain, time, volume, attack, release);
  osc.connect(gain).connect(master);
  osc.start(time);
  osc.stop(time + attack + release + 0.05);
}

function noise({ time = now(), volume = 0.2, release = 0.1, filterType = 'highpass', filterFreq = 6000 }) {
  if (!audioCtx) return;
  const source = audioCtx.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = filterFreq;
  const gain = audioCtx.createGain();
  envelope(gain, time, volume, 0.002, release);
  source.connect(filter).connect(gain).connect(master);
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

// ---------- Moteur du kart ----------

export function createEngine() {
  if (!audioCtx) return { setSpeed() {}, stop() {} };
  const osc = audioCtx.createOscillator();
  const filter = audioCtx.createBiquadFilter();
  const gain = audioCtx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.value = 50;
  filter.type = 'lowpass';
  filter.frequency.value = 500;
  gain.gain.value = 0.0001;
  gain.gain.exponentialRampToValueAtTime(0.05, now() + 0.3);
  osc.connect(filter).connect(gain).connect(master);
  osc.start();
  return {
    setSpeed(ratio) {
      osc.frequency.setTargetAtTime(45 + ratio * 90, now(), 0.05);
      filter.frequency.setTargetAtTime(400 + ratio * 900, now(), 0.05);
    },
    stop() {
      gain.gain.setTargetAtTime(0.0001, now(), 0.08);
      osc.stop(now() + 0.4);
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
