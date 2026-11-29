// Outils partagés par les fonctions de l'API (le "_" empêche Vercel d'en faire une route).
// Le navigateur ne parle jamais directement à Supabase : seule l'API connaît la clé
// secrète (variable d'environnement Vercel).

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOM_RE = /^[\p{L}\p{M}\p{N} -]+$/u;

/**
 * Supprime les caractères de contrôle et les espaces superflus, puis vérifie le format :
 * lettres (accents compris), chiffres, espaces et tirets, de 1 à `max` caractères.
 */
export function nettoyerNom(brut, max = 12) {
  if (typeof brut !== "string") return null;
  const nom = brut
    .normalize("NFC")
    .replace(/[\p{Cc}\p{Cf}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  const longueur = [...nom].length;
  if (longueur < 1 || longueur > max || !NOM_RE.test(nom)) return null;
  return nom;
}

export function configurationManquante() {
  return !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY;
}

export function lireCorps(req) {
  return typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
}

export function envoyer(res, statut, donnees) {
  res.status(statut).json(donnees);
}

/** Réponse 502 : seul le code HTTP de Supabase est exposé (aide au diagnostic), jamais le message. */
export function erreurServeur(res, err, quoi) {
  console.error(err);
  const code = err.statut ? ` (code ${err.statut})` : " (réseau)";
  return envoyer(res, 502, { error: `${quoi} indisponible pour le moment${code}.` });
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

/** Appel à l'interface REST de Supabase. GET renvoie les lignes, les autres méthodes rien. */
export async function supabase(chemin, methode = "GET", corps) {
  const reponse = await fetch(`${urlSupabase()}/rest/v1/${chemin}`, {
    method: methode,
    headers: entetes({ Prefer: "return=minimal" }),
    body: corps ? JSON.stringify(corps) : undefined,
  });
  if (!reponse.ok) throw erreurSupabase(`${methode} ${reponse.status} : ${await reponse.text()}`, reponse.status);
  return methode === "GET" ? reponse.json() : null;
}

/** Nombre de lignes correspondant au filtre (sans les télécharger). */
export async function compter(chemin) {
  const reponse = await fetch(`${urlSupabase()}/rest/v1/${chemin}`, {
    method: "HEAD",
    headers: entetes({ Prefer: "count=exact" }),
  });
  if (!reponse.ok) throw erreurSupabase(`HEAD ${reponse.status}`, reponse.status);
  const plage = reponse.headers.get("content-range") || "*/0"; // ex. "0-4/5" ou "*/0"
  return Number(plage.split("/")[1]) || 0;
}
