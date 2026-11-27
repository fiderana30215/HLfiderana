/* =========================================================
   Réglages à personnaliser
   ========================================================= */
const CONFIG = {
  email: "fiderana34@gmail.com",   // votre adresse email
  cv: "assets/CV-HL-Fiderana.pdf",
  cvCopy: "assets/cv-data.js",    // copie de secours du même PDF
};

const $ = (selector) => document.querySelector(selector);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Message temporaire ---------- */
let toastTimer;
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 4000);
}

/* ---------- CV ----------
   Sur un serveur, le PDF est téléchargé directement. Si la page est ouverte
   depuis un fichier, ou si le PDF est introuvable, la copie intégrée prend le relais. */
const cvBtn = $("#cvBtn");
const isPdf = async (blob) => (await blob.slice(0, 4).text()) === "%PDF";

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = Object.assign(document.createElement("script"), { src, onload: resolve });
    script.onerror = () => { script.remove(); reject(new Error("Introuvable : " + src)); };
    document.head.append(script);
  });
}

async function loadCv() {
  if (location.protocol.startsWith("http")) {
    try {
      const response = await fetch(CONFIG.cv, { cache: "no-store" });
      const blob = await response.blob();
      if (response.ok && await isPdf(blob)) return new Blob([blob], { type: "application/pdf" });
    } catch { /* on essaie la copie intégrée */ }
  }
  if (!window.CV_PDF_BASE64) await loadScript(CONFIG.cvCopy);
  const bytes = Uint8Array.from(atob(window.CV_PDF_BASE64), (character) => character.charCodeAt(0));
  return new Blob([bytes], { type: "application/pdf" });
}

function saveFile(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

cvBtn.href = CONFIG.cv;
cvBtn.addEventListener("click", async (event) => {
  event.preventDefault();
  try {
    saveFile(await loadCv(), CONFIG.cv.split("/").pop());
    showToast("Téléchargement du CV…");
  } catch {
    showToast("Le CV est momentanément indisponible.");
  }
});

/* ---------- Menu mobile ---------- */
const burger = $("#burger");
const menu = $("#menu");
function setMenu(open) {
  menu.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", String(open));
}
burger.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
menu.addEventListener("click", (event) => { if (event.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape") setMenu(false); });

/* ---------- Barre de navigation et lien actif ---------- */
const nav = $("#nav");
const links = [...document.querySelectorAll(".menu > ul > li > a")];
const sections = links.map((link) => $(link.getAttribute("href")));

function onScroll() {
  // Deux seuils distincts pour éviter que la barre ne clignote
  if (window.scrollY > 80) nav.classList.add("scrolled");
  else if (window.scrollY < 20) nav.classList.remove("scrolled");

  const middle = window.innerHeight * 0.4;
  let current = 0;
  sections.forEach((section, i) => {
    const top = section.getBoundingClientRect().top;
    if (top <= middle && top >= sections[current].getBoundingClientRect().top) current = i;
  });
  const atBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 4;
  if (atBottom) current = links.length - 1;
  links.forEach((link, i) => link.classList.toggle("active", i === current));
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------- Compteurs ---------- */
function countUp(element) {
  const target = Number(element.dataset.count);
  const suffix = element.dataset.suffix ?? "+";
  if (reduceMotion) return;
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min((now - start) / 1400, 1);
    element.textContent = Math.round(target * (1 - Math.pow(1 - progress, 3))) + suffix;
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- Apparition au défilement ----------
   [éléments, effet, délai de départ (s), décalage entre voisins (s)]
   Effets disponibles : up, down, left, right, zoom                  */
const ANIMATIONS = [
  [".about-text > :not(ul)",          "left",  0,    0.12],
  [".stats li",                       "left",  0.15, 0.18],
  [".about-photo",                    "up",    0.1,  0],
  [".title",                          "up",    0,    0],
  [".project",                        "up",    0,    0.18],
  [".shot",                           "zoom",  0.2,  0],
  [".info > *",                       "up",    0.3,  0.09],
  [".services .card",                 "up",    0,    0.18],
  [".chips li",                       "zoom",  0.45, 0.07],
  [".post",                           "zoom",  0,    0.18],
  [".contact-inner > *",              "up",    0,    0.15],
  [".contact-inner > div > *",        "left",  0,    0.12],
  ["#contactForm > *",                "right", 0.1,  0.12],
  [".footer > *",                     "down",  0,    0.12],
];

function setupAnimations() {
  if (reduceMotion || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("motion");

  // Apparition individuelle : l'attribut est retiré ensuite pour laisser les survols agir
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      reveal.unobserve(target);
      target.classList.add("in");
      const counter = target.querySelector("[data-count]");
      if (counter) {
        counter.textContent = "0" + (counter.dataset.suffix ?? "+");
        setTimeout(() => countUp(counter), parseFloat(target.style.getPropertyValue("--delay")) * 1000);
      }
      target.addEventListener("animationend", function done(event) {
        if (event.target !== target) return;
        target.removeEventListener("animationend", done);
        target.removeAttribute("data-anim");
        target.classList.remove("in");
        target.style.removeProperty("--delay");
      });
    });
  }, { threshold: 0.1 });

  ANIMATIONS.forEach(([selector, effect, base, step]) => {
    document.querySelectorAll(selector).forEach((element) => {
      const siblings = [...element.parentElement.children].filter((child) => child.matches(selector));
      element.dataset.anim = effect;
      element.style.setProperty("--delay", `${(base + siblings.indexOf(element) * step).toFixed(2)}s`);
      reveal.observe(element);
    });
  });

  // Décor de la section « À propos » : damier, rayures et traits dessinés
  document.querySelectorAll(".doodle path").forEach((path) => path.setAttribute("pathLength", "1"));
  const scene = $(".about-visual");
  const sceneObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    scene.classList.add("seen");
    sceneObserver.disconnect();
  }, { threshold: 0.25 });
  sceneObserver.observe(scene);

  setupParallax();
}

/* ---------- Effets liés à la position de défilement ---------- */
function setupParallax() {
  const hero = $(".hero");
  const shots = [...document.querySelectorAll(".shot")];
  const clamp = (value) => Math.min(Math.max(value, 0), 1);
  // 0 quand l'élément entre par le bas de l'écran, 1 quand il sort par le haut
  const travel = (rect) => clamp((window.innerHeight - rect.top) / (window.innerHeight + rect.height));
  let waiting = false;

  function update() {
    waiting = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    nav.style.setProperty("--progress", max > 0 ? clamp(window.scrollY / max) : 0);
    hero.style.setProperty("--p", clamp(window.scrollY / hero.offsetHeight).toFixed(4));
    $(".ring").style.rotate = `${window.scrollY * 0.25}deg`;

    const scene = $(".about-visual");
    scene.style.setProperty("--q", travel(scene.getBoundingClientRect()).toFixed(4));

    shots.forEach((shot) => {
      const lift = clamp((0.6 - travel(shot.getBoundingClientRect())) / 0.4) * 24;
      shot.style.setProperty("--lift", `${lift.toFixed(1)}px`);
    });
  }

  function request() {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(update);
  }
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
  update();
}

setupAnimations();

/* ---------- Verre : le reflet suit la souris ---------- */
document.querySelectorAll(".glass").forEach((panel) => {
  panel.addEventListener("pointermove", (event) => {
    const box = panel.getBoundingClientRect();
    panel.style.setProperty("--mx", `${event.clientX - box.left}px`);
    panel.style.setProperty("--my", `${event.clientY - box.top}px`);
  });
});

/* ---------- Contact : ouvre la messagerie avec le message prérempli ---------- */
$("#mailLink").href = "mailto:" + CONFIG.email;
$("#mailLink").textContent = CONFIG.email;

$("#contactForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.target);
  const subject = encodeURIComponent("Contact portfolio — " + data.get("nom"));
  const body = encodeURIComponent(data.get("message") + "\n\n" + data.get("nom") + " (" + data.get("email") + ")");
  window.location.href = `mailto:${CONFIG.email}?subject=${subject}&body=${body}`;
  showToast("Ouverture de votre messagerie…");
});

$("#year").textContent = new Date().getFullYear();
