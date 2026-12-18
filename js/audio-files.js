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
  kart: { file: 'kart-course.mp3', volume: 0.4 }, // la course (après le départ)
  gym: '', //       le développé couché
  frisbee: '', //   le duel contre Nico
  bar: { file: 'bar-boulette.mp3', volume: 0.4 }, // le bar de Noé
  home: '', //      la maison de Sam
  chapel: { file: 'chapelle-temple.mp3', volume: 0.6 }, // la chapelle, et le souvenir de Loline
  ken: '', //       l'écran du bodycount
  // Écrans de présentation avant l'épreuve (vide = la musique de l'épreuve)
  introClub: '', //  Reda, maison de la musique
  introKart: { file: 'kart-menu.mp3', volume: 0.2 }, // Abel, maison du kart
  introGym: '', //   Jérém
  introFrisbee: '', // Nico
  introBar: { file: 'bar-boulette.mp3', volume: 0.5 }, // Noé (même fichier que le bar : la musique continue)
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
  // Départ du kart : remplace les bips du compte à rebours.
  // firstBeep = seconde du premier bip dans le fichier, pour caler le « 3, 2, 1, Partez ! » dessus.
  kartStart: { file: 'kart-depart.mp3', volume: 0.1, firstBeep: 4.08 },
  stain: '', //          on trouve la tâche blanche
  bodycount: '', //      arrivée de l'écran « Tu as ken… »
  trophy: '', //         haut fait débloqué
  gateOpen: '', //       la grille grince et s'ouvre
  cashRegister: { file: 'caisse.mp3', volume: 0.9 }, // caisse enregistreuse (Lila te paie, tu paies Auriane)
  divineLight: '', //    la lumière divine descend dans la chapelle (rebelote avec Loline)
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
