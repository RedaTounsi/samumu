// Hauts faits : on les débloque pendant le jeu, on les annonce au bon moment.

import { save, persist } from './storage.js';
import * as ui from './ui.js';
import { TROPHIES, TROPHIES_LABEL } from './content.js';

const pending = []; // débloqués, pas encore annoncés

// Renvoie true si le haut fait est nouveau.
export function unlockTrophy(key) {
  if (save.trophies[key]) return false;
  save.trophies[key] = true;
  persist();
  pending.push(key);
  return true;
}

export async function announcePendingTrophies() {
  while (pending.length) await ui.showAchievement(TROPHIES[pending.shift()]);
}

// Pastille dorée en haut de l'écran ; la toucher rappelle les hauts faits obtenus.
export function showTrophyPill() {
  const keys = Object.keys(TROPHIES).filter((key) => save.trophies[key]);
  ui.setTrophies(
    keys.map((key) => TROPHIES[key].icon),
    () => ui.dialogue(keys.map((key) => ({ who: TROPHIES_LABEL, text: `${TROPHIES[key].icon} ${TROPHIES[key].title}\n${TROPHIES[key].text}` }))),
  );
}
