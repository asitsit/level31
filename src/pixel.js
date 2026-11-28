// Mini moteur de pixel art : on "peint" un sprite sur une petite grille avec des
// formes ombrées (lumière venant du haut à gauche), puis on ajoute un contour
// coloré (version très foncée de la couleur voisine), comme en pixel art soigné.

/** La police Press Start 2P n'a pas de majuscules accentuées : É -> E, À -> A, etc. */
export function pourPolicePixel(texte) {
  return texte.replace(/[À-ÖØ-Þ]/g, (c) => c.normalize("NFD")[0]);
}

// ---------- Couleurs ----------

function hexEnHsl(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}

function hslEnHex(h, s, l) {
  const f = (n) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

const cacheRampes = new Map();
/**
 * Rampe de 6 tons à partir d'une couleur de base :
 * o (contour), s2 (ombre forte), s1 (ombre), b (base), l (lumière), h (reflet).
 * Les ombres tirent légèrement vers le violet, les lumières vers le jaune.
 */
export function rampe(hex) {
  if (cacheRampes.has(hex)) return cacheRampes.get(hex);
  const [h, s, l] = hexEnHsl(hex);
  const vers = (cible, t) => h + (((cible - h + 1.5) % 1) - 0.5) * t;
  const r = {
    o: hslEnHex(vers(0.72, 0.25), Math.min(1, s * 0.9 + 0.1), Math.max(0.06, l * 0.32)),
    s2: hslEnHex(vers(0.72, 0.15), s, Math.max(0.1, l * 0.62)),
    s1: hslEnHex(vers(0.72, 0.07), s, Math.max(0.14, l * 0.8)),
    b: hex,
    l: hslEnHex(vers(0.14, 0.06), s, Math.min(0.92, l + (1 - l) * 0.3)),
    h: hslEnHex(vers(0.14, 0.1), s * 0.7, Math.min(0.97, l + (1 - l) * 0.65)),
  };
  cacheRampes.set(hex, r);
  return r;
}

// Direction de la lumière (haut gauche, vers l'avant), normalisée.
const LUM = (() => {
  const v = [-0.55, -0.65, 0.55];
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
})();

function ton(r, v) {
  if (v > 0.9) return r.h;
  if (v > 0.6) return r.l;
  if (v > 0.2) return r.b;
  if (v > -0.25) return r.s1;
  return r.s2;
}

// ---------- Grille ----------

export class Pixels {
  constructor(l, h) {
    this.l = l;
    this.h = h;
    this.px = new Array(l * h).fill(null);
    this.sansContour = new Set(); // pixels à ne pas entourer (ex. reflets d'eau)
  }

  set(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (c && x >= 0 && y >= 0 && x < this.l && y < this.h) this.px[y * this.l + x] = c;
  }

  get(x, y) {
    if (x < 0 || y < 0 || x >= this.l || y >= this.h) return null;
    return this.px[y * this.l + x];
  }

  effacer(x, y) {
    if (x >= 0 && y >= 0 && x < this.l && y < this.h) this.px[y * this.l + x] = null;
  }

  rect(x, y, l, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) this.set(x + i, y + j, c);
  }

  ligne(x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
  }

  /** Boîte ombrée : haut et gauche éclairés, bas et droite dans l'ombre. */
  boite(x, y, l, h, hex, { reflet = true } = {}) {
    const r = rampe(hex);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < l; i++) {
        let c = r.b;
        if (j === 0) c = r.l;
        else if (i === 0) c = r.l;
        if (i === l - 1 || j === h - 1) c = r.s1;
        if (i === l - 1 && j === h - 1) c = r.s2;
        this.set(x + i, y + j, c);
      }
    }
    if (reflet && l > 3 && h > 3) this.set(x + 1, y + 1, r.h);
  }

  /** Ellipse ombrée comme une sphère (rx = ry : boule). */
  boule(cx, cy, rx, ry, hex, { reflet = true, plat = 0 } = {}) {
    const r = rampe(hex);
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        const d = nx * nx + ny * ny;
        if (d > 1) continue;
        const nz = Math.sqrt(1 - d) * (1 - plat) + plat;
        const v = nx * LUM[0] + ny * LUM[1] + nz * LUM[2];
        this.set(x, y, ton(r, reflet ? v : Math.min(v, 0.85)));
      }
    }
  }

  /** Cylindre vertical : ombré de gauche (clair) à droite (foncé). */
  cylindre(x, y, l, h, hex) {
    const r = rampe(hex);
    for (let i = 0; i < l; i++) {
      const t = l === 1 ? 0.5 : i / (l - 1);
      const c = t < 0.2 ? r.l : t < 0.6 ? r.b : t < 0.85 ? r.s1 : r.s2;
      for (let j = 0; j < h; j++) this.set(x + i, y + j, c);
    }
    if (l >= 3 && h >= 3) for (let j = 1; j < h - 1; j++) this.set(x + Math.max(1, Math.round(l * 0.25)), y + j, r.h);
  }

  /** Polygone plein (couleur unie), ombré ensuite par contour(). */
  poly(points, c) {
    const ys = points.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const xs = [];
      for (let i = 0; i < points.length; i++) {
        const [x0, y0] = points[i];
        const [x1, y1] = points[(i + 1) % points.length];
        if ((y0 <= y + 0.5 && y1 > y + 0.5) || (y1 <= y + 0.5 && y0 > y + 0.5)) {
          xs.push(x0 + ((y + 0.5 - y0) / (y1 - y0)) * (x1 - x0));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.set(x, y, c);
      }
    }
  }

  /** Assombrit les pixels du bas ou de la droite d'une zone (ombre portée interne). */
  ombrer(x, y, l, h, hexBase) {
    const r = rampe(hexBase);
    for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) if (this.get(x + i, y + j)) this.set(x + i, y + j, r.s1);
  }

  /**
   * Repeint une zone d'une couleur à une autre en gardant l'ombrage :
   * un pixel au ton "lumière" de `de` devient le ton "lumière" de `vers`, etc.
   */
  recolorer(test, de, vers) {
    const a = rampe(de);
    const b = rampe(vers);
    const cles = Object.keys(a);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.l; x++) {
        const c = this.get(x, y);
        if (!c || !test(x, y)) continue;
        const cle = cles.find((k) => a[k] === c);
        if (cle) this.px[y * this.l + x] = b[cle];
      }
    }
  }

  /**
   * Contour : chaque pixel vide qui touche un pixel plein prend la couleur
   * "o" (très foncée) de son voisin. Laisser 1 pixel de marge autour du dessin.
   */
  contour() {
    const ajouts = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.l; x++) {
        if (this.get(x, y)) continue;
        const voisin = this.get(x + 1, y) || this.get(x - 1, y) || this.get(x, y + 1) || this.get(x, y - 1);
        if (voisin && !this.sansContour.has(voisin)) ajouts.push([x, y, couleurContour(voisin)]);
      }
    }
    for (const [x, y, c] of ajouts) this.set(x, y, c);
    return this;
  }

  /** Rendu dans un petit canvas (1 pixel de sprite = 1 pixel de canvas). */
  enCanvas() {
    const c = document.createElement("canvas");
    c.width = this.l;
    c.height = this.h;
    const ctx = c.getContext("2d");
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.l; x++) {
        const p = this.px[y * this.l + x];
        if (!p) continue;
        ctx.fillStyle = p;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }
}

const cacheContours = new Map();
function couleurContour(hex) {
  if (!cacheContours.has(hex)) cacheContours.set(hex, rampe(hex).o);
  return cacheContours.get(hex);
}
