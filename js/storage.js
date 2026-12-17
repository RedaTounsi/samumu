// Progression et records, gardés sur le téléphone.

const STORAGE_KEY = 'samumu-save-v1';

const defaults = {
  done: { club: false, kart: false, gym: false },
  best: { club: 0, kart: null, gym: 0 },
  seenIntro: false,
};

function load() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    return {
      ...defaults,
      ...stored,
      done: { ...defaults.done, ...stored.done },
      best: { ...defaults.best, ...stored.best },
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

// Nouvelle partie : les sceaux et l'intro repartent à zéro, les records restent.
export function resetProgress() {
  save.done = { ...defaults.done };
  save.seenIntro = false;
  persist();
}

export function allDone() {
  return save.done.club && save.done.kart && save.done.gym;
}
