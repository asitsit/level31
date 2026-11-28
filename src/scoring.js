// Règles de score (README, section 4.3) et score maximum théorique.
// Ce fichier est utilisé par le jeu ET par l'API (plafond de validation) :
// il ne doit dépendre d'aucune fonction du navigateur.

import { LEVELS } from "./levels.js";

export const POINTS = {
  objet: 10,
  niveau: 100,
  bonneReponse: 100,
  vitesseParSeconde: 1,
  vitesseMax: 20,
  vie: 200,
  bague: 200,
  confetti: 10,
  confettisMax: 10,
};

export const VIES_DEPART = 3;
export const QUESTIONS_PAR_NIVEAU = 2;

/** Détail vide d'une partie, rempli par le moteur au fil du jeu. */
export function detailsVides() {
  return { objets: 0, niveaux: 0, quiz: 0, vitesse: 0, vies: 0, bague: 0, confettis: 0 };
}

export function total(details) {
  return Object.values(details).reduce((somme, v) => somme + v, 0);
}

/** Bonus vitesse : +1 par seconde entière sous le temps cible, plafonné. */
export function bonusVitesse(tempsCible, tempsReel) {
  const secondes = Math.floor(tempsCible - tempsReel);
  return Math.max(0, Math.min(POINTS.vitesseMax, secondes * POINTS.vitesseParSeconde));
}

function nbObjets(niveau) {
  return niveau.motifs.filter((m) => m.type === "objet").length;
}

/** Score d'une partie parfaite, calculé uniquement à partir des données. */
export function scoreMaximum(levels = LEVELS) {
  let max = 0;
  for (const niveau of levels) {
    if (niveau.bonus === true) continue; // les mini-niveaux sont comptés via leur déclencheur
    max += nbObjets(niveau) * POINTS.objet;
    max += POINTS.niveau;
    max += POINTS.vitesseMax;
    max += Math.min(QUESTIONS_PAR_NIVEAU, niveau.questions.length) * POINTS.bonneReponse;
    if (niveau.bonus) {
      const mini = levels.find((l) => l.id === niveau.bonus.niveauId);
      const confettis = mini ? Math.min(POINTS.confettisMax, nbObjets(mini)) : 0;
      max += niveau.bonus.points + confettis * POINTS.confetti;
    }
  }
  max += VIES_DEPART * POINTS.vie;
  return max;
}
