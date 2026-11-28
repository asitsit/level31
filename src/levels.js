// Données des niveaux. Pour changer le contenu du jeu, on ne touche que ce fichier.
//
// Repères pour placer les motifs (moteur actuel) :
// - un objet à y: 0 se ramasse en courant, y: 50 avec un saut simple,
//   y: 100 en maintenant le saut ;
// - un saut simple couvre environ 85 px au sol à 150 px/s :
//   garder au moins 250 px entre deux obstacles au niveau 1.
//
// Étape 2 : seul le niveau 1 est rempli. Les niveaux 2 à 6 et le bonus
// mariage arrivent à l'étape 3.

export const LEVELS = [
  {
    id: 1,
    nom: "0 à 5 ans",
    sousTitre: "Val d'Oise",
    personnage: "enfant",
    palette: { ciel: "#FFB46B", cielHaut: "#FF7A59", sol: "#4CAF50", terre: "#8D5524", accent: "#FFE600" },
    vitesse: 150,
    longueur: 3750,
    tempsCible: 25,
    objet: { nom: "doudou", sprite: "doudou" },
    obstacle: { nom: "lego", sprite: "lego" },
    motifs: [
      { x: 450, type: "objet", y: 0 },
      { x: 520, type: "objet", y: 0 },
      { x: 590, type: "objet", y: 0 },
      { x: 800, type: "obstacle" },
      { x: 1100, type: "obstacle" },
      { x: 1100, type: "objet", y: 50 },
      { x: 1350, type: "objet", y: 0 },
      { x: 1420, type: "objet", y: 0 },
      { x: 1600, type: "obstacle" },
      { x: 1850, type: "obstacle" },
      { x: 2050, type: "objet", y: 0 },
      { x: 2120, type: "objet", y: 0 },
      { x: 2190, type: "objet", y: 0 },
      { x: 2400, type: "obstacle" },
      { x: 2400, type: "objet", y: 50 },
      { x: 2650, type: "objet", y: 100 },
      { x: 2900, type: "obstacle" },
      { x: 3150, type: "objet", y: 0 },
      { x: 3220, type: "objet", y: 0 },
      { x: 3400, type: "obstacle" },
      { x: 3400, type: "objet", y: 50 },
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
