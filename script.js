"use strict";

const dialog = document.querySelector('dialog[aria-labelledby="player-title"]');
const video = dialog.querySelector("video");
const fallback = document.querySelector("#fallback");

// Solo se asigna la fuente al pulsar la portada. Sin JS, cada enlace abre su MP4.
for (const preview of document.querySelectorAll(".preview")) {
  preview.addEventListener("click", event => {
    if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const title = preview.closest("article").querySelector("h3").textContent;
    document.querySelector("#player-title").textContent = title;
    video.setAttribute("aria-label", title);
    fallback.hidden = true;
    fallback.href = video.src = preview.href;
    dialog.showModal();
    video.play().catch(error => {
      if (error.name === "NotSupportedError" && dialog.open) fallback.hidden = false;
    });
  });
}
video.addEventListener("error", () => {
  if (dialog.open) fallback.hidden = false;
});
dialog.querySelector("button").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => {
  video.pause();
  video.removeAttribute("src");
  video.load();
});

// Las miniaturas también funcionan como enlaces directos si se desactiva JavaScript.
const viewer = document.querySelector("#viewer");
const pieces = Array.from(document.querySelectorAll(".flyer"));
const artwork = viewer.querySelector("img");
const [previous, next] = viewer.querySelectorAll(".viewer-controls button");
let current = 0;
function showFlyer(index) {
  current = (index + pieces.length) % pieces.length;
  const piece = pieces[current];
  const thumbnail = piece.querySelector("img");
  artwork.alt = thumbnail.alt;
  artwork.src = piece.href;
  viewer.querySelector("#flyer-title").textContent = piece.querySelector("span").textContent.trim();
  viewer.querySelector(".position").textContent = (current + 1) + " / " + pieces.length;
  viewer.querySelector("a").href = piece.href;
}
pieces.forEach((piece, index) => {
  piece.addEventListener("click", event => {
    if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showFlyer(index);
    viewer.showModal();
  });
});
previous.addEventListener("click", () => showFlyer(current - 1));
next.addEventListener("click", () => showFlyer(current + 1));
viewer.querySelector(".player-top button").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft") showFlyer(current - 1);
  if (event.key === "ArrowRight") showFlyer(current + 1);
});
let touchStart;
artwork.addEventListener("touchstart", event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
artwork.addEventListener("touchend", event => {
  if (!touchStart) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touchStart.clientX;
  const dy = end.clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    showFlyer(current + (dx < 0 ? 1 : -1));
  }
}, { passive: true });

const layouts = document.querySelectorAll("[data-view]");
for (const button of layouts) {
  button.addEventListener("click", () => {
    document.querySelector(".projects").classList.toggle("list", button.dataset.view === "list");
    for (const option of layouts) option.setAttribute("aria-pressed", option === button);
    updateProgress();
  });
}

const email = document.querySelector('a[href^="mailto:"]');
const statusText = document.querySelector("#status");
let clearStatus;
document.querySelector("#copy-mail").addEventListener("click", async () => {
  const address = email.getAttribute("href").slice(7);
  let copied = false;
  try {
    await navigator.clipboard.writeText(address);
    copied = true;
  } catch {
    // Para archivos locales o navegadores que bloqueen el portapapeles.
    const range = document.createRange();
    range.selectNodeContents(email.lastChild);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try { copied = document.execCommand("copy"); } catch { copied = false; }
    if (copied) selection.removeAllRanges();
  }
  clearTimeout(clearStatus);
  statusText.textContent = copied ? "✓ Correo copiado" : "Selecciona y copia el correo manualmente.";
  clearStatus = setTimeout(() => { statusText.textContent = ""; }, 3500);
});

const ruler = document.querySelector(".ruler");
const timecode = document.querySelector("#clock");
const navLinks = document.querySelectorAll("nav a");
const projects = document.querySelector("#proyectos");
const flyers = document.querySelector("#flyers");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let pending = false;
function updateProgress() {
  pending = false;
  const length = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const progress = Math.max(0, Math.min(1, scrollY / length));
  const marker = innerHeight * .42;
  const active = scrollY < 5 ? "#inicio" :
    progress >= .99 && location.hash === "#flyers" ? "#flyers" :
    progress >= .99 ? "#contacto" :
    flyers.getBoundingClientRect().top < marker ? "#flyers" :
    projects.getBoundingClientRect().top < marker ? "#proyectos" : "#inicio";
  for (const link of navLinks) {
    if (link.hash === active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  if (reducedMotion.matches) return;
  ruler.style.setProperty("--pos", (10 + 89 * progress) + "%");
  const frames = Math.round(progress * 30 * 30);
  const pad = n => String(n).padStart(2, "0");
  timecode.textContent = "00:00:" + pad(Math.floor(frames / 30)) + ":" + pad(frames % 30);
}
function scheduleUpdate() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(updateProgress);
  }
}
window.addEventListener("scroll", scheduleUpdate, { passive: true });
window.addEventListener("resize", scheduleUpdate);
window.addEventListener("hashchange", scheduleUpdate);
window.addEventListener("load", scheduleUpdate);
updateProgress();

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("reveal");
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: .1 });
  document.querySelectorAll("article, .flyer, .contact-inner").forEach(item => observer.observe(item));
}
