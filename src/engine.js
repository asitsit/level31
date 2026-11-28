// Moteur du runner : état, physique, collisions, rendu, boucle.
// La logique (creerPartie, avancer) ne touche pas au DOM : on peut la tester dans Node.

import { dessinerSprite, dessinerDecor, tailleSprite } from "./sprites.js";
import { POINTS, VIES_DEPART, detailsVides, total, bonusVitesse } from "./scoring.js";

export const L = 360;              // zone de jeu logique
export const H = 640;
export const SOL = 440;            // ordonnée du sol
const JOUEUR_X = 70;
const ECHELLE = 2;                 // taille des pixels des sprites

const GRAVITE = 2000;              // px/s²
const VITESSE_SAUT = 560;          // px/s : saut simple d'environ 78 px
const GRAVITE_MAINTIEN = 0.5;      // gravité réduite tant que le doigt reste appuyé...
const MAINTIEN_MAX = 0.22;         // ... pendant au plus 0,22 s (saut max d'environ 128 px)
const TAMPON_SAUT = 0.12;          // un tap juste avant d'atterrir est gardé
const INVINCIBLE = 1.5;
const DUREE_BANNIERE = 2;
const DUREE_FIN_NIVEAU = 2.5;

const J = tailleSprite("enfant_course1", ECHELLE);

// ---------- État ----------

export function creerPartie(levels) {
  const partie = {
    levels,
    indexNiveau: 0,
    vies: VIES_DEPART,
    details: detailsVides(),
    phase: "course",               // course | finNiveau | fin
    victoire: false,
    pause: false,
    temps: 0,                      // temps total, pour les animations
    joueur: { y: 0, vy: 0, auSol: true, maintien: 0, invincible: 0 },
    tampon: 0,
    textes: [],                    // petits "+10" flottants
  };
  demarrerNiveau(partie);
  return partie;
}

function demarrerNiveau(partie) {
  const niveau = partie.levels[partie.indexNiveau];
  partie.niveau = niveau;
  partie.distance = 0;
  partie.tempsNiveau = 0;
  partie.phase = "course";
  partie.entites = niveau.motifs.map((m) => ({ ...m, pris: false, touche: false }));
  partie.banniere = { haut: `NIVEAU ${niveau.id}`, bas: niveau.nom.toUpperCase(), t: DUREE_BANNIERE };
}

export function score(partie) {
  return total(partie.details);
}

// ---------- Logique ----------

/** Avance la partie de dt secondes. entree = { appuye, impulsion }. */
export function avancer(partie, dt, entree) {
  if (partie.phase === "fin" || partie.pause) return;
  partie.temps += dt;
  if (entree.impulsion) partie.tampon = TAMPON_SAUT;
  else partie.tampon = Math.max(0, partie.tampon - dt);

  const vitesse = partie.phase === "course" ? partie.niveau.vitesse : partie.niveau.vitesse * 0.5;
  partie.distance += vitesse * dt;

  bougerJoueur(partie, dt, entree.appuye);
  partie.banniere.t -= dt;
  partie.textes = partie.textes.filter((t) => (t.t -= dt) > 0);

  if (partie.phase === "course") {
    partie.tempsNiveau += dt;
    collisions(partie);
    if (partie.vies <= 0) return terminer(partie, false);
    if (partie.distance >= partie.niveau.longueur) finirNiveau(partie);
  } else if (partie.phase === "finNiveau") {
    partie.attente -= dt;
    if (partie.attente <= 0) {
      if (partie.indexNiveau + 1 < partie.levels.length) {
        partie.indexNiveau++;
        demarrerNiveau(partie);
      } else {
        terminer(partie, true);
      }
    }
  }
}

function bougerJoueur(partie, dt, appuye) {
  const j = partie.joueur;
  if (j.auSol && partie.tampon > 0) {
    j.vy = VITESSE_SAUT;
    j.auSol = false;
    j.maintien = 0;
    partie.tampon = 0;
  }
  let g = GRAVITE;
  if (!j.auSol && appuye && j.vy > 0 && j.maintien < MAINTIEN_MAX) {
    g *= GRAVITE_MAINTIEN;
    j.maintien += dt;
  } else {
    j.maintien = MAINTIEN_MAX; // relâché une fois : le bonus de hauteur est perdu
  }
  j.vy -= g * dt;
  j.y += j.vy * dt;
  if (j.y <= 0) {
    j.y = 0;
    j.vy = 0;
    j.auSol = true;
  }
  j.invincible = Math.max(0, j.invincible - dt);
}

/** Abscisse écran du centre d'une entité. */
function xEcran(partie, xMonde) {
  return JOUEUR_X + J.l / 2 + (xMonde - partie.distance);
}

function boiteJoueur(partie) {
  const bas = SOL - partie.joueur.y;
  return { g: JOUEUR_X + 5, d: JOUEUR_X + J.l - 5, h: bas - J.h + 5, b: bas - 1 };
}

function boiteEntite(partie, e) {
  const sprite = e.type === "objet" ? partie.niveau.objet.sprite : partie.niveau.obstacle.sprite;
  const t = tailleSprite(e.sprite || sprite, ECHELLE);
  const cx = xEcran(partie, e.x);
  if (e.type === "objet") {
    const cy = SOL - 16 - (e.y || 0);
    return { g: cx - t.l / 2, d: cx + t.l / 2, h: cy - t.h / 2, b: cy + t.h / 2 };
  }
  // Obstacle posé au sol, boîte un peu réduite pour rester juste.
  return { g: cx - t.l / 2 + 3, d: cx + t.l / 2 - 3, h: SOL - t.h + 4, b: SOL };
}

const chevauche = (a, b) => a.g < b.d && a.d > b.g && a.h < b.b && a.b > b.h;

function collisions(partie) {
  const j = boiteJoueur(partie);
  for (const e of partie.entites) {
    const ecart = e.x - partie.distance;
    if (ecart < -60) continue;
    if (ecart > 60) break; // motifs triés par x
    if (e.pris || e.touche) continue;
    const b = boiteEntite(partie, e);
    if (!chevauche(j, b)) continue;
    if (e.type === "objet") {
      e.pris = true;
      partie.details.objets += POINTS.objet;
      partie.textes.push({ texte: `+${POINTS.objet}`, x: (b.g + b.d) / 2, y: b.h, t: 0.6 });
    } else if (partie.joueur.invincible <= 0) {
      e.touche = true;
      partie.vies--;
      partie.joueur.invincible = INVINCIBLE;
      vibrer(60);
    }
  }
}

function finirNiveau(partie) {
  const niveau = partie.niveau;
  partie.details.niveaux += POINTS.niveau;
  partie.details.vitesse += bonusVitesse(niveau.tempsCible, partie.tempsNiveau);
  partie.phase = "finNiveau";
  partie.attente = DUREE_FIN_NIVEAU;
  partie.banniere = { haut: `NIVEAU ${niveau.id}`, bas: "TERMINÉ !", t: DUREE_FIN_NIVEAU };
  // Étape 3 : carte souvenir. Étape 4 : quiz.
}

function terminer(partie, victoire) {
  partie.phase = "fin";
  partie.victoire = victoire;
  partie.details.vies = Math.max(0, partie.vies) * POINTS.vie;
}

function vibrer(ms) {
  if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(ms);
}

// ---------- Rendu ----------

export function dessiner(ctx, partie) {
  const niveau = partie.niveau;
  dessinerDecor(ctx, niveau, L, SOL, partie.distance);

  // Entités
  for (const e of partie.entites) {
    const ecart = e.x - partie.distance;
    if (ecart < -120) continue;
    if (ecart > L) break;
    if (e.pris) continue;
    const b = boiteEntite(partie, e);
    if (e.type === "objet") {
      const flottement = Math.round(Math.sin(partie.temps * 4 + e.x) * 2);
      dessinerSprite(ctx, e.sprite || niveau.objet.sprite, b.g, b.h + flottement, ECHELLE);
    } else {
      const t = tailleSprite(e.sprite || niveau.obstacle.sprite, ECHELLE);
      dessinerSprite(ctx, e.sprite || niveau.obstacle.sprite, (b.g + b.d) / 2 - t.l / 2, SOL - t.h, ECHELLE);
    }
  }

  dessinerJoueur(ctx, partie);
  dessinerHud(ctx, partie);
}

function dessinerJoueur(ctx, partie) {
  const j = partie.joueur;
  const base = partie.niveau.personnage;
  const frame = !j.auSol ? "saut" : Math.floor(partie.distance / 28) % 2 ? "course2" : "course1";
  ctx.save();
  // Invincibilité : transparence qui respire, pas de clignotement rapide.
  if (j.invincible > 0) ctx.globalAlpha = 0.45 + 0.25 * Math.sin(partie.temps * 8);
  dessinerSprite(ctx, `${base}_${frame}`, JOUEUR_X, SOL - j.y - J.h, ECHELLE);
  ctx.restore();
}

function texte(ctx, chaine, x, y, taille, couleur, align = "left") {
  ctx.font = `${taille}px "Press Start 2P", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  ctx.fillStyle = "#0B0B2B";
  ctx.fillText(chaine, x + 2, y + 2);
  ctx.fillStyle = couleur;
  ctx.fillText(chaine, x, y);
}

function dessinerHud(ctx, partie) {
  // Bandeau du haut : vies et score
  ctx.fillStyle = "rgba(11, 11, 43, .75)";
  ctx.fillRect(0, 0, L, 40);
  for (let i = 0; i < VIES_DEPART; i++) {
    dessinerSprite(ctx, i < partie.vies ? "coeur" : "coeurVide", 12 + i * 20, 13, 2);
  }
  texte(ctx, String(score(partie)).padStart(5, "0"), L - 60, 14, 12, "#FFE600", "right");

  // Progression du niveau
  const p = Math.min(1, partie.distance / partie.niveau.longueur);
  ctx.fillStyle = "#0B0B2B";
  ctx.fillRect(16, SOL + 150, L - 32, 10);
  ctx.fillStyle = "#2EF2FF";
  ctx.fillRect(18, SOL + 152, Math.round((L - 36) * p), 6);
  texte(ctx, `${partie.niveau.id}/6  ${partie.niveau.sousTitre.toUpperCase()}`, 16, SOL + 128, 8, "#F4F4FF");

  if (partie.indexNiveau === 0 && partie.distance < 500 && partie.phase === "course") {
    texte(ctx, "TOUCHE POUR SAUTER", L / 2, SOL + 50, 10, "#F4F4FF", "center");
    texte(ctx, "MAINTIENS POUR SAUTER + HAUT", L / 2, SOL + 74, 7, "#F4F4FF", "center");
  }

  for (const t of partie.textes) {
    texte(ctx, t.texte, t.x, t.y - (0.6 - t.t) * 40, 8, "#FFE600", "center");
  }

  if (partie.banniere.t > 0) {
    ctx.fillStyle = "rgba(11, 11, 43, .8)";
    ctx.fillRect(0, 140, L, 84);
    texte(ctx, partie.banniere.haut, L / 2, 156, 16, "#FF2E88", "center");
    texte(ctx, partie.banniere.bas, L / 2, 190, 12, "#2EF2FF", "center");
  }

  if (partie.pause) {
    ctx.fillStyle = "rgba(11, 11, 43, .85)";
    ctx.fillRect(0, 0, L, H);
    texte(ctx, "PAUSE", L / 2, 260, 20, "#FFE600", "center");
    texte(ctx, "TOUCHE POUR REPRENDRE", L / 2, 304, 9, "#F4F4FF", "center");
  }
}

// ---------- Boucle et entrées (navigateur) ----------

const PAS = 1 / 120;

/** Lance une partie dans le conteneur plein écran. onFin(partie) est appelé à la fin. */
export function lancerJeu({ conteneur, canvas, levels, onFin }) {
  const ctx = canvas.getContext("2d");
  const partie = creerPartie(levels);
  const entree = { appuye: false, impulsion: false };
  let echelleRendu = 1;
  let precedent = null;
  let reserve = 0;
  let idFrame = 0;
  let actif = true;

  function redimensionner() {
    const echelleCss = Math.min(window.innerWidth / L, window.innerHeight / H);
    const dpr = window.devicePixelRatio || 1;
    echelleRendu = Math.max(1, Math.min(4, Math.round(echelleCss * dpr)));
    canvas.width = L * echelleRendu;
    canvas.height = H * echelleRendu;
    canvas.style.width = `${Math.floor(L * echelleCss)}px`;
    canvas.style.height = `${Math.floor(H * echelleCss)}px`;
  }

  function appui(ev) {
    if (ev.target.closest && ev.target.closest("button")) return;
    ev.preventDefault();
    if (partie.pause) {
      partie.pause = false;
      precedent = null;
      return;
    }
    entree.appuye = true;
    entree.impulsion = true;
  }
  function relache() {
    entree.appuye = false;
  }
  function clavier(ev) {
    if (!["Space", "ArrowUp", "KeyW"].includes(ev.code)) return;
    ev.preventDefault();
    if (ev.type === "keydown" && !ev.repeat) appui(ev);
    if (ev.type === "keyup") relache();
  }
  function visibilite() {
    if (document.hidden) partie.pause = true;
  }

  function boucle(maintenant) {
    if (!actif) return;
    if (precedent !== null) {
      reserve += Math.min(0.1, (maintenant - precedent) / 1000);
      while (reserve >= PAS) {
        avancer(partie, PAS, entree);
        entree.impulsion = false;
        reserve -= PAS;
      }
    }
    precedent = maintenant;
    ctx.setTransform(echelleRendu, 0, 0, echelleRendu, 0, 0);
    ctx.imageSmoothingEnabled = false;
    dessiner(ctx, partie);
    if (partie.phase === "fin") {
      arreter();
      onFin(partie);
      return;
    }
    idFrame = requestAnimationFrame(boucle);
  }

  function arreter() {
    actif = false;
    cancelAnimationFrame(idFrame);
    window.removeEventListener("resize", redimensionner);
    conteneur.removeEventListener("pointerdown", appui);
    window.removeEventListener("pointerup", relache);
    window.removeEventListener("pointercancel", relache);
    window.removeEventListener("keydown", clavier);
    window.removeEventListener("keyup", clavier);
    document.removeEventListener("visibilitychange", visibilite);
  }

  redimensionner();
  window.addEventListener("resize", redimensionner);
  conteneur.addEventListener("pointerdown", appui);
  window.addEventListener("pointerup", relache);
  window.addEventListener("pointercancel", relache);
  window.addEventListener("keydown", clavier);
  window.addEventListener("keyup", clavier);
  document.addEventListener("visibilitychange", visibilite);
  idFrame = requestAnimationFrame(boucle);

  return { partie, arreter };
}
