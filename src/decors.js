// Arrière-plans des niveaux : tout ce qui est au-dessus de l'horizon (ciel, murs, bâtiments).
// Dessinés en rectangles "pixel" (blocs de 2 px) sur la zone logique de 360 px de large.
// `decalage` fait glisser légèrement le décor quand le joueur change de voie (parallaxe).

import { rampe, pourPolicePixel } from "./pixel.js";
import { dessinerSprite, boucheKaiju, VARIANTES_KAIJU } from "./sprites.js";

// Variante du kaïju affichée dans le niveau Godzilla (voir VARIANTES_KAIJU dans sprites.js)
let varianteKaiju = 0; // choix : n° 1 « Classique »
export function choisirKaiju(n) {
  varianteKaiju = n;
}

const L = 360;

function degrade(ctx, y0, y1, couleurs) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  couleurs.forEach((c, i) => g.addColorStop(i / (couleurs.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, L, y1 - y0);
}

/** Bloc ombré : face éclairée, côté droit sombre, arête claire en haut. */
function bloc(ctx, x, y, l, h, hex) {
  const r = rampe(hex);
  ctx.fillStyle = r.b; ctx.fillRect(x, y, l, h);
  ctx.fillStyle = r.l; ctx.fillRect(x, y, l, 2);
  ctx.fillStyle = r.s1; ctx.fillRect(x + l - 3, y, 3, h);
  ctx.fillStyle = r.o; ctx.fillRect(x, y + h - 1, l, 1);
}

function soleilRetro(ctx, cx, cy, rayon, haut, bas, horizon) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, L, horizon);
  ctx.clip();
  for (let y = -rayon; y < rayon; y += 2) {
    const p = (y + rayon) / (2 * rayon);
    if (y > 0 && Math.floor(y / 5) % 2 === 1) continue;
    const demi = Math.sqrt(rayon * rayon - y * y);
    ctx.fillStyle = p < 0.5 ? haut : bas;
    ctx.fillRect(Math.round(cx - demi), cy + y, Math.round(demi * 2), 2);
  }
  ctx.restore();
}

/** Disque en blocs de 2 px. */
function disque(ctx, cx, cy, r, c) {
  ctx.fillStyle = c;
  for (let y = -r; y <= r; y += 2) {
    const demi = Math.floor(Math.sqrt(r * r - y * y) / 2) * 2;
    ctx.fillRect(Math.round(cx - demi), Math.round(cy + y), demi * 2, 2);
  }
}

function nuage(ctx, x, y, e = 1) {
  ctx.fillStyle = "#FFF4EA";
  ctx.fillRect(x, y + 6 * e, 64 * e, 8 * e);
  ctx.fillRect(x + 10 * e, y, 30 * e, 8 * e);
  ctx.fillRect(x + 34 * e, y + 2 * e, 20 * e, 6 * e);
  ctx.fillStyle = "#F2C9B8";
  ctx.fillRect(x + 4 * e, y + 12 * e, 58 * e, 2 * e);
}

function etoiles(ctx, horizon, graine = 7) {
  let s = graine;
  const alea = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = i % 5 ? "rgba(244,244,255,.7)" : "#FFE600";
    ctx.fillRect(Math.floor(alea() * L), Math.floor(alea() * (horizon - 60)) + 44, 2, 2);
  }
}

const DECORS = {
  // Niveau 1 : pavillons du Val d'Oise au soleil couchant
  enfant(ctx, hz, d) {
    degrade(ctx, 0, hz, ["#FF6B5B", "#FF9A5C", "#FFC77A"]);
    soleilRetro(ctx, 180 - d * 0.05, hz - 6, 56, "#FFE600", "#FF9E3D", hz);
    nuage(ctx, 30 - d * 0.1, 96);
    nuage(ctx, 250 - d * 0.1, 140, 0.7);
    for (let i = -1; i < 6; i++) {
      const x = Math.round(i * 80 - d * 0.2);
      // Maison : mur, toit en tuiles, cheminée, fenêtres éclairées, porte
      bloc(ctx, x + 8, hz - 34, 50, 34, "#E8B48A");
      for (let j = 0; j < 7; j++) {
        ctx.fillStyle = j % 2 ? "#9C3B2B" : "#B4472F";
        ctx.fillRect(x + 2 + j * 4, hz - 38 - j * 3, 62 - j * 8, 3);
      }
      bloc(ctx, x + 44, hz - 54, 6, 12, "#8A4A3A");
      for (const fx of [x + 14, x + 40]) {
        bloc(ctx, fx, hz - 26, 10, 10, "#FFE9A8");
        ctx.fillStyle = "#7A5A3A"; ctx.fillRect(fx + 4, hz - 26, 2, 10); ctx.fillRect(fx, hz - 22, 10, 2);
      }
      bloc(ctx, x + 28, hz - 18, 8, 18, "#6B3A28");
      // Haie
      ctx.fillStyle = "#2E7D32"; ctx.fillRect(x, hz - 8, 80, 8);
      ctx.fillStyle = "#43A047"; for (let k = 0; k < 80; k += 6) ctx.fillRect(x + k, hz - 10, 4, 3);
    }
  },

  // Niveau 2 : chambre sombre, écran qui éclaire la pièce
  college(ctx, hz, d) {
    degrade(ctx, 0, hz, ["#120E2E", "#1D1748", "#2A1F5C"]);
    // Posters
    const posters = [[-10, "#FF2E88"], [70, "#2EF2FF"], [250, "#FFE600"], [320, "#7CFF3A"]];
    for (const [x0, c] of posters) {
      const x = Math.round(x0 - d * 0.15);
      bloc(ctx, x, 70, 44, 60, "#2B2550");
      ctx.fillStyle = c;
      ctx.fillRect(x + 8, 84, 28, 20); // vaisseau / créature en pixels
      ctx.fillStyle = "#120E2E"; ctx.fillRect(x + 14, 90, 4, 4); ctx.fillRect(x + 26, 90, 4, 4);
      ctx.fillRect(x + 8, 104, 6, 6); ctx.fillRect(x + 30, 104, 6, 6);
      ctx.fillStyle = "rgba(244,244,255,.6)"; ctx.fillRect(x + 8, 116, 28, 3);
    }
    // Bureau et écran cathodique générique
    const cx = Math.round(180 - d * 0.1);
    bloc(ctx, cx - 80, hz - 30, 160, 10, "#5B3A29");
    bloc(ctx, cx - 72, hz - 20, 8, 20, "#4A2F21"); bloc(ctx, cx + 64, hz - 20, 8, 20, "#4A2F21");
    bloc(ctx, cx - 46, hz - 104, 92, 74, "#3A3D48");
    ctx.fillStyle = "#121620"; ctx.fillRect(cx - 38, hz - 96, 76, 56);
    // Jeu de plateforme générique à l'écran
    ctx.fillStyle = "#4FA3FF"; ctx.fillRect(cx - 34, hz - 92, 68, 36);
    ctx.fillStyle = "#3DBE3A"; ctx.fillRect(cx - 34, hz - 56, 68, 10);
    ctx.fillStyle = "#8D5524"; ctx.fillRect(cx - 34, hz - 50, 68, 6);
    ctx.fillStyle = "#FFE600"; ctx.fillRect(cx - 8, hz - 80, 6, 6); ctx.fillRect(cx + 10, hz - 80, 6, 6);
    ctx.fillStyle = "#E53935"; ctx.fillRect(cx - 24, hz - 66, 6, 10);
    ctx.fillStyle = "rgba(255,255,255,.12)"; for (let y = hz - 92; y < hz - 44; y += 3) ctx.fillRect(cx - 34, y, 68, 1);
    // Halo de l'écran
    const halo = ctx.createRadialGradient(cx, hz - 60, 10, cx, hz - 60, 150);
    halo.addColorStop(0, "rgba(79,163,255,.35)"); halo.addColorStop(1, "rgba(79,163,255,0)");
    ctx.fillStyle = halo; ctx.fillRect(0, 0, L, hz);
    // Console générique posée à côté
    bloc(ctx, cx + 52, hz - 42, 22, 12, "#D9DCE3");
    ctx.fillStyle = "#2EF2FF"; ctx.fillRect(cx + 56, hz - 38, 3, 2);
  },

  // Niveau 3 : salle de classe, tableau noir, et le train de banlieue qui passe derrière les fenêtres
  prepa(ctx, hz, d, p, t) {
    degrade(ctx, 0, hz, ["#E9DFC7", "#E2D5B8"]);
    ctx.fillStyle = "#B89A6E"; ctx.fillRect(0, hz - 30, L, 30); // lambris
    ctx.fillStyle = "#A3865C"; for (let x = 0; x < L; x += 24) ctx.fillRect(x - (d * 0.2) % 24, hz - 30, 2, 30);
    // Fenêtres : dehors, un quai et un train qui passe (même scène vue par les deux fenêtres)
    const decal = Math.round(d * 0.15);
    for (const [x0, y0] of [[6, 60], [300, 60]]) {
      const x = x0 - decal;
      bloc(ctx, x - 4, y0 - 4, 62, 116, "#F4F4FF");
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y0, 54, 108); ctx.clip();
      degrade(ctx, y0, y0 + 108, ["#7CC4F2", "#CDEBFF"]);
      ctx.fillStyle = "#B9C3CF"; ctx.fillRect(x, y0 + 40, 54, 20); // immeubles au loin
      ctx.fillStyle = "#9AA5B3"; ctx.fillRect(x + 6, y0 + 32, 14, 28); ctx.fillRect(x + 32, y0 + 36, 16, 24);
      ctx.fillStyle = "#8A8F99"; ctx.fillRect(x, y0 + 92, 54, 4); // voie
      ctx.fillStyle = "#C9C2B4"; ctx.fillRect(x, y0 + 96, 54, 12); // quai
      // Le train : position dans le "monde du dehors", partagée par les deux fenêtres
      train(ctx, ((t * 150) % 1300) - 480 - decal, y0 + 64);
      ctx.restore();
      ctx.fillStyle = "#F4F4FF"; ctx.fillRect(x + 25, y0, 4, 108); ctx.fillRect(x, y0 + 52, 54, 4); // croisillons
    }
    // Tableau noir
    const tx = Math.round(78 - d * 0.1);
    bloc(ctx, tx - 6, 70, 216, 130, "#8B5A2B");
    ctx.fillStyle = "#24493A"; ctx.fillRect(tx, 76, 204, 116);
    ctx.fillStyle = "#2D5A48"; ctx.fillRect(tx, 76, 204, 4);
    ctx.fillStyle = "rgba(244,244,255,.85)";
    ctx.font = '9px "Press Start 2P", monospace';
    ctx.textBaseline = "top";
    ctx.fillText("(a+b)² = a²+2ab+b²", tx + 10, 90);
    ctx.fillText("lim 1/n = 0", tx + 10, 112);
    ctx.fillText("b² - 4ac > 0", tx + 10, 134);
    ctx.fillText("DM pour lundi !", tx + 10, 164);
    ctx.fillStyle = "#F4F4FF"; ctx.fillRect(tx + 176, 186, 12, 3); // craie
    // Horloge
    const hx = Math.round(166 - d * 0.1);
    ctx.fillStyle = "#3A3D48"; ctx.fillRect(hx - 2, 26, 32, 32);
    ctx.fillStyle = "#F4F4FF"; ctx.fillRect(hx, 28, 28, 28);
    ctx.fillStyle = "#15151C"; ctx.fillRect(hx + 13, 32, 2, 11); ctx.fillRect(hx + 13, 41, 9, 2);
  },

  // Niveau 4 : Lyon de nuit, scène de soirée étudiante, lion en pixels
  teddy(ctx, hz, d, p, t) {
    degrade(ctx, 0, hz, ["#070A24", "#151A4A", "#3A2370"]);
    etoiles(ctx, hz);
    disque(ctx, 316 - d * 0.05, 64, 11, "#F4F0D0");
    disque(ctx, 322 - d * 0.05, 60, 10, "#10153D"); // croissant de lune
    for (const [x0, l, h] of [[-10, 70, 90], [40, 50, 120], [276, 56, 110], [326, 60, 90]]) {
      const x = Math.round(x0 - d * 0.2);
      bloc(ctx, x, hz - h, l, h, "#1E2450");
      for (let y = hz - h + 8; y < hz - 10; y += 12) {
        for (let k = x + 6; k < x + l - 8; k += 12) {
          ctx.fillStyle = (k * 7 + y * 3) % 5 === 0 ? "#FFE9A0" : "#2C3366";
          ctx.fillRect(k, y, 6, 6);
        }
      }
    }
    // Scène de soirée : structure, faisceaux, enceintes, platines
    const sx = Math.round(200 - d * 0.12);
    const couleurs = ["#FF2E88", "#2EF2FF", "#FFE600", "#7CFF3A"];
    ctx.save();
    ctx.globalAlpha = 0.22;
    for (let i = 0; i < 4; i++) {
      const lx = sx - 54 + i * 36;
      const balayage = Math.sin(t * 1.5 + i) * 40;
      ctx.fillStyle = couleurs[i];
      ctx.beginPath(); ctx.moveTo(lx, 70); ctx.lineTo(lx + balayage - 22, hz); ctx.lineTo(lx + balayage + 22, hz); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = "#3A3D48"; ctx.fillRect(sx - 70, 64, 140, 6); ctx.fillRect(sx - 70, 64, 6, hz - 64); ctx.fillRect(sx + 64, 64, 6, hz - 64);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = couleurs[i]; ctx.fillRect(sx - 56 + i * 36, 70, 8, 6); }
    bloc(ctx, sx - 64, hz - 34, 128, 34, "#2B2B33");
    for (const ex of [sx - 62, sx + 40]) {
      bloc(ctx, ex, hz - 80, 22, 46, "#15151C");
      disque(ctx, ex + 11, hz - 66, 7, "#3A3D48"); disque(ctx, ex + 11, hz - 46, 5, "#3A3D48");
    }
    bloc(ctx, sx - 26, hz - 54, 52, 20, "#3A3D48");
    ctx.fillStyle = "#2EF2FF"; ctx.fillRect(sx - 6, hz - 60, 12, 6);
    ctx.fillStyle = "#15151C"; ctx.fillRect(sx - 6, hz - 74, 12, 14); ctx.fillRect(sx - 4, hz - 80, 8, 6); // DJ
    // Public en silhouette
    ctx.fillStyle = "#0B0B2B";
    for (let x = 0; x < L; x += 10) {
      const saut = Math.round(Math.abs(Math.sin(t * 4 + x)) * 4);
      ctx.fillRect(x + 2, hz - 14 - saut, 6, 14 + saut);
      ctx.fillRect(x + 3, hz - 19 - saut, 4, 4);
    }
    // Lion assis sur un socle, à gauche (dessin original)
    const lx = Math.round(70 - d * 0.1);
    bloc(ctx, lx - 34, hz - 22, 68, 22, "#8E8A9E");
    const or = rampe("#D4A017");
    const px = (x, y, l, h, c) => { ctx.fillStyle = c; ctx.fillRect(lx + x, hz - 22 - y, l, h); };
    px(-24, 28, 44, 24, or.b); px(-24, 28, 44, 3, or.l);
    px(-20, 8, 8, 8, or.s1); px(10, 8, 8, 8, or.b);
    px(-32, 24, 10, 3, or.b); px(-35, 28, 6, 6, or.s2);
    const tx = lx + 20, ty = hz - 22 - 46;
    disque(ctx, tx, ty, 17, or.s2); disque(ctx, tx - 2, ty - 2, 14, or.s1);
    disque(ctx, tx, ty + 2, 9, or.l); disque(ctx, tx + 2, ty + 6, 4, or.b);
    ctx.fillStyle = "#2B1B10"; ctx.fillRect(tx - 5, ty - 2, 3, 3); ctx.fillRect(tx + 4, ty - 2, 3, 3); ctx.fillRect(tx, ty + 4, 4, 3);
  },

  // Niveau 5 : salle d'atelier, mur entier de post-its
  facilitateur(ctx, hz, d) {
    degrade(ctx, 0, hz, ["#F1F3F7", "#E3E7EE"]);
    ctx.fillStyle = "#CDD3DE"; ctx.fillRect(0, 0, L, 18);
    for (let x = 20; x < L; x += 90) { ctx.fillStyle = "#FFFFFF"; ctx.fillRect(x - (d * 0.1) % 90, 18, 50, 4); }
    // Grand mur blanc avec post-its en colonnes (comme un atelier)
    const mx = Math.round(20 - d * 0.12);
    bloc(ctx, mx, 50, 320, 170, "#FBFBFF");
    const couleurs = ["#FFE14D", "#FF7AB6", "#6FE0FF", "#9BE36D", "#FFB04D"];
    const titres = ["IDÉES", "FREINS", "ACTIONS", "QUI ?"];
    ctx.font = '7px "Press Start 2P", monospace';
    ctx.textBaseline = "top";
    titres.forEach((t, i) => {
      const x = mx + 12 + i * 78;
      ctx.fillStyle = "#3A3D48"; ctx.fillText(pourPolicePixel(t), x, 58);
      ctx.fillRect(x, 70, 64, 2);
      for (let k = 0; k < 9; k++) {
        const c = couleurs[(i * 3 + k) % couleurs.length];
        const px = x + (k % 3) * 22;
        const py = 78 + Math.floor(k / 3) * 44 + ((k * 7 + i) % 3) * 2;
        bloc(ctx, px, py, 18, 18, c);
        ctx.fillStyle = rampe(c).s2; ctx.fillRect(px + 3, py + 7, 10, 1); ctx.fillRect(px + 3, py + 11, 7, 1);
      }
    });
    // Flèche entre colonnes
    ctx.fillStyle = "#E53935"; ctx.fillRect(mx + 160, 200, 60, 2); ctx.fillRect(mx + 216, 196, 4, 10);
  },

  // Bonus : mariage en Provence, fin de journée orangée, village ocre et mairie
  mariage(ctx, hz, d) {
    degrade(ctx, 0, hz, ["#E8673A", "#FF9A4A", "#FFC46B", "#FFE0A3"]);
    soleilRetro(ctx, 286 - d * 0.04, hz - 70, 30, "#FFF1B0", "#FFD36B", hz);
    // Collines du Luberon
    ctx.fillStyle = "#B4677A";
    for (let x = 0; x < L; x += 2) {
      const y = hz - 70 + Math.round(Math.sin((x + d * 0.05) / 46) * 10 + Math.sin((x + d * 0.05) / 17) * 3);
      ctx.fillRect(x, y, 2, hz - y);
    }
    ctx.fillStyle = "#9A5A72";
    for (let x = 0; x < L; x += 2) {
      const y = hz - 48 + Math.round(Math.sin((x - d * 0.08) / 30 + 1) * 7);
      ctx.fillRect(x, y, 2, hz - y);
    }
    // Village : maisons ocre, toits en tuiles, volets bleus
    const ocres = ["#E9A55B", "#F0BC74", "#D98B4A", "#F2C98A"];
    for (let i = -1; i < 9; i++) {
      const x = Math.round(i * 44 - d * 0.16);
      if (x > 110 && x < 214) continue; // place laissée à la mairie
      const h = 30 + ((i * 13) % 3) * 8;
      bloc(ctx, x, hz - h, 40, h, ocres[(i + 8) % ocres.length]);
      ctx.fillStyle = "#B5502E"; ctx.fillRect(x - 2, hz - h - 4, 44, 4);
      ctx.fillStyle = "#D2693E"; for (let k = 0; k < 44; k += 4) ctx.fillRect(x - 2 + k, hz - h - 4, 2, 2);
      for (const fx of [x + 6, x + 24]) {
        ctx.fillStyle = "#4A8FC2"; ctx.fillRect(fx, hz - h + 8, 3, 9); ctx.fillRect(fx + 9, hz - h + 8, 3, 9);
        ctx.fillStyle = "#3B2A20"; ctx.fillRect(fx + 3, hz - h + 8, 6, 9);
      }
    }
    // Cyprès en silhouette
    for (const cx0 of [20, 104, 236, 330]) {
      const cx = Math.round(cx0 - d * 0.18);
      ctx.fillStyle = "#3E5A34";
      for (let y = 0; y < 46; y += 2) {
        const demi = Math.max(2, Math.round(Math.sin((y / 46) * Math.PI) * 6));
        ctx.fillRect(cx - demi, hz - 50 + y, demi * 2, 2);
      }
    }
    // Mairie provençale : façade ocre, volets bleus, campanile en fer forgé
    const mx = Math.round(162 - d * 0.1);
    bloc(ctx, mx - 50, hz - 84, 100, 84, "#F0C27E");
    ctx.fillStyle = "#C9823F"; ctx.fillRect(mx - 54, hz - 88, 108, 6);
    for (let i = 0; i < 4; i++) {
      const fx = mx - 40 + i * 22;
      ctx.fillStyle = "#4A8FC2"; ctx.fillRect(fx, hz - 72, 4, 16); ctx.fillRect(fx + 12, hz - 72, 4, 16);
      ctx.fillStyle = "#2B3A4A"; ctx.fillRect(fx + 4, hz - 72, 8, 16);
    }
    bloc(ctx, mx - 12, hz - 36, 24, 36, "#6B3E22");
    ctx.fillStyle = "#E2D2B0"; ctx.fillRect(mx - 20, hz - 4, 40, 4); // marches
    // Fronton, horloge et campanile
    ctx.fillStyle = "#F4D59A";
    for (let k = 0; k < 6; k++) ctx.fillRect(mx - 24 + k * 4, hz - 98 - k * 2, 48 - k * 8, 2);
    ctx.fillStyle = "#FBF3DE"; ctx.fillRect(mx - 7, hz - 104, 14, 14);
    ctx.fillStyle = "#3A3D48"; ctx.fillRect(mx - 1, hz - 101, 2, 6); ctx.fillRect(mx - 1, hz - 97, 5, 2);
    ctx.fillStyle = "#2B2B33";
    ctx.fillRect(mx - 9, hz - 120, 2, 14); ctx.fillRect(mx + 7, hz - 120, 2, 14);
    for (let k = 0; k < 5; k++) ctx.fillRect(mx - 9 + k * 2, hz - 122 - k * 2, 18 - k * 4, 2);
    ctx.fillRect(mx - 1, hz - 134, 2, 4);
    ctx.fillStyle = "#D4A017"; ctx.fillRect(mx - 3, hz - 116, 6, 6); // cloche
    ctx.fillStyle = "#6B6F7A"; ctx.fillRect(mx + 34, hz - 120, 2, 36);
    ctx.fillStyle = "#1F4FB0"; ctx.fillRect(mx + 36, hz - 120, 7, 12);
    ctx.fillStyle = "#F4F4FF"; ctx.fillRect(mx + 43, hz - 120, 7, 12);
    ctx.fillStyle = "#E53935"; ctx.fillRect(mx + 50, hz - 120, 7, 12);
    ctx.font = '6px "Press Start 2P", monospace';
    ctx.fillStyle = "#6B3E22"; ctx.textAlign = "center"; ctx.fillText("MAIRIE", mx, hz - 82); ctx.textAlign = "left";
    // Guirlande de mariage entre les maisons
    for (let x = 0; x < L; x += 10) {
      const y = 60 + Math.round(Math.abs(Math.sin((x + d * 0.3) / 60)) * 16);
      ctx.fillStyle = ["#FFFFFF", "#FF7AB6", "#FFE600"][(x / 10) % 3];
      ctx.fillRect(x, y, 4, 4);
    }
  },

  // Niveau Godzilla : ville de nuit, un kaïju (dessin original) crache un laser derrière les immeubles.
  // Cycle de 6 s : charge (les pics du dos s'allument), tir qui balaie la ville, repos.
  // Quartiers (p.quartier) : 0 centre-ville, 1 le port, 2 le pont, 3 l'aube.
  godzilla(ctx, hz, d, p, t) {
    const q = p.quartier || 0;
    if (q === 3) {
      // L'aube : ciel rose orangé, soleil qui se lève derrière le monstre
      degrade(ctx, 0, hz, ["#2A1A4A", "#8A3A6A", "#E8705A", "#FFB86B"]);
      disque(ctx, 262 - d * 0.04, 150, 64, "#FFB04D");
      disque(ctx, 262 - d * 0.04, 150, 54, "#FFD36B");
      disque(ctx, 256 - d * 0.04, 142, 36, "#FFF0B0");
    } else {
      degrade(ctx, 0, hz, ["#12061F", "#3A1A3A", "#8A2E2A"]);
      etoiles(ctx, hz - 60, 3);
      disque(ctx, 262 - d * 0.04, 128, 80, "#7A2A6A");
      disque(ctx, 262 - d * 0.04, 128, 72, "#A8357F");
      disque(ctx, 256 - d * 0.04, 118, 56, "#C24A90");
    }
    const feu = ctx.createLinearGradient(0, hz - 70, 0, hz);
    feu.addColorStop(0, "rgba(255, 90, 31, 0)");
    feu.addColorStop(1, "rgba(255, 110, 40, .55)");
    ctx.fillStyle = feu;
    ctx.fillRect(0, hz - 70, L, 70);

    // Projecteurs qui balaient le ciel
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = "#FFF6C8";
    for (const [x0, phase] of [[60, 0], [310, 2]]) {
      const a = Math.sin(t * 0.6 + phase) * 0.5;
      ctx.beginPath();
      ctx.moveTo(x0 - d * 0.1, hz);
      ctx.lineTo(x0 - d * 0.1 + Math.sin(a) * 260 - 18, hz - 260);
      ctx.lineTo(x0 - d * 0.1 + Math.sin(a) * 260 + 18, hz - 260);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Immeubles du fond
    for (const [x0, l, h] of [[-20, 60, 110], [30, 46, 150], [300, 70, 130]]) {
      const x = Math.round(x0 - d * 0.12);
      bloc(ctx, x, hz - h, l, h, q === 3 ? "#4A2E4A" : "#1B1733");
    }
    if (q === 1) {
      // Le port : eau à l'horizon et grandes grues
      ctx.fillStyle = "#1A2A4A"; ctx.fillRect(0, hz - 14, L, 14);
      ctx.fillStyle = "rgba(255, 140, 60, .35)";
      for (let x = 0; x < L; x += 18) ctx.fillRect(x + ((t * 20) % 18), hz - 8, 8, 1);
      for (const x0 of [20, 110]) {
        const x = Math.round(x0 - d * 0.12);
        ctx.fillStyle = "#3A2E4A";
        ctx.fillRect(x, hz - 120, 6, 120); ctx.fillRect(x + 30, hz - 120, 6, 120);   // pieds
        ctx.fillRect(x - 30, hz - 126, 110, 6);                                        // flèche
        ctx.fillRect(x + 36, hz - 140, 4, 14);
        ctx.fillStyle = "#FF3B2F"; ctx.fillRect(x + 36, hz - 144, 4, 4);              // feu de signalisation
        ctx.fillStyle = "#3A2E4A";
        for (let y = hz - 116; y < hz; y += 12) ctx.fillRect(x + 6, y, 24, 2);         // croisillons
        ctx.fillRect(x - 6, hz - 120, 2, 30 + Math.sin(t + x0) * 6);                   // câble
      }
    }
    if (q === 2) {
      // Le pont : deux grands pylônes et les câbles du tablier
      const px = [Math.round(40 - d * 0.12), Math.round(330 - d * 0.12)];
      ctx.fillStyle = "#2E2244";
      for (const x of px) {
        ctx.fillRect(x, hz - 170, 8, 170); ctx.fillRect(x + 20, hz - 170, 8, 170);
        ctx.fillRect(x, hz - 170, 28, 8); ctx.fillRect(x, hz - 120, 28, 6);
      }
      ctx.fillStyle = "#4A3A6A";
      for (let x = px[0] + 4; x < px[1] + 4; x += 2) {
        const u = (x - px[0]) / (px[1] - px[0]);
        ctx.fillRect(x, hz - 166 + Math.sin(u * Math.PI) * 120, 2, 2);                 // câble porteur
        if (x % 16 === 0) ctx.fillRect(x, hz - 166 + Math.sin(u * Math.PI) * 120, 1, 120 - Math.sin(u * Math.PI) * 120 + 4); // suspentes
      }
      ctx.fillStyle = "#2E2244"; ctx.fillRect(0, hz - 46, L, 6);                       // tablier
      for (let x = 0; x < L; x += 9) { ctx.fillStyle = "#FFD36B"; ctx.fillRect(x + ((t * 40) % 9), hz - 44, 2, 2); }
    }

    // --- Le kaïju (sprite en pixel art, voir sprites.js) ---
    const cycle = t % 6;
    const charge = cycle < 1.5 ? cycle / 1.5 : cycle < 4 ? 1 : Math.max(0, 1 - (cycle - 4) / 0.6);
    const tir = cycle >= 1.5 && cycle < 4;
    const e = 1.4;                                   // taille d'un pixel du sprite à l'écran
    const kx = Math.round(150 - d * 0.08);
    const ky = hz - Math.round(152 * e) + 18;        // les pieds disparaissent derrière les immeubles
    const nk = varianteKaiju;
    const [rHalo, rMilieu, rCoeur] = VARIANTES_KAIJU[nk].rayon;
    dessinerSprite(ctx, `kaiju_${nk}_${tir ? "ouvert" : "ferme"}`, kx, ky, e);
    if (charge > 0) {
      ctx.save();
      ctx.globalAlpha = charge;
      dessinerSprite(ctx, `kaiju_${nk}_lueur`, kx, ky, e);
      ctx.restore();
    }

    // --- Le rayon : balaie la ville de droite à gauche ---
    const [bx, by] = boucheKaiju(nk);
    const bouche = { x: kx + bx * e, y: ky + by * e };
    if (!tir && charge > 0.3) {
      ctx.save(); ctx.globalAlpha = 0.6;
      disque(ctx, bouche.x + 6, bouche.y, 3 + charge * 4, rMilieu);
      ctx.restore();
    }
    let impact = null;
    if (tir) {
      const u = (cycle - 1.5) / 2.5;
      impact = { x: 130 - u * 130 - d * 0.1, y: hz - 26 + Math.sin(u * 9) * 8 };
      const angle = Math.atan2(impact.y - bouche.y, impact.x - bouche.x);
      const longueur = Math.hypot(impact.x - bouche.x, impact.y - bouche.y);
      const vibre = Math.sin(t * 30) * 1.5;
      ctx.save();
      ctx.translate(bouche.x, bouche.y);
      ctx.rotate(angle);
      ctx.globalAlpha = 0.25; ctx.fillStyle = rHalo; ctx.fillRect(0, -16 - vibre, longueur, 32 + vibre * 2);
      ctx.globalAlpha = 0.55; ctx.fillStyle = rMilieu; ctx.fillRect(0, -10, longueur, 20);
      ctx.globalAlpha = 0.9; ctx.fillStyle = rCoeur; ctx.fillRect(0, -5, longueur, 10);
      ctx.globalAlpha = 1; ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, -2, longueur, 4);
      // Étincelles le long du rayon
      ctx.fillStyle = "#FFFFFF";
      for (let i = 0; i < 14; i++) {
        const px = (i * 37 + t * 400) % longueur;
        ctx.fillRect(Math.round(px), Math.round(Math.sin(i * 7 + t * 20) * 14), 2, 2);
      }
      ctx.restore();
      disque(ctx, bouche.x + 2, bouche.y, 8, rCoeur);
    }

    // Immeubles du premier plan, devant le monstre
    const avant = q === 1
      ? [[196, 50, 54], [300, 64, 76]]
      : [[-10, 52, 70], [44, 40, 96], [86, 58, 60], [150, 44, 84], [196, 50, 54], [300, 64, 76]];
    if (q === 1) {
      // Piles de conteneurs sur le quai
      const couleurs = ["#C24A3A", "#2E6BA8", "#D4A017", "#3A8A5A", "#8A4AA8"];
      for (let i = 0; i < 9; i++) {
        const x = Math.round(-10 + i * 24 - d * 0.18);
        const etages = 1 + ((i * 7) % 3);
        for (let k = 0; k < etages; k++) bloc(ctx, x, hz - 16 - k * 16, 22, 16, couleurs[(i + k) % couleurs.length]);
      }
    }
    for (const [x0, l, h] of avant) {
      const x = Math.round(x0 - d * 0.18);
      bloc(ctx, x, hz - h, l, h, "#241F3D");
      ctx.fillStyle = "#12061F";                     // sommet éventré
      ctx.fillRect(x + Math.round(l * 0.55), hz - h, Math.round(l * 0.3), 6);
      ctx.fillRect(x + Math.round(l * 0.65), hz - h + 6, Math.round(l * 0.15), 5);
      for (let y = hz - h + 8; y < hz - 8; y += 10) {
        for (let k = x + 5; k < x + l - 6; k += 9) {
          ctx.fillStyle = (k * 5 + y * 7) % (q === 3 ? 13 : 6) === 0 ? "#FFD36B" : "#332C55";
          ctx.fillRect(k, y, 4, 5);
        }
      }
    }

    // Impact : explosion et fumée
    if (impact) {
      const pulse = 1 + Math.sin(t * 6) * 0.15;
      disque(ctx, impact.x, impact.y, 26 * pulse, "rgba(255, 90, 31, .55)");
      disque(ctx, impact.x, impact.y, 17 * pulse, "rgba(255, 140, 40, .85)");
      disque(ctx, impact.x, impact.y, 10 * pulse, "#FFD36B");
      disque(ctx, impact.x, impact.y, 5, "#FFFFFF");
      ctx.fillStyle = "#3A2A20";
      for (let i = 0; i < 8; i++) {
        const a2 = i * 0.8 + t * 3;
        ctx.fillRect(Math.round(impact.x + Math.cos(a2) * 24 * pulse), Math.round(impact.y - Math.abs(Math.sin(a2)) * 26), 3, 3);
      }
    }
    for (let i = 0; i < 5; i++) {
      const fx = ((i * 83 + 40) % 300) - d * 0.15;
      const fy = hz - 60 - ((t * 12 + i * 30) % 90);
      disque(ctx, fx, fy, 8 + ((t * 3 + i) % 6), "rgba(60, 50, 70, .45)");
    }
  },

  // Niveau 6 : plage au coucher du soleil, volcan, voiliers et jeepney
  plage(ctx, hz, d, p, t) {
    degrade(ctx, 0, hz - 40, [p.cielHaut, p.ciel]);
    {
      // Volcan au loin, lueur de lave, panache
      ctx.fillStyle = "#5A3A4A";
      for (let y = 0; y < 90; y += 2) {
        const demi = 30 + y * 1.4;
        ctx.fillRect(Math.round(250 - d * 0.06 - demi), hz - 130 + y, Math.round(demi * 2), 2);
      }
      ctx.fillStyle = "#FF7A1A"; ctx.fillRect(Math.round(236 - d * 0.06), hz - 132, 28, 4);
      ctx.fillStyle = "#FFB04D"; ctx.fillRect(Math.round(244 - d * 0.06), hz - 134, 12, 2);
      for (let i = 0; i < 6; i++) disque(ctx, 250 - d * 0.06 + i * 9 + Math.sin(t + i) * 3, hz - 146 - i * 12, 8 + i * 2, "rgba(90, 80, 100, .45)");
    }
    soleilRetro(ctx, 150 - d * 0.05, hz - 40, 60, "#FFE600", "#FF7A3D", hz - 40);
    ctx.fillStyle = p.iles;
    ctx.fillRect(10 - d * 0.1, hz - 50, 70, 10); ctx.fillRect(24 - d * 0.1, hz - 58, 30, 8);

    degrade(ctx, hz - 40, hz, [p.mer, rampe(p.mer).s1]);
    for (let y = hz - 38; y < hz; y += 4) {
      const l = 70 - (hz - y) * 0.6;
      ctx.fillStyle = "rgba(255, 230, 0, .7)";
      ctx.fillRect(150 - d * 0.05 - l / 2 + ((y * 13) % 10) - 5, y, l, 2);
      ctx.fillStyle = "rgba(255,255,255,.35)";
      ctx.fillRect(((y * 37) % L), y + 2, 14, 1);
    }
    {
      for (const [x0, v] of [[60, 18], [250, 12]]) {
        const x = Math.round(((x0 + t * v) % 400) - 20 - d * 0.08);
        const y = hz - 22 + Math.round(Math.sin(t * 2 + x0) * 1.5);
        ctx.fillStyle = "#F4F4FF"; for (let k = 0; k < 14; k += 2) ctx.fillRect(x + 2, y - 16 + k, 2 + k * 0.6, 2);
        ctx.fillStyle = "#E53935"; ctx.fillRect(x - 4, y, 18, 4);
      }
    }
    {
      ctx.fillStyle = "#C9B48A"; ctx.fillRect(0, hz - 6, L, 6);
      dessinerSprite(ctx, "jeepney", ((t * 45) % 460) - 60 - d * 0.1, hz - 26, 1);
    }
  },
};

/** Train de banlieue générique : caisse blanche, bandeau anthracite, portes, nez profilé. */
function train(ctx, x, y) {
  for (let v = 0; v < 3; v++) {
    const cx = Math.round(x + v * 124);
    ctx.fillStyle = "#C9CED6"; ctx.fillRect(cx + 2, y - 2, 118, 2);
    ctx.fillStyle = "#F2F4F7"; ctx.fillRect(cx, y, 122, 26);
    ctx.fillStyle = "#3A3F4A"; ctx.fillRect(cx, y + 5, 122, 8);
    ctx.fillStyle = "#5C6676"; for (let k = cx + 4; k < cx + 118; k += 14) ctx.fillRect(k, y + 6, 10, 6);
    ctx.fillStyle = "#2B2F38"; ctx.fillRect(cx, y + 20, 122, 6);
    for (const px of [cx + 26, cx + 84]) {
      ctx.fillStyle = "#D6DAE0"; ctx.fillRect(px, y + 3, 12, 17);
      ctx.fillStyle = "#3A3F4A"; ctx.fillRect(px + 5, y + 3, 2, 17);
    }
    ctx.fillStyle = "#15151C"; ctx.fillRect(cx + 16, y + 26, 10, 4); ctx.fillRect(cx + 96, y + 26, 10, 4);
  }
  const nx = Math.round(x + 3 * 124 - 2);
  ctx.fillStyle = "#F2F4F7"; for (let k = 0; k < 10; k += 2) ctx.fillRect(nx, y + k, 14 - k, 2);
  ctx.fillRect(nx, y + 10, 14, 16);
  ctx.fillStyle = "#2B2F38"; ctx.fillRect(nx, y + 4, 8, 8);
  ctx.fillStyle = "#FFE9A0"; ctx.fillRect(nx + 8, y + 18, 4, 2);
  ctx.fillStyle = "#E53935"; ctx.fillRect(Math.round(x) - 2, y + 18, 3, 2);
}

export function dessinerDecor(ctx, theme, horizon, decalage, palette, temps = 0) {
  (DECORS[theme] || DECORS.enfant)(ctx, horizon, decalage, palette, temps);
}
