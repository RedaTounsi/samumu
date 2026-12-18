// Progression et records, gardés sur le téléphone.

const STORAGE_KEY = 'samumu-save-v1';

// Les 6 bodycounts : 4 maisons, le bar, Loline.
export const BODYCOUNT_KEYS = ['club', 'kart', 'gym', 'frisbee', 'bar', 'loline'];

const defaults = {
  done: Object.fromEntries(BODYCOUNT_KEYS.map((key) => [key, false])),
  best: { club: 0, kart: null, gym: 0, frisbee: null, bar: 0 },
  stainFound: false,
  lolineFollows: false,
  secondStain: false,
  motherLeft: false,
  musicOff: false,
  seenIntro: false,
  trophies: { sin: false, pints: false, anecdote: false, harem: false },
  money: 0, // les 100 balles de Lila
  lilaInterviewed: false,
  lilaPaid: false,
  aurianeMet: false,
  photoTaken: false,
};

function load() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    return {
      ...structuredClone(defaults),
      ...stored,
      done: { ...defaults.done, ...stored.done },
      best: { ...defaults.best, ...stored.best },
      trophies: { ...defaults.trophies, ...stored.trophies },
    };
  } catch {
    return structuredClone(defaults);
  }
}

export const save = load();

export function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Navigation privée : on joue sans sauvegarde.
  }
}

export function bodycount() {
  return BODYCOUNT_KEYS.filter((key) => save.done[key]).length;
}

// Renvoie true si c'est un nouveau bodycount.
export function gainBodycount(key) {
  if (save.done[key]) return false;
  save.done[key] = true;
  persist();
  return true;
}

// Nouvelle partie : bodycounts, tâche, hauts faits et intro repartent à zéro, les records restent.
export function resetProgress() {
  save.done = { ...defaults.done };
  save.stainFound = false;
  save.lolineFollows = false;
  save.secondStain = false;
  save.motherLeft = false;
  save.seenIntro = false;
  save.trophies = { ...defaults.trophies };
  save.money = 0;
  save.lilaInterviewed = false;
  save.lilaPaid = false;
  save.aurianeMet = false;
  save.photoTaken = false;
  persist();
}

// Sauvegardes de test (menu secret). Les records et le réglage du son restent.
export const TEST_SAVES = {
  start: 'Tout début (intro de Reda)',
  beforeGate: '5/6 : tâche trouvée, Loline donne le dernier',
  allDone: '6/6 : grille ouverte, Loline suit Sam',
  rebelote: '6/6 + rebelote dans la chapelle (pour Lila et Auriane)',
};

export function loadTestSave(name) {
  resetProgress();
  if (name === 'beforeGate' || name === 'allDone' || name === 'rebelote') {
    BODYCOUNT_KEYS.forEach((key) => { save.done[key] = key !== 'loline'; });
    save.stainFound = true;
    save.seenIntro = true;
  }
  if (name === 'allDone' || name === 'rebelote') {
    save.done.loline = true;
    save.lolineFollows = true;
  }
  if (name === 'rebelote') {
    save.secondStain = true;
    save.motherLeft = true;
    save.trophies.sin = true;
  }
  persist();
}

export function allDone() {
  return bodycount() === BODYCOUNT_KEYS.length;
}
