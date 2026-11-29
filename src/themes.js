// L'habillage de chaque niveau : personnage, couleurs du sol, décor, objets et obstacles.
// Le gameplay (motifs, vitesse, questions) est dans levels.js.
// objets / obstacles : liste de sprites, utilisés à tour de rôle dans les motifs.
// Tous les obstacles se sautent ; les "grands" (personnes, parasol) servent aux figures B et P de levels.js.
// decorLateral.sprites : éléments des bas-côtés, en alternance.

export const THEMES = {
  enfant: {
    titre: "0 À 5 ANS", lieu: "Val d'Oise",
    personnage: "enfant", decor: "enfant",
    palette: { ciel: "#FFC77A", accent: "#FFE600", sol: "#5DBB4C", solFonce: "#4FA941", route: "#D8B48A", routeFonce: "#CBA77E" },
    decorLateral: { sprites: ["arbre", "arbre", "tricycle"], periode: 80, echelle: 2.6 },
    objets: ["bonbon_jaune", "sucette", "bonbon_vert", "bonbon_rouge"],
    obstacles: ["lego", "ballon"],
  },
  college: {
    titre: "COLLÈGE", lieu: "Le gamer",
    personnage: "college", decor: "college",
    palette: { ciel: "#2A1F5C", accent: "#2EF2FF", sol: "#4A2F21", solFonce: "#3F281C", route: "#2B3A67", routeFonce: "#27355E" },
    decorLateral: { sprite: "etagere", periode: 110, echelle: 2.4 },
    objets: ["piece", "manette"],
    obstacles: ["parent", "coupure", "sac"],
  },
  prepa: {
    titre: "CLASSE PRÉPA", lieu: "MPSI puis PSI",
    personnage: "prepa", decor: "prepa",
    palette: { ciel: "#E2D5B8", accent: "#F4F4FF", sol: "#8C5A30", solFonce: "#7E5129", route: "#B88250", routeFonce: "#AD7746" },
    decorLateral: { sprite: "bureau", periode: 80, echelle: 2.2 },
    objets: ["note20", "lunettes"],
    obstacles: ["prof", "polycopies", "reveil"],
  },
  teddy: {
    titre: "CENTRALE LYON", lieu: "NAYTO",
    personnage: "teddy", decor: "teddy",
    palette: { ciel: "#3A2370", accent: "#FF2E88", sol: "#1F3A2A", solFonce: "#1A3224", route: "#3A3A4C", routeFonce: "#343445" },
    decorLateral: { sprite: "lampadaire", periode: 120, echelle: 2.4 },
    objets: ["biere", "ecocup"],
    obstacles: ["vomi", "cone", "fetard"],
  },
  facilitateur: {
    titre: "AUJOURD'HUI", lieu: "Facilitateur",
    personnage: "facilitateur", decor: "facilitateur",
    palette: { ciel: "#E3E7EE", accent: "#FFB04D", sol: "#B8BECC", solFonce: "#AEB4C3", route: "#8E97AA", routeFonce: "#868FA2" },
    decorLateral: { sprite: "paperboard", periode: 100, echelle: 2.2 },
    objets: ["postit_jaune", "feutre_rouge", "postit_rose", "feutre_bleu", "postit_bleu", "feutre_vert"],
    obstacles: ["participant", "micro"],
    bonus: { sprite: "bague", texte: "BONUS : BAGUE" },
  },
  mariage: {
    titre: "BONUS MARIAGE", lieu: "Provence",
    personnage: "mariee", decor: "mariage",
    // Champs de lavande en rangs sur les bas-côtés, chemin de terre ocre
    palette: { ciel: "#FFC46B", accent: "#FF8A1E", sol: "#9B7BD4", solFonce: "#6F9A4A", route: "#E2A45E", routeFonce: "#D89A54" },
    decorLateral: { sprites: ["cypres", "olivier"], periode: 70, echelle: 2.6 },
    objets: ["confetti", "champagne"],
    obstacles: [], // bonus festif : aucun obstacle, aucune vie perdue
  },
  plage: {
    titre: "LEVEL 31", lieu: "Philippines",
    personnage: "plage", decor: "plage",
    palette: { ciel: "#FFB65C", cielHaut: "#6A2C8C", mer: "#1E7FC2", iles: "#3B2A5A", accent: "#FF2E88",
      sol: "#E9C47F", solFonce: "#E0BA74", route: "#F4DCA6", routeFonce: "#EED39A" },
    decorLateral: { sprite: "cocotier", periode: 95, echelle: 2.6 },
    objets: ["coco", "cocktail", "tipunch"],
    obstacles: ["crabe", "vague", "parasol"],
  },
};

// Variantes de palette pour les 3 destinations du niveau 6.
export const PALETTES_PLAGE = {
  Philippines: { ...THEMES.plage.palette, variante: "philippines" },
  Guadeloupe: { ...THEMES.plage.palette, variante: "guadeloupe", ciel: "#FF8F6B", cielHaut: "#2B3C8C", mer: "#13A3B5", iles: "#2B4A3A" },
  "La Réunion": { ...THEMES.plage.palette, variante: "reunion", ciel: "#FFD27A", cielHaut: "#C2456B", mer: "#2266B0", iles: "#4A3A3A", route: "#D9C7A8", routeFonce: "#CFBC9C" },
};

// Le niveau 6 traverse les 3 destinations : à partir de quelle fraction du niveau, et quels objets.
THEMES.plage.palette = PALETTES_PLAGE.Philippines;
THEMES.plage.sections = [
  { depuis: 0, lieu: "Philippines", palette: PALETTES_PLAGE.Philippines, objets: ["coco", "cocktail"] },
  { depuis: 1 / 3, lieu: "Guadeloupe", palette: PALETTES_PLAGE.Guadeloupe, objets: ["tipunch", "coco"] },
  { depuis: 2 / 3, lieu: "La Réunion", palette: PALETTES_PLAGE["La Réunion"], objets: ["cocktail", "coco"] },
];
