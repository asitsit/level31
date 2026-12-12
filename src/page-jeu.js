// Page du mini game : démarrage, partie plein écran, fin de partie, classement.

import { CONFIG } from "../config.js";
import { LEVELS, GODZILLA } from "./levels.js";
import { lancerJeu, score, metres } from "./engine.js";
import { jouerMusique, arreterMusique, suspendreMusique, estMuet, basculerMuet } from "./audio.js";
import { remplirConfig, sceneDiscrete } from "./commun.js";
import { chargerClassement, envoyerScore, scoreEnAttente, chargerGodzilla, envoyerGodzilla } from "./leaderboard.js";

const $ = (sel) => document.querySelector(sel);

const LIBELLES = {
  objets: "Objets ramassés",
  niveaux: "Niveaux terminés",
  quiz: "Bonnes réponses",
  vitesse: "Bonus sans faute",
  vies: "Vies restantes",
  bague: "Bague",
  confettis: "Bonus mariage",
  paliers: "Paliers de 200 m",
};

const CLE_RECORD_GODZILLA = "level31.recordGodzilla";
let mode = "normal"; // "normal" (les 6 niveaux, classement) ou "godzilla" (mode infini, record local)

let derniereFin = null;

// ---------- Jeu ----------

function demarrer(nouveauMode = mode) {
  mode = nouveauMode;
  const conteneur = $("#jeu");
  conteneur.hidden = false;
  document.body.classList.add("en-jeu");
  const levels = mode === "godzilla" ? [GODZILLA] : LEVELS;
  const jeu = lancerJeu({ conteneur, canvas: $("#canvas"), levels, onFin: finDePartie });
  jouerMusique(mode === "godzilla" ? "godzilla" : "jeu");
  $("#btn-quitter").onclick = () => {
    jeu.arreter();
    fermerJeu();
  };
}

function fermerJeu() {
  arreterMusique();
  $("#jeu").hidden = true;
  document.body.classList.remove("en-jeu");
}

const CLE_PRENOM = "level31.prenom";

/** Tableau du détail du score. */
function remplirDetail(details, lignesEnPlus = []) {
  $("#fin-detail").replaceChildren(
    ...lignesEnPlus.concat(Object.entries(details).filter(([, v]) => v > 0).map(([cle, v]) => [LIBELLES[cle] || cle, `+${v}`]))
      .map(([libelle, valeur]) => {
        const tr = document.createElement("tr");
        tr.innerHTML = "<td></td><td></td>";
        tr.children[0].textContent = libelle;
        tr.children[1].textContent = valeur;
        return tr;
      })
  );
}

/** Phrase de fin du mode Godzilla, selon la distance parcourue (en mètres). */
const PHRASES_GODZILLA = [
  [100, () => "Croqué avant même d'avoir démarré !"],
  [500, () => "Le monstre n'a même pas eu besoin de viser."],
  [1000, (m) => `${m} m. La ville te remercie... un peu.`],
  [2000, (m) => `Héros du quartier : ${m} m !`],
  [4000, () => "La police te demande des autographes."],
  [8000, () => "Le monstre commence sérieusement à te respecter."],
  [Infinity, (m) => `Légende urbaine : ${m} m. Godzilla est jaloux.`],
];
function phraseGodzilla(m) {
  return PHRASES_GODZILLA.find(([limite]) => m < limite)[1](m);
}

/** Fin d'une partie Godzilla : score, distance, phrase drôle, record, classement Godzilla. */
function finGodzilla(partie) {
  const total = score(partie);
  const ancien = Number(localStorage.getItem(CLE_RECORD_GODZILLA) || 0);
  const record = total > ancien;
  if (record) localStorage.setItem(CLE_RECORD_GODZILLA, String(total));
  afficherRecordGodzilla();
rafraichirGodzilla();
  $("#fin-titre").textContent = "GODZILLA T'A EU !";
  $("#fin-score").textContent = total;
  const distance = metres(partie.distance);
  const phrase = $("#fin-phrase");
  phrase.textContent = phraseGodzilla(distance);
  phrase.hidden = false;
  remplirDetail({ objets: partie.details.objets, paliers: partie.details.paliers }, [["Distance", `${distance} m`]]);
  derniereFin = { godzilla: true, score: total, distance, details: { objets: partie.details.objets, paliers: partie.details.paliers } };
  preparerFormulaire("Enregistrer dans le classement Godzilla");
  $("#form-message").textContent = record
    ? `Nouveau record Godzilla sur ce téléphone : ${total} pts !`
    : `Ton record Godzilla sur ce téléphone reste ${ancien} pts.`;
  ouvrirPopup();
}

function afficherRecordGodzilla() {
  $("#record-godzilla").textContent = localStorage.getItem(CLE_RECORD_GODZILLA) || 0;
}

/** À chaque fin de partie : pop-up avec le score et la saisie du prénom. */
function finDePartie(partie) {
  fermerJeu();
  if (mode === "godzilla") return finGodzilla(partie);
  $("#fin-phrase").hidden = true;
  $("#bloc-nom").hidden = false;
  derniereFin = { score: score(partie), details: { ...partie.details, victoire: partie.victoire } };
  $("#fin-titre").textContent = partie.victoire ? "LEVEL 31 COMPLETE" : "GAME OVER";
  $("#fin-score").textContent = derniereFin.score;
  remplirDetail(partie.details);
  $("#form-message").textContent = "";
  preparerFormulaire("Enregistrer mon score");
  ouvrirPopup();
  if (!$("#champ-nom").value) $("#champ-nom").focus();
}

function preparerFormulaire(libelle) {
  $("#bloc-nom").hidden = false;
  const bouton = $("#btn-enregistrer");
  bouton.hidden = false;
  bouton.disabled = false;
  bouton.textContent = libelle;
  bouton.dataset.libelle = libelle;
  $("#btn-voir").hidden = true;
  const champ = $("#champ-nom");
  champ.disabled = false;
  champ.value = localStorage.getItem(CLE_PRENOM) || "";
}

function ouvrirPopup() {
  $("#popup-fin").hidden = false;
  document.body.classList.add("popup-ouverte");
}

function fermerPopup() {
  $("#popup-fin").hidden = true;
  document.body.classList.remove("popup-ouverte");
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
  localStorage.setItem(CLE_PRENOM, nom);
  const r = envoi.godzilla
    ? await envoyerGodzilla(nom, envoi.score, envoi.distance, envoi.details)
    : await envoyerScore(nom, envoi.score, envoi.details);
  if (r.ok && envoi.godzilla) {
    const rang = r.rank === 1 ? "1er" : `${r.rank}e`;
    message.textContent = r.record
      ? `Nouveau record Godzilla pour ${nom} : ${r.score} pts, ${rang} du classement Godzilla !`
      : `Partie enregistrée : ${r.score} pts, ${rang} du classement Godzilla. Record de ${nom} : ${r.best} pts.`;
    bouton.hidden = true;
    champ.disabled = true;
    $("#btn-voir").hidden = false;
    rafraichirGodzilla();
  } else if (r.ok) {
    const rang = r.rank === 1 ? "1er" : `${r.rank}e`;
    message.textContent = r.record
      ? `Nouveau record pour ${nom} : ${r.score} pts, ${rang} du classement !`
      : `Partie enregistrée : ${r.score} pts, ${rang} du classement. Le record de ${nom} reste ${r.best} pts.`;
    bouton.hidden = true;
    champ.disabled = true;
    $("#btn-voir").hidden = false;
    rafraichirClassement();
  } else {
    message.textContent = r.error;
    bouton.disabled = false;
    bouton.textContent = r.garde ? "Réessayer" : bouton.dataset.libelle || "Enregistrer mon score";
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

async function rafraichirGodzilla() {
  const liste = $("#top-godzilla");
  try {
    const { scores } = await chargerGodzilla();
    if (!scores.length) {
      liste.innerHTML = `<li class="vide">Personne n'a encore affronté le monstre.</li>`;
      return;
    }
    liste.replaceChildren(
      ...scores.map((s) => {
        const li = document.createElement("li");
        li.innerHTML = `<span class="nom"></span><span class="dist"></span><span class="pts"></span>`;
        li.querySelector(".nom").textContent = s.name;
        li.querySelector(".dist").textContent = `${s.distance} m`;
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
$("#btn-start").addEventListener("click", () => demarrer("normal"));
$("#btn-godzilla").addEventListener("click", () => demarrer("godzilla"));

// Bouton son : coupe ou remet la musique (choix retenu sur le téléphone)
function afficherSon() {
  const b = $("#btn-son");
  b.classList.toggle("muet", estMuet());
  b.setAttribute("aria-label", estMuet() ? "Remettre la musique" : "Couper la musique");
}
$("#btn-son").addEventListener("click", () => {
  basculerMuet();
  afficherSon();
});
afficherSon();
document.addEventListener("visibilitychange", () => suspendreMusique(document.hidden));
afficherRecordGodzilla();
$("#btn-rejouer").addEventListener("click", () => {
  fermerPopup();
  demarrer();
});
$("#btn-fermer").addEventListener("click", fermerPopup);
$("#btn-voir").addEventListener("click", () => {
  fermerPopup();
  (mode === "godzilla" ? $(".carte-godzilla") : $("#classement")).scrollIntoView({ block: "start" });
});
$("#form-score").addEventListener("submit", enregistrer);
compteARebours();
rafraichirClassement();
