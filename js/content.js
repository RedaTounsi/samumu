// =====================================================================
//  TEXTES DU JEU : c'est le seul fichier à modifier pour personnaliser.
//
//  Règles :
//  - Chaque texte est entre accents graves : `comme ceci`.
//    Les apostrophes et guillemets passent sans rien faire : `T'es "là" ?`
//  - Ne pas utiliser d'accent grave (`) dans un texte.
//  - ${HERO_NAME} est remplacé par le surnom du héros.
//  - Une réplique = une bulle. Garder une virgule après chaque réplique.
//  - Ne pas toucher à ce qui est marqué « technique ».
//  - Une bulle tient bien jusqu'à ~110 caractères.
// =====================================================================

export const HERO_NAME = `Samumu`;

// ---------- Intro (au premier lancement) ----------

export const INTRO_SPEAKER = `Reda`;

export const INTRO = [
  `${HERO_NAME} ! T'es enfin là.`,
  `Derrière la grande grille, au nord, il y a un cadeau pour toi.`,
  `Pour l'ouvrir, il te faut trois sceaux : un au club, un au circuit, un à la salle.`,
  `Touche l'écran pour te déplacer, touche une porte pour entrer. Va chercher ton cadeau !`,
].map((text) => ({ who: INTRO_SPEAKER, text }));

// ---------- Les filles sur la carte ----------
// a, b, c : technique (leur place sur la carte).
// hearts: true = cœurs autour d'elle et pendant son dialogue.

export const NPCS = {
  a: {
    name: `Loline`,
    hearts: true,
    lines: [
      `Mon ${HERO_NAME} ! Je savais que tu viendrais.`,
      `Ramène les trois sceaux, je t'attends de l'autre côté.`,
    ],
  },
  b: {
    name: `Lila`,
    lines: [
      `Le Videur du Sous-Sol ne laisse passer que ceux qui tiennent le tempo.`,
      `Tape pile sur le beat. Pas avant, pas après.`,
    ],
  },
  c: {
    name: `Auriane`,
    lines: [
      `Au circuit, les flèches jaunes au sol, c'est du turbo.`,
      `Et à la salle, vise le milieu de la zone verte.`,
    ],
  },
};

// ---------- Les portes des épreuves ----------
// key et scene : technique.

export const DOORS = {
  1: {
    key: 'club',
    scene: 'rhythm',
    name: `Le Sous-Sol`,
    text: `Le Videur bloque l'entrée. Pour passer, il faut tenir le rythme jusqu'au bout.`,
  },
  2: {
    key: 'kart',
    scene: 'kart',
    name: `Circuit des Pins`,
    text: `Trois tours, un chrono. Doigt à gauche ou à droite de l'écran pour tourner.`,
  },
  3: {
    key: 'gym',
    scene: 'bench',
    name: `La Fonte`,
    text: `Le banc est libre. Appuie quand le curseur passe dans la zone verte. Objectif : 140 kg.`,
  },
};

export const GATE_CLOSED = `La grille est fermée. Il manque encore des sceaux.`;

// ---------- Le cadeau qui sort du coffre ----------

export const PRIZE = {
  title: `Rhum arrangé obtenu !`,
  subtitle: `Va réclamer ta bouteille à ${INTRO_SPEAKER}.`,
};

// ---------- Mot du groupe (écran final) ----------
// Les retours à la ligne du texte sont gardés tels quels.

export const ENDING = {
  title: `Bravo ${HERO_NAME}`,
  from: `Les potes`,
  message: `Le mot du groupe arrive bientôt ici.

Joyeux Noël !`,
};
