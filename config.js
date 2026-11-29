// Informations de la soirée : le seul fichier à modifier pour les infos pratiques.
// Ce fichier est public (lu par le navigateur et par l'API) : aucune clé secrète ici.

export const CONFIG = {
  PRENOM: "[PRÉNOM]",
  DATE_TEXTE: "Mardi 15 décembre 2026",
  DATE_ISO: "2026-12-15",          // jour de la soirée, pour le fichier calendrier
  HEURE: "19h",                   // format "19h30" : sinon l'événement calendrier dure toute la journée
  DUREE_HEURES: 4,                 // durée de l'événement dans le calendrier
  BAR_NOM: "Lieu à définir",
  BAR_ADRESSE: "[ADRESSE], Paris",
  BAR_MAPS_URL: "[LIEN GOOGLE MAPS]", // bouton "Itinéraire" caché tant qu'il reste entre crochets
  WHATSAPP_URL: "[LIEN WHATSAPP]", // facultatif : petit lien "Écris-moi sur WhatsApp" sous les réponses, caché tant qu'il reste entre crochets
  CLOTURE_ISO: "2026-12-15T18:00:00+01:00",
  LOT: "Un petit cadeau pour le gagnant !",
};
