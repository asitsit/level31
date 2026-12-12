// Écrans dessinés par-dessus le jeu : carte de début de niveau, carte souvenir,
// passage vers le bonus, victoire et game over. Plus les petits outils de texte.

import { dessinerSprite, tailleSprite, infoSprite } from "./sprites.js";
import { pourPolicePixel } from "./pixel.js";
import { THEMES } from "./themes.js";

export const L = 360;
export const H = 640;

/** Texte en police pixel, avec une ombre portée. */
export function texte(ctx, chaine, x, y, taille, couleur, align = "left") {
  ctx.font = `${taille}px "Press Start 2P", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  chaine = pourPolicePixel(chaine);
  ctx.fillStyle = "#0B0B2B";
  ctx.fillText(chaine, x + 2, y + 2);
  ctx.fillStyle = couleur;
  ctx.fillText(chaine, x, y);
}

/** Découpe un texte en lignes qui tiennent dans `largeur` (police déjà choisie sur ctx). */
export function couperLignes(ctx, chaine, largeur) {
  const lignes = [];
  let ligne = "";
  for (const mot of chaine.split(" ")) {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (ctx.measureText(essai).width > largeur && ligne) {
      lignes.push(ligne);
      ligne = mot;
    } else {
      ligne = essai;
    }
  }
  if (ligne) lignes.push(ligne);
  return lignes;
}

/** Paragraphe en police VT323 (lisible), centré. Retourne la hauteur occupée. */
export function paragraphe(ctx, chaine, y, { taille = 22, couleur = "#F4F4FF", largeur = L - 56 } = {}) {
  ctx.font = `${taille}px VT323, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const lignes = couperLignes(ctx, chaine, largeur);
  lignes.forEach((l, i) => {
    ctx.fillStyle = "#0B0B2B";
    ctx.fillText(l, L / 2 + 1, y + i * taille + 1);
    ctx.fillStyle = couleur;
    ctx.fillText(l, L / 2, y + i * taille);
  });
  return lignes.length * taille;
}

function cadre(ctx, couleur = "#2EF2FF") {
  ctx.fillStyle = "rgba(11, 11, 43, .9)";
  ctx.fillRect(0, 0, L, H);
  ctx.strokeStyle = couleur;
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 52, L - 24, H - 104);
}

function invitation(ctx, temps, libelle = "TOUCHE POUR JOUER") {
  // Respire doucement : pas de clignotement rapide.
  ctx.save();
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(temps * 3);
  texte(ctx, libelle, L / 2, H - 82, 10, "#FFE600", "center");
  ctx.restore();
}

/** Rangée d'icônes centrée, avec un libellé sous chaque icône. Une seule icône par libellé. */
function rangeeIcones(ctx, sprites, y, hauteurIcone, sousTitre) {
  const vus = new Set();
  const liste = sprites.filter((s) => {
    const nom = infoSprite(s).nom;
    if (vus.has(nom)) return false;
    vus.add(nom);
    return true;
  });
  const largeurCase = Math.min(110, (L - 24) / liste.length);
  liste.forEach((s, i) => {
    const t = tailleSprite(s);
    const taille = Math.min(hauteurIcone / t.h, 48 / t.l, 3);
    const cx = L / 2 + (i - (liste.length - 1) / 2) * largeurCase;
    dessinerSprite(ctx, s, cx - (t.l * taille) / 2, y + hauteurIcone - t.h * taille, taille);
    texte(ctx, infoSprite(s).nom.toUpperCase(), cx, y + hauteurIcone + 8, 6, "#F4F4FF", "center");
    if (sousTitre) texte(ctx, sousTitre(s), cx, y + hauteurIcone + 20, 6, "#2EF2FF", "center");
  });
}

export function dessinerCarteIntro(ctx, niveau, temps = 0) {
  const theme = THEMES[niveau.theme];
  cadre(ctx, niveau.bonus === true ? "#FFE600" : "#2EF2FF");
  texte(ctx, niveau.infini ? "GODZILLA" : niveau.bonus === true ? "BONUS !" : `NIVEAU ${niveau.id}`, L / 2, 70, 18, "#FF2E88", "center");
  texte(ctx, theme.titre, L / 2, 100, 10, "#2EF2FF", "center");
  texte(ctx, theme.lieu.toUpperCase(), L / 2, 118, 8, "#F4F4FF", "center");

  dessinerSprite(ctx, `${theme.personnage}_face`, L / 2 - 36, 138, 4);

  let y = 262;
  texte(ctx, "À RAMASSER", L / 2, y, 9, "#FFE600", "center");
  rangeeIcones(ctx, theme.objets, y + 18, 34);
  y += 92;
  texte(ctx, "À ÉVITER", L / 2, y, 9, "#FF2E88", "center");
  if (theme.obstacles.length) {
    rangeeIcones(ctx, theme.obstacles, y + 18, 40);
    texte(ctx, "SAUTE PAR-DESSUS OU CHANGE DE VOIE", L / 2, y + 88, 6, "#2EF2FF", "center");
  } else {
    texte(ctx, "RIEN DU TOUT : PROFITE !", L / 2, y + 30, 8, "#F4F4FF", "center");
  }
  y += 108;
  if (theme.bonus) {
    dessinerSprite(ctx, theme.bonus.sprite, L / 2 - 90, y - 4, 1.6);
    texte(ctx, theme.bonus.texte, L / 2 + 10, y + 6, 9, "#FFE600", "center");
    texte(ctx, "+200 ET UN NIVEAU SECRET", L / 2 + 10, y + 22, 6, "#F4F4FF", "center");
  } else if (niveau.infini) {
    texte(ctx, "PAS DE FIN : VA LE PLUS LOIN POSSIBLE", L / 2, y + 2, 7, "#F4F4FF", "center");
    texte(ctx, "UNE SEULE VIE !", L / 2, y + 20, 8, "#FF2E88", "center");
  } else if (niveau.id === 1) {
    texte(ctx, "GLISSE < >  CHANGER DE VOIE", L / 2, y + 2, 7, "#F4F4FF", "center");
    texte(ctx, "TOUCHE  SAUTER", L / 2, y + 20, 7, "#F4F4FF", "center");
  }
  invitation(ctx, temps);
}

/** Carte souvenir de fin de niveau (3 secondes). */
export function dessinerCarteSouvenir(ctx, niveau, temps = 0) {
  const theme = THEMES[niveau.theme];
  cadre(ctx, "#FF2E88");
  texte(ctx, niveau.bonus === true ? "BONUS" : `NIVEAU ${niveau.id}`, L / 2, 74, 14, "#FFE600", "center");
  texte(ctx, "SOUVENIR", L / 2, 98, 8, "#2EF2FF", "center");
  dessinerSprite(ctx, `${theme.personnage}_face`, L / 2 - 45, 128, 5);
  if (niveau.bonus === true) dessinerSprite(ctx, "marie_face", L / 2 + 20, 128, 5);
  paragraphe(ctx, niveau.carteSouvenir, 290, { taille: 24 });
  invitation(ctx, temps, "TOUCHE POUR CONTINUER");
}

/** Passage vers le bonus : un portail de lumière qui grandit. */
export function dessinerPortail(ctx, avancement, temps) {
  const r = 20 + avancement * 420;
  const couleurs = ["#FFE600", "#FF2E88", "#2EF2FF", "#FFFFFF"];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = couleurs[i];
    ctx.globalAlpha = 0.25 + i * 0.15;
    const ri = Math.max(0, r - i * 26);
    for (let y = -ri; y <= ri; y += 4) {
      const demi = Math.sqrt(ri * ri - y * y);
      ctx.fillRect(Math.round(L / 2 - demi), Math.round(H / 2 + y), Math.round(demi * 2), 4);
    }
  }
  ctx.globalAlpha = 1;
  texte(ctx, "BONUS DÉBLOQUÉ !", L / 2, H / 2 - 40, 14, "#FF2E88", "center");
  dessinerSprite(ctx, "bague", L / 2 - 22, H / 2 - 10 + Math.sin(temps * 6) * 3, 2.4);
}

/** Feux d'artifice en pixels + "LEVEL 31 COMPLETE". */
export function dessinerVictoire(ctx, t) {
  ctx.fillStyle = "rgba(11, 11, 43, .55)";
  ctx.fillRect(0, 0, L, H);
  const bouquets = [[90, 160, 0], [270, 120, 0.5], [180, 230, 1], [60, 300, 1.6], [300, 270, 2.1], [180, 130, 2.6]];
  const couleurs = ["#FF2E88", "#2EF2FF", "#FFE600", "#7CFF3A", "#FF8A1E"];
  bouquets.forEach(([x, y, debut], k) => {
    const age = (t - debut) % 3;
    if (t < debut || age > 1.6) return;
    const r = age * 70;
    ctx.globalAlpha = Math.max(0, 1 - age / 1.6);
    ctx.fillStyle = couleurs[k % couleurs.length];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r + age * age * 20), 4, 4);
    }
  });
  ctx.globalAlpha = 1;
  texte(ctx, "LEVEL 31", L / 2, 360, 24, "#FFE600", "center");
  texte(ctx, "COMPLETE", L / 2, 396, 18, "#FF2E88", "center");
}

export function dessinerDefaite(ctx) {
  ctx.fillStyle = "rgba(11, 11, 43, .75)";
  ctx.fillRect(0, 0, L, H);
  texte(ctx, "GAME OVER", L / 2, 280, 22, "#FF2E88", "center");
  texte(ctx, "LE SCORE EST GARDÉ", L / 2, 322, 8, "#F4F4FF", "center");
}
