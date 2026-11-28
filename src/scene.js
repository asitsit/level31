// Décor de fond des pages : soleil rétro et sol quadrillé en perspective qui défile.
// Même principe de projection que le jeu. Immobile si l'utilisateur réduit les animations.

const ROSE = "#FF2E88";

export function lancerScene(canvas, { horizon = 0.62, soleil = true, opacite = 1 } = {}) {
  const ctx = canvas.getContext("2d");
  const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let l = 0;
  let h = 0;

  function redimensionner() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    l = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(l * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function dessiner(t) {
    const yh = Math.round(h * horizon);
    ctx.clearRect(0, 0, l, h);
    ctx.globalAlpha = opacite;

    if (soleil) {
      const r = Math.min(l * 0.36, 150);
      const grad = ctx.createLinearGradient(0, yh - r, 0, yh);
      grad.addColorStop(0, "#FFE600");
      grad.addColorStop(1, ROSE);
      ctx.save();
      ctx.shadowColor = "rgba(255, 46, 136, .7)";
      ctx.shadowBlur = 40;
      ctx.fillStyle = grad;
      // Bandes de plus en plus épaisses vers le bas
      for (let y = -r; y < 0; y += 2) {
        const p = (y + r) / r;
        if (p > 0.5 && Math.floor(p * 14) % 2 === 1) continue;
        const demi = Math.sqrt(r * r - y * y);
        ctx.fillRect(l / 2 - demi, yh + y, demi * 2, 2);
      }
      ctx.restore();
    }

    // Sol
    const sol = ctx.createLinearGradient(0, yh, 0, h);
    sol.addColorStop(0, "#2A0D4F");
    sol.addColorStop(1, "#0B0B2B");
    ctx.fillStyle = sol;
    ctx.fillRect(0, yh, l, h - yh);

    ctx.strokeStyle = ROSE;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    // Lignes de fuite
    const cam = (h - yh) * 1.0;
    // Ligne de fuite i : x = centre + i * ecart / z, de z = 0,6 (sous l'écran) à z = 24 (horizon)
    const ecart = l * 0.16;
    for (let i = -14; i <= 14; i++) {
      ctx.moveTo(l / 2 + (i * ecart) / 24, yh + cam / 24);
      ctx.lineTo(l / 2 + (i * ecart) / 0.6, yh + cam / 0.6);
    }
    // Lignes horizontales : y = horizon + cam / z, z qui défile
    const decalage = calme ? 0 : (t / 1000) * 1.6 % 1;
    for (let k = 0; k < 24; k++) {
      const z = k + 1 - decalage;
      const y = yh + cam / z;
      if (y > h) continue;
      ctx.moveTo(0, y);
      ctx.lineTo(l, y);
    }
    ctx.stroke();

    // Ligne d'horizon lumineuse
    ctx.fillStyle = ROSE;
    ctx.shadowColor = ROSE;
    ctx.shadowBlur = 16;
    ctx.fillRect(0, yh - 1, l, 2);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  function boucle(t) {
    dessiner(t);
    if (!calme && !document.hidden) requestAnimationFrame(boucle);
  }

  redimensionner();
  window.addEventListener("resize", () => {
    redimensionner();
    dessiner(performance.now());
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !calme) requestAnimationFrame(boucle);
  });
  requestAnimationFrame(boucle);
}
