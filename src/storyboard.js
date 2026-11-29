// Storyboard : pour chaque niveau, une scène en jeu, la carte de début de niveau et
// la planche de tous les sprites. Rendu avec le vrai moteur : ce qu'on valide ici
// est exactement ce qui sera dans le jeu.
// storyboard.html?theme=prepa n'affiche qu'un niveau (utile pour exporter en PNG).

import { creerPartie, avancer, dessiner, L, H } from "./engine.js";
import { LEVELS } from "./levels.js";
import { creerQuiz } from "./quiz.js";
import { THEMES, PALETTES_PLAGE } from "./themes.js";
import { dessinerSprite, tailleSprite, infoSprite } from "./sprites.js";
import { pourPolicePixel } from "./pixel.js";

const IDS = { enfant: 1, college: 2, prepa: 3, teddy: 4, facilitateur: 5, mariage: "BONUS", plage: 6 };

/** Niveau de démonstration : objets et obstacles du thème répartis sur les 3 voies. */
function niveauDemo(cle) {
  const t = THEMES[cle];
  const motifs = [];
  let x = 150;
  const voies = [-1, 0, 1];
  for (let i = 0; i < 8; i++) {
    motifs.push({ x, type: "objet", voie: voies[i % 3], y: i % 4 === 3 ? 1 : 0, sprite: t.objets[i % t.objets.length] });
    motifs.push({ x: x + 40, type: "obstacle", voie: voies[(i + 1) % 3], sprite: t.obstacles[i % t.obstacles.length] });
    x += 90;
  }
  if (t.bonus) motifs.push({ x: 230, type: "objet", voie: 1, y: 0, sprite: t.bonus.sprite });
  motifs.sort((a, b) => a.x - b.x);
  return { id: IDS[cle], theme: cle, vitesse: 150, longueur: 99999, tempsCible: 99, motifs, questions: [] };
}

function canvas(parent) {
  const c = document.createElement("canvas");
  c.width = L * 2;
  c.height = H * 2;
  parent.appendChild(c);
  const ctx = c.getContext("2d");
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

function scene(ctx, cle, { intro = false, palette = null } = {}) {
  const niveau = niveauDemo(cle);
  const partie = creerPartie([niveau]);
  if (palette) partie.theme = { ...partie.theme, palette: palette[1], lieu: palette[0] };
  if (!intro) {
    avancer(partie, 1 / 120, { saut: true }); // ferme la carte
    for (let i = 0; i < 60; i++) avancer(partie, 1 / 120, {});
    avancer(partie, 1 / 120, { droite: true });
    for (let i = 0; i < 20; i++) avancer(partie, 1 / 120, {});
    avancer(partie, 1 / 120, { saut: true });
    for (let i = 0; i < 18; i++) avancer(partie, 1 / 120, {});
  }
  dessiner(ctx, partie);
}

function texte(ctx, s, x, y, taille, couleur, align = "left") {
  ctx.font = `${taille}px "Press Start 2P", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  ctx.fillStyle = couleur;
  ctx.fillText(pourPolicePixel(s), x, y);
}

/** Grille de sprites avec leur nom. Retourne la hauteur utilisée. */
function grille(ctx, sprites, y, { taille = 3, colonnes = 4, legende } = {}) {
  const largeur = (L - 24) / colonnes;
  let hLigne = 0;
  let yLigne = y;
  sprites.forEach((s, i) => {
    if (i && i % colonnes === 0) {
      yLigne += hLigne + 26;
      hLigne = 0;
    }
    const t = tailleSprite(s);
    const e = Math.min(taille, (largeur - 8) / t.l);
    const cx = 12 + (i % colonnes) * largeur + largeur / 2;
    dessinerSprite(ctx, s, cx - (t.l * e) / 2, yLigne, e);
    hLigne = Math.max(hLigne, t.h * e);
    texte(ctx, (legende ? legende(s) : infoSprite(s).nom).toUpperCase(), cx, yLigne + t.h * e + 4, 5, "#F4F4FF", "center");
  });
  return yLigne + hLigne + 22 - y;
}

function planche(ctx, cle) {
  const t = THEMES[cle];
  ctx.fillStyle = "#0B0B2B";
  ctx.fillRect(0, 0, L, H);
  texte(ctx, `${IDS[cle] === "BONUS" ? "BONUS" : `NIVEAU ${IDS[cle]}`} · ${t.titre}`, 12, 14, 9, "#FF2E88");

  let y = 38;
  texte(ctx, "PERSONNAGE", 12, y, 7, "#2EF2FF");
  y += 14;
  const poses = ["face", "course1", "course2", "saut"].map((p) => `${t.personnage}_${p}`);
  if (cle === "mariage") poses.splice(1, 1, "marie_face");
  y += grille(ctx, poses, y, { taille: 4, legende: (s) => ({ face: "de face", course1: "course", course2: "course", saut: "saut" }[s.split("_")[1]] || "le marié") });

  texte(ctx, "À RAMASSER", 12, y, 7, "#FFE600");
  y += 14;
  const objets = t.bonus ? [...t.objets, t.bonus.sprite] : t.objets;
  y += grille(ctx, objets, y, { taille: 3 });

  texte(ctx, "À ÉVITER", 12, y, 7, "#FF2E88");
  y += 14;
  y += grille(ctx, t.obstacles, y, { taille: 3, legende: (s) => `${infoSprite(s).nom} (${infoSprite(s).bloquant ? "esquive" : "saute"})` });

  texte(ctx, "DÉCOR", 12, y, 7, "#2EF2FF");
  y += 14;
  grille(ctx, t.decorLateral.sprites || [t.decorLateral.sprite], y, { taille: 2.5, colonnes: 4 });
}

async function principal() {
  await document.fonts.load('8px "Press Start 2P"');
  const filtre = new URLSearchParams(location.search).get("theme");
  const racine = document.querySelector("#planches");

  if (filtre === "souvenirs") {
    // Toutes les cartes de fin de niveau, dans l'ordre du jeu (le bonus après le niveau 5)
    const ordre = [1, 2, 3, 4, 5, "mariage", 6];
    for (let i = 0; i < ordre.length; i += 4) {
      const rangee = document.createElement("section");
      racine.appendChild(rangee);
      for (const id of ordre.slice(i, i + 4)) {
        const p = creerPartie(LEVELS, { alea: () => 0.3 });
        const niveau = LEVELS.find((l) => l.id === id);
        Object.assign(p, { niveau, theme: THEMES[niveau.theme], entites: [], distance: 300, phase: "souvenir", tPhase: 1.2, temps: 3 });
        dessiner(canvas(rangee), p);
      }
    }
  } else if (filtre === "ecrans") {
    // Les écrans du déroulé : quiz, réponse, souvenir, portail du bonus, arrivée, victoire
    const etat = (niveauId, phase, reglages = {}) => {
      const p = creerPartie(LEVELS, { alea: () => 0.3 });
      const niveau = LEVELS.find((l) => l.id === niveauId);
      Object.assign(p, { niveau, theme: THEMES[niveau.theme], entites: [], distance: 300, phase, tPhase: 1.2, temps: 3 }, reglages);
      return p;
    };
    const quiz = (choix) => {
      const q = creerQuiz(creerPartie(LEVELS, { alea: () => 0.3 }).questions[3]);
      q.t = 4;
      if (choix !== undefined) { q.choix = choix; q.retour = 0.7; }
      return q;
    };
    const mariage = LEVELS.find((l) => l.id === "mariage");
    const vues = [
      etat(3, "quiz", { quiz: quiz() }),
      etat(4, "quiz", { quiz: quiz(2) }),
      etat(4, "souvenir"),
      etat(5, "portail", { tPhase: 0.7 }),
      etat("mariage", "arrivee", { distance: mariage.longueur + 2, tPhase: 1.6,
        entites: [{ x: mariage.longueur + 45, type: "decor", voie: 0.55, sprite: "marie_face" }] }),
      etat(6, "victoire", { victoire: true, tPhase: 1.3, distance: 4000 }),
    ];
    for (let i = 0; i < vues.length; i += 3) {
      const rangee = document.createElement("section");
      racine.appendChild(rangee);
      for (const p of vues.slice(i, i + 3)) dessiner(canvas(rangee), p);
    }
  } else if (filtre === "choc") {
    // Séquence d'un choc : juste avant, pendant le recul, quand la course reprend
    const rangee = document.createElement("section");
    racine.appendChild(rangee);
    for (const apres of [-0.08, 0.15, 0.7]) {
      const niveau = { id: 2, theme: "college", vitesse: 150, longueur: 99999, tempsCible: 99, questions: [],
        motifs: [{ x: 160, type: "obstacle", voie: 0, sprite: "parent" }, { x: 300, type: "objet", voie: 1, y: 0, sprite: "piece" }] };
      const partie = creerPartie([niveau]);
      avancer(partie, 1 / 120, { saut: true });
      while (partie.vies === 3) avancer(partie, 1 / 120, {});
      if (apres < 0) {
        const p2 = creerPartie([niveau]);
        avancer(p2, 1 / 120, { saut: true });
        while (p2.distance < partie.distance + apres * 150) avancer(p2, 1 / 120, {});
        dessiner(canvas(rangee), p2);
        continue;
      }
      for (let k = 0; k < apres * 120; k++) avancer(partie, 1 / 120, {});
      dessiner(canvas(rangee), partie);
    }
  } else if (filtre === "destinations") {
    const rangee = document.createElement("section");
    racine.appendChild(rangee);
    for (const palette of Object.entries(PALETTES_PLAGE)) scene(canvas(rangee), "plage", { palette });
  } else {
    for (const cle of Object.keys(THEMES)) {
      if (filtre && filtre !== cle) continue;
      const rangee = document.createElement("section");
      racine.appendChild(rangee);
      scene(canvas(rangee), cle);
      scene(canvas(rangee), cle, { intro: true });
      planche(canvas(rangee), cle);
    }
  }
  document.title = "pret";
}

principal();
