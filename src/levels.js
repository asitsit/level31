// Données des niveaux. Pour changer le contenu du jeu, on ne touche que ce fichier
// (et src/themes.js pour l'habillage : personnage, décor, objets, obstacles).
//
// Un motif : { x, type, voie, y, bloquant, sprite, bague }
// - x       : distance sur la piste (triés par x croissant) ;
// - voie    : -1 gauche, 0 milieu, 1 droite ;
// - y       : objets seulement, 0 au sol, 1 en l'air (il faut sauter) ;
// - bloquant: obstacle à esquiver (personne, parasol), sinon obstacle à sauter ;
// - sprite  : optionnel, sinon les objets et obstacles du thème sont pris à tour de rôle.
//
// Pour écrire vite un niveau, programme() lit une suite de figures, espacées de `ecart` :
//   L0:3   3 objets à la suite dans la voie 0       A1   objet en l'air dans la voie 1
//   S-1    obstacle à sauter dans la voie -1        T0   obstacle à sauter + objet en l'air au-dessus
//   B1     obstacle à esquiver dans la voie 1       H    haie : à sauter sur les 3 voies + objet en l'air au milieu
//   P0     passage : à esquiver sur les 2 autres voies, objet dans la voie 0
//   Des figures reliées par "+" sont au même endroit : "B-1+S0+L1:1".
// Tout est fixe (pas de hasard) : le score maximum est calculable.

const VOIES = [-1, 0, 1];

function figure(code, x, pas) {
  const m = /^([LASTBPH])(-?\d)?(?::(\d+))?$/.exec(code);
  if (!m) throw new Error(`Figure inconnue : ${code}`);
  const [, lettre, v, n] = m;
  const voie = Number(v ?? 0);
  switch (lettre) {
    case "L": return Array.from({ length: Number(n || 1) }, (_, i) => ({ x: x + i * pas, type: "objet", voie, y: 0 }));
    case "A": return [{ x, type: "objet", voie, y: 1 }];
    case "S": return [{ x, type: "obstacle", voie }];
    case "T": return [{ x, type: "obstacle", voie }, { x, type: "objet", voie, y: 1 }];
    case "B": return [{ x, type: "obstacle", voie, bloquant: true }];
    case "P": return [...VOIES.filter((w) => w !== voie).map((w) => ({ x, type: "obstacle", voie: w, bloquant: true })),
      { x, type: "objet", voie, y: 0 }];
    case "H": return [...VOIES.map((w) => ({ x, type: "obstacle", voie: w })), { x, type: "objet", voie: 0, y: 1 }];
  }
}

function programme(texte, { debut = 450, ecart = 170, pas = 55 } = {}) {
  const motifs = [];
  let x = debut;
  for (const groupe of texte.trim().split(/\s+/)) {
    let fin = x;
    for (const code of groupe.split("+")) {
      const ajout = figure(code, x, pas);
      motifs.push(...ajout);
      fin = Math.max(fin, ...ajout.map((m) => m.x));
    }
    x = fin + ecart;
  }
  return motifs.sort((a, b) => a.x - b.x);
}

/** Fin de niveau : 300 après le dernier motif. */
const longueurPour = (motifs) => motifs[motifs.length - 1].x + 300;

// ---------- Les niveaux ----------

const motifs1 = [
  { x: 450, type: "objet", voie: 0, y: 0 }, { x: 520, type: "objet", voie: 0, y: 0 }, { x: 590, type: "objet", voie: 0, y: 0 },
  { x: 750, type: "obstacle", voie: 0 },
  { x: 900, type: "objet", voie: -1, y: 0 }, { x: 960, type: "objet", voie: -1, y: 0 }, { x: 1020, type: "objet", voie: -1, y: 0 },
  { x: 1150, type: "obstacle", voie: -1 }, { x: 1150, type: "obstacle", voie: 0 },
  { x: 1300, type: "objet", voie: 1, y: 0 }, { x: 1360, type: "objet", voie: 1, y: 0 },
  { x: 1550, type: "obstacle", voie: 1 }, { x: 1550, type: "objet", voie: 1, y: 1 },
  { x: 1750, type: "objet", voie: 0, y: 0 }, { x: 1810, type: "objet", voie: 0, y: 0 },
  { x: 2000, type: "obstacle", voie: 0 }, { x: 2000, type: "obstacle", voie: 1 },
  { x: 2150, type: "objet", voie: -1, y: 0 }, { x: 2210, type: "objet", voie: -1, y: 0 }, { x: 2270, type: "objet", voie: -1, y: 0 },
  { x: 2450, type: "obstacle", voie: -1 }, { x: 2450, type: "objet", voie: -1, y: 1 },
  { x: 2650, type: "obstacle", voie: 0 },
  { x: 2800, type: "objet", voie: 1, y: 0 }, { x: 2860, type: "objet", voie: 1, y: 0 },
  { x: 3050, type: "obstacle", voie: 0 }, { x: 3050, type: "obstacle", voie: 1 },
  { x: 3200, type: "obstacle", voie: -1 }, { x: 3200, type: "objet", voie: -1, y: 1 },
  { x: 3400, type: "objet", voie: 0, y: 0 }, { x: 3460, type: "objet", voie: 0, y: 0 },
];

const motifs2 = programme(
  "L0:3 S0 L-1:3 B-1+S0 L1:2 T1 P0 L0:3 H L-1:2 B-1+S1+L0:1 L1:3 T1 P-1 L-1:2 S-1+S0+A1 L0:2",
  { ecart: 170 });

const motifs3 = programme(
  "L0:3 T0 L1:3 P1 L-1:2 S-1+B0 L1:2 H L0:3 B0+S1+L-1:1 A-1 L1:3 P0 L0:2 T0 S-1+S1+L0:1 L-1:3 P-1 L0:2",
  { ecart: 165 });

const motifs4 = programme(
  "L0:3 S0+S1 L-1:3 P0 L0:2 H L1:3 B1+S0 L-1:2 T-1 P1 L1:2 H L0:3 P1 L1:2 T1 P-1 L-1:3 S-1+S0 L0:2",
  { ecart: 160 });

// Niveau 5 : la bague est posée juste après un passage, dans la voie opposée.
const motifs5 = [
  ...programme(
    "L0:3 S0 L1:3 P1 L-1:2 B-1+S1 L0:3 H L-1:3 P-1 L1:2 T1 P-1 L0:2 S0+S1 L-1:3 P0 L0:2 T0 L1:2",
    { ecart: 155 }),
  { x: 2440, type: "objet", voie: 1, y: 0, sprite: "bague", bague: true },
].sort((a, b) => a.x - b.x);

const motifs6 = programme(
  "L0:3 S0 L1:3 T1 P0 L0:2 H L-1:3 B-1+S0 L1:2 T1 P1 L1:2 S0+S1 L-1:3 P-1 L-1:2 H L0:3 B0+S1+L-1:1 L-1:2 T-1 P0 L0:3 H L1:2",
  { ecart: 150 });

// Bonus mariage : 10 objets à ramasser, aucun obstacle.
const motifsMariage = programme("L-1:2 A0 L1:2 A0 L-1:2 L0:2", { debut: 250, ecart: 95 });

export const LEVELS = [
  {
    id: 1,
    theme: "enfant",
    vitesse: 150,
    longueur: 3750,
    motifs: motifs1,
    carteSouvenir: "Niveau 1 terminé : doudou récupéré, bonbons engloutis. Les dents s'en souviennent encore.",
    questions: [
      { q: "Comment s'écrit le nom de la ville où il a grandi ?", reponses: ["MONTSOULT", "MONTSOU", "MONSOULT"], bonne: 0 },
      { q: "Quel était son doudou ?", reponses: ["Un morceau de pyjama bleu", "Un torchon", "Une écharpe"], bonne: 0 },
      { q: "Qu'est-ce qu'il mangeait en quantité industrielle ?", reponses: ["Des bonbons", "Des brocolis", "Des endives"], bonne: 0 },
    ],
  },
  {
    id: 2,
    theme: "college",
    vitesse: 160,
    longueur: longueurPour(motifs2),
    motifs: motifs2,
    carteSouvenir: "Niveau 2 terminé : Game Boy dans le sac, Call of Duty dans la tête. Les devoirs attendront.",
    questions: [
      { q: "À quel jeu jouait-il le plus au collège ?", reponses: ["Call of Duty", "FIFA", "Animal Crossing"], bonne: 0 },
      { q: "Comment s'appelait son collège ?", reponses: ["Marcel Pagnol", "Jean Moulin", "Victor Hugo"], bonne: 0 },
      { q: "Quelle console portable a le plus voyagé dans son sac ?", reponses: ["Game Boy", "PSP", "Calculatrice graphique"], bonne: 0 },
    ],
  },
  {
    id: 3,
    theme: "prepa",
    vitesse: 170,
    longueur: longueurPour(motifs3),
    motifs: motifs3,
    carteSouvenir: "Niveau 3 terminé : MPSI puis PSI, un DM de maths à la fois.",
    questions: [
      { q: "Quelle est sa pire note à un DM de maths ?", reponses: ["2 sur 20", "1 sur 20", "3 sur 20"], bonne: 0 },
      { q: "Quel a été son parcours en prépa ?", reponses: ["MPSI puis PSI", "MPSI puis MP", "PCSI puis PSI"], bonne: 0 },
      { q: "Quelle ligne de train prenait-il pour rentrer de l'école ?", reponses: ["La ligne H", "La ligne N", "La ligne L"], bonne: 0 },
    ],
  },
  {
    id: 4,
    theme: "teddy",
    vitesse: 180,
    longueur: longueurPour(motifs4),
    motifs: motifs4,
    // [À VALIDER] version avec les présidences
    carteSouvenir: "Niveau 4 terminé : un teddy, une Kronenbourg et deux présidences (BDE et WEI). NAYTO est entré dans la légende.",
    questions: [
      { q: "Quel était son surnom à Centrale Lyon ?", reponses: ["NAYTO", "NAITO", "NETTO"], bonne: 0 },
      { q: "Quelle bière revient le plus dans ses souvenirs ?", reponses: ["Une Kronenbourg", "Une tisane", "Un jus d'orange tiède"], bonne: 0 },
      { q: "Comment s'appelait sa première coloc ?", reponses: ["La Taverne", "L'Auberge", "Le Donjon"], bonne: 0 },
    ],
  },
  {
    id: 5,
    theme: "facilitateur",
    vitesse: 190,
    longueur: longueurPour(motifs5),
    motifs: motifs5,
    bonus: { niveauId: "mariage" },
    carteSouvenir: "Niveau 5 terminé : tous les blocages ont fini en post-it.",
    questions: [
      { q: "Quel est l'objet le plus précieux d'un facilitateur ?", reponses: ["Le post-it", "Le fax", "Le diapason"], bonne: 0 },
      // [À CONFIRMER] la bonne réponse : écartée du tirage tant qu'elle n'est pas validée
      { q: "Quel est le nom de la colle derrière le post-it ?", reponses: ["Méga sticky", "Super sticky", "Juste sticky"], bonne: 1, aConfirmer: true },
    ],
  },
  {
    id: 6,
    theme: "plage",
    vitesse: 200,
    longueur: longueurPour(motifs6),
    motifs: motifs6,
    carteSouvenir: "Niveau 31 : Philippines, Guadeloupe, La Réunion. Maintenant, le vrai trophée, c'est le bar.",
    questions: [],
  },
  {
    id: "mariage",
    bonus: true,
    theme: "mariage",
    vitesse: 160,
    longueur: longueurPour(motifsMariage),
    motifs: motifsMariage,
    carteSouvenir: "Bonus débloqué : la bague. Mariage en Provence, costard vert, grand soleil.",
    questions: [],
  },
];
