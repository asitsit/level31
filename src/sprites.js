// Sprites en pixels dessinés en code (aucune image, aucun logo).
// Chaque sprite est une grille de caractères ; chaque caractère renvoie à une couleur.
// "." = transparent. Le personnage est vu de dos : il court vers le fond de l'écran.

const COULEURS = {
  k: "#1A1A1A", // noir (casquette)
  s: "#F2C29B", // peau
  h: "#5A3A22", // cheveux bruns
  g: "#7CFF3A", // vert fluo (t-shirt)
  G: "#4FC21E", // vert fluo ombré
  b: "#2C4BD6", // bleu (short, pyjama)
  B: "#8FB2FF", // bleu clair (rayures du pyjama)
  w: "#F4F4FF", // blanc
  r: "#E53935", // rouge
  R: "#FF6F61", // rouge clair
  d: "#9C1F1F", // rouge foncé
  v: "#2E7D32", // feuillage foncé
  V: "#4CAF50", // feuillage clair
  t: "#6D4C41", // tronc
};

export const SPRITES = {
  // Niveau 1 : petit garçon de dos, casquette noire, t-shirt vert fluo. 12 x 13.
  enfant_course1: [
    "....kkkk....",
    "...kkkkkk...",
    "...kkkkkk...",
    "...hhhhhh...",
    "....ssss....",
    "..gggggggg..",
    ".sggggggggs.",
    ".sgGggggGgs.",
    "..gggggggg..",
    "...bbbbbb...",
    "...bb..bb...",
    "...ss..ww...",
    "...ww.......",
  ],
  enfant_course2: [
    "....kkkk....",
    "...kkkkkk...",
    "...kkkkkk...",
    "...hhhhhh...",
    "....ssss....",
    "..gggggggg..",
    ".sggggggggs.",
    ".sgGggggGgs.",
    "..gggggggg..",
    "...bbbbbb...",
    "...bb..bb...",
    "...ww..ss...",
    ".......ww...",
  ],
  // Saut : pose biceps.
  enfant_saut: [
    "....kkkk....",
    "...kkkkkk...",
    "s..kkkkkk..s",
    "s..hhhhhh..s",
    "ss..ssss..ss",
    ".sgggggggggs",
    "..gggggggg..",
    "..gGggggGg..",
    "..gggggggg..",
    "...bbbbbb...",
    "...bb..bb...",
    "...ss..ss...",
    "...ww..ww...",
  ],
  // Doudou : morceau de pyjama bleu rayé. 8 x 8.
  doudou: [
    ".bbbbbb.",
    "bBbbBbbB",
    "bbbbbbbb",
    "bBbbBbbB",
    "bbbbbbbb",
    "bBbbBbbB",
    ".bbbbbb.",
    "..b..b..",
  ],
  // Brique de construction générique. 12 x 7.
  lego: [
    "..rr....rr..",
    "..RR....RR..",
    "RRRRRRRRRRRR",
    "rrrrrrrrrrrr",
    "rrrrrrrrrrrr",
    "rrrrrrrrrrrr",
    "dddddddddddd",
  ],
  arbre: [
    "...vvvv...",
    "..vVvvvv..",
    ".vvvVvvvv.",
    "vvvvvvvVvv",
    "vVvvvvvvvv",
    "vvvvVvvvvv",
    ".vvvvvvvv.",
    "..vvvvvv..",
    "....tt....",
    "....tt....",
    "....tt....",
    "...tttt...",
  ],
  coeur: [
    ".rr.rr.",
    "rRrrrrr",
    "rrrrrrr",
    ".rrrrr.",
    "..rrr..",
    "...r...",
  ],
  coeurVide: [
    ".kk.kk.",
    "k..k..k",
    "k.....k",
    ".k...k.",
    "..k.k..",
    "...k...",
  ],
};

export function tailleSprite(nom) {
  const grille = SPRITES[nom];
  return { l: grille[0].length, h: grille.length };
}

// Chaque sprite est rendu une fois dans un petit canvas, puis agrandi avec drawImage.
const cache = new Map();
function image(nom) {
  if (cache.has(nom)) return cache.get(nom);
  const grille = SPRITES[nom];
  const c = document.createElement("canvas");
  c.width = grille[0].length;
  c.height = grille.length;
  const cx = c.getContext("2d");
  grille.forEach((rangee, y) => {
    [...rangee].forEach((car, x) => {
      if (car === ".") return;
      cx.fillStyle = COULEURS[car];
      cx.fillRect(x, y, 1, 1);
    });
  });
  cache.set(nom, c);
  return c;
}

/** Dessine un sprite, coin haut gauche en (x, y), chaque pixel faisant `taille` pixels écran. */
export function dessinerSprite(ctx, nom, x, y, taille = 2) {
  const t = tailleSprite(nom);
  ctx.drawImage(image(nom), Math.round(x), Math.round(y), Math.round(t.l * taille), Math.round(t.h * taille));
}

// ---------- Ciel et horizon, par niveau ----------

function soleil(ctx, cx, cy, rayon, couleur, horizon) {
  // Soleil rétro à bandes, coupé par l'horizon.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 360, horizon);
  ctx.clip();
  ctx.fillStyle = couleur;
  for (let y = -rayon; y < rayon; y += 4) {
    const bande = y > 0 && Math.floor(y / 6) % 2 === 1;
    if (bande) continue;
    const demi = Math.sqrt(rayon * rayon - y * y);
    ctx.fillRect(Math.round(cx - demi), cy + y, Math.round(demi * 2), 4);
  }
  ctx.restore();
}

const CIELS = {
  enfant(ctx, horizon, decalage, p) {
    const ciel = ctx.createLinearGradient(0, 0, 0, horizon);
    ciel.addColorStop(0, p.cielHaut);
    ciel.addColorStop(1, p.ciel);
    ctx.fillStyle = ciel;
    ctx.fillRect(0, 0, 360, horizon);
    soleil(ctx, 180 - decalage * 0.05, horizon - 10, 58, p.accent, horizon);

    // Nuages
    ctx.fillStyle = "rgba(255, 240, 225, .85)";
    ctx.fillRect(40 - decalage * 0.1, 110, 72, 10);
    ctx.fillRect(56 - decalage * 0.1, 100, 40, 10);
    ctx.fillRect(250 - decalage * 0.1, 150, 60, 8);

    // Pavillons à l'horizon
    for (let i = -1; i < 6; i++) {
      const x = Math.round(i * 78 - decalage * 0.2);
      ctx.fillStyle = "#B4593E";
      ctx.fillRect(x + 8, horizon - 26, 44, 26);
      ctx.fillStyle = "#7A3B2E";
      for (let j = 0; j < 5; j++) ctx.fillRect(x + 4 + j * 4, horizon - 30 - j * 3, 52 - j * 8, 4);
      ctx.fillStyle = "#FFE9A8";
      ctx.fillRect(x + 16, horizon - 20, 6, 6);
      ctx.fillRect(x + 38, horizon - 20, 6, 6);
    }
  },
};

export function dessinerCiel(ctx, niveau, horizon, decalage) {
  (CIELS[niveau.personnage] || CIELS.enfant)(ctx, horizon, decalage, niveau.palette);
}
