// Moteur du runner en fausse 3D : le personnage court vers le fond de l'écran
// sur 3 voies. Glisser à gauche ou à droite change de voie, toucher fait sauter.
// La logique (creerPartie, avancer) ne touche pas au DOM : on peut la tester dans Node.
//
// Déroulé d'un niveau (partie.phase) :
//   intro (carte) -> course -> finNiveau -> quiz -> souvenir -> niveau suivant ... -> victoire -> fin
//   Au niveau 5, la bague : course -> portail -> intro du bonus -> course (bonus) -> arrivee
//   -> souvenir du bonus -> retour au niveau 5, à l'endroit exact où on l'a quitté.
//   Plus de vies : defaite -> fin.
//
// Repère du monde : x = latéral (0 = voie du milieu), y = hauteur, z = distance
// parcourue (les motifs des niveaux utilisent z, appelé "x" dans levels.js).

import { dessinerSprite, tailleSprite, tailleMonde, infoSprite } from "./sprites.js";
import { dessinerDecor } from "./decors.js";
import { THEMES } from "./themes.js";
import { POINTS, VIES_DEPART, detailsVides, total, bonusVitesse } from "./scoring.js";
import { tirerQuestions, creerQuiz, avancerQuiz, dessinerQuiz, reponseTouchee } from "./quiz.js";
import {
  texte, dessinerCarteIntro, dessinerCarteSouvenir, dessinerPortail, dessinerVictoire, dessinerDefaite,
} from "./cartes.js";

export const L = 360;              // zone de jeu logique
export const H = 640;
export { reponseTouchee };

// Caméra
const HORIZON = 250;
const FOCALE = 250;
const CAMERA_Y = 104;
const Z_JOUEUR = 100;              // distance caméra -> joueur
const VISIBLE = 950;               // profondeur visible devant le joueur
const BROUILLARD = 250;            // les objets apparaissent en fondu sur cette profondeur

// Piste
export const VOIE = 40;
const BORD = VOIE * 1.5 + 8;
const BANDE = 40;

// Physique
const GRAVITE = 900;
const VITESSE_SAUT = 280;          // saut d'environ 44 de haut, 0,62 s en l'air
const HAUTEUR_FRANCHIE = 16;       // hauteur à dépasser pour passer au-dessus d'un grand obstacle
const VITESSE_LATERALE = VOIE / 0.12;
const TAMPON_SAUT = 0.12;
const INVINCIBLE = 1.5;
const EPAISSEUR = 7;               // profondeur de collision des objets et obstacles
const RECUL_DUREE = 0.35;          // après un choc : le personnage est repoussé...
const RECUL_VITESSE = 260;         // ... d'environ 45 en arrière (vitesse qui décroît)
const RECUL_SAUT = 150;
const SECOUSSE = 0.25;

// Durées des écrans
const DUREES = {
  intro: 8,          // la carte de début se ferme seule au bout de 8 s
  finNiveau: 1.5,
  souvenir: 3,
  portail: 1.4,
  arrivee: 3,
  victoire: 5,
  defaite: 2,
};
const LECTURE_MIN = 1;             // une carte ne se passe pas avant 1 s
const VITESSE_CALME = 0.4;         // pendant le quiz et les cartes, on court doucement

export const themeDe = (niveau) => THEMES[niveau.theme];

// ---------- État ----------

export function creerPartie(levels, { alea = Math.random } = {}) {
  const sequence = levels.filter((l) => l.bonus !== true);
  const partie = {
    levels,
    sequence,
    indexNiveau: 0,
    vies: VIES_DEPART,
    details: detailsVides(),
    questions: tirerQuestions(sequence, alea),
    victoire: false,
    pause: false,
    temps: 0,
    joueur: { voie: 0, x: 0, y: 0, vy: 0, auSol: true, invincible: 0 },
    tampon: 0,
    recul: 0,
    secousse: 0,
    textes: [],
    banniere: { t: 0 },
    sauvegarde: null,
  };
  demarrerNiveau(partie, sequence[0]);
  return partie;
}

function changerPhase(partie, phase) {
  partie.phase = phase;
  partie.tPhase = 0;
}

function demarrerNiveau(partie, niveau) {
  const theme = themeDe(niveau);
  partie.niveau = niveau;
  partie.theme = theme;
  partie.distance = 0;
  partie.chocsNiveau = 0;
  partie.tampon = 0;
  partie.recul = 0;
  partie.textes = [];
  partie.lieuAffiche = null;
  partie.entites = attribuerSprites(niveau, theme);
  changerPhase(partie, "intro");
}

/** Choisit le sprite de chaque motif : ceux du thème (ou de la section) à tour de rôle. */
function attribuerSprites(niveau, theme) {
  const grands = theme.obstacles.filter((s) => infoSprite(s).grand);
  const petits = theme.obstacles.filter((s) => !infoSprite(s).grand);
  const compteurs = { objet: 0, saut: 0, bloc: 0 };
  return niveau.motifs.map((m) => {
    let sprite = m.sprite;
    if (!sprite && m.type === "objet") {
      const section = sectionA(theme, m.x / niveau.longueur);
      const liste = section?.objets || theme.objets;
      sprite = liste[compteurs.objet++ % liste.length];
    } else if (!sprite) {
      const liste = m.grand ? (grands.length ? grands : petits) : (petits.length ? petits : grands);
      sprite = liste[compteurs[m.grand ? "bloc" : "saut"]++ % liste.length];
    }
    return { ...m, voie: m.voie ?? 0, sprite, pris: false, touche: false };
  });
}

function sectionA(theme, fraction) {
  if (!theme.sections) return null;
  let s = theme.sections[0];
  for (const sec of theme.sections) if (fraction >= sec.depuis) s = sec;
  return s;
}

/** Palette et nom du lieu à la position actuelle (le niveau 6 change de destination). */
function ambiance(partie) {
  const section = sectionA(partie.theme, partie.distance / partie.niveau.longueur);
  return { palette: section?.palette || partie.theme.palette, lieu: section?.lieu || partie.theme.lieu };
}

export function score(partie) {
  return total(partie.details);
}

// ---------- Logique ----------

/**
 * Avance la partie de dt secondes.
 * entree = { saut, gauche, droite, choix } : impulsions de cette étape (choix = réponse du quiz).
 */
export function avancer(partie, dt, entree = {}) {
  if (partie.phase === "fin" || partie.pause) return;
  partie.temps += dt;
  partie.tPhase += dt;
  partie.banniere.t -= dt;
  partie.textes = partie.textes.filter((t) => (t.t -= dt) > 0);
  partie.secousse = Math.max(0, partie.secousse - dt);
  const passer = entree.saut && partie.tPhase > LECTURE_MIN;

  switch (partie.phase) {
    case "intro":
      if (entree.saut || partie.tPhase >= DUREES.intro) changerPhase(partie, "course");
      return;

    case "course":
      courir(partie, dt, entree);
      return;

    case "portail":
      if (partie.tPhase >= DUREES.portail) entrerBonus(partie);
      return;

    case "arrivee":
      bougerJoueur(partie, dt);
      if (partie.tPhase >= DUREES.arrivee) changerPhase(partie, "souvenir");
      return;

    case "finNiveau":
      avancerCalme(partie, dt);
      if (partie.tPhase >= DUREES.finNiveau) {
        const questions = partie.questions[partie.niveau.id] || [];
        if (questions.length) {
          partie.quiz = creerQuiz(questions);
          changerPhase(partie, "quiz");
        } else {
          changerPhase(partie, "souvenir");
        }
      }
      return;

    case "quiz": {
      avancerCalme(partie, dt);
      partie.details.quiz += avancerQuiz(partie.quiz, dt, entree.choix ?? null);
      if (partie.quiz.fini) changerPhase(partie, "souvenir");
      return;
    }

    case "souvenir":
      avancerCalme(partie, dt);
      if (passer || partie.tPhase >= DUREES.souvenir) apresSouvenir(partie);
      return;

    case "victoire":
      avancerCalme(partie, dt);
      if (passer || partie.tPhase >= DUREES.victoire) changerPhase(partie, "fin");
      return;

    case "defaite":
      if (partie.tPhase >= DUREES.defaite) changerPhase(partie, "fin");
      return;
  }
}

function courir(partie, dt, entree) {
  const j = partie.joueur;
  if (partie.recul > 0) {
    // Recul après un choc : les commandes ne répondent pas, on glisse en arrière.
    partie.distance -= RECUL_VITESSE * (partie.recul / RECUL_DUREE) * dt;
    partie.recul = Math.max(0, partie.recul - dt);
    partie.tampon = 0;
  } else {
    partie.tampon = entree.saut ? TAMPON_SAUT : Math.max(0, partie.tampon - dt);
    if (entree.gauche) j.voie = Math.max(-1, j.voie - 1);
    if (entree.droite) j.voie = Math.min(1, j.voie + 1);
    partie.distance += partie.niveau.vitesse * dt;
  }
  bougerJoueur(partie, dt);

  // Changement de destination (niveau 6)
  if (partie.theme.sections) {
    const { lieu } = ambiance(partie);
    if (partie.lieuAffiche && lieu !== partie.lieuAffiche) partie.banniere = { haut: lieu.toUpperCase(), bas: "", t: 2 };
    partie.lieuAffiche = lieu;
  }

  collisions(partie);
  if (partie.phase !== "course") return; // la bague a ouvert le portail
  if (partie.vies <= 0) return terminer(partie, false);
  if (partie.distance >= partie.niveau.longueur) finirNiveau(partie);
}

function avancerCalme(partie, dt) {
  partie.distance += partie.niveau.vitesse * VITESSE_CALME * dt;
  partie.tampon = 0;
  bougerJoueur(partie, dt);
}

function bougerJoueur(partie, dt) {
  const j = partie.joueur;
  const cible = j.voie * VOIE;
  const pas = VITESSE_LATERALE * dt;
  j.x = Math.abs(cible - j.x) <= pas ? cible : j.x + Math.sign(cible - j.x) * pas;

  if (j.auSol && partie.tampon > 0) {
    j.vy = VITESSE_SAUT;
    j.auSol = false;
    partie.tampon = 0;
  }
  j.vy -= GRAVITE * dt;
  j.y += j.vy * dt;
  if (j.y <= 0) {
    j.y = 0;
    j.vy = 0;
    j.auSol = true;
  }
  j.invincible = Math.max(0, j.invincible - dt);
}

/** Hauteur au-dessus du sol du bas d'un objet (y: 0 au sol, y: 1 en l'air). */
const hauteurObjet = (e) => (e.y ? 30 : 3);

function collisions(partie) {
  const j = partie.joueur;
  const hJoueur = tailleMonde(`${partie.theme.personnage}_course1`).h;
  for (const e of partie.entites) {
    const dz = e.x - partie.distance;
    if (dz < -EPAISSEUR) continue;
    if (dz > EPAISSEUR) break; // motifs triés par x
    if (e.pris || e.touche || e.type === "decor") continue;
    if (Math.abs(j.x - e.voie * VOIE) > VOIE * 0.6) continue;

    const t = tailleMonde(e.sprite);
    if (e.type === "objet") {
      const bas = hauteurObjet(e);
      const haut = bas + t.h;
      // Au sol : on le prend en passant. En l'air : dès qu'on saute dans sa voie (même par-dessus).
      const touche = e.y ? j.y > 6 : j.y < haut && j.y + hJoueur > bas + 4;
      if (touche) ramasser(partie, e, haut);
      if (partie.phase !== "course") return;
    } else {
      // Tous les obstacles se sautent : on passe au-dessus dès qu'on est assez haut
      if (j.y < Math.min(t.h, HAUTEUR_FRANCHIE) - 3 && j.invincible <= 0) choc(partie, e, t);
    }
  }
}

function ramasser(partie, e, haut) {
  e.pris = true;
  let points = POINTS.objet;
  if (e.bague) {
    points = POINTS.bague;
    partie.details.bague += points;
    if (partie.niveau.bonus?.niveauId) changerPhase(partie, "portail");
  } else if (partie.niveau.bonus === true) {
    const deja = partie.details.confettis / POINTS.confetti;
    points = deja < POINTS.confettisMax ? POINTS.confetti : 0;
    partie.details.confettis += points;
  } else {
    partie.details.objets += points;
  }
  if (points) partie.textes.push({ texte: `+${points}`, x: e.voie * VOIE, y: haut + 6, z: e.x, t: 0.6, couleur: "#FFE600" });
}

function choc(partie, e, t) {
  const j = partie.joueur;
  e.touche = true;
  e.toucheA = partie.temps;
  partie.vies--;
  partie.chocsNiveau++;
  j.invincible = INVINCIBLE;
  partie.recul = RECUL_DUREE;
  partie.secousse = SECOUSSE;
  j.vy = Math.max(j.vy, RECUL_SAUT);
  j.auSol = false;
  partie.textes.push({ texte: "-1 VIE", x: e.voie * VOIE, y: t.h + 8, z: e.x, t: 0.6, couleur: "#FF2E88" });
  vibrer(80);
}

function entrerBonus(partie) {
  partie.sauvegarde = {
    niveau: partie.niveau,
    distance: partie.distance,
    entites: partie.entites,
    voie: partie.joueur.voie,
    chocsNiveau: partie.chocsNiveau,
  };
  const bonus = partie.levels.find((l) => l.id === partie.niveau.bonus.niveauId);
  demarrerNiveau(partie, bonus);
}

function finirNiveau(partie) {
  const niveau = partie.niveau;
  if (niveau.bonus === true) {
    // Arrivée devant la mairie : le marié attend, le bouquet s'envole
    partie.joueur.voie = 0;
    partie.entites.push({ x: niveau.longueur + 45, type: "decor", voie: 0.55, sprite: "marie_face" });
    changerPhase(partie, "arrivee");
    return;
  }
  partie.details.niveaux += POINTS.niveau;
  partie.details.vitesse += bonusVitesse(partie.chocsNiveau);
  partie.banniere = { haut: `NIVEAU ${niveau.id}`, bas: "TERMINÉ !", t: DUREES.finNiveau };
  changerPhase(partie, "finNiveau");
}

function apresSouvenir(partie) {
  if (partie.niveau.bonus === true) {
    // Retour au niveau 5, à l'endroit exact où la bague a été prise
    const s = partie.sauvegarde;
    partie.niveau = s.niveau;
    partie.theme = themeDe(s.niveau);
    partie.distance = s.distance;
    partie.entites = s.entites;
    partie.joueur.voie = s.voie;
    partie.chocsNiveau = s.chocsNiveau;
    partie.joueur.invincible = 1; // le temps de se remettre dans le rythme
    partie.sauvegarde = null;
    partie.banniere = { haut: "RETOUR", bas: `NIVEAU ${s.niveau.id}`, t: 1.5 };
    changerPhase(partie, "course");
    return;
  }
  partie.indexNiveau++;
  if (partie.indexNiveau < partie.sequence.length) {
    demarrerNiveau(partie, partie.sequence[partie.indexNiveau]);
  } else {
    terminer(partie, true);
  }
}

function terminer(partie, victoire) {
  partie.victoire = victoire;
  partie.details.vies = victoire ? Math.max(0, partie.vies) * POINTS.vie : 0;
  changerPhase(partie, victoire ? "victoire" : "defaite");
}

function vibrer(ms) {
  if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(ms);
}

// ---------- Projection ----------

function projeter(x, y, dz, camX) {
  const z = dz + Z_JOUEUR;
  if (z < 20) return null;
  const s = FOCALE / z;
  return { x: L / 2 + (x - camX) * s, y: HORIZON + (CAMERA_Y - y) * s, s };
}

// ---------- Rendu ----------

export function dessiner(ctx, partie) {
  const { palette, lieu } = ambiance(partie);
  const camX = partie.joueur.x * 0.5; // la caméra suit le joueur à moitié : effet de profondeur
  ctx.save();
  if (partie.secousse > 0) ctx.translate(Math.round(Math.sin(partie.temps * 70) * 2), 0);
  dessinerDecor(ctx, partie.theme.decor, HORIZON, camX, palette, partie.temps);
  dessinerSol(ctx, partie, camX, palette);

  const elements = [];
  for (const e of partie.entites) {
    const dz = e.x - partie.distance;
    if (dz < -Z_JOUEUR + 25 || dz > VISIBLE) continue;
    if (!e.pris) elements.push({ dz, dessin: () => dessinerEntite(ctx, partie, e, dz, camX) });
  }
  ajouterDecorLateral(ctx, partie, camX, elements);
  elements.push({ dz: 0.1, dessin: () => dessinerJoueur(ctx, partie, camX) });
  elements.sort((a, b) => b.dz - a.dz);
  for (const el of elements) el.dessin();

  for (const t of partie.textes) {
    const p = projeter(t.x, t.y + (0.6 - t.t) * 30, t.z - partie.distance, camX);
    if (p) texte(ctx, t.texte, p.x, p.y, 8, t.couleur, "center");
  }
  if (partie.niveau.bonus === true) dessinerPetales(ctx, partie.temps);
  if (partie.phase === "arrivee") dessinerArrivee(ctx, partie, camX);
  ctx.restore();

  dessinerHud(ctx, partie, lieu);
  switch (partie.phase) {
    case "intro": dessinerCarteIntro(ctx, partie.niveau, partie.tPhase); break;
    case "quiz": dessinerQuiz(ctx, partie.quiz, partie.temps); break;
    case "souvenir": dessinerCarteSouvenir(ctx, partie.niveau, partie.tPhase); break;
    case "portail": dessinerPortail(ctx, partie.tPhase / DUREES.portail, partie.temps); break;
    case "victoire": case "fin":
      if (partie.victoire) dessinerVictoire(ctx, partie.tPhase);
      else dessinerDefaite(ctx);
      break;
    case "defaite": dessinerDefaite(ctx); break;
  }
}

function dessinerSol(ctx, partie, camX, p) {
  for (let y = HORIZON + 1; y < H; y += 2) {
    const z = (CAMERA_Y * FOCALE) / (y - HORIZON);
    const s = FOCALE / z;
    const zMonde = z - Z_JOUEUR + partie.distance;
    const pair = Math.floor(zMonde / BANDE) % 2 === 0;
    const gauche = L / 2 + (-BORD - camX) * s;
    const droite = L / 2 + (BORD - camX) * s;

    ctx.fillStyle = pair ? p.sol : p.solFonce;
    ctx.fillRect(0, y, L, 2);
    ctx.fillStyle = pair ? p.route : p.routeFonce;
    ctx.fillRect(gauche, y, droite - gauche, 2);
    const bord = Math.max(1, 6 * s);
    ctx.fillStyle = pair ? p.accent : "#F4F4FF";
    ctx.fillRect(gauche - bord, y, bord, 2);
    ctx.fillRect(droite, y, bord, 2);
    if (pair) {
      ctx.fillStyle = "rgba(244, 244, 255, .5)";
      const l = Math.max(1, 2 * s);
      ctx.fillRect(L / 2 + (-VOIE / 2 - camX) * s - l / 2, y, l, 2);
      ctx.fillRect(L / 2 + (VOIE / 2 - camX) * s - l / 2, y, l, 2);
    }
  }
  const brume = ctx.createLinearGradient(0, HORIZON, 0, HORIZON + 36);
  brume.addColorStop(0, p.ciel);
  brume.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = brume;
  ctx.fillRect(0, HORIZON, L, 36);
}

function opacite(dz) {
  return Math.max(0, Math.min(1, (VISIBLE - dz) / BROUILLARD));
}

function ombre(ctx, x, dz, camX, largeur, force = 0.3) {
  const p = projeter(x, 0, dz, camX);
  if (!p) return;
  ctx.fillStyle = `rgba(0, 0, 0, ${force})`;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, (largeur / 2) * p.s, (largeur / 7) * p.s, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Dessine un sprite posé à (x, y, dz) dans le monde, centré horizontalement. */
function spriteMonde(ctx, nom, x, y, dz, camX, echelle = infoSprite(nom).echelle) {
  const t = tailleSprite(nom);
  const p = projeter(x, y, dz, camX);
  if (!p) return;
  const taille = echelle * p.s;
  dessinerSprite(ctx, nom, p.x - (t.l * taille) / 2, p.y - t.h * taille, taille);
}

function dessinerEntite(ctx, partie, e, dz, camX) {
  const x = e.voie * VOIE;
  const largeur = tailleMonde(e.sprite).l;
  ctx.save();
  ctx.globalAlpha = opacite(dz);
  if (e.type === "objet") {
    const flottement = Math.sin(partie.temps * 4 + e.x) * 2;
    ombre(ctx, x, dz, camX, largeur * 0.8, 0.2);
    if (e.bague) halo(ctx, x, hauteurObjet(e) + 8 + flottement, dz, camX, partie.temps);
    spriteMonde(ctx, e.sprite, x, hauteurObjet(e) + flottement, dz, camX);
  } else if (e.touche) {
    // Obstacle percuté : il bascule sur le côté et s'efface
    const t = partie.temps - e.toucheA;
    if (t < 0.6) {
      ctx.globalAlpha *= 1 - t / 0.6;
      spriteMonde(ctx, e.sprite, x + (e.voie >= 0 ? 1 : -1) * t * 60, t * 40, dz, camX);
    }
  } else {
    ombre(ctx, x, dz, camX, largeur * 1.1);
    spriteMonde(ctx, e.sprite, x, 0, dz, camX);
  }
  ctx.restore();
}

/** Halo doré qui pulse autour de la bague, visible de loin. */
function halo(ctx, x, y, dz, camX, temps) {
  const p = projeter(x, y, dz, camX);
  if (!p) return;
  const r = Math.max(6, (16 + Math.sin(temps * 5) * 3) * p.s);
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 1.8);
  g.addColorStop(0, "rgba(255, 240, 150, .85)");
  g.addColorStop(1, "rgba(255, 230, 0, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(p.x - r * 2, p.y - r * 2, r * 4, r * 4);
  ctx.fillStyle = "#FFFFFF";
  for (let i = 0; i < 4; i++) {
    const a = temps * 2 + (i * Math.PI) / 2;
    ctx.fillRect(Math.round(p.x + Math.cos(a) * r * 1.3), Math.round(p.y + Math.sin(a) * r * 1.3), 2, 2);
  }
}

function ajouterDecorLateral(ctx, partie, camX, elements) {
  const decor = partie.theme.decorLateral;
  if (!decor) return;
  const premier = Math.ceil((partie.distance - Z_JOUEUR + 25) / decor.periode);
  const dernier = Math.floor((partie.distance + VISIBLE) / decor.periode);
  for (let i = premier; i <= dernier; i++) {
    const dz = i * decor.periode - partie.distance;
    const cote = i % 2 ? 1 : -1;
    const x = cote * (BORD + 34 + (Math.abs(i) % 3) * 14);
    const n = decor.sprites ? decor.sprites.length : 1;
    const sprite = decor.sprites ? decor.sprites[((Math.floor(i / 2) % n) + n) % n] : decor.sprite;
    elements.push({
      dz,
      dessin: () => {
        ctx.save();
        ctx.globalAlpha = opacite(dz);
        spriteMonde(ctx, sprite, x, 0, dz, camX, decor.echelle);
        ctx.restore();
      },
    });
  }
}

function dessinerJoueur(ctx, partie, camX) {
  const j = partie.joueur;
  const base = partie.theme.personnage;
  const immobile = ["intro", "arrivee", "portail"].includes(partie.phase);
  const frame = !j.auSol ? "saut" : immobile ? "course1" : Math.floor(partie.distance / 18) % 2 ? "course2" : "course1";
  const largeur = tailleMonde(`${base}_course1`).l;
  ombre(ctx, j.x, 0, camX, largeur * Math.max(0.5, 1 - j.y / 80), 0.35);
  ctx.save();
  if (j.invincible > 0) ctx.globalAlpha = 0.45 + 0.25 * Math.sin(partie.temps * 8);
  spriteMonde(ctx, `${base}_${frame}`, j.x, j.y, 0, camX);
  ctx.restore();
}

/** Pétales de lavande et confettis qui tombent pendant le bonus. */
function dessinerPetales(ctx, t) {
  const couleurs = ["#B39DDB", "#9575CD", "#F4F4FF", "#FFC0DA"];
  for (let i = 0; i < 26; i++) {
    const x = (i * 97 + Math.sin(t + i) * 20 + t * 14) % L;
    const y = (i * 53 + t * (30 + (i % 5) * 8)) % H;
    ctx.fillStyle = couleurs[i % couleurs.length];
    ctx.fillRect(Math.round(x), Math.round(y), 3, 2);
  }
}

/** Arrivée du bonus : cœurs qui montent et bouquet lancé en l'air. */
function dessinerArrivee(ctx, partie, camX) {
  const t = partie.tPhase;
  for (let i = 0; i < 6; i++) {
    const age = (t * 1.2 + i * 0.35) % 2;
    const p = projeter(VOIE * 0.3 + Math.sin(i * 2) * 14, 30 + age * 40, 30, camX);
    if (!p) continue;
    ctx.globalAlpha = Math.max(0, 1 - age / 2);
    dessinerSprite(ctx, "coeur", p.x, p.y, 2);
  }
  ctx.globalAlpha = 1;
  if (t > 0.6) {
    const u = Math.min(1, (t - 0.6) / 1.6);
    const p = projeter(-VOIE * 0.2 + u * 40, 20 + Math.sin(u * Math.PI) * 70, 5 + u * 60, camX);
    if (p) dessinerSprite(ctx, "bouquet", p.x - 12, p.y - 16, Math.max(1, p.s * 0.9));
  }
}

function dessinerHud(ctx, partie, lieu) {
  ctx.fillStyle = "rgba(11, 11, 43, .75)";
  ctx.fillRect(0, 0, L, 40);
  for (let i = 0; i < VIES_DEPART; i++) {
    dessinerSprite(ctx, i < partie.vies ? "coeur" : "coeurVide", 12 + i * 22, 12, 2);
  }
  texte(ctx, String(score(partie)).padStart(5, "0"), L - 60, 14, 12, "#FFE600", "right");

  const p = Math.min(1, partie.distance / partie.niveau.longueur);
  ctx.fillStyle = "rgba(11, 11, 43, .75)";
  ctx.fillRect(0, H - 40, L, 40);
  const niveau = partie.niveau.bonus === true ? "BONUS" : `${partie.niveau.id}/6`;
  texte(ctx, `${niveau} ${lieu.toUpperCase()}`, 12, H - 32, 7, "#F4F4FF");
  ctx.fillStyle = "#0B0B2B";
  ctx.fillRect(12, H - 18, L - 24, 8);
  ctx.fillStyle = partie.niveau.bonus === true ? "#FFE600" : "#2EF2FF";
  ctx.fillRect(14, H - 16, Math.round((L - 28) * p), 4);

  if (partie.banniere.t > 0) {
    ctx.fillStyle = "rgba(11, 11, 43, .8)";
    ctx.fillRect(0, 110, L, 84);
    texte(ctx, partie.banniere.haut, L / 2, 126, 16, "#FF2E88", "center");
    if (partie.banniere.bas) texte(ctx, partie.banniere.bas, L / 2, 160, 12, "#2EF2FF", "center");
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
const SEUIL_GLISSE = 24;           // px écran pour qu'un geste compte comme un glissé
const DUREE_TAP = 350;             // ms

/** Lance une partie dans le conteneur plein écran. onFin(partie) est appelé à la fin. */
export function lancerJeu({ conteneur, canvas, levels, onFin }) {
  const ctx = canvas.getContext("2d");
  const partie = creerPartie(levels);
  const entree = { saut: false, gauche: false, droite: false, choix: null };
  let geste = null;
  let echelleRendu = 1;
  let precedent = null;
  let reserve = 0;
  let idFrame = 0;
  let actif = true;

  function redimensionner() {
    const echelleCss = Math.min(window.innerWidth / L, window.innerHeight / H);
    const dpr = window.devicePixelRatio || 1;
    echelleRendu = Math.max(1, Math.min(3, Math.round(echelleCss * dpr)));
    canvas.width = L * echelleRendu;
    canvas.height = H * echelleRendu;
    canvas.style.width = `${Math.floor(L * echelleCss)}px`;
    canvas.style.height = `${Math.floor(H * echelleCss)}px`;
  }

  /** Coordonnées d'un événement dans la zone de jeu logique (360 x 640). */
  function pointLogique(ev) {
    const r = canvas.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * L, y: ((ev.clientY - r.top) / r.height) * H };
  }

  // Gestes : glisser gauche/droite = voie, glisser haut ou toucher = saut. Au quiz : toucher une réponse.
  function debut(ev) {
    if (ev.target.closest && ev.target.closest("button")) return;
    ev.preventDefault();
    if (partie.pause) {
      partie.pause = false;
      precedent = null;
      return;
    }
    if (partie.phase === "quiz") {
      const { x, y } = pointLogique(ev);
      const choix = reponseTouchee(x, y);
      if (choix >= 0) entree.choix = choix;
      return;
    }
    geste = { x: ev.clientX, y: ev.clientY, t: performance.now(), fait: false };
  }
  function mouvement(ev) {
    if (!geste || geste.fait) return;
    const dx = ev.clientX - geste.x;
    const dy = ev.clientY - geste.y;
    if (Math.abs(dx) > SEUIL_GLISSE && Math.abs(dx) > Math.abs(dy)) {
      entree[dx < 0 ? "gauche" : "droite"] = true;
      geste.fait = true;
    } else if (dy < -SEUIL_GLISSE) {
      entree.saut = true;
      geste.fait = true;
    }
  }
  function fin() {
    if (geste && !geste.fait && performance.now() - geste.t < DUREE_TAP) entree.saut = true;
    geste = null;
  }
  function clavier(ev) {
    const reponse = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[ev.code];
    if (reponse !== undefined && partie.phase === "quiz") {
      entree.choix = reponse;
      return;
    }
    const action = { ArrowLeft: "gauche", KeyA: "gauche", ArrowRight: "droite", KeyD: "droite",
      Space: "saut", ArrowUp: "saut", KeyW: "saut", Enter: "saut" }[ev.code];
    if (!action) return;
    ev.preventDefault();
    if (ev.repeat) return;
    if (partie.pause) {
      partie.pause = false;
      precedent = null;
      return;
    }
    entree[action] = true;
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
        entree.saut = entree.gauche = entree.droite = false;
        entree.choix = null;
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

  const ecouteurs = [
    [window, "resize", redimensionner],
    [conteneur, "pointerdown", debut],
    [window, "pointermove", mouvement],
    [window, "pointerup", fin],
    [window, "pointercancel", fin],
    [window, "keydown", clavier],
    [document, "visibilitychange", visibilite],
  ];

  function arreter() {
    actif = false;
    cancelAnimationFrame(idFrame);
    for (const [cible, type, f] of ecouteurs) cible.removeEventListener(type, f);
  }

  redimensionner();
  for (const [cible, type, f] of ecouteurs) cible.addEventListener(type, f);
  idFrame = requestAnimationFrame(boucle);

  return { partie, arreter };
}
