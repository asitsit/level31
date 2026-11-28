// Données des niveaux. Pour changer le contenu du jeu, on ne touche que ce fichier.
//
// Motifs : { x, type, voie, y }
// - x    : distance sur la piste où se trouve le motif (triés par x croissant) ;
// - voie : -1 gauche, 0 milieu, 1 droite ;
// - y    : objets seulement, 0 au sol (se ramasse en courant), 1 en l'air (il faut sauter).
// Tous les obstacles se sautent ou s'évitent en changeant de voie.
// Au niveau 1, garder au moins 150 de x entre deux obstacles d'une même voie.
//
// Étape 2 : seul le niveau 1 est rempli. Les niveaux 2 à 6 et le bonus
// mariage arrivent à l'étape 3.

export const LEVELS = [
  {
    id: 1,
    nom: "0 à 5 ans",
    sousTitre: "Val d'Oise",
    personnage: "enfant",
    palette: {
      ciel: "#FFB46B", cielHaut: "#FF7A59", accent: "#FFE600",
      sol: "#4CAF50", solFonce: "#43A047", route: "#C9A27A", routeFonce: "#BC9670",
    },
    decorLateral: { sprite: "arbre", periode: 90, echelle: 3.2 },
    vitesse: 150,
    longueur: 3750,
    tempsCible: 25,
    objet: { nom: "doudou", sprite: "doudou" },
    obstacle: { nom: "lego", sprite: "lego" },
    motifs: [
      { x: 450, type: "objet", voie: 0, y: 0 },
      { x: 520, type: "objet", voie: 0, y: 0 },
      { x: 590, type: "objet", voie: 0, y: 0 },
      { x: 750, type: "obstacle", voie: 0 },
      { x: 900, type: "objet", voie: -1, y: 0 },
      { x: 960, type: "objet", voie: -1, y: 0 },
      { x: 1020, type: "objet", voie: -1, y: 0 },
      { x: 1150, type: "obstacle", voie: -1 },
      { x: 1150, type: "obstacle", voie: 0 },
      { x: 1300, type: "objet", voie: 1, y: 0 },
      { x: 1360, type: "objet", voie: 1, y: 0 },
      { x: 1550, type: "obstacle", voie: 1 },
      { x: 1550, type: "objet", voie: 1, y: 1 },
      { x: 1750, type: "objet", voie: 0, y: 0 },
      { x: 1810, type: "objet", voie: 0, y: 0 },
      { x: 2000, type: "obstacle", voie: 0 },
      { x: 2000, type: "obstacle", voie: 1 },
      { x: 2150, type: "objet", voie: -1, y: 0 },
      { x: 2210, type: "objet", voie: -1, y: 0 },
      { x: 2270, type: "objet", voie: -1, y: 0 },
      { x: 2450, type: "obstacle", voie: -1 },
      { x: 2450, type: "objet", voie: -1, y: 1 },
      { x: 2650, type: "obstacle", voie: 0 },
      { x: 2800, type: "objet", voie: 1, y: 0 },
      { x: 2860, type: "objet", voie: 1, y: 0 },
      { x: 3050, type: "obstacle", voie: 0 },
      { x: 3050, type: "obstacle", voie: 1 },
      { x: 3200, type: "obstacle", voie: -1 },
      { x: 3200, type: "objet", voie: -1, y: 1 },
      { x: 3400, type: "objet", voie: 0, y: 0 },
      { x: 3460, type: "objet", voie: 0, y: 0 },
    ],
    bonus: null,
    carteSouvenir: "Niveau 1 terminé : doudou récupéré, bonbons engloutis. Les dents s'en souviennent encore.",
    questions: [
      { q: "Comment s'écrit le nom de la ville où il a grandi ?", reponses: ["MONTSOULT", "MONTSOU", "MONSOULT"], bonne: 0 },
      { q: "Quel était son doudou ?", reponses: ["Un morceau de pyjama bleu", "Un torchon", "Une écharpe"], bonne: 0 },
      { q: "Qu'est-ce qu'il mangeait en quantité industrielle ?", reponses: ["Des bonbons", "Des brocolis", "Des endives"], bonne: 0 },
    ],
  },
];
