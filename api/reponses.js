// API des réponses à l'invitation ("Je viens" / "Je ne viens pas").
// GET  /api/reponses : prénoms de ceux qui viennent, et nombre de ceux qui ne viennent pas.
// POST /api/reponses : { playerId, name, vient } ; une réponse par prénom et par téléphone,
//                      qu'on peut changer (la dernière réponse compte).

import {
  UUID_RE, nettoyerNom, configurationManquante, lireCorps, envoyer, erreurServeur, supabase,
} from "./_commun.js";

const DELAI_ENTRE_ENVOIS_MS = 3000;
const NOM_MAX = 20; // un peu plus long que pour le jeu : "Marie-Charlotte", "Paul et Léa"

export default async function handler(req, res) {
  if (configurationManquante()) return envoyer(res, 500, { error: "Configuration serveur manquante." });
  try {
    if (req.method === "GET") return await lireReponses(res);
    if (req.method === "POST") return await repondre(req, res);
    res.setHeader("Allow", "GET, POST");
    return envoyer(res, 405, { error: "Méthode non autorisée." });
  } catch (err) {
    return erreurServeur(res, err, "La liste des réponses est");
  }
}

async function lireReponses(res) {
  const lignes = await supabase("reponses?select=name,vient&order=created_at.asc");
  const viennent = lignes.filter((l) => l.vient).map((l) => l.name);
  res.setHeader("Cache-Control", "public, s-maxage=5, stale-while-revalidate=10");
  return envoyer(res, 200, { viennent, nbViennent: viennent.length, nbAbsents: lignes.length - viennent.length });
}

async function repondre(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const corps = lireCorps(req);

  const playerId = String(corps.playerId || "");
  if (!UUID_RE.test(playerId)) return envoyer(res, 400, { error: "Identifiant invalide." });
  const name = nettoyerNom(corps.name, NOM_MAX);
  if (!name) return envoyer(res, 400, { error: `Prénom invalide : 1 à ${NOM_MAX} lettres, chiffres, espaces ou tirets.` });
  if (typeof corps.vient !== "boolean") return envoyer(res, 400, { error: "Réponse invalide." });
  const vient = corps.vient;

  // Limite de fréquence (par téléphone)
  const joueur = `player_id=eq.${playerId}`;
  const [dernier] = await supabase(`reponses?${joueur}&select=updated_at&order=updated_at.desc&limit=1`);
  if (dernier && Date.now() - Date.parse(dernier.updated_at) < DELAI_ENTRE_ENVOIS_MS) {
    return envoyer(res, 429, { error: "Doucement ! Réessaie dans quelques secondes." });
  }

  // Même prénom sur ce téléphone : on met à jour la réponse ("ilike" sans joker = majuscules ignorées)
  const [existante] = await supabase(`reponses?${joueur}&name=ilike.${encodeURIComponent(name)}&select=id`);
  const maintenant = new Date().toISOString();
  if (existante) {
    await supabase(`reponses?id=eq.${existante.id}`, "PATCH", { name, vient, updated_at: maintenant });
  } else {
    await supabase("reponses", "POST", { player_id: playerId, name, vient, updated_at: maintenant });
  }
  return envoyer(res, 200, { ok: true, vient, deja: Boolean(existante) });
}
