// Hauts faits : on les débloque pendant le jeu, on les annonce au bon moment.

import { save, persist } from './storage.js';
import * as ui from './ui.js';
import { TROPHIES, TROPHIES_LABEL, TROPHIES_COUNT } from './content.js';
import { showHaremPhoto } from './photo.js';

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
// Devant, le compteur « obtenus / total ». Le médaillon de la photo rouvre la photo.
export function showTrophyBadges() {
  const allKeys = Object.keys(TROPHIES);
  const keys = allKeys.filter((key) => save.trophies[key]);
  const items = keys.map((key) => {
    const trophy = TROPHIES[key];
    return {
      key,
      icon: trophy.icon,
      title: trophy.title,
      onTap: key === 'harem'
        ? () => showHaremPhoto()
        : () => ui.dialogue([{ who: TROPHIES_LABEL, text: `${trophy.title}\n${trophy.text}` }]),
    };
  });
  const counter = {
    text: `🏆 ${keys.length}/${allKeys.length}`,
    onTap: () => ui.dialogue([{ who: TROPHIES_LABEL, text: TROPHIES_COUNT(keys.length, allKeys.length) }]),
  };
  ui.setTrophies(items, counter);
}
