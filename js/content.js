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
// hearts: true = cœurs autour d'elle et pendant son dialogue (et elle fait des roues).
// linesAfterStain : ce que Loline dit une fois la tâche de la chapelle trouvée.

export const NPCS = {
  a: {
    name: `Loline`,
    hearts: true,
    lines: [
      `Mon ${HERO_NAME} ! T'es enfin là… En retard, évidemment.`,
      `Je commençais à croire que tu viendrais jamais. Comme d'habitude, quoi.`,
      `Bon, faut que j'arrête de sauter dans tous les sens comme ça… Je vais encore finir par me luxer un truc.`,
    ],
    linesAfterStain: [
      `Ah… la tâche de la chapelle ?`,
      `J'espère que Jésus nous a pas vus…`,
    ],
  },
  b: {
    name: `Lila`,
    lines: [
      `Salut beau-frère !`,
      `N'oublie pas d'aller voir le vieil homme en haut à gauche. Il a l'air bizarre.`,
    ],
  },
  c: {
    name: `Auriane`,
    lines: [
      `Salut beau-frère !`,
      `Pour avoir ton cadeau, termine les 6 bodycounts.`,
    ],
  },
};

// ---------- Merlin (au fond, en haut à gauche) ----------
// samNames : les réponses qui le font paniquer (majuscules et accents ignorés).
// answers : une réponse rien que pour certains prénoms. Sinon, une des réponses de otherAnswers.

export const MERLIN = {
  name: `Merlin`,
  intro: [
    `Hmmm… Je me fais vieux… J'aimerais bien trouver quelqu'un pour me remplacer.`,
    `Je suis à la recherche de la bonne personne.`,
  ],
  question: `Comment tu t'appelles ?`,
  samNames: ['samuel', 'sam', 'samumu'],
  samAnswer: [
    `Ah non… pas toi !`,
    `On m'a prévenu à ton sujet. On m'a dit qu'il fallait surtout pas te demander à toi.`,
  ],
  answers: {
    loline: [`Loline ! Toi au moins, tu dis ce que tu penses.`, `Avec toi, plus personne n'osera mentir autour de la table. Parfait.`],
    auriane: [`Auriane… Je sais que ce jeu, c'est pas trop ton truc.`, `Mais si c'est toi qui reprends le rôle, je suis sûr que tu vas finir par l'adorer.`],
    oriane: [`Auriane… Je sais que ce jeu, c'est pas trop ton truc.`, `Mais si c'est toi qui reprends le rôle, je suis sûr que tu vas finir par l'adorer.`],
    lila: [`Lila ! Toi qui adores ce jeu, tu vas faire un Merlin exceptionnel.`, `Juste… respire un bon coup quand les autres jouent mal.`],
    abel: [`Abel ! Un Merlin avec du caractère, j'aime ça.`, `Si la partie tourne pas comme tu veux, compte jusqu'à dix et tout ira bien.`],
    nico: [`Nico ?! Un gars comme toi…`, `Je pouvais pas rêver mieux pour me remplacer.`],
    nicolas: [`Nico ?! Un gars comme toi…`, `Je pouvais pas rêver mieux pour me remplacer.`],
    jerem: [`Jérém ! Avec des bras pareils, personne n'osera te contredire.`, `Il paraît que tu soulèves les tables au lieu de les retourner. Tu es engagé.`],
    jeremie: [`Jérém ! Avec des bras pareils, personne n'osera te contredire.`, `Il paraît que tu soulèves les tables au lieu de les retourner. Tu es engagé.`],
    jeremy: [`Jérém ! Avec des bras pareils, personne n'osera te contredire.`, `Il paraît que tu soulèves les tables au lieu de les retourner. Tu es engagé.`],
    reda: [`Reda, le développeur ? Parfait.`, `Tu me coderas une appli pour savoir qui ment. Moi je fais ça de tête depuis trois siècles.`],
    noe: [`Noé ! Excellent choix.`, `Bon, le poste n'est pas payé… Mais je te laisse ma bourse de pièces d'or. Ah, ça t'intéresse tout de suite, hein ?`],
  },
  otherAnswers: [
    [`Enchanté ! Tu as l'air parfait pour le rôle.`, `Je reviendrai te confier ma mission.`],
    [`Oh, j'aime beaucoup ce prénom.`, `Garde-toi libre, je reviendrai te voir.`],
    [`Hmmm, je sens une grande sagesse en toi.`, `Je reviendrai te confier ma mission, promis.`],
  ],
};

// ---------- La maison de Sam ----------
// La mère dit une phrase différente à chaque fois qu'on la touche (dans l'ordre, puis ça recommence).

export const MOTHER = {
  name: `Josi`,
  // Quand Sam ressort de la chapelle après y être retourné avec Loline
  outraged: `Oh mon Dieu… Comment avez-vous osé !!?`,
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
  // Retour à la chapelle avec Loline, après les 6 bodycounts
  againTitle: `Rebelote avec Loline !`,
  againSubtitle: `Dans la chapelle. Encore.`,
  secondStain: `Une deuxième tâche blanche suspecte.\nÇa devient une habitude.`,
  // La voix qui descend sur eux avant la rebelote
  jesusName: `Jésus`,
  jesus: [`Oh, mes enfants…`, `Vous n'allez quand même pas…`],
};

// ---------- Les portes ----------
// Chaque maison est celle d'un pote, qui présente l'épreuve dans un écran d'intro.
// key, scene, host : technique. counts: false = ne donne pas de bodycount.

export const DOORS = {
  1: {
    key: 'club',
    scene: 'rhythm',
    name: `Maison de la musique`,
    host: 'reda',
    hostName: `Reda`,
    intro: [
      `Yo ${HERO_NAME} ! Bienvenue au studio.`,
      `Mon videur ne laisse passer personne. Fais-le craquer : tape les notes pile sur le beat.`,
    ],
  },
  2: {
    key: 'kart',
    scene: 'kart',
    name: `Maison du kart`,
    host: 'abel',
    hostName: `Abel`,
    intro: [
      `Salut ${HERO_NAME}. Trois tours de circuit, je te chronomètre.`,
      `Doigt à gauche ou à droite de l'écran pour tourner. Les flèches jaunes, c'est du turbo.`,
    ],
  },
  3: {
    key: 'gym',
    scene: 'bench',
    name: `Maison du sport`,
    host: 'jerem',
    hostName: `Jérém`,
    intro: [
      `Ah ${HERO_NAME}, pile à l'heure pour la séance.`,
      `Développé couché. Appuie quand le curseur passe dans le vert. Objectif : 140 kg.`,
    ],
  },
  4: {
    key: 'frisbee',
    scene: 'frisbee',
    name: `Maison du frisbee`,
    host: 'nico',
    hostName: `Nico`,
    intro: [
      `${HERO_NAME}, je te défie en duel de frisbee. Le premier à 5 points gagne.`,
      `Glisse à gauche ou à droite pour bouger, et d'un coup vers le haut pour lancer.`,
    ],
  },
  5: {
    key: 'bar',
    scene: 'bar',
    name: `Le bar de Noé`,
    host: 'noe',
    hostName: `Noé`,
    intro: [
      `Ah, salut ${HERO_NAME} !`,
      `Désolé, ce soir mon boss est là et il me surveille de ouf. Je peux pas te servir.`,
      `Débrouille-toi : tant que je te vois pas, je dis rien. Mais si je te grille en train de boire, je suis obligé de te sortir.`,
      `Il te faut 5 pintes en 30 secondes. Bois quand j'ai le dos tourné.`,
    ],
  },
  6: {
    key: 'home',
    scene: 'house',
    counts: false,
    name: `Chez ${HERO_NAME}`,
  },
};

export const FRISBEE = {
  rival: `Nico`,
};

export const BAR = {
  barman: `Noé`,
  glassesNeeded: 5,
};

// Écran qui s'affiche à chaque nouveau bodycount. ${name} = la personne de la maison.
export const BODYCOUNT_TEXT = (name) => `Tu as ken ${name} !`;

// Loline, après la tâche : la scène se joue comme un souvenir, dans une bulle.
export const MEMORY = {
  title: (name) => `Tu te souviens avoir ken ${name} !`,
  label: `Bodycount du passé`,
};

// Hauts faits : annoncés en bas de l'écran, puis gardés dans la pastille dorée en haut de la carte.
export const TROPHIES_LABEL = `Hauts faits`;
export const TROPHIES = {
  sin: {
    icon: `😈`,
    title: `Bodycount caché du péché`,
    text: `Loline, la chapelle, une deuxième fois. Jésus a tout vu.`,
  },
  pints: {
    icon: `🍺`,
    title: `2 pintes d'affilée`,
    text: `Wow, tu as réussi à boire au moins 2 pintes d'affilée au bar. C'est un exploit, on le pensait impossible.`,
  },
};

export const GATE_CLOSED = `La grille est fermée. Il te manque des bodycounts.`;

// ---------- Le cadeau qui sort du coffre ----------

export const PRIZE = {
  title: `Mug du fruit de la Fleur obtenu !`,
  subtitle: `Le fruit du démon de Robin. Va réclamer ton mug à ${INTRO_SPEAKER}.`,
};

// ---------- Mot du groupe (écran final) ----------
// Les retours à la ligne du texte sont gardés tels quels.

export const ENDING = {
  title: `Bravo ${HERO_NAME}`,
  button: `Le mot du copain`,
  from: `Dare900 ;)`,
  message: `Voilà mon ${HERO_NAME}, j'espère que le jeu t'a plu et que tu kiffes l'idée du cadeau.

Joyeux Noël mon gâté !`,
  // PS selon le haut fait « Bodycount caché du péché »
  chapelPostscript: {
    missed: `PS : Je vois que tu n'es pas retourné à la chapelle… J'irais y faire un tour à ta place, c'est important de rester proche de sa foi.`,
    done: `PS : Ah, je vois que tu es déjà repassé à la chapelle avec Loline… Alala, t'es vraiment le cochon que tu penses être ;)`,
  },
};
