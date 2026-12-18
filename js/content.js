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
  // Lila et Auriane ont leurs propres dialogues : voir LILA et AURIANE plus bas.
  b: { name: `Lila` },
  c: { name: `Auriane` },
};

// ---------- Lila : l'interview, puis l'anecdote croustillante ----------

// Affiché en haut à gauche de la carte quand Sam a de l'argent
export const MONEY_LABEL = (amount) => `${amount} €`;

export const LILA = {
  hello: `Salut mon beau-frère !`,
  pitch: [
    `Tu sais quoi ? J'adore faire des interviews des gens.`,
    `Je serais même prête à payer pour ça.`,
  ],
  ask: `T'as le temps pour quelques questions ?`,
  yes: `Oui, vas-y`,
  no: `Pas maintenant`,
  refused: `Dommage ! Reviens me voir quand tu veux.`,
  happy: `Trop bien !! Installe-toi, on commence.`,
  // Questions posées au clavier
  questions: [
    { text: `Comment tu t'appelles ?`, placeholder: `Ton prénom` },
    { text: `Tu fais quoi dans la vie ?`, placeholder: `Ton métier` },
    { text: `C'était quand, ta première gorgée de bière ?`, placeholder: `Raconte` },
  ],
  summary: (name, job, beer) => `Donc si je résume : tu t'appelles ${name}, dans la vie tu fais « ${job} », et ta première gorgée de bière, c'était « ${beer} ».`,
  thinking: `Hmm…`,
  verdict: [
    `Bon, c'était sympa…`,
    `Mais pas assez croustillant pour que je paie pour ça.`,
    `Reviens me voir le jour où t'auras une anecdote plus croustillante, et je te lâcherai un petit billet.`,
    `PS : si ça parle de cul, y a de grandes chances que ça m'intéresse.`,
  ],
  // Déjà interviewé, pas encore d'anecdote
  waiting: [
    `Alors, t'as une anecdote croustillante pour moi ?`,
    `Non ? Reviens me voir quand t'en auras une. Je paie bien, hein.`,
  ],
  // Après la rebelote dans la chapelle
  anecdoteAsk: `Alors, t'as une anecdote croustillante pour moi ?`,
  anecdoteTold: `Tu racontes à Lila ce qui s'est passé dans la chapelle avec Loline. Deux fois. Devant Jésus.`,
  anecdoteReaction: [
    `NON ?!`,
    `Dans la chapelle ?! Devant Jésus ?!`,
    `Ça, c'est croustillant. Tiens, 100 balles, tu les as bien mérités.`,
  ],
  afterPaid: `Je raconte ton anecdote à tout le monde. Merci encore !`,
};

// ---------- Auriane : la photo souvenir ----------

export const AURIANE = {
  hello: `Salut beau-frère !`,
  first: [
    `Pour avoir ton cadeau, il faut que tu ken tout le monde. Sauf la famille, tu connais.`,
    `Reviens me voir une fois que c'est fait, je pourrai t'en faire un souvenir si tu veux ;)`,
  ],
  none: `Toujours aucun bodycount ? Faut t'y mettre !`,
  progress: (count) => `Ah, tu as déjà ${count} bodycount${count > 1 ? 's' : ''}, c'est pas mal… Mais pas encore assez pour que ça vaille le coup qu'on l'immortalise.`,
  done: [
    `6 bodycounts ?! Bravo, je suis fière de toi.`,
    `Je veux bien t'immortaliser ça en photo…`,
  ],
  price: [
    `Ça fera 100 balles, stp.`,
    `Bah ouais, tu croyais quand même pas que j'allais taffer gratos ? C'est la galère de vivre de la photo, mon pote.`,
  ],
  pay: `Payer 100 balles`,
  later: `Plus tard`,
  noMoney: `T'as pas les sous ? Reviens quand tu les as.`,
  waitLater: `Comme tu veux. L'offre tient toujours.`,
  shoot: `Merci ! Bouge pas… Souris !`,
  afterPhoto: `Elle est belle, hein ? Mon chef-d'œuvre. Elle est dans tes hauts faits si tu veux la revoir.`,
};

export const PHOTO = {
  title: `Sam et son harem`,
  credit: `Photo : Auriane`,
  save: `Enregistrer la photo`,
  close: `Fermer`,
  hint: `Si l'enregistrement ne marche pas, fais une capture d'écran.`,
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
    text: `Loline, la chapelle, une deuxième fois. Jésus a tout vu.\n(Ça fera au moins une anecdote croustillante à raconter à quelqu'un un jour.)`,
  },
  pints: {
    icon: `🍺`,
    title: `2 pintes d'affilée`,
    text: `Wow, tu as réussi à boire au moins 2 pintes d'affilée au bar. C'est un exploit, on le pensait impossible.`,
  },
  anecdote: {
    icon: `🗣️`,
    title: `Anecdote croustillante`,
    text: `Tu as raconté à Lila ce qui s'est passé dans la chapelle. Elle t'a lâché 100 balles pour ça.`,
  },
  harem: {
    icon: `📸`,
    title: `Harem immortalisé`,
    text: `Auriane a immortalisé ton harem en photo.`,
  },
};

// Compteur en haut à droite de la carte
export const TROPHIES_COUNT = (got, total) => (got === total
  ? `Tous les hauts faits (${total}/${total}). Rien ne t'échappe.`
  : `${got} haut${got > 1 ? 's' : ''} fait${got > 1 ? 's' : ''} sur ${total}. Il en reste à trouver…`);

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
