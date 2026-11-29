// API du classement (fonction serverless Vercel).
// GET  /api/scores : top 10, état de clôture.
// POST /api/scores : enregistre un score, garde le meilleur par joueur.
// Le navigateur ne parle jamais directement à Supabase : seule cette API
// connaît la clé service_role (variable d'environnement Vercel).

import { CONFIG } from "../config.js";
import { scoreMaximum } from "../src/scoring.js";

const SCORE_MAX = scoreMaximum();
const CLOTURE = Date.parse(CONFIG.CLOTURE_ISO);
const DELAI_ENTRE_ENVOIS_MS = 5000;
const DETAILS_MAX_OCTETS = 1024;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOM_RE = /^[\p{L}\p{M}\p{N} -]+$/u;

export default async function handler(req, res) {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return envoyer(res, 500, { error: "Configuration serveur manquante." });
  }
  try {
    if (req.method === "GET") return await lireClassement(res);
    if (req.method === "POST") return await enregistrer(req, res);
    res.setHeader("Allow", "GET, POST");
    return envoyer(res, 405, { error: "Méthode non autorisée." });
  } catch (err) {
    console.error(err);
    // Seul le code HTTP de Supabase est exposé (aide au diagnostic), jamais le message.
    const code = err.statut ? ` (code ${err.statut})` : " (réseau)";
    return envoyer(res, 502, { error: `Classement indisponible pour le moment${code}.` });
  }
}

async function lireClassement(res) {
  const scores = await supabase("scores?select=name,score&order=score.desc,updated_at.asc&limit=10");
  res.setHeader("Cache-Control", "public, s-maxage=5, stale-while-revalidate=10");
  return envoyer(res, 200, { scores, closed: estClos(), closesAt: CONFIG.CLOTURE_ISO });
}

async function enregistrer(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const corps = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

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

/** Supprime les caractères de contrôle et les espaces superflus, puis vérifie le format. */
export function nettoyerNom(brut) {
  if (typeof brut !== "string") return null;
  const nom = brut
    .normalize("NFC")
    .replace(/[\p{Cc}\p{Cf}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  const longueur = [...nom].length;
  if (longueur < 1 || longueur > 12 || !NOM_RE.test(nom)) return null;
  return nom;
}

function estClos() {
  return Date.now() > CLOTURE;
}

function envoyer(res, statut, donnees) {
  res.status(statut).json(donnees);
}

function entetes(extra = {}) {
  const cle = process.env.SUPABASE_SERVICE_ROLE_KEY.trim();
  const base = { apikey: cle, "Content-Type": "application/json", ...extra };
  // Nouvelles clés Supabase (sb_secret_...) : uniquement dans "apikey", refusées en Bearer.
  // Anciennes clés service_role (JWT) : aussi en Bearer.
  if (!cle.startsWith("sb_")) base.Authorization = `Bearer ${cle}`;
  return base;
}

function erreurSupabase(message, statut) {
  const err = new Error(`Supabase ${message}`);
  err.statut = statut;
  return err;
}

/** Tolère une URL collée avec un "/" final ou "/rest/v1". */
function urlSupabase() {
  return process.env.SUPABASE_URL.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
}

async function supabase(chemin, methode = "GET", corps) {
  const reponse = await fetch(`${urlSupabase()}/rest/v1/${chemin}`, {
    method: methode,
    headers: entetes({ Prefer: "return=minimal" }),
    body: corps ? JSON.stringify(corps) : undefined,
  });
  if (!reponse.ok) throw erreurSupabase(`${methode} ${reponse.status} : ${await reponse.text()}`, reponse.status);
  return methode === "GET" ? reponse.json() : null;
}

async function compter(chemin) {
  const reponse = await fetch(`${urlSupabase()}/rest/v1/${chemin}`, {
    method: "HEAD",
    headers: entetes({ Prefer: "count=exact" }),
  });
  if (!reponse.ok) throw erreurSupabase(`HEAD ${reponse.status}`, reponse.status);
  const plage = reponse.headers.get("content-range") || "*/0"; // ex. "0-4/5" ou "*/0"
  return Number(plage.split("/")[1]) || 0;
}
