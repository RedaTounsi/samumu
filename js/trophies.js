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

// Médaillons dorés en haut de la carte ; chacun rappelle son haut fait quand on le touche.
export function showTrophyBadges() {
  const keys = Object.keys(TROPHIES).filter((key) => save.trophies[key]);
  ui.setTrophies(keys.map((key) => {
    const trophy = TROPHIES[key];
    return {
      key,
      icon: trophy.icon,
      title: trophy.title,
      onTap: () => ui.dialogue([{ who: TROPHIES_LABEL, text: `${trophy.title}\n${trophy.text}` }]),
    };
  }));
}
