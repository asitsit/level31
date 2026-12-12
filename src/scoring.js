// Règles de score (README, section 4.3) et score maximum théorique.
// Ce fichier est utilisé par le jeu ET par l'API (plafond de validation) :
// il ne doit dépendre d'aucune fonction du navigateur.

import { LEVELS } from "./levels.js";

export const POINTS = {
  objet: 10,
  niveau: 100,
  bonneReponse: 100,
  vitesseMax: 20,          // bonus "sans faute" de chaque niveau...
  vitesseParChoc: 5,       // ... diminué de 5 par obstacle percuté
  vie: 200,
  bague: 200,
  confetti: 10,            // objets du bonus mariage (confettis, champagne)
  confettisMax: 10,
  palier: 100,             // mode infini : tous les 200 M
};

export const VIES_DEPART = 3;
export const QUESTIONS_PAR_NIVEAU = 2;

/** Détail vide d'une partie, rempli par le moteur au fil du jeu. */
export function detailsVides() {
  return { objets: 0, niveaux: 0, quiz: 0, vitesse: 0, vies: 0, bague: 0, confettis: 0, paliers: 0 };
}

export function total(details) {
  return Object.values(details).reduce((somme, v) => somme + (typeof v === "number" ? v : 0), 0);
}

/** Bonus de fin de niveau : +20, moins 5 par choc. */
export function bonusVitesse(chocs) {
  return Math.max(0, POINTS.vitesseMax - chocs * POINTS.vitesseParChoc);
}

/** Questions utilisables (celles marquées aConfirmer sont écartées tant qu'elles ne sont pas validées). */
export function questionsValides(niveau) {
  return (niveau.questions || []).filter((q) => !q.aConfirmer);
}

export function nbQuestions(niveau) {
  return Math.min(QUESTIONS_PAR_NIVEAU, questionsValides(niveau).length);
}

function nbObjets(niveau) {
  return niveau.motifs.filter((m) => m.type === "objet" && !m.bague).length;
}

/** Score d'une partie parfaite, calculé uniquement à partir des données. */
export function scoreMaximum(levels = LEVELS) {
  let max = 0;
  for (const niveau of levels) {
    if (niveau.bonus === true) continue; // le mini-niveau est compté via la bague
    max += nbObjets(niveau) * POINTS.objet;
    max += POINTS.niveau + POINTS.vitesseMax;
    max += nbQuestions(niveau) * POINTS.bonneReponse;
    if (niveau.motifs.some((m) => m.bague)) {
      max += POINTS.bague;
      const mini = levels.find((l) => l.id === niveau.bonus?.niveauId);
      if (mini) max += Math.min(POINTS.confettisMax, nbObjets(mini)) * POINTS.confetti;
    }
  }
  max += VIES_DEPART * POINTS.vie;
  return max;
}
