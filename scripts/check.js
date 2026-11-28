// Vérifications automatiques (sans navigateur) : `npm run check`.
// 1. Un robot joue chaque niveau : tous les obstacles doivent être évitables
//    et tous les objets ramassables avec les sauts du moteur.
// 2. Le nettoyage des prénoms de l'API.
// 3. Le score maximum théorique.

import { LEVELS } from "../src/levels.js";
import { creerPartie, avancer, score } from "../src/engine.js";
import { scoreMaximum, POINTS, VIES_DEPART } from "../src/scoring.js";
import { nettoyerNom } from "../api/scores.js";

let echecs = 0;
const verifier = (ok, message) => {
  console.log(`${ok ? "OK  " : "ÉCHEC"} ${message}`);
  if (!ok) echecs++;
};

// ---------- 1. Robot joueur ----------
// Il anticipe le prochain motif : saute ~0,28 s avant un obstacle ou un objet en
// hauteur, et maintient le saut pour les objets hauts (y >= 80).
function jouer(levels) {
  const partie = creerPartie(levels);
  const pas = 1 / 120;
  let maintenir = 0;
  const traites = new Set();
  for (let i = 0; i < 120 * 60 * 10 && partie.phase !== "fin"; i++) {
    let impulsion = false;
    if (partie.phase === "course") {
      const avance = partie.niveau.vitesse * 0.28;
      for (const e of partie.entites) {
        const ecart = e.x - partie.distance;
        if (ecart < 0 || traites.has(e)) continue;
        const enHauteur = e.type === "obstacle" || (e.y || 0) >= 40;
        if (!enHauteur) continue;
        if (ecart <= avance) {
          traites.add(e);
          if (partie.joueur.auSol) {
            impulsion = true;
            maintenir = (e.y || 0) >= 80 ? 0.3 : 0;
          }
        }
        break;
      }
    }
    avancer(partie, pas, { appuye: impulsion || maintenir > 0, impulsion });
    maintenir = Math.max(0, maintenir - pas);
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
for (let i = 0; i < 120 * 60 * 5 && passif.phase !== "fin"; i++) avancer(passif, 1 / 120, { appuye: false, impulsion: false });
verifier(passif.phase === "fin", `joueur passif : partie finie (victoire=${passif.victoire}, vies=${passif.vies})`);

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
