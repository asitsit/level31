// Quiz de fin de niveau : 2 questions tirées parmi le pool du niveau, réponses
// mélangées, 10 secondes par question. Le personnage continue de courir derrière.

import { POINTS, questionsValides, nbQuestions } from "./scoring.js";
import { L, texte, couperLignes } from "./cartes.js";

export const DUREE_QUESTION = 10;
const DUREE_RETOUR = 1;           // affichage de la bonne réponse

// Disposition des 3 réponses (zones tactiles larges, au pouce)
const REPONSES = { x: 16, y: 438, l: L - 32, h: 52, ecart: 10 };

function melanger(liste, alea) {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

/** Tire, au début de la partie, les questions de chaque niveau (réponses mélangées). */
export function tirerQuestions(levels, alea = Math.random) {
  const tirage = {};
  for (const niveau of levels) {
    const choisies = melanger(questionsValides(niveau), alea).slice(0, nbQuestions(niveau));
    tirage[niveau.id] = choisies.map((q) => {
      const ordre = melanger([0, 1, 2], alea);
      return { q: q.q, reponses: ordre.map((i) => q.reponses[i]), bonne: ordre.indexOf(q.bonne) };
    });
  }
  return tirage;
}

export function creerQuiz(questions) {
  return { questions, index: 0, t: 0, choix: null, retour: 0, fini: questions.length === 0 };
}

export function questionCourante(quiz) {
  return quiz.questions[quiz.index];
}

/** Avance le quiz. choix : index de la réponse touchée pendant cette étape, ou null. Retourne les points gagnés. */
export function avancerQuiz(quiz, dt, choix) {
  if (quiz.fini) return 0;
  if (quiz.retour > 0) {
    quiz.retour -= dt;
    if (quiz.retour <= 0) {
      quiz.index++;
      quiz.t = 0;
      quiz.choix = null;
      if (quiz.index >= quiz.questions.length) quiz.fini = true;
    }
    return 0;
  }
  quiz.t += dt;
  const q = questionCourante(quiz);
  if (choix !== null && choix !== undefined && choix >= 0 && choix < 3) {
    quiz.choix = choix;
    quiz.retour = DUREE_RETOUR;
    return choix === q.bonne ? POINTS.bonneReponse : 0;
  }
  if (quiz.t >= DUREE_QUESTION) {
    quiz.choix = -1; // temps écoulé : 0 point
    quiz.retour = DUREE_RETOUR;
  }
  return 0;
}

/** Quelle réponse se trouve au point (x, y) de la zone de jeu ? -1 si aucune. */
export function reponseTouchee(x, y) {
  for (let i = 0; i < 3; i++) {
    const top = REPONSES.y + i * (REPONSES.h + REPONSES.ecart);
    if (x >= REPONSES.x && x <= REPONSES.x + REPONSES.l && y >= top - 4 && y <= top + REPONSES.h + 4) return i;
  }
  return -1;
}

export function dessinerQuiz(ctx, quiz, temps) {
  if (quiz.fini) return;
  const q = questionCourante(quiz);
  // Panneau du bas
  ctx.fillStyle = "rgba(11, 11, 43, .92)";
  ctx.fillRect(0, 290, L, 350);
  ctx.fillStyle = "#2EF2FF";
  ctx.fillRect(0, 290, L, 2);

  texte(ctx, `QUESTION BONUS ${quiz.index + 1}/${quiz.questions.length}`, 16, 302, 8, "#FFE600");
  // Chrono : une barre qui se vide
  const reste = quiz.retour > 0 ? 0 : Math.max(0, 1 - quiz.t / DUREE_QUESTION);
  ctx.fillStyle = "#14143F";
  ctx.fillRect(16, 318, L - 32, 8);
  ctx.fillStyle = reste < 0.3 ? "#FF2E88" : "#2EF2FF";
  ctx.fillRect(16, 318, Math.round((L - 32) * reste), 8);

  ctx.font = "24px VT323, monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#F4F4FF";
  couperLignes(ctx, q.q, L - 32).slice(0, 4).forEach((ligne, i) => ctx.fillText(ligne, 16, 336 + i * 24));

  q.reponses.forEach((rep, i) => {
    const y = REPONSES.y + i * (REPONSES.h + REPONSES.ecart);
    let fond = "#FFE600", ombre = "#A89600", encre = "#0B0B2B";
    if (quiz.retour > 0) {
      if (i === q.bonne) { fond = "#7CFF3A"; ombre = "#3E9A1A"; }
      else if (i === quiz.choix) { fond = "#FF2E88"; ombre = "#A3185A"; encre = "#F4F4FF"; }
      else { fond = "#5A5E73"; ombre = "#34374A"; encre = "#C9CED6"; }
    }
    ctx.fillStyle = ombre;
    ctx.fillRect(REPONSES.x, y + 5, REPONSES.l, REPONSES.h);
    ctx.fillStyle = fond;
    ctx.fillRect(REPONSES.x, y, REPONSES.l, REPONSES.h);
    ctx.font = "26px VT323, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = encre;
    ctx.fillText(rep, L / 2, y + REPONSES.h / 2 + 1);
  });

  if (quiz.retour > 0) {
    const juste = quiz.choix === q.bonne;
    const message = juste ? "+100 !" : quiz.choix === -1 ? "TEMPS ÉCOULÉ" : "RATÉ";
    ctx.save();
    ctx.globalAlpha = Math.min(1, quiz.retour * 3);
    texte(ctx, message, L / 2, 250 - (1 - quiz.retour) * 16, 14, juste ? "#7CFF3A" : "#FF2E88", "center");
    ctx.restore();
  }
}
