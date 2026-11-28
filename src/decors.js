// Arrière-plans des niveaux : tout ce qui est au-dessus de l'horizon (ciel, murs, bâtiments).
// Dessinés en rectangles "pixel" (blocs de 2 px) sur la zone logique de 360 px de large.
// `decalage` fait glisser légèrement le décor quand le joueur change de voie (parallaxe).

import { rampe, pourPolicePixel } from "./pixel.js";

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

  // Niveau 3 : salle de classe, tableau noir couvert de formules
  prepa(ctx, hz, d) {
    degrade(ctx, 0, hz, ["#E9DFC7", "#E2D5B8"]);
    ctx.fillStyle = "#B89A6E"; ctx.fillRect(0, hz - 30, L, 30); // lambris
    ctx.fillStyle = "#A3865C"; for (let x = 0; x < L; x += 24) ctx.fillRect(x - (d * 0.2) % 24, hz - 30, 2, 30);
    // Fenêtres
    for (const x0 of [-20, 316]) {
      const x = Math.round(x0 - d * 0.15);
      bloc(ctx, x, 60, 64, 110, "#F4F4FF");
      ctx.fillStyle = "#8FD0FF"; ctx.fillRect(x + 6, 66, 52, 98);
      ctx.fillStyle = "#F4F4FF"; ctx.fillRect(x + 30, 66, 4, 98); ctx.fillRect(x + 6, 112, 52, 4);
    }
    // Tableau noir
    const tx = Math.round(60 - d * 0.1);
    bloc(ctx, tx - 6, 70, 252, 130, "#8B5A2B");
    ctx.fillStyle = "#24493A"; ctx.fillRect(tx, 76, 240, 116);
    ctx.fillStyle = "#2D5A48"; ctx.fillRect(tx, 76, 240, 4);
    ctx.fillStyle = "rgba(244,244,255,.85)";
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.textBaseline = "top";
    ctx.fillText("∫ f(x)dx = F(b)-F(a)", tx + 12, 90);
    ctx.fillText("e^(iπ) + 1 = 0", tx + 12, 112);
    ctx.fillText("Δ = b² - 4ac", tx + 12, 134);
    ctx.fillText("DM pour lundi !", tx + 12, 164);
    ctx.fillStyle = "#F4F4FF"; ctx.fillRect(tx + 200, 186, 12, 3); // craie
    // Horloge
    const hx = Math.round(310 - d * 0.1);
    ctx.fillStyle = "#3A3D48"; ctx.fillRect(hx - 2, 26, 32, 32);
    ctx.fillStyle = "#F4F4FF"; ctx.fillRect(hx, 28, 28, 28);
    ctx.fillStyle = "#15151C"; ctx.fillRect(hx + 13, 32, 2, 11); ctx.fillRect(hx + 13, 41, 9, 2);
  },

  // Niveau 4 : Lyon de nuit, campus, lion en pixels
  teddy(ctx, hz, d) {
    degrade(ctx, 0, hz, ["#070A24", "#151A4A", "#3A2370"]);
    etoiles(ctx, hz);
    disque(ctx, 300 - d * 0.05, 76, 13, "#F4F0D0");
    disque(ctx, 307 - d * 0.05, 71, 12, "#10153D"); // croissant de lune
    // Immeubles
    const tours = [[-10, 70, 90], [40, 50, 120], [86, 60, 80], [230, 56, 110], [280, 70, 76], [334, 50, 100]];
    for (const [x0, l, h] of tours) {
      const x = Math.round(x0 - d * 0.2);
      bloc(ctx, x, hz - h, l, h, "#1E2450");
      for (let y = hz - h + 8; y < hz - 10; y += 12) {
        for (let k = x + 6; k < x + l - 8; k += 12) {
          ctx.fillStyle = (k * 7 + y * 3) % 5 === 0 ? "#FFE9A0" : "#2C3366";
          ctx.fillRect(k, y, 6, 6);
        }
      }
    }
    // Lion assis sur un socle (dessin original)
    const lx = Math.round(180 - d * 0.1);
    bloc(ctx, lx - 44, hz - 26, 88, 26, "#8E8A9E");
    const or = rampe("#D4A017");
    const px = (x, y, l, h, c) => { ctx.fillStyle = c; ctx.fillRect(lx + x, hz - 26 - y, l, h); };
    px(-30, 36, 56, 30, or.b);              // corps
    px(-30, 36, 56, 4, or.l);
    px(-30, 12, 56, 6, or.s1);              // ventre dans l'ombre
    px(-26, 10, 10, 10, or.s1); px(-8, 10, 10, 10, or.b); // pattes arrière
    px(14, 10, 8, 10, or.s1); px(24, 10, 8, 10, or.b);    // pattes avant
    px(-40, 30, 12, 4, or.b); px(-44, 36, 8, 8, or.s2);   // queue et touffe
    const tx = lx + 26, ty = hz - 26 - 58;  // centre de la tête
    disque(ctx, tx, ty, 22, or.s2);         // crinière (anneau foncé)
    disque(ctx, tx - 2, ty - 2, 19, or.s1);
    disque(ctx, tx, ty + 2, 12, or.l);      // visage
    disque(ctx, tx + 2, ty + 8, 6, or.b);   // museau
    ctx.fillStyle = "#2B1B10";
    ctx.fillRect(tx - 6, ty - 2, 4, 4); ctx.fillRect(tx + 6, ty - 2, 4, 4); // yeux
    ctx.fillRect(tx, ty + 6, 6, 4);         // truffe
    ctx.fillStyle = or.h; ctx.fillRect(tx - 6, ty - 10, 6, 2);
    // Guirlande de soirée
    for (let x = 0; x < L; x += 14) {
      const y = 40 + Math.round(Math.sin((x + d) / 40) * 6);
      ctx.fillStyle = ["#FF2E88", "#2EF2FF", "#FFE600", "#7CFF3A"][(x / 14) % 4];
      ctx.fillRect(x, y, 4, 4);
    }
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

  // Niveau 6 : plage au coucher du soleil
  plage(ctx, hz, d, palette) {
    const p = palette;
    degrade(ctx, 0, hz - 40, [p.cielHaut, p.ciel]);
    soleilRetro(ctx, 180 - d * 0.05, hz - 40, 64, "#FFE600", "#FF7A3D", hz - 40);
    // Îles au loin
    ctx.fillStyle = p.iles;
    ctx.fillRect(10 - d * 0.1, hz - 50, 70, 10); ctx.fillRect(24 - d * 0.1, hz - 58, 30, 8);
    ctx.fillRect(270 - d * 0.1, hz - 48, 90, 8); ctx.fillRect(300 - d * 0.1, hz - 54, 36, 6);
    // Mer avec reflet du soleil
    degrade(ctx, hz - 40, hz, [p.mer, rampe(p.mer).s1]);
    for (let y = hz - 38; y < hz; y += 4) {
      const l = 70 - (hz - y) * 0.6;
      ctx.fillStyle = "rgba(255, 230, 0, .7)";
      ctx.fillRect(180 - d * 0.05 - l / 2 + ((y * 13) % 10) - 5, y, l, 2);
      ctx.fillStyle = "rgba(255,255,255,.35)";
      ctx.fillRect(((y * 37) % L), y + 2, 14, 1);
    }
  },
};

export function dessinerDecor(ctx, theme, horizon, decalage, palette) {
  (DECORS[theme] || DECORS.enfant)(ctx, horizon, decalage, palette);
}
