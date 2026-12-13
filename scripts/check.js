// Vérifications automatiques (sans navigateur) : `npm run check`.
// 1. Un robot joue toute la partie (6 niveaux, bonus, quiz) : chaque niveau doit être
//    faisable sans choc, et une partie parfaite doit donner exactement le score maximum.
// 2. Les règles : choc (vie perdue, recul), retour du bonus, joueur passif.
// 3. Le nettoyage des prénoms de l'API.

import { LEVELS, GODZILLA } from "../src/levels.js";
import { creerPartie, avancer, score, VOIE, vitesseActuelle, metres } from "../src/engine.js";
import { scoreMaximum, VIES_DEPART } from "../src/scoring.js";
import { infoSprite } from "../src/sprites.js";
import { nettoyerNom } from "../api/scores.js";

let echecs = 0;
const verifier = (ok, message) => {
  console.log(`${ok ? "OK  " : "ÉCHEC"} ${message}`);
  if (!ok) echecs++;
};
const PAS = 1 / 120;

// ---------- Robot joueur ----------

const estBloquant = () => false; // tous les obstacles se sautent

/** Une voie est dangereuse si un obstacle à esquiver y arrive bientôt. */
function voieDangereuse(partie, voie, avant = 70) {
  return partie.entites.some((e) => !e.touche && estBloquant(e) && e.voie === voie
    && e.x - partie.distance > -12 && e.x - partie.distance < avant);
}

/** Un obstacle (quel qu'il soit) est juste devant, dans cette voie : on attend pour y passer. */
function voieOccupee(partie, voie) {
  const avant = Math.max(25, vitesseActuelle(partie) * 0.3); // le changement de voie prend ~0,12 s
  const devant = (x) => x - partie.distance > -12 && x - partie.distance < avant;
  return partie.entites.some((e) => e.type === "obstacle" && !e.touche && e.voie === voie && devant(e.x))
    // Mode Godzilla : une voie où le monstre a affiché une alerte est à éviter, comme le ferait un joueur
    || (partie.evenements || []).some((ev) => !ev.impact && ev.voie === voie && ev.x - partie.distance > -12);
}

function decider(partie) {
  const entree = { saut: false, gauche: false, droite: false, choix: null };
  const phase = partie.phase;
  if (["intro", "souvenir", "victoire"].includes(phase)) entree.saut = true;
  if (phase === "quiz") {
    const q = partie.quiz;
    if (!q.fini && q.retour <= 0) entree.choix = q.questions[q.index].bonne;
  }
  if (phase !== "course" || partie.recul > 0) return entree;

  const j = partie.joueur;
  // 1. Choisir la voie : celle du prochain objet, sans foncer dans un obstacle à esquiver
  const cible = partie.entites.find((e) => e.type === "objet" && !e.pris && e.x - partie.distance > 8);
  let voulue = cible && cible.x - partie.distance < 300 ? cible.voie : j.voie;
  const alerte = (v) => (partie.evenements || []).some((ev) => !ev.impact && ev.voie === v);
  if (alerte(voulue)) voulue = alerte(j.voie) ? [-1, 0, 1].find((v) => !alerte(v)) ?? j.voie : j.voie;
  if (voieDangereuse(partie, voulue)) voulue = [-1, 0, 1].find((v) => !voieDangereuse(partie, v)) ?? voulue;
  if (voieDangereuse(partie, j.voie) || voulue !== j.voie) {
    const pas = Math.sign(voulue - j.voie) || (j.voie === 1 ? -1 : 1);
    if (!voieDangereuse(partie, j.voie + pas, 30) && !voieOccupee(partie, j.voie + pas)) entree[pas < 0 ? "gauche" : "droite"] = true;
  }
  // 2. Sauter quand un obstacle à sauter ou un objet en l'air arrive dans la voie
  const avance = vitesseActuelle(partie) * 0.27;
  for (const e of partie.entites) {
    const dz = e.x - partie.distance;
    if (dz < 0 || dz > avance || e.pris || e.touche) continue;
    if (Math.abs(j.x - e.voie * VOIE) > VOIE * 0.6) continue;
    if (e.type === "obstacle" || (e.type === "objet" && e.y)) {
      if (j.auSol) entree.saut = true;
    }
  }
  return entree;
}

/** Robot qui reste dans la voie du milieu et saute chaque obstacle : tout doit être franchissable. */
function deciderSauteur(partie) {
  const entree = decider(partie);
  entree.gauche = entree.droite = false;
  if (partie.phase === "course" && partie.recul <= 0) {
    const avance = partie.niveau.vitesse * 0.27;
    entree.saut = partie.joueur.auSol && partie.entites.some((e) => e.type === "obstacle" && e.voie === 0
      && e.x - partie.distance >= 0 && e.x - partie.distance <= avance);
  }
  return entree;
}

function jouer({ robot = true, sauteur = false, alea = () => 0.42, max = 120 * 60 * 20 } = {}) {
  const partie = creerPartie(LEVELS, { alea });
  const journal = { chocsParNiveau: {}, bonusVisite: false, retourDistance: null, bagueDistance: null };
  for (let i = 0; i < max && partie.phase !== "fin"; i++) {
    const avant = { phase: partie.phase, vies: partie.vies, niveau: partie.niveau.id };
    avancer(partie, PAS, !robot ? {} : sauteur ? deciderSauteur(partie) : decider(partie));
    if (partie.vies < avant.vies) journal.chocsParNiveau[avant.niveau] = (journal.chocsParNiveau[avant.niveau] || 0) + 1;
    if (avant.phase === "course" && partie.phase === "portail") journal.bagueDistance = partie.distance;
    if (partie.niveau.bonus) journal.bonusVisite = true;
    if (avant.niveau === "mariage" && partie.niveau.id === 5) journal.retourDistance = partie.distance;
  }
  return { partie, journal };
}

// ---------- 1. Partie parfaite ----------

const { partie, journal } = jouer();
verifier(partie.phase === "fin" && partie.victoire, "le robot termine les 6 niveaux");
verifier(Object.keys(journal.chocsParNiveau).length === 0, `aucun choc (${JSON.stringify(journal.chocsParNiveau)})`);
verifier(journal.bonusVisite, "la bague ouvre le bonus mariage");
verifier(journal.retourDistance !== null && Math.abs(journal.retourDistance - journal.bagueDistance) < 1,
  `retour au niveau 5 à l'endroit de la bague (${Math.round(journal.bagueDistance)} -> ${Math.round(journal.retourDistance)})`);
const max = scoreMaximum(LEVELS);
console.log("     détail :", JSON.stringify(partie.details));
verifier(score(partie) === max, `partie parfaite = score maximum théorique (${score(partie)} / ${max})`);
const duree = partie.temps;
console.log(`     durée de la partie du robot : ${Math.floor(duree / 60)} min ${Math.round(duree % 60)} s`
  + " (il répond tout de suite et passe les cartes au plus vite)");

{
  const { partie: p, journal: j } = jouer({ sauteur: true });
  verifier(p.victoire && Object.keys(j.chocsParNiveau).length === 0,
    `tous les obstacles se sautent : sans changer de voie, 6 niveaux sans choc (${JSON.stringify(j.chocsParNiveau)})`);
}

// ---------- Mode infini (niveau Godzilla) ----------
{
  let graine = 7;
  const alea = () => ((graine = (graine * 9301 + 49297) % 233280) / 233280);
  const p = creerPartie([GODZILLA], { alea });
  let maxEntites = 0;
  let chocs = 0;
  const impacts = { laser: 0, pied: 0 };
  const quartiers = new Set();
  for (let i = 0; i < 120 * 240 && p.phase !== "fin"; i++) {
    const vies = p.vies;
    const avant = new Set(p.evenements?.filter((e) => e.impact));
    avancer(p, PAS, decider(p));
    if (p.vies < vies) chocs++;
    for (const e of p.evenements || []) if (e.impact && !avant.has(e)) impacts[e.type]++;
    quartiers.add(p.quartier);
    maxEntites = Math.max(maxEntites, p.entites.length);
  }
  verifier(impacts.laser > 5 && impacts.pied > 5, `Godzilla : le monstre attaque (${impacts.laser} lasers, ${impacts.pied} coups de pied)`);
  verifier(p.viesMax === 1, "Godzilla : une seule vie");
  verifier(quartiers.size === 1 && quartiers.has(2), "Godzilla : décor du pont tout le long, sans annonce");
  console.log(`     Godzilla, 4 min de robot : ${metres(p.distance)} m, vitesse ${Math.round(vitesseActuelle(p))}, ${chocs} choc(s), ${score(p)} pts`);
  verifier(p.phase === "course" && chocs === 0, "Godzilla : le robot court 4 minutes sans choc (tout reste franchissable)");
  verifier(maxEntites < 120, `Godzilla : la piste se renouvelle sans s'accumuler (au plus ${maxEntites} éléments en mémoire)`);
  verifier(vitesseActuelle(p) > GODZILLA.vitesse + 50, "Godzilla : la vitesse augmente avec la distance");
  verifier(p.details.paliers > 0 && p.details.objets > 0, `Godzilla : points des objets (${p.details.objets}) et des paliers (${p.details.paliers})`);
}

{
  // Plusieurs tirages de piste différents : 5 minutes à 350 sans choc à chaque fois
  const echecs = [];
  for (const g0 of [1, 2, 3, 4, 5, 6, 8, 9]) {
    let g = g0;
    const p = creerPartie([GODZILLA], { alea: () => ((g = (g * 9301 + 49297) % 233280) / 233280) });
    for (let i = 0; i < 120 * 300 && (p.phase === "intro" || p.phase === "course"); i++) avancer(p, PAS, decider(p));
    if (p.vies < 1) echecs.push(`graine ${g0} à ${metres(p.distance)} m`);
  }
  verifier(echecs.length === 0, `Godzilla : 8 tirages de piste, 5 min chacun, aucun piège impossible${echecs.length ? " (" + echecs.join(", ") + ")" : ""}`);
}

// ---------- 2. Règles ----------

{
  // Un choc : -1 vie, recul, puis la course reprend.
  const p = creerPartie(LEVELS);
  avancer(p, PAS, { saut: true });
  let i = 0;
  while (p.vies === VIES_DEPART && i++ < 120 * 30) avancer(p, PAS, {});
  const auChoc = p.distance;
  for (let k = 0; k < 42; k++) avancer(p, PAS, {});
  const apresRecul = p.distance;
  for (let k = 0; k < 120; k++) avancer(p, PAS, {});
  verifier(p.vies === VIES_DEPART - 1 && apresRecul < auChoc - 30 && p.distance > auChoc,
    `choc : -1 vie, recul de ${Math.round(auChoc - apresRecul)}, puis la course reprend`);
}
{
  // Un joueur qui ne touche à rien : la partie se termine quand même (game over).
  const { partie: p } = jouer({ robot: false });
  verifier(p.phase === "fin" && !p.victoire, `joueur passif : game over au niveau ${p.niveau.id}, ${score(p)} pts`);
}
{
  // Le tirage du quiz : 2 questions par niveau, aucune au niveau 6.
  const p = creerPartie(LEVELS, { alea: Math.random });
  const nb = Object.fromEntries(Object.entries(p.questions).map(([id, qs]) => [id, qs.length]));
  verifier(nb[1] === 2 && nb[4] === 2 && nb[5] === 2 && nb[6] === 0, `questions tirées par niveau : ${JSON.stringify(nb)}`);
}

// ---------- 3. Prénoms ----------
verifier(nettoyerNom("  Zoé  ") === "Zoé", "prénom avec accent et espaces autour");
verifier(nettoyerNom("Jean-Marc") === "Jean-Marc", "prénom avec tiret");
verifier(nettoyerNom("Anne   Sophie") === "Anne Sophie", "espaces multiples réduits");
verifier(nettoyerNom("") === null, "prénom vide refusé");
verifier(nettoyerNom("Abcdefghijklm") === null, "13 caractères refusés");
verifier(nettoyerNom("<script>") === null, "caractères spéciaux refusés");
verifier(nettoyerNom(42) === null, "type non texte refusé");

console.log(echecs ? `\n${echecs} échec(s)` : "\nTout est bon.");
process.exit(echecs ? 1 : 0);
