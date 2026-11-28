// Page des infos pratiques : itinéraire, calendrier, réponse WhatsApp.

import { CONFIG } from "../config.js";
import { remplirConfig, sceneDiscrete } from "./commun.js";
import { telechargerIcs } from "./ics.js";

/** Lien wa.me : message pré-rempli. Lien de groupe : ouvert tel quel. */
function lienWhatsApp(message) {
  const url = CONFIG.WHATSAPP_URL;
  if (!/wa\.me|api\.whatsapp\.com/.test(url)) return url;
  return `${url}${url.includes("?") ? "&" : "?"}text=${encodeURIComponent(message)}`;
}

remplirConfig();
sceneDiscrete();
document.querySelector("#btn-maps").href = CONFIG.BAR_MAPS_URL;
document.querySelector("#btn-ics").addEventListener("click", telechargerIcs);
document.querySelector("#btn-oui").href = lienWhatsApp(`Je viens à LEVEL 31 le ${CONFIG.DATE_TEXTE.toLowerCase()} !`);
document.querySelector("#btn-non").href = lienWhatsApp("Je ne pourrai pas venir à LEVEL 31, désolé !");
