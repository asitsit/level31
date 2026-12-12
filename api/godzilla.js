// API du classement Godzilla (mode infini), séparé du classement du concours.
// GET  /api/godzilla : top 10 { name, score, distance }.
// POST /api/godzilla : { playerId, name, score, distance, details } ; chaque partie est une ligne.
// Pas de plafond fixe (le mode est infini) : le score doit rester plausible pour la distance.

import {
  UUID_RE, nettoyerNom, configurationManquante, lireCorps, envoyer, erreurServeur, supabase, compter,
} from "./_commun.js";

const DELAI_ENTRE_ENVOIS_MS = 5000;
const DISTANCE_MAX = 300000;        // mètres : bien au-delà de ce qu'une partie peut atteindre
const DETAILS_MAX_OCTETS = 512;

/**
 * Score maximum plausible pour une distance (en mètres) : environ 1 objet tous les 4 m
 * au mieux (+10) et +100 tous les 200 m, avec une large marge.
 */
export function scorePlausible(distance) {
  return Math.ceil(distance * 3 + (distance / 200) * 100 + 200);
}

export default async function handler(req, res) {
  if (configurationManquante()) return envoyer(res, 500, { error: "Configuration serveur manquante." });
  try {
    if (req.method === "GET") return await lireClassement(res);
    if (req.method === "POST") return await enregistrer(req, res);
    res.setHeader("Allow", "GET, POST");
    return envoyer(res, 405, { error: "Méthode non autorisée." });
  } catch (err) {
    return erreurServeur(res, err, "Classement Godzilla");
  }
}

async function lireClassement(res) {
  const scores = await supabase("godzilla?select=name,score,distance&order=score.desc,created_at.asc&limit=10");
  res.setHeader("Cache-Control", "public, s-maxage=5, stale-while-revalidate=10");
  return envoyer(res, 200, { scores });
}

async function enregistrer(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const corps = lireCorps(req);

  const playerId = String(corps.playerId || "");
  if (!UUID_RE.test(playerId)) return envoyer(res, 400, { error: "Identifiant de joueur invalide." });
  const name = nettoyerNom(corps.name);
  if (!name) return envoyer(res, 400, { error: "Prénom invalide : 1 à 12 lettres, chiffres, espaces ou tirets." });

  const { score, distance } = corps;
  if (!Number.isInteger(distance) || distance < 0 || distance > DISTANCE_MAX) {
    return envoyer(res, 400, { error: "Distance invalide." });
  }
  if (!Number.isInteger(score) || score < 0 || score > scorePlausible(distance)) {
    return envoyer(res, 400, { error: "Score invalide." });
  }
  const details = corps.details ?? null;
  if (details !== null && (typeof details !== "object" || Array.isArray(details))) {
    return envoyer(res, 400, { error: "Détails invalides." });
  }
  if (Buffer.byteLength(JSON.stringify(details)) > DETAILS_MAX_OCTETS) {
    return envoyer(res, 400, { error: "Détails trop volumineux." });
  }

  // Limite de fréquence (par téléphone)
  const joueur = `player_id=eq.${playerId}`;
  const [dernier] = await supabase(`godzilla?${joueur}&select=created_at&order=created_at.desc&limit=1`);
  if (dernier && Date.now() - Date.parse(dernier.created_at) < DELAI_ENTRE_ENVOIS_MS) {
    return envoyer(res, 429, { error: "Doucement ! Réessaie dans quelques secondes." });
  }

  // Ancien record de ce prénom sur ce téléphone, pour dire "nouveau record"
  const [precedent] = await supabase(
    `godzilla?${joueur}&name=ilike.${encodeURIComponent(name)}&select=score&order=score.desc&limit=1`);
  const record = !precedent || score > precedent.score;
  const best = precedent ? Math.max(precedent.score, score) : score;

  await supabase("godzilla", "POST", { player_id: playerId, name, score, distance, details });
  const rank = (await compter(`godzilla?select=id&score=gt.${score}`)) + 1;
  return envoyer(res, 200, { ok: true, rank, score, best, record });
}
