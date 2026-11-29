// API du classement (fonction serverless Vercel).
// GET  /api/scores : top 10, état de clôture.
// POST /api/scores : enregistre une partie (chaque partie est une ligne du classement).

import { CONFIG } from "../config.js";
import { scoreMaximum } from "../src/scoring.js";
import {
  UUID_RE, nettoyerNom, configurationManquante, lireCorps, envoyer, erreurServeur, supabase, compter,
} from "./_commun.js";

export { nettoyerNom };

const SCORE_MAX = scoreMaximum();
const CLOTURE = Date.parse(CONFIG.CLOTURE_ISO);
const DELAI_ENTRE_ENVOIS_MS = 5000;
const DETAILS_MAX_OCTETS = 1024;

export default async function handler(req, res) {
  if (configurationManquante()) return envoyer(res, 500, { error: "Configuration serveur manquante." });
  try {
    if (req.method === "GET") return await lireClassement(res);
    if (req.method === "POST") return await enregistrer(req, res);
    res.setHeader("Allow", "GET, POST");
    return envoyer(res, 405, { error: "Méthode non autorisée." });
  } catch (err) {
    return erreurServeur(res, err, "Classement");
  }
}

const estClos = () => Date.now() > CLOTURE;

async function lireClassement(res) {
  const scores = await supabase("scores?select=name,score&order=score.desc,updated_at.asc&limit=10");
  res.setHeader("Cache-Control", "public, s-maxage=5, stale-while-revalidate=10");
  return envoyer(res, 200, { scores, closed: estClos(), closesAt: CONFIG.CLOTURE_ISO });
}

async function enregistrer(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const corps = lireCorps(req);

  // 1. Clôture
  if (estClos()) return envoyer(res, 403, { error: "Le classement est clos. Rendez-vous au bar !" });

  // 2. Identifiant joueur
  const playerId = String(corps.playerId || "");
  if (!UUID_RE.test(playerId)) return envoyer(res, 400, { error: "Identifiant de joueur invalide." });

  // 3. Prénom
  const name = nettoyerNom(corps.name);
  if (!name) return envoyer(res, 400, { error: "Prénom invalide : 1 à 12 lettres, chiffres, espaces ou tirets." });

  // 4. Score
  const score = corps.score;
  if (!Number.isInteger(score) || score < 0 || score > SCORE_MAX) {
    return envoyer(res, 400, { error: "Score invalide." });
  }

  // 5. Détails
  const details = corps.details ?? null;
  if (details !== null && (typeof details !== "object" || Array.isArray(details))) {
    return envoyer(res, 400, { error: "Détails invalides." });
  }
  if (Buffer.byteLength(JSON.stringify(details)) > DETAILS_MAX_OCTETS) {
    return envoyer(res, 400, { error: "Détails trop volumineux." });
  }

  // 6. Limite de fréquence (par téléphone, tous prénoms confondus)
  const joueur = `player_id=eq.${playerId}`;
  const [dernier] = await supabase(`scores?${joueur}&select=last_submit_at&order=last_submit_at.desc&limit=1`);
  if (dernier && Date.now() - Date.parse(dernier.last_submit_at) < DELAI_ENTRE_ENVOIS_MS) {
    return envoyer(res, 429, { error: "Doucement ! Réessaie dans quelques secondes." });
  }

  // Chaque partie est une ligne du classement. On regarde seulement l'ancien record de ce
  // prénom sur ce téléphone pour dire "nouveau record" ("ilike" sans joker = majuscules ignorées).
  const [precedent] = await supabase(
    `scores?${joueur}&name=ilike.${encodeURIComponent(name)}&select=id,score&order=score.desc&limit=1`);
  const maintenant = new Date().toISOString();
  const record = !precedent || score > precedent.score;
  const best = precedent ? Math.max(precedent.score, score) : score;
  try {
    await supabase("scores", "POST", { player_id: playerId, name, score, details, last_submit_at: maintenant });
  } catch (err) {
    // Base pas encore migrée (index unique par prénom) : on garde alors le meilleur score.
    if (err.statut !== 409 || !precedent) throw err;
    const maj = record ? { score, details, updated_at: maintenant, last_submit_at: maintenant } : { last_submit_at: maintenant };
    await supabase(`scores?id=eq.${precedent.id}`, "PATCH", maj);
  }

  // Rang de cette partie dans le classement
  const rank = (await compter(`scores?select=id&score=gt.${score}`)) + 1;
  return envoyer(res, 200, { ok: true, rank, score, best, record });
}
