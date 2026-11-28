// Moteur du runner en fausse 3D : le personnage court vers le fond de l'écran
// sur 3 voies. Glisser à gauche ou à droite change de voie, toucher fait sauter.
// La logique (creerPartie, avancer) ne touche pas au DOM : on peut la tester dans Node.
//
// Repère du monde : x = latéral (0 = voie du milieu), y = hauteur, z = distance
// parcourue (les motifs des niveaux utilisent z, appelé "x" dans levels.js).

import { dessinerSprite, tailleSprite, tailleMonde, infoSprite } from "./sprites.js";
import { dessinerDecor } from "./decors.js";
import { pourPolicePixel } from "./pixel.js";
import { THEMES } from "./themes.js";
import { POINTS, VIES_DEPART, detailsVides, total, bonusVitesse } from "./scoring.js";

export const L = 360;              // zone de jeu logique
export const H = 640;

// Caméra
const HORIZON = 250;               // ordonnée de l'horizon à l'écran
const FOCALE = 250;
const CAMERA_Y = 104;              // hauteur de la caméra
const Z_JOUEUR = 100;              // distance caméra -> joueur
const VISIBLE = 950;               // profondeur visible devant le joueur
const BROUILLARD = 250;            // les objets apparaissent en fondu sur cette profondeur

// Piste
export const VOIE = 40;            // largeur d'une voie
const BORD = VOIE * 1.5 + 8;       // demi-largeur de la route
const BANDE = 40;                  // longueur des bandes du sol

// Physique
const GRAVITE = 900;
const VITESSE_SAUT = 250;          // saut d'environ 35 de haut, 0,55 s en l'air
const VITESSE_LATERALE = VOIE / 0.12;
const TAMPON_SAUT = 0.12;
const INVINCIBLE = 1.5;
const DUREE_INTRO_MAX = 8;         // la carte de début de niveau se ferme seule
const DUREE_FIN_NIVEAU = 2.5;
const EPAISSEUR = 7;               // profondeur de collision des objets et obstacles
const RECUL_DUREE = 0.35;          // après un choc : le personnage est repoussé...
const RECUL_VITESSE = 260;         // ... d'environ 45 en arrière (vitesse qui décroît)
const RECUL_SAUT = 150;            // petit sursaut pendant le recul
const SECOUSSE = 0.25;             // légère secousse de l'écran (2 px)

export const themeDe = (niveau) => THEMES[niveau.theme];

// ---------- État ----------

export function creerPartie(levels) {
  const partie = {
    levels,
    indexNiveau: 0,
    vies: VIES_DEPART,
    details: detailsVides(),
    phase: "intro",                // intro | course | finNiveau | fin
    victoire: false,
    pause: false,
    temps: 0,
    joueur: { voie: 0, x: 0, y: 0, vy: 0, auSol: true, invincible: 0 },
    recul: 0,
    secousse: 0,
    tampon: 0,
    textes: [],
    banniere: { t: 0 },
  };
  demarrerNiveau(partie);
  return partie;
}

function demarrerNiveau(partie) {
  const niveau = partie.levels[partie.indexNiveau];
  const theme = themeDe(niveau);
  partie.niveau = niveau;
  partie.theme = theme;
  partie.distance = 0;
  partie.tempsNiveau = 0;
  partie.phase = "intro";
  partie.attente = DUREE_INTRO_MAX;
  partie.tampon = 0;
  // Les objets et obstacles du thème sont utilisés à tour de rôle.
  const compteurs = { objet: 0, obstacle: 0 };
  partie.entites = niveau.motifs.map((m) => {
    const liste = m.type === "objet" ? theme.objets : theme.obstacles;
    const sprite = m.sprite || liste[compteurs[m.type]++ % liste.length];
    return { ...m, voie: m.voie ?? 0, sprite, pris: false, touche: false };
  });
}

export function score(partie) {
  return total(partie.details);
}

// ---------- Logique ----------

/** Avance la partie de dt secondes. entree = { saut, gauche, droite } (impulsions de cette étape). */
export function avancer(partie, dt, entree) {
  if (partie.phase === "fin" || partie.pause) return;
  partie.temps += dt;

  if (partie.phase === "intro") {
    partie.attente -= dt;
    if (entree.saut || partie.attente <= 0) partie.phase = "course";
    return;
  }

  const j = partie.joueur;
  partie.secousse = Math.max(0, partie.secousse - dt);
  if (partie.recul > 0) {
    // Recul après un choc : les commandes ne répondent pas, on glisse en arrière.
    partie.distance -= RECUL_VITESSE * (partie.recul / RECUL_DUREE) * dt;
    partie.recul = Math.max(0, partie.recul - dt);
    partie.tampon = 0;
  } else {
    partie.tampon = entree.saut ? TAMPON_SAUT : Math.max(0, partie.tampon - dt);
    if (entree.gauche) j.voie = Math.max(-1, j.voie - 1);
    if (entree.droite) j.voie = Math.min(1, j.voie + 1);
    const vitesse = partie.phase === "course" ? partie.niveau.vitesse : partie.niveau.vitesse * 0.5;
    partie.distance += vitesse * dt;
  }

  bougerJoueur(partie, dt);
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

function hauteurJoueur(partie) {
  return tailleMonde(`${partie.theme.personnage}_course1`).h;
}

function collisions(partie) {
  const j = partie.joueur;
  const hJoueur = hauteurJoueur(partie);
  for (const e of partie.entites) {
    const dz = e.x - partie.distance;
    if (dz < -EPAISSEUR) continue;
    if (dz > EPAISSEUR) break; // motifs triés par x
    if (e.pris || e.touche) continue;
    if (Math.abs(j.x - e.voie * VOIE) > VOIE * 0.6) continue;

    const t = tailleMonde(e.sprite);
    if (e.type === "objet") {
      const bas = hauteurObjet(e);
      const haut = bas + t.h;
      if (j.y < haut && j.y + hJoueur > bas + 4) {
        e.pris = true;
        partie.details.objets += POINTS.objet;
        partie.textes.push({ texte: `+${POINTS.objet}`, x: e.voie * VOIE, y: haut + 6, z: e.x, t: 0.6, couleur: "#FFE600" });
      }
    } else {
      const bloquant = infoSprite(e.sprite).bloquant;
      if ((bloquant || j.y < t.h - 3) && j.invincible <= 0) {
        e.touche = true;
        e.toucheA = partie.temps;
        partie.vies--;
        j.invincible = INVINCIBLE;
        partie.recul = RECUL_DUREE;
        partie.secousse = SECOUSSE;
        j.vy = Math.max(j.vy, RECUL_SAUT);
        j.auSol = false;
        partie.textes.push({ texte: "-1 VIE", x: e.voie * VOIE, y: t.h + 8, z: e.x, t: 0.6, couleur: "#FF2E88" });
        vibrer(80);
      }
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

// ---------- Projection ----------

/** Point du monde -> écran. dz = profondeur devant le joueur. Retourne null derrière la caméra. */
function projeter(x, y, dz, camX) {
  const z = dz + Z_JOUEUR;
  if (z < 20) return null;
  const s = FOCALE / z;
  return { x: L / 2 + (x - camX) * s, y: HORIZON + (CAMERA_Y - y) * s, s };
}

// ---------- Rendu ----------

export function dessiner(ctx, partie) {
  const theme = partie.theme;
  const camX = partie.joueur.x * 0.5; // la caméra suit le joueur à moitié : effet de profondeur
  ctx.save();
  if (partie.secousse > 0) ctx.translate(Math.round(Math.sin(partie.temps * 70) * 2), 0);
  dessinerDecor(ctx, theme.decor, HORIZON, camX, theme.palette);
  dessinerSol(ctx, partie, camX);

  // Tout ce qui est debout est trié du plus loin au plus proche.
  const elements = [];
  for (const e of partie.entites) {
    const dz = e.x - partie.distance;
    if (dz < -Z_JOUEUR + 25) continue;
    if (dz > VISIBLE) break;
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
  ctx.restore();
  dessinerHud(ctx, partie);
  if (partie.phase === "intro") dessinerCarteIntro(ctx, partie.niveau, partie.temps);
}

function dessinerSol(ctx, partie, camX) {
  const p = partie.theme.palette;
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
  // Brume à l'horizon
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
    spriteMonde(ctx, e.sprite, x, hauteurObjet(e) + flottement, dz, camX);
  } else if (e.touche) {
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

function ajouterDecorLateral(ctx, partie, camX, elements) {
  const decor = partie.theme.decorLateral;
  if (!decor) return;
  const premier = Math.ceil((partie.distance - Z_JOUEUR + 25) / decor.periode);
  const dernier = Math.floor((partie.distance + VISIBLE) / decor.periode);
  for (let i = premier; i <= dernier; i++) {
    const dz = i * decor.periode - partie.distance;
    const cote = i % 2 ? 1 : -1;
    const x = cote * (BORD + 34 + (i % 3) * 14);
    elements.push({
      dz,
      dessin: () => {
        ctx.save();
        ctx.globalAlpha = opacite(dz);
        const sprite = decor.sprites ? decor.sprites[((i % decor.sprites.length) + decor.sprites.length) % decor.sprites.length] : decor.sprite;
        spriteMonde(ctx, sprite, x, 0, dz, camX, decor.echelle);
        ctx.restore();
      },
    });
  }
}

function dessinerJoueur(ctx, partie, camX) {
  const j = partie.joueur;
  const base = partie.theme.personnage;
  const frame = !j.auSol ? "saut" : partie.phase === "intro" ? "course1"
    : Math.floor(partie.distance / 18) % 2 ? "course2" : "course1";
  const largeur = tailleMonde(`${base}_course1`).l;
  ombre(ctx, j.x, 0, camX, largeur * Math.max(0.5, 1 - j.y / 80), 0.35);
  ctx.save();
  // Invincibilité : transparence qui respire, pas de clignotement rapide.
  if (j.invincible > 0) ctx.globalAlpha = 0.45 + 0.25 * Math.sin(partie.temps * 8);
  spriteMonde(ctx, `${base}_${frame}`, j.x, j.y, 0, camX);
  ctx.restore();
}

function texte(ctx, chaine, x, y, taille, couleur, align = "left") {
  ctx.font = `${taille}px "Press Start 2P", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  ctx.fillStyle = "#0B0B2B";
  chaine = pourPolicePixel(chaine);
  ctx.fillText(chaine, x + 2, y + 2);
  ctx.fillStyle = couleur;
  ctx.fillText(chaine, x, y);
}

function dessinerHud(ctx, partie) {
  ctx.fillStyle = "rgba(11, 11, 43, .75)";
  ctx.fillRect(0, 0, L, 40);
  for (let i = 0; i < VIES_DEPART; i++) {
    dessinerSprite(ctx, i < partie.vies ? "coeur" : "coeurVide", 12 + i * 22, 12, 2);
  }
  texte(ctx, String(score(partie)).padStart(5, "0"), L - 60, 14, 12, "#FFE600", "right");

  const p = Math.min(1, partie.distance / partie.niveau.longueur);
  ctx.fillStyle = "rgba(11, 11, 43, .75)";
  ctx.fillRect(0, H - 40, L, 40);
  texte(ctx, `${partie.niveau.id}/6 ${partie.theme.lieu.toUpperCase()}`, 12, H - 32, 7, "#F4F4FF");
  ctx.fillStyle = "#0B0B2B";
  ctx.fillRect(12, H - 18, L - 24, 8);
  ctx.fillStyle = "#2EF2FF";
  ctx.fillRect(14, H - 16, Math.round((L - 28) * p), 4);

  if (partie.banniere.t > 0) {
    ctx.fillStyle = "rgba(11, 11, 43, .8)";
    ctx.fillRect(0, 110, L, 84);
    texte(ctx, partie.banniere.haut, L / 2, 126, 16, "#FF2E88", "center");
    texte(ctx, partie.banniere.bas, L / 2, 160, 12, "#2EF2FF", "center");
  }

  if (partie.pause) {
    ctx.fillStyle = "rgba(11, 11, 43, .85)";
    ctx.fillRect(0, 0, L, H);
    texte(ctx, "PAUSE", L / 2, 260, 20, "#FFE600", "center");
    texte(ctx, "TOUCHE POUR REPRENDRE", L / 2, 304, 9, "#F4F4FF", "center");
  }
}

// ---------- Carte de début de niveau ----------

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
  const theme = themeDe(niveau);
  ctx.fillStyle = "rgba(11, 11, 43, .9)";
  ctx.fillRect(0, 0, L, H);
  ctx.strokeStyle = "#2EF2FF";
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 52, L - 24, H - 104);

  texte(ctx, `NIVEAU ${niveau.id}`, L / 2, 70, 18, "#FF2E88", "center");
  texte(ctx, theme.titre, L / 2, 100, 10, "#2EF2FF", "center");
  texte(ctx, theme.lieu.toUpperCase(), L / 2, 118, 8, "#F4F4FF", "center");

  // Portrait du personnage, de face
  const portrait = `${theme.personnage}_face`;
  dessinerSprite(ctx, portrait, L / 2 - 36, 138, 4);

  let y = 262;
  texte(ctx, "À RAMASSER", L / 2, y, 9, "#FFE600", "center");
  rangeeIcones(ctx, theme.objets, y + 18, 34);
  y += 92;
  texte(ctx, "À ÉVITER", L / 2, y, 9, "#FF2E88", "center");
  rangeeIcones(ctx, theme.obstacles, y + 18, 40, (s) => (infoSprite(s).bloquant ? "ESQUIVE" : "SAUTE"));
  y += 108;
  if (theme.bonus) {
    dessinerSprite(ctx, theme.bonus.sprite, L / 2 - 90, y - 4, 1.6);
    texte(ctx, theme.bonus.texte, L / 2 + 10, y + 6, 9, "#FFE600", "center");
    texte(ctx, "+200 ET UN NIVEAU SECRET", L / 2 + 10, y + 22, 6, "#F4F4FF", "center");
  } else if (niveau.id === 1) {
    texte(ctx, "GLISSE < >  CHANGER DE VOIE", L / 2, y + 2, 7, "#F4F4FF", "center");
    texte(ctx, "TOUCHE  SAUTER", L / 2, y + 20, 7, "#F4F4FF", "center");
  }
  // Invitation qui respire doucement (pas de clignotement rapide)
  ctx.save();
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(temps * 3);
  texte(ctx, "TOUCHE POUR JOUER", L / 2, H - 82, 10, "#FFE600", "center");
  ctx.restore();
}

// ---------- Boucle et entrées (navigateur) ----------

const PAS = 1 / 120;
const SEUIL_GLISSE = 24;           // px écran pour qu'un geste compte comme un glissé
const DUREE_TAP = 350;             // ms

/** Lance une partie dans le conteneur plein écran. onFin(partie) est appelé à la fin. */
export function lancerJeu({ conteneur, canvas, levels, onFin }) {
  const ctx = canvas.getContext("2d");
  const partie = creerPartie(levels);
  const entree = { saut: false, gauche: false, droite: false };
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

  // Gestes : glisser gauche/droite = voie, glisser haut ou toucher = saut.
  function debut(ev) {
    if (ev.target.closest && ev.target.closest("button")) return;
    ev.preventDefault();
    if (partie.pause) {
      partie.pause = false;
      precedent = null;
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
