// Musique rétro (chiptune) générée en code avec WebAudio : aucun fichier audio.
// Deux morceaux en boucle : "jeu" (entraînant, do majeur) et "godzilla" (sombre, ré mineur).
// Le son ne démarre qu'après un geste de l'utilisateur (règle des navigateurs).
// Le choix "muet" est retenu sur le téléphone.

const CLE_MUET = "level31.muet";

// Notes : "C5", "F#4", "Bb3"... ; "." = silence ; "-" = la note précédente continue.
const NOTES = { C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11 };
function frequence(nom) {
  const m = /^([A-G][#b]?)(\d)$/.exec(nom);
  const midi = (Number(m[2]) + 1) * 12 + NOTES[m[1]];
  return 440 * 2 ** ((midi - 69) / 12);
}

const MORCEAUX = {
  jeu: {
    tempo: 150, // croches par minute x 2 (8 pas par mesure)
    melodie: [
      "E5 G5 C6 G5 E5 G5 A5 G5", "E5 C5 E5 A5 G5 E5 C5 D5",
      "F5 A5 C6 A5 F5 A5 G5 F5", "D5 G5 B5 D6 B5 G5 F5 D5",
      "E5 - G5 E5 C6 - B5 A5", "A5 - E5 C5 E5 - D5 C5",
      "F5 - A5 F5 C6 - A5 F5", "G5 - D5 B4 G5 F5 E5 D5",
    ],
    basse: ["C3", "A2", "F2", "G2", "C3", "A2", "F2", "G2"],
    batterie: { kick: [0, 4], caisse: [2, 6], charley: [0, 1, 2, 3, 4, 5, 6, 7] },
    timbre: "square",
  },
  godzilla: {
    tempo: 170,
    melodie: [
      "D5 . F5 D5 A5 . G5 F5", "E5 . F5 E5 D5 . C5 A4",
      "Bb4 D5 F5 . E5 D5 C5 D5", "C5 E5 G5 . A5 . G5 E5",
      "D5 D5 . D5 F5 . E5 D5", "A5 . A5 G5 F5 E5 D5 C5",
      "Bb4 . D5 . F5 . Bb5 A5", "A5 G5 F5 E5 D5 . A4 .",
    ],
    basse: ["D2", "D2", "Bb1", "C2", "D2", "A1", "Bb1", "A1"],
    batterie: { kick: [0, 3, 4, 6], caisse: [2, 6], charley: [0, 1, 2, 3, 4, 5, 6, 7] },
    timbre: "sawtooth",
  },
};

let ctx = null;
let maitre = null;
let bruit = null;
let minuterie = null;
let morceau = null;
let pas = 0;
let prochainPas = 0;
let muet = localStorage.getItem(CLE_MUET) === "1";

function preparer() {
  if (ctx) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  ctx = new Ctx();
  maitre = ctx.createGain();
  maitre.gain.value = muet ? 0 : 0.14;
  maitre.connect(ctx.destination);
  // Bruit blanc pour la batterie
  bruit = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const d = bruit.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

function note(freq, debut, duree, type, volume) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(volume, debut);
  g.gain.exponentialRampToValueAtTime(0.001, debut + duree);
  o.connect(g).connect(maitre);
  o.start(debut);
  o.stop(debut + duree + 0.02);
}

function kick(debut) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(140, debut);
  o.frequency.exponentialRampToValueAtTime(40, debut + 0.12);
  g.gain.setValueAtTime(0.9, debut);
  g.gain.exponentialRampToValueAtTime(0.001, debut + 0.15);
  o.connect(g).connect(maitre);
  o.start(debut);
  o.stop(debut + 0.16);
}

function souffle(debut, duree, volume, frequenceFiltre) {
  const s = ctx.createBufferSource();
  s.buffer = bruit;
  const f = ctx.createBiquadFilter();
  f.type = "highpass";
  f.frequency.value = frequenceFiltre;
  const g = ctx.createGain();
  g.gain.setValueAtTime(volume, debut);
  g.gain.exponentialRampToValueAtTime(0.001, debut + duree);
  s.connect(f).connect(g).connect(maitre);
  s.start(debut);
  s.stop(debut + duree);
}

/** Programme les notes un peu à l'avance (méthode classique de séquenceur WebAudio). */
function programmer() {
  const m = MORCEAUX[morceau];
  const dureePas = 60 / m.tempo;
  while (prochainPas < ctx.currentTime + 0.12) {
    const mesure = Math.floor(pas / 8) % m.melodie.length;
    const i = pas % 8;
    const notes = m.melodie[mesure].split(" ");
    const n = notes[i];
    if (n !== "." && n !== "-") {
      let longueur = 1;
      while (notes[i + longueur] === "-") longueur++;
      note(frequence(n), prochainPas, dureePas * longueur * 0.9, m.timbre, 0.22);
    }
    // Basse : la fondamentale, en croches avec un saut d'octave
    const basse = frequence(m.basse[mesure]) * (i % 4 === 2 ? 2 : 1);
    note(basse, prochainPas, dureePas * 0.8, "triangle", 0.5);
    if (m.batterie.kick.includes(i)) kick(prochainPas);
    if (m.batterie.caisse.includes(i)) souffle(prochainPas, 0.12, 0.35, 1500);
    if (m.batterie.charley.includes(i)) souffle(prochainPas, 0.03, 0.12, 7000);
    pas++;
    prochainPas += dureePas;
  }
}

/** Lance un morceau ("jeu" ou "godzilla"). À appeler depuis un clic ou un toucher. */
export function jouerMusique(nom) {
  preparer();
  if (!ctx) return;
  ctx.resume();
  arreterMusique();
  morceau = nom;
  pas = 0;
  prochainPas = ctx.currentTime + 0.05;
  minuterie = setInterval(programmer, 25);
}

export function arreterMusique() {
  if (minuterie) clearInterval(minuterie);
  minuterie = null;
}

/** Met la musique en pause (onglet caché) ou la relance. */
export function suspendreMusique(oui) {
  if (!ctx) return;
  if (oui) ctx.suspend();
  else ctx.resume();
}

export function estMuet() {
  return muet;
}

export function basculerMuet() {
  muet = !muet;
  localStorage.setItem(CLE_MUET, muet ? "1" : "0");
  if (maitre) maitre.gain.value = muet ? 0 : 0.14;
  return muet;
}
