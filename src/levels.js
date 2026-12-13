// Données des niveaux. Pour changer le contenu du jeu, on ne touche que ce fichier
// (et src/themes.js pour l'habillage : personnage, décor, objets, obstacles).
//
// Un motif : { x, type, voie, y, grand, sprite, bague }
// - x       : distance sur la piste (triés par x croissant) ;
// - voie    : -1 gauche, 0 milieu, 1 droite ;
// - y       : objets seulement, 0 au sol, 1 en l'air (il faut sauter) ;
// - grand   : grand obstacle (personne, parasol), sinon petit ; tous se sautent ;
// - sprite  : optionnel, sinon les objets et obstacles du thème sont pris à tour de rôle.
//
// Pour écrire vite un niveau, programme() lit une suite de figures, espacées de `ecart` :
//   L0:3   3 objets à la suite dans la voie 0       A1   objet en l'air dans la voie 1
//   S-1    petit obstacle dans la voie -1           T0   petit obstacle + objet en l'air au-dessus
//   B1     grand obstacle dans la voie 1            H    haie : obstacles sur les 3 voies + objet en l'air au milieu
//   P0     passage : grands obstacles sur les 2 autres voies, objet dans la voie 0
//   R0     la bague (niveau 5), seule dans sa voie
//   Des figures reliées par "+" sont au même endroit : "B-1+S0+L1:1".
// Tout est fixe (pas de hasard) : le score maximum est calculable.
//
// Questions : la PREMIÈRE réponse est toujours la bonne (bonne: 0). Le jeu tire 2 questions
// par niveau au début de la partie et mélange les réponses.

const VOIES = [-1, 0, 1];

function figure(code, x, pas) {
  const m = /^([LASTBPHR])(-?\d)?(?::(\d+))?$/.exec(code);
  if (!m) throw new Error(`Figure inconnue : ${code}`);
  const [, lettre, v, n] = m;
  const voie = Number(v ?? 0);
  switch (lettre) {
    case "L": return Array.from({ length: Number(n || 1) }, (_, i) => ({ x: x + i * pas, type: "objet", voie, y: 0 }));
    case "A": return [{ x, type: "objet", voie, y: 1 }];
    case "S": return [{ x, type: "obstacle", voie }];
    case "T": return [{ x, type: "obstacle", voie }, { x, type: "objet", voie, y: 1 }];
    case "B": return [{ x, type: "obstacle", voie, grand: true }];
    case "P": return [...VOIES.filter((w) => w !== voie).map((w) => ({ x, type: "obstacle", voie: w, grand: true })),
      { x, type: "objet", voie, y: 0 }];
    case "R": return [{ x, type: "objet", voie, y: 0, sprite: "bague", bague: true }];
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
    x = fin + (typeof ecart === "function" ? ecart() : ecart);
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

// Niveau 5 : la bague (R0) a sa propre place, dans la voie du milieu, sans obstacle juste
// avant ni juste après dans sa voie : on la voit arriver de loin.
const motifs5 = programme(
  "L0:3 S0 L1:3 R0 P1 L-1:2 B-1+S1 L0:3 H L-1:3 P-1 L1:2 T1 P-1 L0:2 S0+S1 L-1:3 P0 L0:2 T0 L1:2",
  { ecart: 155 });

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
      { q: "Quel était son doudou ?", reponses: ["Un morceau de pyjama", "Un torchon", "Une écharpe"], bonne: 0 },
      { q: "Qu'est-ce qu'il mangeait en quantité industrielle ?", reponses: ["Des bonbons", "Des brocolis", "Des endives"], bonne: 0 },
      { q: "Quel était son surnom quand il était petit ?", reponses: ["Alex", "Coco", "Mis"], bonne: 0 },
      { q: "Quel métier voulait-il faire quand il serait grand ?", reponses: ["Acteur", "Pompier", "Astronaute"], bonne: 0 },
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
      { q: "Quel était son pseudo en ligne ?", reponses: ["Teragorn", "Lebossdu95", "Alexo"], bonne: 0 },
      { q: "De quelle couleur était sa cartouche Pokémon ?", reponses: ["Bleu", "Rouge", "Jaune"], bonne: 0 },
    ],
  },
  {
    id: 3,
    theme: "prepa",
    vitesse: 170,
    longueur: longueurPour(motifs3),
    motifs: motifs3,
    carteSouvenir: "Niveau 3 terminé : logarithme et exponentielle, la liberté au bout du couloir.",
    questions: [
      { q: "Quelle est sa pire note à un DM de maths ?", reponses: ["2 sur 20", "1 sur 20", "3 sur 20"], bonne: 0 },
      { q: "Quel a été son parcours en prépa ?", reponses: ["MPSI puis PSI", "MPSI puis MP", "PCSI puis PSI"], bonne: 0 },
      { q: "Quelle ligne de train prenait-il pour rentrer de l'école ?", reponses: ["La ligne H", "La ligne N", "La ligne L"], bonne: 0 },
      { q: "Quelle matière détestait-il le plus ?", reponses: ["Philo", "Maths", "Sport"], bonne: 0 },
      { q: "Que faisait-il le dimanche pour décompresser ?", reponses: ["Du géocaching", "De la lecture", "Des jeux vidéo"], bonne: 0 },
    ],
  },
  {
    id: 4,
    theme: "teddy",
    vitesse: 180,
    longueur: longueurPour(motifs4),
    motifs: motifs4,
    carteSouvenir: "Niveau 4 terminé : un teddy, une Kronenbourg et les copains !",
    questions: [
      { q: "Quel était son surnom à Centrale Lyon ?", reponses: ["NAYTO", "NAITO", "NETTO"], bonne: 0 },
      { q: "Quelle bière revient le plus dans ses souvenirs ?", reponses: ["Une Kronenbourg", "Une tisane", "Un jus d'orange tiède"], bonne: 0 },
      { q: "Comment s'appelait sa première coloc ?", reponses: ["La Taverne", "L'Auberge", "Le Donjon"], bonne: 0 },
      { q: "D'où vient le surnom NAYTO ?", reponses: ["Wati by night", "Les rois de la night", "Netto, le plus c'est le moins"], bonne: 0 },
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
      { q: "Quel est le nom de la colle derrière le post-it ?", reponses: ["Super sticky", "Méga sticky", "Juste sticky"], bonne: 0 },
      { q: "Où a-t-il fait sa demande en mariage ?", reponses: ["En Corse", "En Espagne", "À La Réunion"], bonne: 0 },
    ],
  },
  {
    id: 6,
    theme: "plage",
    vitesse: 200,
    longueur: longueurPour(motifs6),
    motifs: motifs6,
    carteSouvenir: "Niveau 31 : maintenant, le vrai trophée, c'est le bar.",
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

// ---------- Niveau Godzilla : mode infini ----------
// Hors de LEVELS : il ne compte ni dans le score maximum ni dans le classement.
// La piste se construit au fur et à mesure en enchaînant des tronçons tirés au hasard,
// avec les mêmes figures que les autres niveaux. La vitesse monte en continu (+10 tous les 250 m) jusqu'à 350.

const TRONCONS_GODZILLA = [
  "L0:3 S0 L1:3",
  "P1 L1:2",
  "H L-1:3",
  "T0 L0:2 S1+S-1",
  "B-1+S1+L0:1 L0:2",
  "S-1+S0+A1 L1:2",
  "L-1:2 P0 L0:2",
  "T1 B0+S-1+L1:1",
  "L1:3 H",
  "P-1 L-1:3 T-1",
  "S0+S1+L-1:1 A-1 L0:2",
  "B0+B1+L-1:1 L-1:2 T-1",
];

// Tronçons plus chargés en obstacles, de plus en plus fréquents une fois la vitesse maximale atteinte
const TRONCONS_DENSES = [
  "T0 S1+S-1 H",
  "B-1+S1+L0:1 P0 T0",
  "S0+S1+L-1:1 H T-1",
  "P1 B0+S-1+L1:1 H",
  "H T1 S-1+S0+A1",
];

export const GODZILLA = {
  id: "godzilla",
  infini: true,
  theme: "godzilla",
  vies: 1,                   // une seule vie : le moindre choc termine la partie
  quartier: 2,               // décor fixe : le pont, tout le long (0 centre-ville, 1 port, 2 pont, 3 aube)
  vitesse: 250,              // vitesse de départ...
  acceleration: 0.004,       // ... qui monte en continu : +10 tous les 250 m (2500 unités)...
  vitesseMax: 350,           // ... jusqu'à 350 (atteint à 2 500 m)
  densification: 30000,      // ensuite, les obstacles se resserrent progressivement sur 3 000 m
  palier: 2000,              // +100 points tous les 2000 (affiché "200 M")
  longueur: Infinity,
  motifs: [],
  carteSouvenir: "",
  questions: [],
  /**
   * Un tronçon de piste commençant à x0. alea : nombre entre 0 et 1.
   * ecart : espace minimal entre deux figures à la vitesse actuelle (le moteur le calcule) ;
   * chaque écart est tiré entre ce minimum et jusqu'à 1,8 fois plus, pour un rythme irrégulier.
   * densite (0 à 1) : une fois la vitesse maximale atteinte, les écarts se resserrent vers le
   * minimum et les tronçons chargés deviennent plus fréquents. Jamais sous le minimum de sécurité.
   */
  troncon(x0, alea, ecart = 160, densite = 0) {
    const liste = alea() < densite * 0.6 ? TRONCONS_DENSES : TRONCONS_GODZILLA;
    const texte = liste[Math.floor(alea() * liste.length)];
    const marge = 0.8 * (1 - densite * 0.85);
    return programme(texte, { debut: x0, ecart: () => Math.round(ecart * (1 + alea() * alea() * marge)) });
  },
};
