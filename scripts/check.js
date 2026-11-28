// Vérifications automatiques (sans navigateur) : `npm run check`.
// 1. Un robot joue chaque niveau : tous les obstacles doivent être évitables
//    et tous les objets ramassables avec les voies et les sauts du moteur.
// 2. Le nettoyage des prénoms de l'API.
// 3. Le score maximum théorique.

import { LEVELS } from "../src/levels.js";
import { creerPartie, avancer, score, VOIE } from "../src/engine.js";
import { scoreMaximum, POINTS, VIES_DEPART } from "../src/scoring.js";
import { nettoyerNom } from "../api/scores.js";

let echecs = 0;
const verifier = (ok, message) => {
  console.log(`${ok ? "OK  " : "ÉCHEC"} ${message}`);
  if (!ok) echecs++;
};

// ---------- 1. Robot joueur ----------
// Il se place dans la voie du prochain objet, et saute quand un obstacle ou
// un objet en l'air arrive dans sa voie (~0,27 s avant, le milieu du saut).
function jouer(levels) {
  const partie = creerPartie(levels);
  const pas = 1 / 120;
  const traites = new Set();
  for (let i = 0; i < 120 * 60 * 10 && partie.phase !== "fin"; i++) {
    const entree = { saut: false, gauche: false, droite: false };
    if (partie.phase === "intro") entree.saut = true; // ferme la carte de début de niveau
    if (partie.phase === "course") {
      const j = partie.joueur;
      const cible = partie.entites.find((e) => e.type === "objet" && !e.pris && e.x - partie.distance > 10);
      if (cible && cible.x - partie.distance < 260) {
        if (cible.voie < j.voie) entree.gauche = true;
        if (cible.voie > j.voie) entree.droite = true;
      }
      const avance = partie.niveau.vitesse * 0.27;
      for (const e of partie.entites) {
        const dz = e.x - partie.distance;
        if (dz < 0 || dz > avance || traites.has(e)) continue;
        if (Math.abs(j.x - e.voie * VOIE) > VOIE * 0.6) continue;
        if (e.type === "obstacle" || e.y) {
          traites.add(e);
          if (j.auSol) entree.saut = true;
        }
      }
    }
    avancer(partie, pas, entree);
  }
  return partie;
}

const partie = jouer(LEVELS);
const objetsTotal = LEVELS.reduce((n, l) => n + l.motifs.filter((m) => m.type === "objet").length, 0);
verifier(partie.victoire, `le robot termine les ${LEVELS.length} niveau(x)`);
verifier(partie.vies === VIES_DEPART, `aucune vie perdue (${partie.vies}/${VIES_DEPART})`);
verifier(partie.details.objets === objetsTotal * POINTS.objet,
  `tous les objets ramassés (${partie.details.objets / POINTS.objet}/${objetsTotal})`);
console.log("     détail :", JSON.stringify(partie.details), "total", score(partie));

// Un joueur qui ne saute jamais perd des vies mais le jeu ne plante pas.
const passif = creerPartie(LEVELS);
for (let i = 0; i < 120 * 60 * 5 && passif.phase !== "fin"; i++) avancer(passif, 1 / 120, {});
verifier(passif.phase === "fin", `joueur passif : partie finie (victoire=${passif.victoire}, vies=${passif.vies})`);

// Un choc fait perdre une vie et fait reculer le joueur, puis il repart.
{
  const p = creerPartie(LEVELS);
  avancer(p, 1 / 120, { saut: true });
  let i = 0;
  while (p.vies === VIES_DEPART && i++ < 120 * 30) avancer(p, 1 / 120, {});
  const auChoc = p.distance;
  for (let k = 0; k < 42; k++) avancer(p, 1 / 120, {});
  const apresRecul = p.distance;
  for (let k = 0; k < 120; k++) avancer(p, 1 / 120, {});
  verifier(p.vies === VIES_DEPART - 1 && apresRecul < auChoc - 30 && p.distance > auChoc,
    `choc : -1 vie, recul de ${Math.round(auChoc - apresRecul)}, puis la course reprend`);
}

// ---------- 2. Prénoms ----------
verifier(nettoyerNom("  Zoé  ") === "Zoé", "prénom avec accent et espaces autour");
verifier(nettoyerNom("Jean-Marc") === "Jean-Marc", "prénom avec tiret");
verifier(nettoyerNom("Anne   Sophie") === "Anne Sophie", "espaces multiples réduits");
verifier(nettoyerNom("") === null, "prénom vide refusé");
verifier(nettoyerNom("Abcdefghijklm") === null, "13 caractères refusés");
verifier(nettoyerNom("<script>") === null, "caractères spéciaux refusés");
verifier(nettoyerNom(42) === null, "type non texte refusé");

// ---------- 3. Score maximum ----------
const max = scoreMaximum(LEVELS);
const attendu = objetsTotal * 10 + LEVELS.length * (100 + 20) + LEVELS.filter((l) => l.questions.length).length * 200 + 600;
verifier(max === attendu, `score maximum théorique = ${max}`);
verifier(score(partie) <= max, "la partie du robot ne dépasse pas le plafond");

console.log(echecs ? `\n${echecs} échec(s)` : "\nTout est bon.");
process.exit(echecs ? 1 : 0);
