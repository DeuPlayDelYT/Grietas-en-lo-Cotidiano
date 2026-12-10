(() => {
  "use strict";

  const STORAGE_KEY = "grietas-review-board-v2";
  const menuButton = document.querySelector("#menu-toggle");
  const navigation = document.querySelector("#site-navigation");
  const progressBar = document.querySelector("#reading-progress-bar");
  const backToTop = document.querySelector("#back-to-top");

  function closeMenu() {
    if (!menuButton || !navigation) return;
    menuButton.setAttribute("aria-expanded", "false");
    navigation.classList.remove("is-open");
  }

  if (menuButton && navigation) {
    menuButton.addEventListener("click", () => {
      const open = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!open));
      navigation.classList.toggle("is-open", !open);
    });
    navigation.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 760) closeMenu();
    });
  }

  function updateScrollUI() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
    if (progressBar) progressBar.style.width = `${Math.min(100, Math.max(0, progress))}%`;
    if (backToTop) backToTop.classList.toggle("is-visible", window.scrollY > 450);
  }
  window.addEventListener("scroll", updateScrollUI, { passive: true });
  window.addEventListener("resize", updateScrollUI);
  updateScrollUI();

  if (backToTop) {
    backToTop.addEventListener("click", () => {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  // Scroll reveal with reduced-motion support.
  document.documentElement.classList.add("js");
  const revealTargets = document.querySelectorAll(
    ".page-hero, .section-shell:not(.hero), .route-card, .analysis-card, .criteria-item, .question-card, .media-option, .infographic-container, .problem-panel, .chronicle-question"
  );

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        // Se reinicia fuera de pantalla para que vuelva a animarse al subir o bajar.
        entry.target.classList.toggle("is-revealed", entry.isIntersecting);
      });
    }, { threshold: 0.08, rootMargin: "24px 0px 24px 0px" });

    revealTargets.forEach((element, index) => {
      element.classList.add("reveal-on-scroll");
      element.style.setProperty("--reveal-order", String(index % 5));
      revealObserver.observe(element);
    });
  }

  // Pointer-following light on desktop cards.
  if (window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(".route-card, .analysis-card, .criteria-item, .question-card").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--pointer-x", `${event.clientX - rect.left}px`);
        card.style.setProperty("--pointer-y", `${event.clientY - rect.top}px`);
      });
    });
  }

  // Bitácora: casillas y progreso, sin avisos emergentes.
  const checks = [...document.querySelectorAll("[data-review-check]")];
  const countElement = document.querySelector("#review-count");
  const stateElement = document.querySelector("#review-state");
  const progress = document.querySelector("#review-progress");
  const fill = document.querySelector("#review-progress-fill");

  function readReviewState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) { return null; }
  }

  function saveReviewState() {
    const data = { items: {} };
    checks.forEach((input) => { data.items[input.dataset.reviewCheck] = { checked: input.checked }; });
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (error) { /* Las casillas siguen funcionando. */ }
  }

  function refreshReviewProgress() {
    const total = checks.length;
    const done = checks.filter((input) => input.checked).length;
    if (countElement) countElement.textContent = String(done);
    if (stateElement) stateElement.textContent = done === total ? "Todo está completo" : `${total - done} pendientes`;
    if (fill) fill.style.width = total ? `${(done / total) * 100}%` : "0%";
    if (progress) progress.setAttribute("aria-valuenow", String(done));
    checks.forEach((input) => {
      const row = input.closest("[data-review-row]");
      if (row) row.classList.toggle("is-checked", input.checked);
      const label = input.closest(".review-check");
      const text = label?.querySelector(".review-check-text");
      if (text) text.textContent = input.checked ? "Revisado" : "Pendiente";
    });
  }

  const stored = readReviewState();
  if (stored?.items) checks.forEach((input) => {
    const item = stored.items[input.dataset.reviewCheck];
    if (item) input.checked = Boolean(item.checked);
  });
  checks.forEach((input) => input.addEventListener("change", () => { saveReviewState(); refreshReviewProgress(); }));
  refreshReviewProgress();
  if (checks.length) saveReviewState();

  document.querySelectorAll("[data-current-year]").forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });
})();