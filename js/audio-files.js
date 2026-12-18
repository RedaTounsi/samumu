// Tes fichiers audio.
// 1. Pose le fichier dans audio/musiques (musiques) ou audio/sons (sons).
// 2. Écris son nom en face du bon moment, par exemple  map: 'carte.mp3',
// Laisse '' pour garder la musique composée ou le son généré.
// Volume facultatif (1 = normal) : map: { file: 'carte.mp3', volume: 0.5 },
// Format conseillé : mp3, court, 128 kbit/s.

// Musiques en boucle, une par lieu.
// La maison de la musique (Le Videur) garde la sienne : le jeu de rythme est calé dessus.
export const MUSIC_FILES = {
  map: '', //       la carte
  kart: '', //      la course
  gym: '', //       le développé couché
  frisbee: '', //   le duel contre Nico
  bar: '', //       le bar de Noé
  home: '', //      la maison de Sam
  chapel: '', //    la chapelle
  ken: '', //       l'écran du bodycount
};

// Sons joués à un moment précis.
export const SOUND_FILES = {
  // Personnages : quand on leur parle (silencieux si vide, sauf Merlin et Josi qui ont déjà un son)
  merlin: '', //         début du dialogue avec Merlin (remplace le « ho ho ho »)
  merlinShocked: '', //  Merlin choqué quand on tape « Sam »
  loline: '',
  lila: '',
  auriane: '',
  josi: '',
  josiOutraged: '', //   Josi découvre la 2e tâche
  // Moments
  door: '', //           on entre dans une maison
  stain: '', //          on trouve la tâche blanche
  bodycount: '', //      arrivée de l'écran « Tu as ken… »
  trophy: '', //         haut fait débloqué
  gateOpen: '', //       la grille grince et s'ouvre
  chest: '', //          le coffre de fin s'ouvre (remplace toute la musique du coffre)
  // Sons du jeu, déjà générés : un fichier les remplace partout
  tap: '', //            toucher un bouton
  select: '', //         valider
  win: '', //            réussite
  lose: '', //           échec
  miss: '', //           raté
  hit: '', //            note réussie (musique)
  boost: '', //          turbo (kart)
  lift: '', //           barre qui monte (sport)
  clank: '', //          barre posée (sport)
  catchDisc: '', //      frisbee attrapé
  gulp: '', //           gorgée (bar)
  clap: '', //           applaudissements
};
