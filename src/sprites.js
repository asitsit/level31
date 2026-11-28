// Sprites en pixels dessinés en code (aucune image, aucun logo).
// Chaque sprite est une grille de caractères ; chaque caractère renvoie à une couleur.
// "." = transparent.

const COULEURS = {
  k: "#1A1A1A", // noir (casquette)
  s: "#F2C29B", // peau
  e: "#2B1B10", // yeux
  h: "#5A3A22", // cheveux bruns
  g: "#7CFF3A", // vert fluo (t-shirt)
  b: "#2C4BD6", // bleu (short, pyjama)
  B: "#8FB2FF", // bleu clair (rayures du pyjama)
  w: "#F4F4FF", // blanc
  r: "#E53935", // rouge
  R: "#FF6F61", // rouge clair
  d: "#9C1F1F", // rouge foncé
  y: "#FFE600", // jaune
};

export const SPRITES = {
  // Niveau 1 : petit garçon, casquette noire, t-shirt vert fluo. 12 x 13.
  enfant_course1: [
    "....kkkk....",
    "...kkkkkkk..",
    "...hssssss..",
    "...hsssess..",
    "....sssss...",
    "...gggggg...",
    "..sggggggs..",
    "..sggggggs..",
    "...gggggg...",
    "...bbbbbb...",
    "..bb....bb..",
    "..ss....ss..",
    ".ww......ww.",
  ],
  enfant_course2: [
    "....kkkk....",
    "...kkkkkkk..",
    "...hssssss..",
    "...hsssess..",
    "....sssss...",
    "...gggggg...",
    "...sggggs...",
    "...sggggs...",
    "...gggggg...",
    "...bbbbbb...",
    "....bbbb....",
    "....s.ss....",
    "....wwww....",
  ],
  // Saut : pose biceps.
  enfant_saut: [
    "....kkkk....",
    "...kkkkkkk..",
    "ss.hssssss.s",
    "ss.hsssess.s",
    ".s..sssss.s.",
    ".sggggggggs.",
    "...gggggg...",
    "...gggggg...",
    "...gggggg...",
    "...bbbbbb...",
    "...bb..bb...",
    "...ss..ss...",
    "..ww....ww..",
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
    "..rr....rr..",
    "RRRRRRRRRRRR",
    "rrrrrrrrrrrr",
    "rrrrrrrrrrrr",
    "rrrrrrrrrrrr",
    "dddddddddddd",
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

/** Dessine un sprite. (x, y) = coin haut gauche, en pixels logiques. */
export function dessinerSprite(ctx, nom, x, y, echelle = 2) {
  const grille = SPRITES[nom];
  if (!grille) return;
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  for (let ligne = 0; ligne < grille.length; ligne++) {
    const rangee = grille[ligne];
    for (let col = 0; col < rangee.length; col++) {
      const c = rangee[col];
      if (c === ".") continue;
      ctx.fillStyle = COULEURS[c];
      ctx.fillRect(x0 + col * echelle, y0 + ligne * echelle, echelle, echelle);
    }
  }
}

export function tailleSprite(nom, echelle = 2) {
  const grille = SPRITES[nom];
  return { l: grille[0].length * echelle, h: grille.length * echelle };
}

// ---------- Décors ----------

/** Répète un motif horizontal avec un effet de parallaxe. */
function repeter(largeurEcran, distance, facteur, periode, dessiner) {
  const decalage = (distance * facteur) % periode;
  for (let x = -decalage - periode; x < largeurEcran + periode; x += periode) {
    dessiner(Math.round(x));
  }
}

function toit(ctx, x, y, largeur, couleur) {
  ctx.fillStyle = couleur;
  for (let i = 0; i * 8 < largeur; i++) {
    ctx.fillRect(x + i * 4, y - i * 4, largeur - i * 8, 4);
  }
}

const DECORS = {
  // Niveau 1 : jardin de pavillon, tons chauds.
  enfant(ctx, l, sol, distance, palette) {
    const ciel = ctx.createLinearGradient(0, 0, 0, sol);
    ciel.addColorStop(0, palette.cielHaut);
    ciel.addColorStop(1, palette.ciel);
    ctx.fillStyle = ciel;
    ctx.fillRect(0, 0, l, sol);

    // Soleil
    ctx.fillStyle = palette.accent;
    ctx.fillRect(268, 92, 40, 56);
    ctx.fillRect(260, 100, 56, 40);

    // Nuages
    ctx.fillStyle = "#FFE9D6";
    repeter(l, distance, 0.1, 420, (x) => {
      ctx.fillRect(x + 40, 190, 72, 12);
      ctx.fillRect(x + 56, 178, 40, 12);
      ctx.fillRect(x + 260, 240, 56, 10);
    });

    // Pavillons au loin
    repeter(l, distance, 0.35, 260, (x) => {
      ctx.fillStyle = "#C86B4A";
      ctx.fillRect(x + 20, sol - 96, 96, 70);
      toit(ctx, x + 12, sol - 100, 112, "#7A3B2E");
      ctx.fillStyle = "#FFE9A8";
      ctx.fillRect(x + 36, sol - 80, 16, 16);
      ctx.fillRect(x + 84, sol - 80, 16, 16);
      ctx.fillStyle = "#5B2C20";
      ctx.fillRect(x + 60, sol - 56, 16, 30);
    });

    // Haie et barrière
    ctx.fillStyle = "#2E7D32";
    ctx.fillRect(0, sol - 26, l, 26);
    ctx.fillStyle = "#F4F4FF";
    repeter(l, distance, 0.8, 24, (x) => {
      ctx.fillRect(x, sol - 34, 8, 34);
      ctx.fillRect(x + 2, sol - 38, 4, 4);
    });
    ctx.fillRect(0, sol - 24, l, 4);

    // Sol : herbe puis terre
    ctx.fillStyle = palette.sol;
    ctx.fillRect(0, sol, l, 10);
    ctx.fillStyle = palette.terre;
    ctx.fillRect(0, sol + 10, l, 640 - sol - 10);
    ctx.fillStyle = "rgba(0,0,0,.18)";
    repeter(l, distance, 1, 48, (x) => {
      ctx.fillRect(x + 6, sol + 22, 6, 4);
      ctx.fillRect(x + 30, sol + 40, 4, 4);
      ctx.fillRect(x + 18, sol + 64, 6, 4);
    });
  },
};

export function dessinerDecor(ctx, niveau, l, sol, distance) {
  const decor = DECORS[niveau.personnage] || DECORS.enfant;
  decor(ctx, l, sol, distance, niveau.palette);
}
