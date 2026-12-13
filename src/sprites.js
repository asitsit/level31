// Sprites en pixel art, dessinés en code avec src/pixel.js (aucune image, aucun logo).
// Chaque sprite : taille en pixels, échelle dans le monde du jeu (unités par pixel),
// nom affiché sur les cartes de niveau, et "grand" pour les grands obstacles
// (personnes, parasol). Tous les obstacles se sautent.

import { Pixels, rampe } from "./pixel.js";

const DEF = {};

function def(id, l, h, opts, dessin) {
  DEF[id] = { l, h, echelle: opts.echelle ?? 1, nom: opts.nom ?? id, grand: !!opts.grand, sol: !!opts.sol, dessin };
}

export function infoSprite(id) {
  return DEF[id];
}

export function tailleSprite(id) {
  const d = DEF[id];
  return { l: d.l, h: d.h };
}

/** Taille dans le monde du jeu (pour les collisions). */
export function tailleMonde(id) {
  const d = DEF[id];
  return { l: d.l * d.echelle, h: d.h * d.echelle };
}

const cache = new Map();
function image(id) {
  if (!cache.has(id)) {
    const d = DEF[id];
    const p = new Pixels(d.l, d.h);
    d.dessin(p);
    cache.set(id, p.enCanvas());
  }
  return cache.get(id);
}

/** Dessine un sprite, coin haut gauche en (x, y), chaque pixel faisant `taille` pixels écran. */
export function dessinerSprite(ctx, id, x, y, taille = 2) {
  const d = DEF[id];
  ctx.drawImage(image(id), Math.round(x), Math.round(y), Math.round(d.l * taille), Math.round(d.h * taille));
}

// ---------- Petite police de chiffres (3 x 5) ----------

const CHIFFRES = {
  0: ["111", "101", "101", "101", "111"], 1: ["010", "110", "010", "010", "111"],
  2: ["111", "001", "111", "100", "111"], 3: ["111", "001", "011", "001", "111"],
  "/": ["001", "001", "010", "100", "100"],
};
function ecrire(p, texte, x, y, c) {
  [...texte].forEach((car, i) => {
    CHIFFRES[car]?.forEach((ligne, j) => [...ligne].forEach((b, k) => b === "1" && p.set(x + i * 4 + k, y + j, c)));
  });
}

// ---------- Personnages ----------
// Grille de 18 x 28. Vue de dos en jeu (course1, course2, saut), vue de face pour les cartes.

const PERSOS = {
  enfant: { nom: "Petit garçon", peau: "#F2C29B", cheveux: "#5A3A22", coiffure: "casquette", casquette: "#23232B",
    haut: "#7CFF3A", bas: "#2C4BD6", short: true, chaussures: "#F4F4FF", taille: "petit" },
  college: { nom: "Le collégien", peau: "#F2C29B", cheveux: "#5A3A22", coiffure: "court", lunettes: "#C9CED6",
    haut: "#FFD400", manches: "#1F2A5A", bande: "#1F2A5A", bas: "#3B5BA5", chaussures: "#E8E8E8" },
  prepa: { nom: "Le préparationnaire", peau: "#F2C29B", cheveux: "#4A2F1C", coiffure: "bataille", lunettes: "#A8AEB8",
    haut: "#2E3340", col: "#C9CED6", ouvert: true, bas: "#3A4A6B", chaussures: "#4A3426" },
  teddy: { nom: "NAYTO", peau: "#F2C29B", cheveux: "#4A2F1C", coiffure: "pointes", lunettes: "#3A3A44",
    haut: "#1C2A5C", manches: "#A7ADB8", col: "#FF8A1E", ouvert: true, bas: "#22252B", chaussures: "#F4F4FF" },
  facilitateur: { nom: "Le facilitateur", peau: "#EDBB93", cheveux: "#3B2618", coiffure: "court", lunettes: "#8B5A2B",
    epaisses: true, barbe: "#3B2618", casque: true, haut: "#7A7F88", col: "#F4F4FF", ouvert: true, bas: "#2D3442", chaussures: "#3B2A20" },
  plage: { nom: "Level 31", peau: "#E9AE80", cheveux: "#3B2618", coiffure: "court", solaires: true, bouc: "#3B2618",
    haut: "#17B3A6", fleurs: ["#FF2E88", "#FFE600", "#F4F4FF"], manchesCourtes: true, bas: "#F2E3C6", short: true, chaussures: "#FF8A1E" },
  mariee: { nom: "La mariée", peau: "#F6CDAA", cheveux: "#E2A92E", coiffure: "long", haut: "#FBFBFF", robe: "#FBFBFF",
    sansManches: true, chaussures: "#FBFBFF" },
  marie: { nom: "Le marié", peau: "#F2C29B", cheveux: "#4A2F1C", coiffure: "court", haut: "#2E7D4F", col: "#F4F4FF",
    ouvert: true, noeud: "#1B1B22", bas: "#2E7D4F", chaussures: "#2B1D14" },
  // Niveau Godzilla : tenue d'aventurier (chemise kaki retroussée, bandoulière, cargo, chaussures de marche)
  aventurier: { nom: "L'aventurier", peau: "#EDBB93", cheveux: "#3B2618", coiffure: "court", lunettes: "#3A3A44",
    barbe: "#3B2618", haut: "#C9A56B", manchesCourtes: true, bandouliere: "#6B3E22", ceinture: "#3A2414",
    bas: "#5B5A3A", chaussures: "#5A3A22" },
  // Figurants (obstacles)
  parent: { peau: "#EDBB93", cheveux: "#6B4A2E", coiffure: "chignon", haut: "#8E5BA8", bas: "#3B3F4A", chaussures: "#2B2B33", colere: true },
  prof: { peau: "#EDBB93", cheveux: "#B8B8B8", coiffure: "degarni", lunettes: "#5A5A66", haut: "#8D6E63", col: "#E8E2D0",
    ouvert: true, bas: "#4E4A44", chaussures: "#2B1D14", moustache: "#B8B8B8" },
  participant: { peau: "#D9A27A", cheveux: "#2B1D14", coiffure: "court", haut: "#5C6BC0", bas: "#2D3442", chaussures: "#2B1D14", colere: true },
  fetard: { peau: "#F2C29B", cheveux: "#C97B3A", coiffure: "pointes", haut: "#FF2E88", bas: "#22252B", chaussures: "#F4F4FF" },
};

/**
 * Dessine un personnage. vue : "dos" | "face". pose : "course1" | "course2" | "saut" | "debout"
 * | "brasLeves" | "brasCroises" | "doigt". dy : décalage vertical (pour ajouter une bulle au-dessus).
 */
function personnage(p, o, vue, pose, dy = 0) {
  const face = vue === "face";
  const Y = (y) => y + dy;
  const peau = rampe(o.peau);
  const manches = o.sansManches ? null : o.manches || o.haut;

  // Jambes
  if (!o.robe) {
    const jambes = pose === "course1" ? [[5, 19, 6], [10, 19, 4]] : pose === "course2" ? [[5, 19, 4], [10, 19, 6]]
      : pose === "saut" ? [[5, 18, 4], [10, 18, 4]] : [[5, 19, 6], [10, 19, 6]];
    for (const [x, y, h] of jambes) {
      if (o.short) {
        p.cylindre(x, Y(y), 3, 2, o.bas);
        p.cylindre(x, Y(y + 2), 3, h - 2, o.peau);
      } else {
        p.cylindre(x, Y(y), 3, h, o.bas);
      }
      // Chaussure : vue de dos, la semelle se voit quand la jambe est levée
      p.boite(x - (face ? 0 : 0), Y(y + h), 3, 2, o.chaussures, { reflet: false });
      if (!face && h < 6) p.rect(x, Y(y + h + 1), 3, 1, rampe(o.chaussures).s2);
    }
  } else {
    // Robe longue évasée
    p.poly([[5, Y(11)], [13, Y(11)], [16, Y(26)], [2, Y(26)]], o.robe);
    const r = rampe(o.robe);
    for (let y = 11; y < 26; y++) {
      for (let x = 2; x < 16; x++) {
        if (!p.get(x, Y(y))) continue;
        const t = (x - 2) / 14;
        p.set(x, Y(y), t < 0.25 ? r.l : t < 0.7 ? r.b : t < 0.88 ? r.s1 : r.s2);
      }
    }
    for (let y = 16; y < 26; y += 3) p.set(6 + (y % 2), Y(y), r.s1); // plis
    for (let y = 16; y < 26; y += 4) p.set(11, Y(y), r.s1);
  }

  // Buste
  p.boite(5, Y(11), 8, 8, o.haut);
  if (o.bande) p.rect(5, Y(14), 8, 2, rampe(o.bande).b);
  if (o.ceinture) {
    p.rect(5, Y(18), 8, 1, o.ceinture);
    if (face) p.set(9, Y(18), "#D4A017"); // boucle
  }
  if (o.bandouliere) {
    // Bandoulière en cuir en travers du buste, petite sacoche sur la hanche
    const c = rampe(o.bandouliere);
    for (let i = 0; i < 7; i++) {
      const x = face ? 6 + i : 12 - i;
      p.set(x, Y(11 + i), c.b);
      p.set(x + (face ? 1 : -1), Y(11 + i), c.s1);
    }
    p.boite(face ? 11 : 4, Y(16), 3, 3, o.bandouliere, { reflet: false });
  }
  if (o.manchesCourtes && o.haut === "#C9A56B") {
    // Poches de poitrine de la chemise d'aventurier
    if (face) { p.rect(6, Y(13), 2, 2, rampe(o.haut).s1); p.rect(10, Y(13), 2, 2, rampe(o.haut).s1); }
  }
  if (o.fleurs) {
    [[6, 12], [10, 13], [7, 16], [11, 17], [9, 15]].forEach(([x, y], i) => p.set(x, Y(y), o.fleurs[i % o.fleurs.length]));
    [[6, 13], [10, 12], [8, 16]].forEach(([x, y], i) => p.set(x, Y(y), o.fleurs[(i + 1) % o.fleurs.length]));
  }
  if (face && o.ouvert && o.col) {
    p.cylindre(8, Y(11), 2, 8, o.col);
    p.set(7, Y(11), rampe(o.col).l);
    p.set(10, Y(11), rampe(o.col).s1);
    if (o.noeud) {
      p.set(8, Y(11), o.noeud);
      p.set(9, Y(11), o.noeud);
    }
  }
  if (face && !o.ouvert && !o.robe) p.rect(7, Y(11), 4, 1, peau.s1); // encolure
  if (o.robe) p.rect(6, Y(11), 6, 1, peau.b); // décolleté

  // Bras
  const bras = (x, y, h) => {
    if (o.sansManches) return p.cylindre(x, Y(y), 2, h, o.peau);
    if (o.manchesCourtes) {
      p.cylindre(x, Y(y), 2, 3, manches);
      p.cylindre(x, Y(y + 3), 2, h - 3, o.peau);
    } else {
      p.cylindre(x, Y(y), 2, h, manches);
    }
  };
  const main = (x, y) => {
    p.set(x, Y(y), peau.b);
    p.set(x + 1, Y(y), peau.s1);
  };
  if (pose === "saut" || pose === "brasLeves") {
    // Pose biceps : bras à l'horizontale puis avant-bras vers le haut
    p.rect(2, Y(11), 3, 2, rampe(manches || o.peau).b);
    p.rect(13, Y(11), 3, 2, rampe(manches || o.peau).b);
    p.cylindre(1, Y(6), 2, 6, o.sansManches ? o.peau : manches);
    p.cylindre(15, Y(6), 2, 6, o.sansManches ? o.peau : manches);
    main(1, 5);
    main(15, 5);
  } else if (pose === "brasCroises") {
    bras(3, 11, 4);
    bras(13, 11, 4);
    p.boite(4, Y(14), 10, 3, manches || o.haut, { reflet: false });
    main(4, 15);
    main(12, 15);
  } else if (pose === "doigt") {
    bras(3, 11, 7);
    main(3, 18);
    p.cylindre(13, Y(7), 2, 6, manches);
    main(13, 6);
    p.set(14, Y(4), peau.b);
    p.set(14, Y(5), peau.b);
  } else {
    const balance = pose === "course1" ? [0, 1] : pose === "course2" ? [1, 0] : [0, 0];
    bras(3, 11, 7 - balance[0]);
    bras(13, 11, 7 - balance[1]);
    main(3, 18 - balance[0]);
    main(13, 18 - balance[1]);
  }

  // Cou et tête
  p.rect(8, Y(10), 2, 1, peau.s1);
  if (o.coiffure === "long") {
    // Cheveux longs derrière les épaules
    p.cylindre(5, Y(6), 8, face ? 9 : 11, o.cheveux);
  }
  if (face) teteFace(p, o, Y);
  else teteDos(p, o, Y);
}

function oreilles(p, o, Y, y = 6) {
  p.set(4, Y(y), rampe(o.peau).s1);
  p.set(13, Y(y), rampe(o.peau).s1);
}

function teteDos(p, o, Y) {
  oreilles(p, o, Y);
  p.boule(9, Y(5.5), 4.6, 4.6, o.coiffure === "degarni" ? o.peau : o.cheveux);
  coiffure(p, o, Y, false);
  // Branches de lunettes visibles au-dessus des oreilles
  if (o.lunettes || o.solaires) {
    const c = o.solaires ? "#15151C" : rampe(o.lunettes).s2;
    p.set(4, Y(5), c); p.set(5, Y(5), c);
    p.set(13, Y(5), c); p.set(12, Y(5), c);
  }
  if (o.casque) casque(p, Y);
}

function teteFace(p, o, Y) {
  const peau = rampe(o.peau);
  p.boule(9, Y(5.5), 4.6, 4.6, o.coiffure === "degarni" ? o.peau : o.cheveux);
  p.boule(9, Y(6.6), 3.7, 3.5, o.peau, { plat: 0.3, reflet: false });
  oreilles(p, o, Y, 7);
  coiffure(p, o, Y, true);
  // Yeux et sourcils
  const yeux = "#2B1B10";
  if (o.colere) {
    p.set(6, Y(5), rampe(o.cheveux).s2); p.set(7, Y(6), rampe(o.cheveux).s2);
    p.set(12, Y(5), rampe(o.cheveux).s2); p.set(11, Y(6), rampe(o.cheveux).s2);
  }
  p.set(7, Y(7), yeux);
  p.set(11, Y(7), yeux);
  p.set(7, Y(6), "#FFFFFF");
  // Lunettes
  if (o.solaires) {
    p.rect(6, Y(6), 3, 2, "#15151C");
    p.rect(10, Y(6), 3, 2, "#15151C");
    p.set(9, Y(6), "#15151C");
    p.set(6, Y(6), "#5A6A8A");
    p.set(10, Y(6), "#5A6A8A");
  } else if (o.lunettes) {
    const c = rampe(o.lunettes);
    const cadre = o.epaisses ? c.b : c.l;
    for (const x0 of [6, 10]) {
      p.rect(x0, Y(6), 3, 1, cadre);
      p.rect(x0, Y(8), 3, 1, o.epaisses ? c.s1 : cadre);
      p.set(x0, Y(7), cadre);
      p.set(x0 + 2, Y(7), cadre);
    }
    p.set(9, Y(7), cadre);
    p.set(8, Y(7), "#DDEEFF");
    p.set(12, Y(7), "#DDEEFF");
  }
  // Bouche, barbe
  if (o.barbe) {
    const b = rampe(o.barbe);
    p.rect(6, Y(9), 7, 1, b.b);
    p.rect(7, Y(10), 5, 1, b.s1);
    p.set(5, Y(8), b.b); p.set(13, Y(8), b.b);
    p.set(9, Y(9), "#7A3328");
  } else if (o.bouc) {
    p.rect(8, Y(10), 3, 1, rampe(o.bouc).b);
    p.set(9, Y(9), "#7A3328");
  } else if (o.colere) {
    p.rect(8, Y(9), 3, 1, peau.s2);
  } else {
    p.set(8, Y(9), peau.s1); p.set(9, Y(9), "#9A4A3A"); p.set(10, Y(9), peau.s1);
  }
  if (o.moustache) p.rect(7, Y(9), 5, 1, rampe(o.moustache).b);
  if (o.casque) {
    casque(p, Y);
    p.ligne(4, Y(8), 7, Y(10), "#2B2B33");
    p.set(7, Y(10), "#E53935");
  }
}

function coiffure(p, o, Y, face) {
  const c = rampe(o.cheveux);
  switch (o.coiffure) {
    case "casquette": {
      p.boule(9, Y(4.6), 5, 3.6, o.casquette);
      if (face) {
        p.rect(4, Y(5), 11, 1, rampe(o.casquette).s2); // visière
        p.rect(3, Y(5), 1, 1, rampe(o.casquette).s1);
      } else {
        p.rect(8, Y(6), 3, 1, rampe(o.casquette).s2); // réglage arrière
        p.rect(6, Y(8), 6, 2, c.b); // nuque
      }
      break;
    }
    case "bataille":
      [[5, 1], [7, 0], [10, 0], [12, 1], [14, 3], [4, 3], [9, 1]].forEach(([x, y]) => p.set(x, Y(y), c.b));
      p.set(8, Y(0), c.l); p.set(13, Y(2), c.s1);
      if (face) { p.set(7, Y(3), c.b); p.set(11, Y(3), c.s1); p.set(9, Y(3), c.b); }
      break;
    case "pointes":
      for (const x of [5, 7, 9, 11, 13]) {
        p.set(x, Y(0), c.l);
        p.set(x, Y(1), c.b);
        p.set(x + 1, Y(1), c.b);
      }
      break;
    case "chignon":
      p.boule(9, Y(1.5), 2.5, 2, o.cheveux);
      break;
    case "degarni":
      p.rect(4, Y(5), 2, 3, c.b);
      p.rect(12, Y(5), 2, 3, c.b);
      break;
    case "long":
      if (face) {
        p.cylindre(4, Y(5), 1, 9, o.cheveux);
        p.cylindre(13, Y(5), 1, 9, o.cheveux);
        p.rect(6, Y(2), 6, 1, c.l);
        p.set(6, Y(3), c.b); p.set(12, Y(3), c.b);
      }
      break;
    default:
      if (face) p.rect(6, Y(2), 6, 1, c.s1);
  }
}

function casque(p, Y) {
  p.ligne(4, Y(4), 6, Y(1), "#2B2B33");
  p.ligne(7, Y(1), 11, Y(1), "#2B2B33");
  p.ligne(12, Y(1), 14, Y(4), "#2B2B33");
  p.boite(3, Y(5), 2, 3, "#3A3A44", { reflet: false });
  p.boite(14, Y(5), 2, 3, "#3A3A44", { reflet: false });
}

for (const [id, o] of Object.entries(PERSOS)) {
  for (const pose of ["course1", "course2", "saut"]) {
    def(`${id}_${pose}`, 18, 28, { echelle: 1.05, nom: o.nom }, (p) => {
      personnage(p, o, "dos", pose);
      p.contour();
    });
  }
  def(`${id}_face`, 18, 28, { echelle: 1.05, nom: o.nom }, (p) => {
    personnage(p, o, "face", "debout");
    p.contour();
  });
}

// ---------- Bulles (pour les obstacles humains) ----------

function bulle(p, x, y, l, h, dessinInterieur) {
  p.boite(x, y, l, h, "#F4F4FF", { reflet: false });
  p.poly([[x + 3, y + h], [x + 7, y + h], [x + 4, y + h + 3]], "#F4F4FF");
  dessinInterieur();
}

// ---------- Objets à ramasser ----------

function bonbon(couleur) {
  return (p) => {
    const r = rampe(couleur);
    p.poly([[1, 2], [7, 5], [7, 8], [1, 11]], r.l);
    p.poly([[23, 2], [17, 5], [17, 8], [23, 11]], r.b);
    p.ligne(2, 4, 6, 6, r.s1); p.ligne(2, 9, 6, 7, r.s1);
    p.ligne(22, 4, 18, 6, r.s2); p.ligne(22, 9, 18, 7, r.s2);
    p.boule(12, 6.5, 6, 4.8, couleur);
    p.contour();
  };
}
def("bonbon_jaune", 25, 14, { echelle: 0.75, nom: "Bonbon" }, bonbon("#FFC21A"));
def("bonbon_vert", 25, 14, { echelle: 0.75, nom: "Bonbon" }, bonbon("#3DBE3A"));
def("bonbon_rouge", 25, 14, { echelle: 0.75, nom: "Bonbon" }, bonbon("#E53935"));

def("sucette", 16, 28, { echelle: 0.75, nom: "Sucette" }, (p) => {
  p.cylindre(7, 14, 2, 13, "#E6E6EE");
  p.boule(8, 8, 6.5, 6.5, "#F4F4FF");
  p.recolorer((x, y) => {
    const dx = x + 0.5 - 8, dy = y + 0.5 - 8;
    const a = Math.atan2(dy, dx) + Math.hypot(dx, dy) * 0.55;
    return Math.floor(((a + Math.PI * 4) / (Math.PI / 3))) % 2 === 0 && y < 15;
  }, "#F4F4FF", "#E53935");
  p.contour();
});

def("piece", 18, 18, { echelle: 0.8, nom: "Pièce" }, (p) => {
  p.boule(9, 9, 7.5, 7.5, "#F5C518", { plat: 0.5 });
  const r = rampe("#F5C518");
  for (let a = 0; a < Math.PI * 2; a += 0.12) p.set(9 + Math.cos(a) * 5.6, 9 + Math.sin(a) * 5.6, r.s1);
  // Étoile en relief au centre
  [[9, 5], [8, 7], [9, 7], [10, 7], [6, 8], [7, 8], [8, 8], [9, 8], [10, 8], [11, 8], [12, 8], [7, 9], [8, 9], [9, 9], [10, 9], [11, 9],
    [8, 10], [9, 10], [10, 10], [7, 11], [8, 11], [10, 11], [11, 11], [9, 6]].forEach(([x, y]) => p.set(x, y, r.l));
  p.set(7, 12, r.s1); p.set(11, 12, r.s1);
  p.contour();
});

def("manette", 26, 16, { echelle: 0.75, nom: "Manette" }, (p) => {
  const base = "#4A4E5A";
  p.boule(7, 9, 5.5, 5.5, base, { plat: 0.4 });
  p.boule(19, 9, 5.5, 5.5, base, { plat: 0.4 });
  p.boite(7, 4, 12, 8, base, { reflet: false });
  const r = rampe(base);
  // Croix directionnelle
  p.rect(6, 6, 2, 6, "#1E1F26"); p.rect(4, 8, 6, 2, "#1E1F26"); p.set(6, 6, "#3A3D48");
  // Boutons
  p.set(20, 6, "#2EF2FF"); p.set(22, 8, "#E53935"); p.set(18, 8, "#FFE600"); p.set(20, 10, "#3DBE3A");
  p.set(12, 7, r.s2); p.set(14, 7, r.s2); // select, start
  p.contour();
});

def("note20", 18, 20, { echelle: 0.8, nom: "20/20" }, (p) => {
  p.boite(2, 1, 14, 17, "#F7F3E8", { reflet: false });
  for (let y = 4; y < 17; y += 3) p.rect(3, y, 11, 1, "#C9DDF2");
  p.rect(4, 1, 1, 17, "#F2A7A7");
  ecrire(p, "20", 6, 4, "#D32F2F");
  p.rect(6, 10, 7, 1, "#D32F2F");
  ecrire(p, "20", 6, 12, "#D32F2F");
  p.poly([[12, 18], [16, 14], [16, 18]], "#D9D2C0"); // coin corné
  p.contour();
});

def("lunettes", 24, 11, { echelle: 0.75, nom: "Lunettes" }, (p) => {
  const cadre = "#3A3A44";
  for (const x0 of [2, 13]) {
    p.boite(x0, 3, 9, 6, "#BFE6FF");
    p.set(x0 + 1, 4, "#FFFFFF"); p.set(x0 + 2, 4, "#FFFFFF");
  }
  p.rect(11, 4, 2, 1, cadre);
  p.ligne(1, 3, 1, 1, cadre); p.ligne(22, 3, 22, 1, cadre);
  p.contour();
});

def("biere", 12, 30, { echelle: 0.85, nom: "Kro" }, (p) => {
  const verre = "#3F7F2F";
  p.cylindre(4, 2, 4, 8, verre);
  p.poly([[4, 9], [8, 9], [10, 13], [2, 13]], rampe(verre).b);
  p.cylindre(2, 12, 8, 16, verre);
  p.rect(4, 0, 4, 2, "#E0B020"); p.set(4, 0, "#FFE9A0");
  p.boite(2, 16, 8, 7, "#EEE6D2", { reflet: false });
  p.rect(2, 18, 8, 2, "#C62828");
  p.set(3, 20, "#D4A017"); p.set(4, 21, "#D4A017");
  p.contour();
});

function postit(couleur) {
  return (p) => {
    p.boite(1, 1, 15, 15, couleur);
    const r = rampe(couleur);
    p.rect(1, 1, 15, 3, r.s1); // bande collante
    for (let y = 7; y < 14; y += 2) p.rect(4, y, 8 - (y % 3), 1, r.s2); // écriture
    p.poly([[11, 16], [16, 11], [16, 16]], r.l); // coin qui se décolle
    p.set(15, 15, r.h);
    p.contour();
  };
}
def("postit_jaune", 18, 18, { echelle: 0.8, nom: "Post-it" }, postit("#FFE14D"));
def("postit_rose", 18, 18, { echelle: 0.8, nom: "Post-it" }, postit("#FF7AB6"));
def("postit_bleu", 18, 18, { echelle: 0.8, nom: "Post-it" }, postit("#6FE0FF"));

def("bague", 18, 20, { echelle: 0.8, nom: "Bague" }, (p) => {
  p.boule(9, 13, 7, 5, "#F2C230");
  for (let y = 0; y < 20; y++) for (let x = 0; x < 18; x++) {
    if (((x + 0.5 - 9) / 4.2) ** 2 + ((y + 0.5 - 13.5) / 2.8) ** 2 < 1) p.effacer(x, y);
  }
  // Diamant à facettes
  p.poly([[5, 4], [13, 4], [15, 6], [9, 11], [3, 6]], "#9FE3FF");
  const d = rampe("#9FE3FF");
  p.rect(5, 4, 8, 1, d.h); p.ligne(3, 6, 15, 6, d.l);
  p.ligne(9, 6, 9, 10, d.s1); p.ligne(12, 7, 10, 9, d.s2);
  p.contour();
  // Éclats
  for (const [x, y] of [[1, 1], [16, 2], [2, 9]]) p.set(x, y, "#FFFFFF");
});

def("confetti", 18, 18, { echelle: 0.7, nom: "Confettis" }, (p) => {
  const couleurs = ["#FF2E88", "#FFE600", "#2EF2FF", "#7CFF3A", "#FF8A1E", "#B388FF"];
  [[2, 3, 3, 2], [8, 1, 2, 3], [13, 4, 3, 2], [4, 9, 2, 3], [10, 8, 3, 2], [14, 11, 2, 3], [3, 14, 3, 2], [9, 13, 2, 3]]
    .forEach(([x, y, l, h], i) => p.boite(x, y, l, h, couleurs[i % couleurs.length], { reflet: false }));
  p.contour();
});

def("champagne", 12, 32, { echelle: 0.85, nom: "Champagne" }, (p) => {
  const verre = "#1F4D2B";
  p.cylindre(4, 1, 4, 10, "#E0B54A");
  p.poly([[4, 10], [8, 10], [10, 14], [2, 14]], rampe(verre).b);
  p.cylindre(2, 13, 8, 17, verre);
  p.boite(2, 18, 8, 6, "#F1E6C8", { reflet: false });
  p.rect(2, 18, 8, 1, "#C9A23A"); p.rect(2, 23, 8, 1, "#C9A23A");
  p.rect(4, 0, 4, 1, rampe("#E0B54A").l);
  p.contour();
});

def("coco", 18, 18, { echelle: 0.8, nom: "Noix de coco" }, (p) => {
  p.boule(9, 9, 7.5, 7, "#7A4B2A");
  const r = rampe("#7A4B2A");
  [[5, 6], [7, 12], [12, 5], [13, 11], [9, 14], [4, 10], [11, 8]].forEach(([x, y]) => { p.set(x, y, r.s2); p.set(x + 1, y + 1, r.l); });
  p.set(7, 4, "#2B1B10"); p.set(9, 4, "#2B1B10"); p.set(8, 6, "#2B1B10");
  p.contour();
});

def("cocktail", 18, 28, { echelle: 0.8, nom: "Cocktail" }, (p) => {
  // Paille et ombrelle
  p.ligne(12, 1, 10, 9, "#FF2E88");
  p.poly([[1, 6], [9, 2], [9, 7]], "#FFE600");
  p.ligne(1, 6, 9, 7, rampe("#FFE600").s2);
  // Verre
  p.poly([[2, 9], [16, 9], [9, 17]], "#FF8A1E");
  const r = rampe("#FF8A1E");
  p.rect(3, 9, 13, 2, "#FF4F6D");
  p.rect(3, 9, 13, 1, rampe("#FF4F6D").l);
  for (let y = 11; y < 17; y++) p.set(5 + (y - 11) * 0.6, y, r.l);
  p.boule(14, 8, 2.2, 2.2, "#FFB300"); // tranche d'orange
  p.cylindre(8, 17, 2, 7, "#DDEEFF");
  p.boite(4, 24, 10, 2, "#DDEEFF", { reflet: false });
  p.contour();
});

// ---------- Obstacles ----------

def("lego", 24, 15, { echelle: 0.9, nom: "Brique" }, (p) => {
  const c = "#E53935";
  p.boite(1, 5, 22, 9, c);
  for (const x of [3, 10, 17]) {
    p.cylindre(x, 2, 4, 3, c);
    p.rect(x, 1, 4, 1, rampe(c).l);
  }
  p.rect(2, 12, 20, 1, rampe(c).s1);
  p.contour();
});

def("ballon", 18, 18, { echelle: 0.9, nom: "Ballon" }, (p) => {
  p.boule(9, 9, 7.5, 7.5, "#E53935");
  p.recolorer((x, y) => Math.abs(y + 0.5 - 9 - Math.sin((x - 2) / 3) * 1.6) < 1.6, "#E53935", "#F4F4FF");
  p.recolorer((x, y) => Math.abs(x + 0.5 - 9) < 1.2 && y < 7, "#E53935", "#FFE600");
  p.contour();
});

def("parent", 20, 40, { echelle: 1.05, nom: "Parent fâché", grand: true }, (p) => {
  bulle(p, 3, 1, 14, 8, () => {
    p.rect(9, 3, 2, 3, "#D32F2F"); p.rect(9, 7, 2, 1, "#D32F2F");
    p.rect(5, 3, 2, 3, "#D32F2F"); p.rect(5, 7, 2, 1, "#D32F2F");
    p.rect(13, 3, 2, 3, "#D32F2F"); p.rect(13, 7, 2, 1, "#D32F2F");
  });
  personnage(p, PERSOS.parent, "face", "brasLeves", 12);
  p.contour();
});

def("coupure", 20, 28, { echelle: 1, nom: "Plus de Wi-Fi" }, (p) => {
  p.cylindre(9, 15, 2, 12, "#9AA0A8");
  p.boule(10, 9, 8, 8, "#E53935", { plat: 0.6 });
  p.boule(10, 9, 6, 6, "#F4F4FF", { plat: 0.7 });
  const g = "#3A3D48";
  for (const r of [1.5, 3.2, 4.8]) {
    for (let a = -2.3; a <= -0.84; a += 0.08) p.set(10 + Math.cos(a) * r, 12 + Math.sin(a) * r, g);
  }
  p.set(10, 12, g);
  p.ligne(5, 4, 15, 14, "#E53935");
  p.ligne(5, 5, 14, 14, "#C62828");
  p.contour();
});

def("prof", 20, 40, { echelle: 1.05, nom: "Prof (colle)", grand: true }, (p) => {
  bulle(p, 2, 1, 14, 8, () => {
    p.rect(8, 3, 3, 1, "#3A3D48"); p.set(10, 4, "#3A3D48"); p.set(9, 5, "#3A3D48"); p.set(9, 7, "#3A3D48");
  });
  personnage(p, PERSOS.prof, "face", "doigt", 12);
  p.contour();
});

def("polycopies", 24, 18, { echelle: 0.9, nom: "Polycopiés" }, (p) => {
  const feuille = "#F4F1E8";
  [[3, 11], [1, 8], [4, 5], [2, 2]].forEach(([x, y], i) => {
    p.boite(x, y, 19, 4, feuille, { reflet: false });
    p.rect(x + 2, y + 1, 12 - i * 2, 1, "#B9C3D3");
  });
  p.set(19, 3, "#7A7F88"); p.set(19, 4, "#7A7F88"); // agrafe
  p.contour();
});

def("vomi", 28, 9, { echelle: 0.9, nom: "Vomi" }, (p) => {
  const c = "#A5C93A";
  p.boule(14, 5, 12, 3, c, { plat: 0.6 });
  p.boule(6, 5, 4, 2.5, c, { plat: 0.6 });
  p.boule(21, 4, 5, 2.5, c, { plat: 0.6 });
  [[8, 4, "#E8B04A"], [15, 3, "#C6693A"], [19, 5, "#E8B04A"], [11, 6, "#7C9A22"], [23, 4, "#7C9A22"]].forEach(([x, y, k]) => p.set(x, y, k));
  p.contour();
});

def("participant", 20, 40, { echelle: 1.05, nom: "Bras croisés", grand: true }, (p) => {
  bulle(p, 2, 1, 16, 8, () => {
    for (const x of [6, 10, 14]) p.rect(x - 1, 4, 2, 2, "#3A3D48");
  });
  personnage(p, PERSOS.participant, "face", "brasCroises", 12);
  p.contour();
});

def("barriere", 26, 18, { echelle: 0.9, nom: "Barrière" }, (p) => {
  p.cylindre(3, 7, 2, 10, "#B0B6BF");
  p.cylindre(21, 7, 2, 10, "#B0B6BF");
  p.boite(1, 3, 24, 5, "#F4F4FF");
  for (let x = 2; x < 25; x += 6) p.poly([[x, 3], [x + 3, 3], [x + 1, 8], [x - 2, 8]], "#E53935");
  p.rect(1, 15, 6, 2, "#5A606B"); p.rect(19, 15, 6, 2, "#5A606B");
  p.contour();
});

def("crabe", 24, 15, { echelle: 0.9, nom: "Crabe" }, (p) => {
  const c = "#E2452E";
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.ligne(12 + s * (3 + i * 2), 10, 12 + s * (5 + i * 2), 13, rampe(c).s1);
  p.boule(12, 9, 6.5, 4, c);
  p.boule(4, 6, 3, 2.5, c); p.boule(20, 6, 3, 2.5, c);
  p.effacer(2, 5); p.effacer(22, 5);
  p.rect(9, 2, 1, 4, rampe(c).s1); p.rect(14, 2, 1, 4, rampe(c).s1);
  p.rect(8, 1, 2, 2, "#F4F4FF"); p.rect(14, 1, 2, 2, "#F4F4FF");
  p.set(9, 2, "#15151C"); p.set(14, 2, "#15151C");
  p.contour();
});

def("vague", 26, 18, { echelle: 0.95, nom: "Vague" }, (p) => {
  const c = "#1E88E5";
  p.poly([[1, 17], [4, 8], [10, 3], [18, 2], [24, 6], [20, 7], [16, 6], [14, 9], [16, 17]], c);
  p.poly([[14, 17], [16, 10], [20, 12], [25, 17]], rampe(c).s1);
  const r = rampe(c);
  for (let y = 4; y < 17; y++) p.set(4 + (17 - y) * 0.3, y, r.l);
  // Écume
  [[10, 3], [12, 2], [14, 2], [16, 2], [18, 2], [20, 3], [22, 4], [24, 6], [21, 6], [11, 4], [8, 5], [6, 7]].forEach(([x, y]) => p.set(x, y, "#F4F4FF"));
  p.set(17, 3, "#CFEFFF"); p.set(13, 3, "#CFEFFF");
  p.contour();
});

def("parasol", 24, 34, { echelle: 1, nom: "Parasol", grand: true }, (p) => {
  p.cylindre(11, 10, 2, 23, "#E6E0D2");
  p.boule(12, 11, 11, 9, "#FF2E88");
  for (let y = 11; y < 34; y++) for (let x = 0; x < 24; x++) if (y > 11 && !(x >= 11 && x <= 12)) p.effacer(x, y);
  p.recolorer((x) => Math.floor((x - 1) / 4) % 2 === 1, "#FF2E88", "#F4F4FF");
  for (let x = 2; x < 23; x += 4) p.set(x, 12, rampe("#FF2E88").s1); // festons
  p.contour();
});

// ---------- Décor des bas-côtés ----------

def("arbre", 24, 32, { nom: "Arbre" }, (p) => {
  p.cylindre(10, 18, 4, 13, "#6D4C41");
  p.rect(9, 30, 6, 1, rampe("#6D4C41").s1);
  for (const [x, y, r] of [[8, 14, 6], [16, 13, 6], [12, 8, 7], [12, 16, 6]]) p.boule(x, y, r, r - 0.5, "#43A047");
  p.contour();
});

def("etagere", 22, 34, { nom: "Étagère" }, (p) => {
  p.boite(1, 1, 20, 32, "#6B4428", { reflet: false });
  const couleurs = ["#E53935", "#2EF2FF", "#FFE600", "#7CFF3A", "#B388FF", "#FF8A1E"];
  for (const y of [9, 18, 27]) {
    p.rect(2, y, 18, 2, rampe("#6B4428").l);
    for (let x = 3, i = 0; x < 18; x += 3, i++) p.boite(x, y - 6 + (i % 2), 2, 6 - (i % 2), couleurs[(i + y) % couleurs.length], { reflet: false });
  }
  p.contour();
});

def("bureau", 26, 22, { nom: "Table" }, (p) => {
  p.boite(1, 6, 24, 4, "#B07A45");
  p.cylindre(3, 10, 2, 11, "#5A606B"); p.cylindre(21, 10, 2, 11, "#5A606B");
  p.boite(5, 2, 9, 4, "#F4F1E8", { reflet: false }); // copies
  p.rect(16, 4, 6, 2, "#2C4BD6"); // trousse
  p.contour();
});

def("lampadaire", 14, 44, { nom: "Lampadaire" }, (p) => {
  p.cylindre(6, 8, 2, 34, "#3A3D48");
  p.boite(4, 41, 6, 2, "#3A3D48", { reflet: false });
  p.boule(7, 6, 5, 4, "#2B2E38");
  p.boule(7, 7, 3.5, 2.5, "#FFE9A0");
  p.contour();
});

def("paperboard", 20, 36, { nom: "Paperboard" }, (p) => {
  p.ligne(4, 20, 2, 34, "#7A7F88"); p.ligne(15, 20, 17, 34, "#7A7F88"); p.ligne(10, 20, 10, 34, "#5A606B");
  p.boite(2, 1, 16, 20, "#FBFBFF", { reflet: false });
  p.rect(2, 1, 16, 2, "#5A606B");
  p.ligne(4, 6, 12, 6, "#2C4BD6"); p.ligne(4, 9, 14, 9, "#E53935"); p.ligne(4, 12, 9, 12, "#2C4BD6");
  p.boite(12, 12, 4, 4, "#FFE14D", { reflet: false }); p.boite(5, 15, 4, 4, "#FF7AB6", { reflet: false });
  p.contour();
});

def("cypres", 14, 46, { nom: "Cyprès" }, (p) => {
  p.cylindre(6, 40, 2, 5, "#6D4C41");
  const c = "#2F5D3A";
  for (let y = 2; y < 41; y++) {
    const demi = Math.min(5, 1 + Math.sin((y / 41) * Math.PI) * 4.5);
    for (let x = Math.round(7 - demi); x < Math.round(7 + demi); x++) {
      const t = (x - (7 - demi)) / (2 * demi);
      const r = (x * 3 + y * 5) % 7 === 0 ? 0.15 : 0; // texture du feuillage
      const k = rampe(c);
      p.set(x, y, t + r < 0.3 ? k.l : t < 0.65 ? k.b : t < 0.85 ? k.s1 : k.s2);
    }
  }
  p.contour();
});

def("olivier", 30, 30, { nom: "Olivier" }, (p) => {
  // Tronc noueux et tordu
  const tronc = "#8A7A68";
  p.ligne(14, 29, 13, 22, tronc); p.ligne(15, 29, 14, 22, tronc); p.ligne(16, 29, 16, 23, rampe(tronc).s1);
  p.ligne(13, 22, 9, 15, tronc); p.ligne(14, 22, 10, 15, tronc);
  p.ligne(15, 22, 20, 14, tronc); p.ligne(16, 22, 21, 15, rampe(tronc).s1);
  p.set(14, 25, rampe(tronc).s2); p.set(15, 27, rampe(tronc).l);
  // Feuillage argenté
  for (const [x, y, rx, ry] of [[8, 12, 7, 5], [21, 11, 7, 5], [15, 7, 8, 5], [14, 14, 6, 4]]) p.boule(x, y, rx, ry, "#8FA37A");
  [[6, 10], [11, 6], [18, 5], [23, 9], [9, 14], [20, 13], [15, 10]].forEach(([x, y]) => p.set(x, y, "#C9D6B8"));
  [[4, 13], [26, 12], [12, 16], [22, 15]].forEach(([x, y]) => p.set(x, y, "#3E5A3A")); // olives
  // Deux cigales posées sur le tronc
  for (const [x, y] of [[12, 19], [18, 17]]) { p.set(x, y, "#5A4632"); p.set(x, y + 1, "#5A4632"); p.set(x + 1, y, "#D8E6EE"); }
  p.contour();
});

def("platane", 26, 38, { nom: "Platane" }, (p) => {
  p.cylindre(11, 18, 4, 19, "#C9B89A");
  [[11, 22], [13, 26], [12, 31], [14, 34]].forEach(([x, y]) => p.set(x, y, "#8E9A6B"));
  for (const [x, y, r] of [[8, 14, 7], [18, 13, 7], [13, 7, 8], [13, 16, 6]]) p.boule(x, y, r, r - 1, "#6DBE45");
  p.contour();
});

def("cocotier", 30, 44, { nom: "Cocotier" }, (p) => {
  for (let i = 0; i < 9; i++) p.boite(13 + Math.round(Math.sin(i / 3) * 2), 10 + i * 4, 4, 4, "#A07850", { reflet: false });
  const f = "#2E9E4F";
  for (const [x1, y1] of [[1, 12], [5, 4], [15, 1], [25, 4], [29, 12], [22, 16], [7, 16]]) {
    p.ligne(15, 9, x1, y1, f);
    p.ligne(15, 10, x1, y1 + 1, rampe(f).s1);
  }
  p.boule(13, 11, 2, 2, "#7A4B2A"); p.boule(17, 11, 2, 2, "#7A4B2A");
  p.contour();
});


// ---------- Ajouts : objets ----------

def("ecocup", 16, 20, { echelle: 0.8, nom: "Gobelet rouge" }, (p) => {
  // Gobelet de soirée rouge, évasé vers le haut, bord blanc
  const rouge = "#D7262E";
  p.poly([[1, 3], [15, 3], [12, 19], [4, 19]], rouge);
  const r = { l: "#F0525A", b: rouge, s1: "#A81C23", s2: "#7A1218" };
  for (let y = 3; y < 19; y++) {
    for (let x = 0; x < 16; x++) {
      if (!p.get(x, y)) continue;
      const g = 1 + (y - 3) * (3 / 16), d = 15 - (y - 3) * (3 / 16);
      const t = (x - g) / (d - g);
      p.set(x, y, t < 0.22 ? r.l : t < 0.62 ? r.b : t < 0.85 ? r.s1 : r.s2);
    }
  }
  p.rect(1, 3, 14, 2, "#F4F4FF"); // bord blanc
  p.rect(2, 2, 12, 1, "#FFFFFF");
  for (const y of [9, 14]) p.ligne(3 + (y - 3) * 0.19, y, 12 - (y - 3) * 0.19, y, r.s1); // rainures
  p.contour();
});

def("pack", 24, 22, { echelle: 0.9, nom: "Pack de bière" }, (p) => {
  // Pack de 6 bouteilles en carton, goulots qui dépassent
  for (const x of [4, 9, 14, 19]) {
    p.cylindre(x - 1, 1, 3, 7, "#3F7F2F");
    p.rect(x - 1, 0, 3, 1, "#E0B020");
  }
  p.boite(1, 7, 22, 14, "#C98A3E");
  p.rect(1, 11, 22, 4, "#C62828");          // bandeau rouge générique
  p.rect(1, 12, 22, 1, "#E8453F");
  p.rect(9, 7, 6, 2, "#8A5A24");             // poignée
  p.contour();
});

function feutre(couleur) {
  return (p) => {
    p.cylindre(3, 1, 4, 7, couleur);          // capuchon
    p.rect(2, 2, 1, 4, rampe(couleur).s1);    // agrafe
    p.cylindre(3, 8, 4, 15, "#F4F4FF");       // corps
    p.rect(3, 13, 4, 3, couleur);             // bague de couleur
    p.cylindre(4, 23, 2, 2, "#B0B6BF");
    p.contour();
  };
}
def("feutre_rouge", 10, 26, { echelle: 0.8, nom: "Feutre" }, feutre("#E53935"));
def("feutre_bleu", 10, 26, { echelle: 0.8, nom: "Feutre" }, feutre("#2C6BD6"));
def("feutre_vert", 10, 26, { echelle: 0.8, nom: "Feutre" }, feutre("#2E9E4F"));

def("tipunch", 16, 18, { echelle: 0.8, nom: "Ti-punch" }, (p) => {
  p.boite(3, 5, 10, 11, "#E6F2FA", { reflet: false });
  p.rect(4, 9, 8, 6, "#E0A04A");
  p.rect(4, 9, 8, 1, "#F2C27A");
  p.boule(9, 11, 2.5, 2, "#7CC242"); // citron vert
  p.set(4, 6, "#FFFFFF"); p.set(4, 7, "#FFFFFF");
  p.rect(3, 15, 10, 1, "#C9D6E0");
  p.ligne(11, 1, 9, 9, "#2E9E4F"); // touillette
  p.contour();
});

def("bouquet", 16, 20, { echelle: 0.8, nom: "Bouquet" }, (p) => {
  for (let i = 0; i < 4; i++) p.ligne(7 + i, 10, 6 + i * 1.5, 18, "#4A8A3A");
  p.rect(5, 12, 7, 2, "#FF7AB6"); // ruban
  for (const [x, y, c] of [[4, 6, "#FBFBFF"], [8, 4, "#FF7AB6"], [12, 6, "#FBFBFF"], [6, 9, "#FFC0DA"], [10, 9, "#FBFBFF"], [8, 7, "#E2A9F3"]]) p.boule(x, y, 2.5, 2.5, c);
  p.contour();
});

// ---------- Ajouts : obstacles ----------

def("sac", 20, 24, { echelle: 0.9, nom: "Sac de cours" }, (p) => {
  p.boite(5, 0, 10, 4, "#F4F1E8", { reflet: false }); // copies qui dépassent
  p.boite(7, 1, 8, 3, "#FBFBFF", { reflet: false });
  p.boule(10, 8, 7, 5, "#2C6BD6");
  p.boite(3, 8, 14, 14, "#2C6BD6");
  p.boite(5, 13, 10, 7, "#1F4FA8", { reflet: false }); // poche avant
  p.rect(5, 13, 10, 1, "#FFE600"); // fermeture
  p.cylindre(1, 9, 2, 10, "#1F3A7A"); p.cylindre(17, 9, 2, 10, "#1F3A7A"); // bretelles
  p.contour();
});

def("reveil", 20, 22, { echelle: 0.9, nom: "Réveil" }, (p) => {
  p.boule(5, 4, 3.5, 3, "#F5C518"); p.boule(15, 4, 3.5, 3, "#F5C518");
  p.ligne(8, 1, 12, 1, "#3A3D48");
  p.boule(10, 12, 8, 8, "#E53935");
  p.boule(10, 12, 5.5, 5.5, "#FBFBFF", { reflet: false, plat: 0.7 });
  p.rect(10, 8, 1, 5, "#15151C"); p.rect(10, 12, 4, 1, "#15151C");
  p.ligne(4, 19, 2, 21, "#3A3D48"); p.ligne(16, 19, 18, 21, "#3A3D48");
  p.contour();
  // Traits de sonnerie
  for (const [x, y] of [[0, 2], [19, 2], [0, 8], [19, 8]]) p.set(x, y, "#FFE600");
});

def("cone", 18, 22, { echelle: 0.9, nom: "Cône" }, (p) => {
  p.poly([[7, 1], [11, 1], [15, 19], [3, 19]], "#FF7A1A");
  const r = rampe("#FF7A1A");
  for (let y = 2; y < 19; y++) for (let x = 0; x < 18; x++) {
    if (!p.get(x, y)) continue;
    const t = (x - (7 - (y / 18) * 4)) / (4 + (y / 18) * 8);
    p.set(x, y, t < 0.3 ? r.l : t < 0.7 ? r.b : r.s1);
  }
  p.recolorer((x, y) => (y >= 6 && y <= 8) || (y >= 12 && y <= 14), "#FF7A1A", "#F4F4FF");
  p.boite(1, 19, 16, 2, "#E2601A", { reflet: false });
  p.contour();
});

def("fetard", 20, 40, { echelle: 1.05, nom: "Fêtard", grand: true }, (p) => {
  bulle(p, 3, 1, 14, 8, () => {
    p.rect(10, 3, 1, 4, "#3A3D48"); p.rect(8, 6, 2, 2, "#3A3D48"); p.rect(11, 3, 2, 1, "#3A3D48"); // note de musique
  });
  personnage(p, PERSOS.fetard, "face", "brasLeves", 12);
  p.contour();
});

def("micro", 18, 26, { echelle: 0.9, nom: "Micro coupé" }, (p) => {
  p.cylindre(8, 10, 2, 13, "#5A606B");
  p.boite(4, 23, 10, 2, "#3A3D48", { reflet: false });
  p.boule(9, 6, 4, 5, "#2B2E38");
  for (let y = 2; y < 10; y += 2) p.rect(6, y, 6, 1, "#5A606B"); // grille
  p.contour();
  p.ligne(2, 1, 16, 12, "#E53935"); p.ligne(2, 2, 15, 12, "#C62828");
});

// ---------- Ajouts : décor ----------

def("tricycle", 28, 24, { nom: "Tricycle" }, (p) => {
  const roue = (cx, cy, r) => {
    p.boule(cx, cy, r, r, "#2B2B33", { reflet: false });
    p.boule(cx, cy, r - 2, r - 2, "#B0B6BF", { plat: 0.5 });
    p.set(cx, cy, "#5A606B");
  };
  roue(22, 17, 4.5); roue(15, 18, 4);
  p.ligne(8, 9, 20, 15, "#E53935"); p.ligne(8, 10, 20, 16, "#C62828"); // cadre
  p.ligne(8, 4, 8, 13, "#E53935");
  p.rect(5, 3, 6, 2, "#3A3D48"); // guidon
  p.boite(16, 10, 6, 3, "#2B2B33", { reflet: false }); // selle
  roue(8, 16, 6.5);
  p.contour();
});

def("jeepney", 42, 24, { nom: "Jeepney" }, (p) => {
  p.boite(3, 6, 36, 12, "#E53935");
  p.rect(3, 12, 36, 2, "#FFE600"); p.rect(3, 14, 36, 1, "#2C6BD6");
  for (let x = 8; x < 34; x += 6) p.rect(x, 8, 4, 3, "#2B3A4A"); // vitres
  p.boite(1, 3, 40, 3, "#C9CED6", { reflet: false }); // galerie de toit
  p.boite(36, 9, 5, 8, "#DCE1E8"); // calandre chrome
  p.rect(2, 9, 2, 6, "#FFE9A0");
  for (const x of [10, 31]) { p.boule(x, 19, 3.5, 3.5, "#2B2B33", { reflet: false }); p.set(x, 19, "#B0B6BF"); }
  p.contour();
});

// ---------- Niveau Godzilla (mode infini) ----------

// Objets à ramasser
def("sushi", 20, 14, { echelle: 0.8, nom: "Sushi" }, (p) => {
  p.boule(10, 9, 8, 4, "#F4F1E8", { plat: 0.4 });           // riz
  p.boule(10, 6, 8.5, 3.5, "#FF8A4C");                        // saumon
  p.recolorer((x, y) => (x + y) % 4 === 0 && y < 9, "#FF8A4C", "#FFC9A8"); // stries de gras
  p.rect(8, 3, 4, 10, "#1F3A2A");                             // bande d'algue
  p.rect(8, 3, 1, 10, "#2E5A3E");
  p.contour();
});

def("canette", 12, 20, { echelle: 0.8, nom: "Canette" }, (p) => {
  p.cylindre(2, 3, 8, 15, "#2EF2FF");
  p.rect(3, 2, 6, 1, "#C9CED6"); p.rect(2, 18, 8, 1, "#9AA0A8");
  p.ligne(4, 8, 7, 12, "#FFE600"); p.ligne(7, 8, 4, 13, "#FFE600"); // éclair générique
  p.set(6, 1, "#9AA0A8");
  p.contour();
});

def("medaille", 16, 24, { echelle: 0.8, nom: "Médaille" }, (p) => {
  p.poly([[3, 1], [7, 1], [9, 11], [6, 11]], "#E53935");     // ruban
  p.poly([[13, 1], [9, 1], [7, 11], [10, 11]], "#2C6BD6");
  p.boule(8, 16, 6.5, 6.5, "#F5C518", { plat: 0.5 });
  [[8, 12], [7, 14], [8, 14], [9, 14], [5, 15], [6, 15], [7, 15], [8, 15], [9, 15], [10, 15], [11, 15],
    [7, 16], [8, 16], [9, 16], [6, 17], [7, 17], [9, 17], [10, 17]].forEach(([x, y]) => p.set(x, y, rampe("#F5C518").l));
  p.contour();
});

// Obstacles (tous se sautent)
def("barriere_police", 28, 18, { echelle: 0.9, nom: "Barrière" }, (p) => {
  p.cylindre(3, 8, 2, 9, "#9AA0A8"); p.cylindre(23, 8, 2, 9, "#9AA0A8");
  p.boite(1, 4, 26, 5, "#F4F4FF");
  for (let x = 2; x < 27; x += 6) p.poly([[x, 4], [x + 3, 4], [x + 1, 9], [x - 2, 9]], "#1F4FB0");
  p.rect(1, 15, 6, 2, "#3A3D48"); p.rect(21, 15, 6, 2, "#3A3D48");
  p.boule(14, 2, 2, 1.6, "#2E8BFF");                          // gyrophare bleu
  p.contour();
  p.set(13, 1, "#BFE6FF");
});

def("voiture_police", 34, 24, { echelle: 1, nom: "Voiture", grand: true }, (p) => {
  // Vue de l'arrière : caisse blanche et bleue, gyrophares rouge et bleu
  p.boite(4, 4, 26, 8, "#F4F4FF");                            // habitacle
  p.rect(7, 6, 20, 5, "#2B3A4A");                             // lunette arrière
  p.rect(8, 6, 4, 2, "#5C6676");
  p.boite(1, 11, 32, 9, "#F4F4FF");                           // carrosserie
  p.rect(1, 14, 32, 2, "#1F4FB0");                            // bandeau bleu
  p.rect(2, 12, 4, 2, "#E53935"); p.rect(28, 12, 4, 2, "#E53935"); // feux
  p.rect(12, 17, 10, 2, "#FFE600");                           // plaque
  p.rect(2, 20, 6, 3, "#15151C"); p.rect(26, 20, 6, 3, "#15151C"); // roues
  p.boite(10, 1, 6, 3, "#E53935", { reflet: false }); p.boite(18, 1, 6, 3, "#2E8BFF", { reflet: false });
  p.contour();
});

def("gravats", 26, 16, { echelle: 0.9, nom: "Gravats" }, (p) => {
  const beton = "#9AA0A8";
  p.boite(2, 8, 10, 7, beton); p.boite(10, 5, 9, 10, "#B0B6BF"); p.boite(17, 9, 8, 6, "#878D96");
  p.poly([[6, 8], [11, 3], [13, 8]], "#C9CED6");
  p.ligne(14, 1, 18, 7, "#8D5524"); p.ligne(20, 2, 21, 9, "#8D5524"); // fers à béton
  p.contour();
});

// Dessinée à plat sur la route par le moteur (sol: true) ; le sprite ne sert qu'aux cartes.
def("trace_laser", 30, 10, { echelle: 0.9, nom: "Trace laser", sol: true }, (p) => {
  p.boule(15, 5, 14, 4, "#2B2B33", { plat: 0.7, reflet: false });
  p.boule(15, 5, 10, 2.6, "#FF5A1F", { plat: 0.8 });
  p.boule(15, 5, 6, 1.6, "#FFE600", { plat: 0.9 });
  p.rect(13, 4, 4, 1, "#FFFFFF");
  p.contour();
});

// Décor des bas-côtés
def("feu", 12, 44, { nom: "Feu tricolore" }, (p) => {
  p.cylindre(5, 14, 2, 28, "#3A3D48");
  p.boite(3, 41, 6, 2, "#3A3D48", { reflet: false });
  p.boite(2, 1, 8, 14, "#2B2E38", { reflet: false });
  p.boule(6, 4, 2, 2, "#E53935"); p.boule(6, 8, 2, 2, "#5A4A20", { reflet: false }); p.boule(6, 12, 2, 2, "#1F4A2A", { reflet: false });
  p.contour();
});

// ---------- Le kaïju du niveau Godzilla (dessin original, tourné vers la gauche) ----------
// Silhouette dessinée en polygones, puis éclairée comme une scène : liseré lilas de la lune
// (haut droite), reflets orange de l'incendie (bas gauche), écailles, ventre en plaques.
// Dix variantes (VARIANTES_KAIJU) : taille de la tête, peau, plaques du dos, cornes, rayon.
// Pour chaque variante n : sprites kaiju_n_ferme, kaiju_n_ouvert et kaiju_n_lueur.

const KAIJU = { l: 124, h: 152 };

export const VARIANTES_KAIJU = [
  { nom: "Classique", tete: 0.72, peau: "#2E3C47", plaques: "pointes", lueur: "#2EF2FF", rayon: ["#2EF2FF", "#4FD8FF", "#BFFBFF"] },
  { nom: "Obsidienne", tete: 0.66, peau: "#1F252B", plaques: "lames", lueur: "#6FF7FF", oeil: "#FFFFFF", rayon: ["#2EF2FF", "#8FF8FF", "#FFFFFF"] },
  { nom: "Atomique violet", tete: 0.7, peau: "#3A3448", plaques: "cristaux", lueur: "#B57CFF", rayon: ["#8A4CFF", "#B57CFF", "#F0E0FF"] },
  { nom: "Magma", tete: 0.7, peau: "#2A2220", plaques: "lames", lueur: "#FF8A1E", ventre: "#8A2A1A", oeil: "#FFB04D", rayon: ["#FF5A1F", "#FF8A1E", "#FFE08A"] },
  { nom: "Toxique", tete: 0.68, peau: "#2B3A2A", plaques: "pointes", lueur: "#7CFF3A", oeil: "#D4FF5A", rayon: ["#4CD12A", "#7CFF3A", "#E6FFC8"] },
  { nom: "Glacier", tete: 0.72, peau: "#4A5E6E", plaques: "cristaux", lueur: "#DDF6FF", rayon: ["#9ED8FF", "#CFEFFF", "#FFFFFF"] },
  { nom: "Cornu", tete: 0.7, peau: "#30343A", plaques: "pointes", cornes: true, lueur: "#FF3B5C", oeil: "#FF3B2F", rayon: ["#E0203F", "#FF5A72", "#FFD6DE"] },
  { nom: "Abysses", tete: 0.6, peau: "#1F2E44", plaques: "lames", grandeur: 1.6, lueur: "#2EF2FF", rayon: ["#1E88E5", "#4FD8FF", "#E0FFFF"] },
  { nom: "Rouille", tete: 0.72, peau: "#3E3530", plaques: "cristaux", lueur: "#FFD36B", ventre: "#8A6A3A", rayon: ["#E0A020", "#FFD36B", "#FFF6C8"] },
  { nom: "Néon rétro", tete: 0.66, peau: "#241C33", plaques: "lames", lueur: "#FF2E88", oeil: "#2EF2FF", rayon: ["#FF2E88", "#FF7AB6", "#FFE0F0"] },
];

const CORPS = [
  [[4, 34], [10, 28], [22, 24], [34, 20], [46, 22], [54, 30], [56, 40], [48, 46], [30, 46], [14, 45], [4, 41]],        // tête
  [[40, 30], [58, 36], [68, 54], [52, 68], [38, 50]],                                                                // cou
  [[48, 52], [70, 46], [88, 60], [97, 86], [99, 110], [89, 125], [66, 127], [52, 112], [44, 88], [42, 68]],          // torse
  [[48, 66], [60, 70], [54, 84], [42, 92], [34, 88], [43, 78]],                                                      // bras
  [[57, 104], [84, 97], [95, 118], [85, 134], [77, 141], [82, 149], [50, 149], [55, 140], [60, 128], [53, 116]],     // jambe avant
  [[86, 108], [104, 111], [109, 130], [101, 145], [113, 149], [88, 149], [92, 132], [84, 121]],                      // jambe arrière
  [[92, 98], [108, 103], [119, 118], [122, 138], [118, 151], [108, 151], [111, 135], [103, 121], [90, 115]],         // queue
];
const MACHOIRE = {
  fermee: [[6, 44], [30, 46], [46, 47], [46, 54], [26, 53], [10, 49]],
  ouverte: [[10, 53], [32, 55], [46, 51], [46, 59], [28, 64], [12, 61]],
};
const BOUCHE = [8, 48];
const ANCRE_TETE = [54, 44];   // la tête rétrécit vers ce point (la nuque)
const DOS = [[44, 21, 9], [52, 25, 13], [60, 32, 16], [68, 42, 19], [78, 52, 21], [88, 62, 20], [95, 75, 18],
  [100, 89, 15], [106, 101, 12], [112, 113, 9], [117, 125, 7]];

/** Point de la tête après réduction. */
function versTete(v, [x, y]) {
  return [ANCRE_TETE[0] + (x - ANCRE_TETE[0]) * v.tete, ANCRE_TETE[1] + (y - ANCRE_TETE[1]) * v.tete];
}

/** Départ du rayon (en pixels du sprite) pour une variante. */
export function boucheKaiju(n) {
  return versTete(VARIANTES_KAIJU[n], BOUCHE);
}

function plaques(p, v, couleur, reduction = 1) {
  const grandeur = v.grandeur || 1.3;
  DOS.forEach(([x, y, h0], i) => {
    if (i === 0 && v.tete < 0.75) return; // la première plaque gênerait une petite tête
    const h = h0 * grandeur;
    let formes;
    if (v.plaques === "lames") {
      formes = [
        [[x - 3, y + 4], [x + 3, y + 5], [x + 4 + h * 0.3, y - h * 1.2]],
        [[x - 7, y + 5], [x - 3, y + 6], [x - 6, y - h * 0.55]],
        [[x + 4, y + 6], [x + 8, y + 7], [x + 11 + h * 0.2, y - h * 0.6]],
      ];
    } else if (v.plaques === "cristaux") {
      formes = [
        [[x - 7, y + 5], [x - 3, y - h * 0.55], [x + 3, y - h], [x + 7, y + 4]],
        [[x + 5, y + 6], [x + 9, y - h * 0.35], [x + 13, y + 6]],
      ];
    } else {
      formes = [
        [[x - 6, y + 4], [x + 6, y + 5], [x + 5 + h * 0.35, y - h]],
        [[x - 8, y + 5], [x - 1, y + 6], [x - 6, y - h * 0.62]],
        [[x + 3, y + 6], [x + 10, y + 7], [x + 12 + h * 0.25, y - h * 0.5]],
      ];
    }
    for (const pts of formes) {
      const cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cy = pts.reduce((a, q) => a + q[1], 0) / pts.length;
      p.poly(pts.map(([px, py]) => [cx + (px - cx) * reduction, cy + (py - cy) * reduction]), couleur);
    }
  });
}

/**
 * Ombre une partie du corps comme un volume : on devine l'orientation de la surface en
 * regardant de quel côté la forme se termine, puis on l'éclaire par la lune (haut droite)
 * et par l'incendie (bas gauche). Renvoie les pixels { x, y, c, bord } de la partie.
 */
function ombrerPartie(pts, v, { ventre = null } = {}) {
  const t = new Pixels(KAIJU.l, KAIJU.h);
  t.poly(pts, "#000000");
  const pleins = [];
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.l; x++) if (t.get(x, y)) pleins.push([x, y]);
  const r = rampe(v.peau);
  const rv = rampe(v.ventre || "#6E5444");
  const R = 5;
  const sortie = [];
  for (const [x, y] of pleins) {
    let nx = 0, ny = 0, vides = 0, total = 0;
    for (let dy = -R; dy <= R; dy++) {
      for (let dx = -R; dx <= R; dx++) {
        if (dx * dx + dy * dy > R * R) continue;
        total++;
        if (!t.get(x + dx, y + dy)) { nx += dx; ny += dy; vides++; }
      }
    }
    const longueur = Math.hypot(nx, ny) || 1;
    nx /= longueur; ny /= longueur;
    const bord = Math.min(1, (vides / total) * 3);
    const lune = Math.max(0, nx * 0.7071 - ny * 0.7071) * bord;
    const feu = Math.max(0, -nx * 0.6 + ny * 0.8) * bord;
    const grain = ((x * 73856093) ^ (y * 19349663)) % 7;
    let val = 0.45 + lune * 0.6 - feu * 0.2 - (1 - bord) * 0.15 + (y < 60 ? 0.05 : -0.05);
    if (grain === 0 || grain === 5) val -= 0.16;
    if (grain === 3) val += lune > 0.1 ? 0.2 : 0.1;
    let c = val > 0.8 ? r.l : val > 0.55 ? r.b : val > 0.35 ? r.s1 : r.s2;
    // Ventre cuirassé : suit le bord avant de la partie
    if (ventre && y > ventre.yMin && y < ventre.yMax && !t.get(x - ventre.largeur, y) && nx < 0.3) {
      c = y % 4 === 0 ? rv.s2 : feu > 0.15 ? rv.l : rv.b;
    }
    if (feu > 0.55) c = "#E8823A";
    else if (feu > 0.32) c = "#A0542E";
    if (lune > 0.6) c = "#A88CC8";
    else if (lune > 0.4) c = "#5E5A7E";
    sortie.push({ x, y, c, bord: vides > 0 && bord > 0.15 && (!t.get(x - 1, y) || !t.get(x, y + 1) || !t.get(x + 1, y) || !t.get(x, y - 1)) });
  }
  return sortie;
}

function kaiju(p, ouvert, v) {
  const PLAQUE = "#16202A";
  const T = (pt) => versTete(v, pt);
  plaques(p, v, PLAQUE);
  for (let y = 0; y < p.h; y++) {
    for (let x = 0; x < p.l; x++) {
      if (p.get(x, y) !== PLAQUE) continue;
      if (!p.get(x + 1, y - 1)) p.set(x, y, "#7A8CB0");
      else if (!p.get(x - 1, y)) p.set(x, y, "#2A3A48");
    }
  }
  const [tete, cou, torse, bras, jambeAvant, jambeArriere, queue] = CORPS;
  const machoire = (ouvert ? MACHOIRE.ouverte : MACHOIRE.fermee).map(T);
  const ventre = { yMin: 56, yMax: 124, largeur: 13 };
  const ordre = [[queue], [jambeArriere], [torse, { ventre }], [cou, { ventre: { yMin: 48, yMax: 70, largeur: 9 } }],
    [tete.map(T)], [machoire], [jambeAvant], [bras]];
  for (const [pts, options] of ordre) {
    for (const { x, y, c, bord } of ombrerPartie(pts, v, options)) {
      const recouvre = p.get(x, y) && p.get(x, y) !== PLAQUE;
      p.set(x, y, bord && recouvre ? "#0F161D" : c);
    }
  }
  // Cornes (variante "Cornu")
  if (v.cornes) {
    p.poly([[29, 19], [34, 17], [46, 4], [40, 10]].map(T), "#D8CFB0");
    p.poly([[24, 19], [28, 17], [33, 5], [30, 9]].map(T), "#BFB491");
  }
  // Gueule, crocs, œil, narine, griffes
  const px = (x, y, c) => { const [a, b] = T([x, y]); p.set(a, b, c); };
  if (ouvert) {
    p.poly([[6, 45], [44, 47], [46, 51], [10, 53]].map(T), "#7A1F1F");
    p.poly([[12, 47], [40, 48], [40, 50], [14, 51]].map(T), v.rayon[2]);
  }
  for (let x = 8; x < 42; x += 5) {
    px(x, 45, "#F4F1E8");
    px(x + 2, ouvert ? 52 : 48, "#F4F1E8");
  }
  for (let x = 20; x < 34; x++) px(x, 30, "#0F161D");                       // arcade
  for (let x = 25; x < 30; x++) for (let y = 31; y < 33; y++) px(x, y, v.oeil || "#FFF6C8"); // œil
  px(7, 35, "#0F161D");                                                       // narine
  for (const [x, y] of [[33, 89], [36, 92], [40, 94], [47, 150], [52, 150], [57, 150], [85, 150], [90, 150]]) {
    p.set(x, y, "#E8E2D0"); p.set(x - 1, y + 1, "#B8B2A0");
  }
  p.contour();
}

VARIANTES_KAIJU.forEach((v, n) => {
  def(`kaiju_${n}_ferme`, KAIJU.l, KAIJU.h, { nom: v.nom }, (p) => kaiju(p, false, v));
  def(`kaiju_${n}_ouvert`, KAIJU.l, KAIJU.h, { nom: v.nom }, (p) => kaiju(p, true, v));
  // Lueur des plaques : coeur coloré et pointes claires, posée sur le corps
  def(`kaiju_${n}_lueur`, KAIJU.l, KAIJU.h, { nom: "Lueur" }, (p) => {
    plaques(p, v, v.lueur, 0.62);
    plaques(p, v, "#FFFFFF", 0.24);
  });
});

// ---------- Événements du niveau Godzilla ----------

// Le pied du monstre qui s'écrase sur la route (vu de face, griffes vers nous)
def("pied_kaiju", 46, 44, { echelle: 1.5, nom: "Pied du monstre" }, (p) => {
  const peau = "#2E3C47";
  p.cylindre(15, 0, 16, 20, peau);                    // cheville
  p.boule(23, 26, 20, 11, peau);                      // dessus du pied
  for (const [x, r] of [[9, 7], [23, 8], [37, 7]]) p.boule(x, 33, r, 7, peau); // orteils
  const r = rampe(peau);
  for (let y = 4; y < 34; y += 4) for (let x = 8 + (y % 8); x < 40; x += 8) p.set(x, y, r.s2); // écailles
  for (let y = 20; y < 28; y += 3) for (let x = 12; x < 36; x += 6) p.set(x, y, r.l);
  for (const x of [9, 23, 37]) {                      // griffes
    p.poly([[x - 3, 38], [x + 3, 38], [x, 43]], "#E8E2D0");
    p.set(x - 1, 39, "#FFFFFF");
  }
  p.contour();
});

// ---------- Icônes du HUD ----------

def("coeur", 9, 8, { nom: "Vie" }, (p) => {
  p.boule(3, 3, 2.5, 2.5, "#E53935");
  p.boule(6, 3, 2.5, 2.5, "#E53935");
  p.poly([[0.5, 3.5], [8.5, 3.5], [4.5, 7.5]], rampe("#E53935").b);
  p.set(2, 2, "#FFFFFF");
});
def("coeurVide", 9, 8, { nom: "Vie perdue" }, (p) => {
  p.boule(3, 3, 2.5, 2.5, "#3A3D48");
  p.boule(6, 3, 2.5, 2.5, "#3A3D48");
  p.poly([[0.5, 3.5], [8.5, 3.5], [4.5, 7.5]], rampe("#3A3D48").b);
});

export const LISTE_SPRITES = Object.keys(DEF);
