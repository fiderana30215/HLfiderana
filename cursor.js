/* =========================================================
   Curseur « flamme » et photos qui reprennent leurs couleurs
   ========================================================= */
(() => {
  const LENS = 95;                 // rayon de la zone en couleur (pixels à l'écran)

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  const find = (selector) => document.querySelector(selector);

  /* ---------- Les deux photos ---------- */
  function readMask({ width, height, bits }) {
    const bytes = atob(bits);
    // vrai si le point (u, v), entre 0 et 1, tombe sur la silhouette
    return (u, v) => {
      if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
      const index = Math.floor(v * height) * width + Math.floor(u * width);
      return Boolean(bytes.charCodeAt(index >> 3) & (128 >> (index & 7)));
    };
  }

  const heroColor = find("#photoHeroColor");
  const heroLens = find("#heroLens");
  const aboutColor = find("#photoAboutColor");

  const photos = [
    {
      zone: ".hero-art",
      frame: find("#photoHero"),
      onPerson: readMask(window.PHOTO_MASKS.hero),
      load: () => heroColor.setAttribute("href", heroColor.dataset.src),
      paint(u, v, radius, box) {
        // conversion vers les coordonnées du dessin SVG
        const image = this.frame;
        heroLens.setAttribute("cx", image.x.baseVal.value + u * image.width.baseVal.value);
        heroLens.setAttribute("cy", image.y.baseVal.value + v * image.height.baseVal.value);
        heroLens.setAttribute("r", radius * image.width.baseVal.value / box.width);
      },
    },
    {
      zone: ".about-visual",
      frame: find("#photoAbout"),
      onPerson: readMask(window.PHOTO_MASKS.about),
      load: () => { aboutColor.src = aboutColor.dataset.src; },
      paint(u, v, radius, box) {
        aboutColor.style.setProperty("--x", `${u * box.width}px`);
        aboutColor.style.setProperty("--y", `${v * box.height}px`);
        aboutColor.style.setProperty("--r", `${radius}px`);
        aboutColor.style.opacity = radius > 1 ? 1 : 0;
      },
    },
  ];
  photos.forEach((photo) => { photo.radius = 0; photo.u = 0.5; photo.v = 0.5; });

  /* ---------- Curseur (dessiné par flame.js) ---------- */
  const flame = window.createFlame(reduced);

  const pointer = { x: 0, y: 0, mouse: false, active: false };
  let frame = 0;
  let loaded = false;

  function update() {
    frame = 0;
    const target = pointer.active ? document.elementFromPoint(pointer.x, pointer.y) : null;
    let overPerson = false;
    let moving = false;

    photos.forEach((photo) => {
      const box = photo.frame.getBoundingClientRect();
      const u = (pointer.x - box.left) / box.width;
      const v = (pointer.y - box.top) / box.height;
      const inside = Boolean(target?.closest(photo.zone)) && photo.onPerson(u, v);
      if (inside) overPerson = true;
      if (pointer.active) { photo.u = u; photo.v = v; }

      // la zone colorée grandit puis se referme en douceur
      const goal = inside ? LENS : 0;
      photo.radius += (goal - photo.radius) * (reduced ? 1 : 0.22);
      if (Math.abs(goal - photo.radius) < 0.5) photo.radius = goal;
      else moving = true;
      photo.paint(photo.u, photo.v, photo.radius, box);
    });

    const typing = Boolean(target?.closest("input, textarea"));
    const clickable = Boolean(target?.closest("a[href], button"));   // la main du navigateur prend le relais
    flame.update(pointer.mouse && pointer.active && !overPerson && !typing && !clickable);

    if (moving) request();
  }

  function request() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function move(event) {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.mouse = event.pointerType === "mouse";
    pointer.active = true;
    if (!loaded) { loaded = true; photos.forEach((photo) => photo.load()); }
    if (pointer.mouse) {
      root.classList.add("has-flame");
      flame.move(pointer.x, pointer.y);
    }
    request();
  }

  function leave() {
    pointer.active = false;
    request();
  }

  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerdown", move, { passive: true });
  window.addEventListener("pointerup", (event) => { if (event.pointerType !== "mouse") leave(); });
  window.addEventListener("pointercancel", leave);
  root.addEventListener("pointerleave", leave);
  window.addEventListener("blur", leave);
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
})();
