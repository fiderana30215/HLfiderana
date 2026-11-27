/* =========================================================
   Flamme réaliste dessinée sur un petit canevas qui suit la souris.
   La pointe de la flamme correspond à l'endroit du clic.
   ========================================================= */
window.createFlame = (reduced) => {
  const WIDTH = 160, HEIGHT = 180;
  const TIP_X = 80, TIP_Y = 105;     // position de la pointe dans le canevas
  const SIZE = 38;                   // hauteur de la flamme en pixels

  const canvas = document.createElement("canvas");
  canvas.className = "flame";
  canvas.setAttribute("aria-hidden", "true");
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = WIDTH * ratio;
  canvas.height = HEIGHT * ratio;
  canvas.style.width = `${WIDTH}px`;
  canvas.style.height = `${HEIGHT}px`;
  document.body.append(canvas);
  const ctx = canvas.getContext("2d");

  const state = { x: 0, y: 0, lastX: null, lastY: null, vx: 0, vy: 0, alpha: 0, visible: false };
  let wisps = [];
  let frame = 0;
  let before = 0;
  let nextWisp = 0;

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  // Vacillement irrégulier, entre -1 et 1
  const noise = (t, seed) =>
    Math.sin(t * 7.3 + seed) * 0.5 + Math.sin(t * 13.1 + seed * 2.7) * 0.3 + Math.sin(t * 23.9 + seed * 5.1) * 0.2;

  function gradient(from, to, stops) {
    const fill = ctx.createLinearGradient(0, from, 0, to);
    stops.forEach(([offset, color]) => fill.addColorStop(offset, color));
    return fill;
  }

  function glow(x, y, radius, inner, outer) {
    const fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
    fill.addColorStop(0, inner);
    fill.addColorStop(1, outer);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Forme en goutte, de la pointe (tx, ty) au ventre arrondi (bx, by)
  function shape(tx, ty, bx, by, width, left, right) {
    const h = by - ty;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.bezierCurveTo(tx + width * 0.12 + right, ty + h * 0.3, bx + width * 0.66 + right, by - h * 0.48, bx + width * 0.5, by - h * 0.22);
    ctx.bezierCurveTo(bx + width * 0.4, by + h * 0.07, bx - width * 0.4, by + h * 0.07, bx - width * 0.5, by - h * 0.22);
    ctx.bezierCurveTo(bx - width * 0.66 + left, by - h * 0.48, tx - width * 0.12 + left, ty + h * 0.3, tx, ty);
    ctx.closePath();
  }

  /* Volutes de chaleur et de fumée qui restent derrière la flamme */
  function drawWisps(dt) {
    wisps = wisps.filter((wisp) => (wisp.age += dt) < wisp.life);
    wisps.forEach((wisp) => {
      wisp.x += wisp.vx * dt;
      wisp.y += wisp.vy * dt;
      const p = wisp.age / wisp.life;
      const color = p < 0.4 ? "226, 128, 28" : "62, 42, 14";
      const alpha = 0.24 * (1 - p) * state.alpha;
      glow(wisp.x - state.x + TIP_X, wisp.y - state.y + TIP_Y, 5 + p * 9, `rgba(${color}, ${alpha})`, `rgba(${color}, 0)`);
    });
  }

  function paint(t, dt) {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawWisps(dt);

    // En mouvement, la base devance la pointe : la flamme se couche comme une vraie
    const flicker = 1 + 0.08 * noise(t, 1);
    const h = SIZE * clamp(1 - state.vy * 0.00035, 0.82, 1.3) * flicker;
    const bx = TIP_X + clamp(state.vx * 0.014, -14, 14) + noise(t * 0.8, 2) * 0.9;
    const by = TIP_Y + h;
    const tx = TIP_X + noise(t * 1.4, 4) * 2.2;
    const ty = TIP_Y + noise(t * 1.9, 9) * 1.8;
    const left = noise(t, 12) * 2.6;
    const right = noise(t, 21) * 2.6;

    // Halo lumineux
    glow(bx, by - h * 0.42, 36, `rgba(255, 166, 54, ${0.3 * flicker})`, "rgba(255, 140, 30, 0)");

    // Enveloppe : ambre, qui s'assombrit en brun à la base
    shape(tx, ty, bx, by, 23, left, right);
    ctx.shadowColor = "rgba(255, 150, 40, .75)";
    ctx.shadowBlur = 9 * ratio;
    ctx.fillStyle = gradient(ty, by, [
      [0, "rgba(110, 52, 8, .25)"], [0.2, "rgba(140, 66, 10, .9)"], [0.55, "rgba(226, 122, 18, .96)"],
      [0.84, "rgba(165, 84, 14, .97)"], [1, "rgba(62, 42, 14, .96)"],
    ]);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = gradient(ty, by, [[0, "rgba(62, 42, 14, .35)"], [1, "rgba(62, 42, 14, .7)"]]);
    ctx.stroke();

    // Corps doré puis cœur presque blanc, aux bords adoucis
    ctx.filter = "blur(0.8px)";
    const middleTop = ty + h * (0.28 + 0.04 * noise(t * 1.2, 33));
    shape(tx + (bx - tx) * 0.3, middleTop, bx, by - 1.5, 15, right * 0.7, left * 0.7);
    ctx.fillStyle = gradient(middleTop, by, [
      [0, "rgba(255, 146, 20, .1)"], [0.3, "rgba(255, 170, 34, .95)"], [0.72, "rgba(255, 204, 76, 1)"], [1, "rgba(236, 142, 28, .85)"],
    ]);
    ctx.fill();

    const coreTop = ty + h * (0.55 + 0.05 * noise(t * 1.6, 47));
    shape(tx + (bx - tx) * 0.6, coreTop, bx, by - 4, 8.5, left * 0.35, right * 0.35);
    ctx.fillStyle = gradient(coreTop, by - 4, [
      [0, "rgba(255, 226, 140, .25)"], [0.45, "rgba(255, 244, 198, 1)"], [1, "rgba(255, 255, 244, 1)"],
    ]);
    ctx.fill();
    ctx.filter = "none";

    // Légère lueur bleutée au pied, comme une bougie
    glow(bx, by - 2, 6.5, "rgba(96, 128, 224, .55)", "rgba(96, 128, 224, 0)");
  }

  function animate(now) {
    const dt = clamp((now - before) / 1000, 0.001, 0.05);
    before = now;

    const ease = Math.min(dt * 11, 1);
    state.vx += ((state.x - state.lastX) / dt - state.vx) * ease;
    state.vy += ((state.y - state.lastY) / dt - state.vy) * ease;
    state.lastX = state.x;
    state.lastY = state.y;
    state.alpha += ((state.visible ? 1 : 0) - state.alpha) * Math.min(dt * 18, 1);
    canvas.style.opacity = state.alpha;

    if (state.visible && now > nextWisp) {
      const fast = Math.hypot(state.vx, state.vy) > 120;
      nextWisp = now + (fast ? 40 : 110);
      wisps.push({
        x: state.x + (Math.random() - 0.5) * 6, y: state.y + 7,
        vx: (Math.random() - 0.5) * 18, vy: -(22 + Math.random() * 30),
        age: 0, life: 0.55 + Math.random() * 0.4,
      });
    }
    paint(now / 1000, dt);

    // La boucle s'arrête quand la flamme est éteinte
    if (state.visible || state.alpha > 0.01) frame = requestAnimationFrame(animate);
    else { frame = 0; wisps = []; canvas.style.opacity = 0; }
  }

  function wake() {
    if (reduced) {                       // flamme immobile
      canvas.style.opacity = state.visible ? 1 : 0;
      state.alpha = 1;
      paint(0, 0);
    } else if (!frame && state.visible) {
      before = performance.now();
      state.lastX = state.x;
      state.lastY = state.y;
      state.vx = state.vy = 0;
      frame = requestAnimationFrame(animate);
    }
  }

  return {
    move(x, y) {
      state.x = x;
      state.y = y;
      canvas.style.translate = `${x - TIP_X}px ${y - TIP_Y}px`;
    },
    update(visible) {
      state.visible = visible;
      wake();
    },
  };
};
