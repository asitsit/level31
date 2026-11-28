// Page du mini game : démarrage, partie plein écran, fin de partie, classement.

import { CONFIG } from "../config.js";
import { LEVELS } from "./levels.js";
import { lancerJeu, score } from "./engine.js";
import { remplirConfig, sceneDiscrete } from "./commun.js";
import { chargerClassement, envoyerScore, scoreEnAttente } from "./leaderboard.js";

const $ = (sel) => document.querySelector(sel);

const LIBELLES = {
  objets: "Objets ramassés",
  niveaux: "Niveaux terminés",
  quiz: "Bonnes réponses",
  vitesse: "Bonus sans faute",
  vies: "Vies restantes",
  bague: "Bague",
  confettis: "Bonus mariage",
};

let derniereFin = null;

// ---------- Jeu ----------

function demarrer() {
  const conteneur = $("#jeu");
  conteneur.hidden = false;
  document.body.classList.add("en-jeu");
  const jeu = lancerJeu({ conteneur, canvas: $("#canvas"), levels: LEVELS, onFin: finDePartie });
  $("#btn-quitter").onclick = () => {
    jeu.arreter();
    fermerJeu();
  };
}

function fermerJeu() {
  $("#jeu").hidden = true;
  document.body.classList.remove("en-jeu");
}

function finDePartie(partie) {
  fermerJeu();
  derniereFin = { score: score(partie), details: { ...partie.details, victoire: partie.victoire } };
  $("#fin-titre").textContent = partie.victoire ? "LEVEL 31 COMPLETE" : "GAME OVER";
  $("#fin-score").textContent = derniereFin.score;
  $("#fin-detail").replaceChildren(
    ...Object.entries(partie.details)
      .filter(([, v]) => v > 0)
      .map(([cle, v]) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `<td></td><td>+${v}</td>`;
        tr.firstChild.textContent = LIBELLES[cle] || cle;
        return tr;
      })
  );
  $("#form-message").textContent = "";
  const bouton = $("#btn-enregistrer");
  bouton.disabled = false;
  bouton.textContent = "Enregistrer mon score";
  $("#depart").hidden = true;
  const fin = $("#fin");
  fin.hidden = false;
  fin.scrollIntoView({ block: "start" });
}

// ---------- Enregistrement du score ----------

async function enregistrer(ev) {
  ev.preventDefault();
  const champ = $("#champ-nom");
  const nom = champ.value.trim();
  const message = $("#form-message");
  if (!nom) {
    message.textContent = "Entre ton prénom pour enregistrer ton score.";
    champ.focus();
    return;
  }
  const envoi = derniereFin || scoreEnAttente();
  if (!envoi) return;
  const bouton = $("#btn-enregistrer");
  bouton.disabled = true;
  message.textContent = "Envoi...";
  const r = await envoyerScore(nom, envoi.score, envoi.details);
  if (r.ok) {
    message.textContent = r.best > envoi.score
      ? `Enregistré. Ton record reste ${r.best} pts (${r.rank}e).`
      : `Enregistré ! Tu es ${r.rank === 1 ? "1er" : `${r.rank}e`} du classement.`;
    rafraichirClassement();
  } else {
    message.textContent = r.error;
    bouton.disabled = false;
    bouton.textContent = r.garde ? "Réessayer" : "Enregistrer mon score";
  }
}

// ---------- Classement ----------

async function rafraichirClassement() {
  const liste = $("#top10");
  try {
    const { scores } = await chargerClassement();
    if (!scores.length) {
      liste.innerHTML = `<li class="vide">Aucun score pour l'instant. À toi de jouer !</li>`;
      return;
    }
    liste.replaceChildren(
      ...scores.map((s) => {
        const li = document.createElement("li");
        li.innerHTML = `<span class="nom"></span><span class="pts"></span>`;
        li.querySelector(".nom").textContent = s.name;
        li.querySelector(".pts").textContent = s.score;
        return li;
      })
    );
  } catch {
    liste.innerHTML = `<li class="vide">Classement indisponible.</li>`;
  }
}

function compteARebours() {
  const cible = Date.parse(CONFIG.CLOTURE_ISO);
  const el = $("#compte-rebours");
  let id = null;
  const maj = () => {
    const reste = cible - Date.now();
    if (reste <= 0) {
      el.parentElement.textContent = "Classement clos. Rendez-vous au bar !";
      clearInterval(id);
      return;
    }
    const j = Math.floor(reste / 86400000);
    const h = Math.floor((reste % 86400000) / 3600000);
    const m = Math.floor((reste % 3600000) / 60000);
    el.textContent = j > 0 ? `${j} j ${h} h ${m} min` : `${h} h ${m} min`;
  };
  maj();
  id = setInterval(maj, 30000);
}

// ---------- Démarrage ----------

remplirConfig();
sceneDiscrete();
$("#btn-start").addEventListener("click", demarrer);
$("#btn-rejouer").addEventListener("click", demarrer);
$("#form-score").addEventListener("submit", enregistrer);
compteARebours();
rafraichirClassement();
