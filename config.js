// Informations de la soirée : le seul fichier à modifier pour les infos pratiques.
// Ce fichier est public (lu par le navigateur et par l'API) : aucune clé secrète ici.

export const CONFIG = {
  PRENOM: "[PRÉNOM]",
  DATE_TEXTE: "Mardi 15 décembre 2026",
  DATE_ISO: "2026-12-15",          // jour de la soirée, pour le fichier calendrier
  HEURE: "[HEURE]",                // format "19h30" : sinon l'événement calendrier dure toute la journée
  DUREE_HEURES: 4,                 // durée de l'événement dans le calendrier
  BAR_NOM: "[NOM DU BAR]",
  BAR_ADRESSE: "[ADRESSE], Paris",
  BAR_MAPS_URL: "[LIEN GOOGLE MAPS]",
  WHATSAPP_URL: "[LIEN WHATSAPP]", // lien wa.me/336... (message pré-rempli) ou lien de groupe
  CLOTURE_ISO: "2026-12-15T18:00:00+01:00",
  LOT: "Un trophée imprimé en 3D pour le meilleur score.",
};
