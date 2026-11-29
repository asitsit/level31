// Génère et télécharge le fichier calendrier (.ics) de la soirée, côté navigateur.

import { CONFIG } from "../config.js";

const pad = (n) => String(n).padStart(2, "0");

/** "19h30", "19h", "19:30" -> { h: 19, m: 30 }, sinon null (placeholder pas encore rempli). */
function lireHeure(texte) {
  const m = /^(\d{1,2})\s*[h:]\s*(\d{2})?$/i.exec(texte.trim());
  if (!m || Number(m[1]) > 23) return null;
  return { h: Number(m[1]), m: Number(m[2] || 0) };
}

/** Date au format iCalendar UTC : 20261215T183000Z */
const formatIcs = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

function echapper(texte) {
  return texte.replace(/\\/g, "\\\\").replace(/[,;]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
}

export function contenuIcs() {
  const heure = lireHeure(CONFIG.HEURE);
  const jour = CONFIG.DATE_ISO.replace(/-/g, "");
  let dates;
  if (heure) {
    // Paris est en UTC+1 en décembre (pas d'heure d'été).
    const debut = new Date(`${CONFIG.DATE_ISO}T${pad(heure.h)}:${pad(heure.m)}:00+01:00`);
    const fin = new Date(debut.getTime() + CONFIG.DUREE_HEURES * 3600 * 1000);
    dates = [`DTSTART:${formatIcs(debut)}`, `DTEND:${formatIcs(fin)}`];
  } else {
    const lendemain = new Date(`${CONFIG.DATE_ISO}T12:00:00Z`);
    lendemain.setUTCDate(lendemain.getUTCDate() + 1);
    dates = [`DTSTART;VALUE=DATE:${jour}`, `DTEND;VALUE=DATE:${lendemain.toISOString().slice(0, 10).replace(/-/g, "")}`];
  }
  const lignes = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//level31//FR",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:level31-${jour}@level31`,
    `DTSTAMP:${formatIcs(new Date())}`,
    ...dates,
    `SUMMARY:${echapper(`LEVEL 31 : les 31 ans de ${CONFIG.PRENOM}`)}`,
    `LOCATION:${echapper(`${CONFIG.BAR_NOM}, ${CONFIG.BAR_ADRESSE}`)}`,
    `DESCRIPTION:${echapper(CONFIG.BAR_MAPS_URL.startsWith("[") ? "Lieu bientôt annoncé sur le site." : `Itinéraire : ${CONFIG.BAR_MAPS_URL}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lignes.join("\r\n") + "\r\n";
}

export function telechargerIcs() {
  const blob = new Blob([contenuIcs()], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = "level31.ics";
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
