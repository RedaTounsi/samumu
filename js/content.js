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

// Ce qu'on récolte pour ouvrir la grille (4 maisons + le bar + Loline).
export const COUNTER_NAME = `Bodycount`;

// ---------- Intro (au premier lancement) ----------

export const INTRO_SPEAKER = `Reda`;

export const INTRO = [
  `${HERO_NAME} ! T'es enfin là.`,
  `Derrière la grande grille, au nord, il y a un cadeau pour toi.`,
  `Pour l'ouvrir, il te faut 6 bodycounts. Fais le tour du village, tout le monde a quelque chose pour toi.`,
  `Touche l'écran pour te déplacer, touche une porte ou quelqu'un pour lui parler.`,
].map((text) => ({ who: INTRO_SPEAKER, text }));

// ---------- Les filles sur la carte ----------
// a, b, c : technique (leur place sur la carte).
// hearts: true = cœurs autour d'elle et pendant son dialogue.
// linesAfterStain : ce que Loline dit une fois la tâche de la chapelle trouvée.

export const NPCS = {
  a: {
    name: `Loline`,
    hearts: true,
    lines: [
      `Mon ${HERO_NAME} ! Je savais que tu viendrais.`,
    ],
    linesAfterStain: [
      `Ah… la tâche de la chapelle ?`,
      `J'espère que Jésus nous a pas vus…`,
    ],
  },
  b: {
    name: `Lila`,
    lines: [
      `Salut mon beau-frère !`,
    ],
  },
  c: {
    name: `Auriane`,
    lines: [
      `Récolte les 6 bodycounts pour avoir ton cadeau.`,
    ],
  },
};

// ---------- Merlin (au fond, en haut à gauche) ----------
// samNames : les réponses qui le font paniquer (majuscules et accents ignorés).

export const MERLIN = {
  name: `Merlin`,
  intro: [
    `Je me fais vieux… J'aimerais bien trouver quelqu'un pour me remplacer.`,
    `Je suis à la recherche de la bonne personne.`,
  ],
  question: `Comment tu t'appelles ?`,
  samNames: ['samuel', 'sam', 'samumu'],
  samAnswer: [
    `Ah non… pas toi !`,
    `On m'a prévenu à ton sujet. On m'a dit qu'il fallait surtout pas te demander à toi.`,
  ],
  otherAnswer: [
    `Génial ! Je reviendrai te confier ma mission.`,
  ],
};

// ---------- La maison de Sam ----------
// La mère dit une phrase différente à chaque fois qu'on la touche (dans l'ordre, puis ça recommence).

export const MOTHER = {
  name: `Maman`,
  lines: [
    `J'ai lavé ton linge.`,
    `J'ai repassé tes t-shirts. Même ceux de la salle.`,
    `J'ai fait ton lit, mon chéri.`,
    `Ta lunchbox de demain est dans le frigo.`,
    `J'ai ciré tes baskets, elles étaient toutes sales.`,
    `J'ai rangé ta chambre. Enfin, j'ai essayé.`,
    `Je t'ai coupé des fruits, ils sont sur la table.`,
    `Tu veux que je t'appelle pour te réveiller demain ?`,
  ],
};

export const CHAPEL = {
  door: `La chapelle`,
  stain: `Une tâche blanche suspecte.\nPour plus d'informations, allez voir Loline.`,
};

// ---------- Les portes ----------
// key, scene : technique. counts: false = ne donne pas de bodycount.

export const DOORS = {
  1: {
    key: 'club',
    scene: 'rhythm',
    name: `Maison de la musique`,
    text: `Le Videur bloque l'entrée. Pour passer, il faut tenir le rythme jusqu'au bout.`,
  },
  2: {
    key: 'kart',
    scene: 'kart',
    name: `Maison du kart`,
    text: `Trois tours, un chrono. Doigt à gauche ou à droite de l'écran pour tourner.`,
  },
  3: {
    key: 'gym',
    scene: 'bench',
    name: `Maison du sport`,
    text: `Le banc est libre. Appuie quand le curseur passe dans la zone verte. Objectif : 140 kg.`,
  },
  4: {
    key: 'frisbee',
    scene: 'frisbee',
    name: `Maison du frisbee`,
    text: `Nico te défie en duel de frisbee. Le premier à 5 points gagne.`,
  },
  5: {
    key: 'bar',
    scene: 'bar',
    name: `Le bar de Noé`,
    text: `Bois un max en 30 secondes. Mais si Noé te voit boire quand il se retourne, t'es grillé.`,
  },
  6: {
    key: 'home',
    scene: 'house',
    counts: false,
    name: `Chez ${HERO_NAME}`,
    text: `Ta maison. Ta mère est là.`,
  },
};

export const FRISBEE = {
  rival: `Nico`,
};

export const BAR = {
  barman: `Noé`,
  glassesNeeded: 5,
};

export const GATE_CLOSED = `La grille est fermée. Il te manque des bodycounts.`;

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
