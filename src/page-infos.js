// Page des infos pratiques : itinéraire, calendrier, réponse à l'invitation.

import { CONFIG } from "../config.js";
import { remplirConfig, sceneDiscrete } from "./commun.js";
import { telechargerIcs } from "./ics.js";
import { idJoueur } from "./leaderboard.js";

const $ = (sel) => document.querySelector(sel);
const CLE_PRENOM = "level31.prenom"; // partagé avec le jeu

// ---------- Réponses "Je viens / Je ne viens pas" ----------

async function chargerReponses() {
  const liste = $("#liste-viennent");
  try {
    const reponse = await fetch("/api/reponses", { headers: { Accept: "application/json" } });
    if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
    const { viennent, nbViennent, nbAbsents } = await reponse.json();
    $("#nb-viennent").textContent = nbViennent;
    if (!viennent.length) {
      liste.innerHTML = `<li class="vide">Personne pour l'instant. Sois le premier !</li>`;
    } else {
      liste.replaceChildren(...viennent.map((nom) => {
        const li = document.createElement("li");
        li.textContent = nom;
        return li;
      }));
    }
    $("#nb-absents").textContent = nbAbsents
      ? `${nbAbsents} ${nbAbsents > 1 ? "personnes ne pourront pas venir" : "personne ne pourra pas venir"}.`
      : "";
  } catch {
    liste.innerHTML = `<li class="vide">Liste indisponible pour le moment.</li>`;
  }
}

async function repondre(ev) {
  ev.preventDefault();
  const vient = ev.submitter?.dataset.vient !== "non";
  const champ = $("#reponse-nom");
  const message = $("#reponse-message");
  const nom = champ.value.trim();
  if (!nom) {
    message.textContent = "Entre ton prénom pour répondre.";
    champ.focus();
    return;
  }
  const boutons = [...document.querySelectorAll("#form-reponse button")];
  boutons.forEach((b) => (b.disabled = true));
  message.textContent = "Envoi...";
  localStorage.setItem(CLE_PRENOM, nom);
  try {
    const reponse = await fetch("/api/reponses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerId: idJoueur(), name: nom, vient }),
    });
    const donnees = await reponse.json().catch(() => ({}));
    if (!reponse.ok) throw new Error(donnees.error || "Envoi impossible.");
    message.textContent = vient
      ? `C'est noté ${nom}, à mardi !`
      : `Dommage ${nom}, merci d'avoir prévenu.`;
    chargerReponses();
  } catch (err) {
    message.textContent = err.message.startsWith("HTTP") || err.message === "Failed to fetch"
      ? "Pas de connexion, réessaie dans un instant."
      : err.message;
  } finally {
    boutons.forEach((b) => (b.disabled = false));
  }
}

// ---------- Démarrage ----------

remplirConfig();
sceneDiscrete();
// Bouton "Itinéraire" : caché tant que le lien n'est pas renseigné dans config.js
if (CONFIG.BAR_MAPS_URL.startsWith("[")) $("#btn-maps").hidden = true;
else $("#btn-maps").href = CONFIG.BAR_MAPS_URL;
$("#btn-ics").addEventListener("click", telechargerIcs);
$("#reponse-nom").value = localStorage.getItem(CLE_PRENOM) || "";
$("#form-reponse").addEventListener("submit", repondre);

// Lien WhatsApp facultatif : affiché seulement s'il est renseigné dans config.js
if (CONFIG.WHATSAPP_URL && !CONFIG.WHATSAPP_URL.startsWith("[")) {
  const lien = $("#lien-whatsapp");
  lien.href = CONFIG.WHATSAPP_URL;
  lien.hidden = false;
}

chargerReponses();
