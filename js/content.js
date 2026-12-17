// Tous les textes perso du jeu sont ici : prénom, dialogues, mot de fin.
// Les textes marqués « provisoire » attendent les vraies blagues du groupe.

export const HERO_NAME = 'Samumu';

export const INTRO = [
  { who: 'Un pote', text: `${HERO_NAME} ! T'es enfin là.` },
  { who: 'Un pote', text: 'Tout le monde t\'attend derrière la grande grille, au nord.' },
  { who: 'Un pote', text: 'Pour l\'ouvrir, il faut trois sceaux : un au club, un au circuit, un à la salle.' },
  { who: 'Un pote', text: 'Touche l\'écran pour te déplacer. Touche une porte pour entrer.' },
];

// Personnages sur la carte (provisoire).
export const NPCS = {
  a: {
    name: 'Pote au bonnet',
    lines: [
      'Paraît que le Videur ne laisse entrer que ceux qui tiennent le tempo.',
      'Tape pile sur le beat. Pas avant, pas après.',
    ],
  },
  b: {
    name: 'Pote en survêt',
    lines: [
      'Au circuit, lâche jamais l\'accélérateur. De toute façon y en a pas.',
      'Les flèches jaunes au sol, c\'est du turbo. Vise-les.',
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

// Mot du groupe affiché à la fin (provisoire).
export const ENDING = {
  title: `Bravo ${HERO_NAME}`,
  from: 'Les potes',
  message: 'Le mot du groupe arrive bientôt ici.\n\nJoyeux Noël !',
};
