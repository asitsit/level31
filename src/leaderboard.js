// Appels à l'API du classement + identifiant joueur + score en attente (hors ligne).

const CLE_JOUEUR = "level31.playerId";
const CLE_EN_ATTENTE = "level31.scoreEnAttente";

/** Identifiant aléatoire créé une fois par navigateur (garde le meilleur score par joueur). */
export function idJoueur() {
  let id = localStorage.getItem(CLE_JOUEUR);
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : uuidDeSecours();
    localStorage.setItem(CLE_JOUEUR, id);
  }
  return id;
}

// crypto.randomUUID n'existe qu'en HTTPS : utile pour tester en local sur un téléphone.
function uuidDeSecours() {
  const o = crypto.getRandomValues(new Uint8Array(16));
  o[6] = (o[6] & 0x0f) | 0x40;
  o[8] = (o[8] & 0x3f) | 0x80;
  const h = [...o].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Retourne { scores, closed, closesAt } ou lève une erreur. */
export async function chargerClassement() {
  const reponse = await fetch("/api/scores", { headers: { Accept: "application/json" } });
  if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
  return reponse.json();
}

/** Envoie un score. Retourne { ok, rank, best } ou { ok: false, error, garde }. */
export async function envoyerScore(name, score, details) {
  const corps = { playerId: idJoueur(), name, score, details };
  localStorage.setItem(CLE_EN_ATTENTE, JSON.stringify(corps));
  try {
    const reponse = await fetch("/api/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corps),
    });
    const donnees = await reponse.json().catch(() => ({}));
    if (reponse.ok) {
      localStorage.removeItem(CLE_EN_ATTENTE);
      return donnees;
    }
    // 4xx : refus définitif (sauf 429), inutile de garder le score pour réessayer.
    const garde = reponse.status >= 500 || reponse.status === 429;
    if (!garde) localStorage.removeItem(CLE_EN_ATTENTE);
    return { ok: false, error: donnees.error || "Enregistrement impossible.", garde };
  } catch {
    return { ok: false, error: "Pas de connexion. Ton score est gardé sur ce téléphone.", garde: true };
  }
}

export function scoreEnAttente() {
  try {
    return JSON.parse(localStorage.getItem(CLE_EN_ATTENTE));
  } catch {
    return null;
  }
}

// ---------- Classement Godzilla (mode infini), séparé du concours ----------

export async function chargerGodzilla() {
  const reponse = await fetch("/api/godzilla", { headers: { Accept: "application/json" } });
  if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
  return reponse.json();
}

/** Envoie une partie Godzilla. Retourne { ok, rank, score, best, record } ou { ok: false, error }. */
export async function envoyerGodzilla(name, score, distance, details) {
  try {
    const reponse = await fetch("/api/godzilla", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerId: idJoueur(), name, score, distance, details }),
    });
    const donnees = await reponse.json().catch(() => ({}));
    if (reponse.ok) return donnees;
    return { ok: false, error: donnees.error || "Enregistrement impossible." };
  } catch {
    return { ok: false, error: "Pas de connexion. Réessaie dans un instant." };
  }
}
