// Tous les textes perso du jeu sont ici : prénom, dialogues, mot de fin.
// Les textes marqués « provisoire » attendent les vraies blagues du groupe.

export const HERO_NAME = 'Samumu';

export const INTRO_SPEAKER = 'Reda';

export const INTRO = [
  { who: INTRO_SPEAKER, text: `${HERO_NAME} ! T'es enfin là.` },
  { who: INTRO_SPEAKER, text: 'Derrière la grande grille, au nord, il y a un cadeau pour toi.' },
  { who: INTRO_SPEAKER, text: 'Pour l\'ouvrir, il te faut trois sceaux : un au club, un au circuit, un à la salle.' },
  { who: INTRO_SPEAKER, text: 'Touche l\'écran pour te déplacer, touche une porte pour entrer. Va chercher ton cadeau !' },
];

// Les filles sur la carte. hearts : cœurs autour d'elle et pendant son dialogue.
// Répliques provisoires, à remplacer par les vraies.
export const NPCS = {
  a: {
    name: 'Loline',
    hearts: true,
    lines: [
      `Mon ${HERO_NAME} ! Je savais que tu viendrais.`,
      'Ramène les trois sceaux, je t\'attends de l\'autre côté.',
    ],
  },
  b: {
    name: 'Lila',
    lines: [
      'Le Videur du Sous-Sol ne laisse passer que ceux qui tiennent le tempo.',
      'Tape pile sur le beat. Pas avant, pas après.',
    ],
  },
  c: {
    name: 'Auriane',
    lines: [
      'Au circuit, les flèches jaunes au sol, c\'est du turbo.',
      'Et à la salle, vise le milieu de la zone verte.',
    ],
  },
};

export const DOORS = {
  1: {
    key: 'club',
    scene: 'rhythm',
    name: 'Le Sous-Sol',
    text: 'Le Videur bloque l\'entrée. Pour passer, il faut tenir le rythme jusqu\'au bout.',
  },
  2: {
    key: 'kart',
    scene: 'kart',
    name: 'Circuit des Pins',
    text: 'Trois tours, un chrono. Doigt à gauche ou à droite de l\'écran pour tourner.',
  },
  3: {
    key: 'gym',
    scene: 'bench',
    name: 'La Fonte',
    text: 'Le banc est libre. Appuie quand le curseur passe dans la zone verte. Objectif : 140 kg.',
  },
};

export const GATE_CLOSED = 'La grille est fermée. Il manque encore des sceaux.';

// Le cadeau qui sort du coffre à la fin.
export const PRIZE = {
  title: 'Rhum arrangé obtenu !',
  subtitle: `Va réclamer ta bouteille à ${INTRO_SPEAKER}.`,
};

// Mot du groupe affiché à la fin (provisoire).
export const ENDING = {
  title: `Bravo ${HERO_NAME}`,
  from: 'Les potes',
  message: 'Le mot du groupe arrive bientôt ici.\n\nJoyeux Noël !',
};
