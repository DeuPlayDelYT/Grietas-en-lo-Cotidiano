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


  // Interactive glossary: concept tabs, progress and previous/next controls.
  const glossary = document.querySelector("[data-glossary]");
  if (glossary) {
    const concepts = [
      {
        name: "Presión social",
        definition: "Es la influencia que ejercen las expectativas y opiniones de otras personas sobre nuestras decisiones o comportamientos.",
        example: "Cambiar la manera de vestir para evitar críticas de un grupo."
      },
      {
        name: "Identidad",
        definition: "Es el conjunto de experiencias, ideas, valores, gustos y características con las que una persona se reconoce y construye quién es.",
        example: "Reconocer los intereses propios aunque no coincidan con los de las amistades."
      },
      {
        name: "Autenticidad",
        definition: "Consiste en expresarse y actuar de acuerdo con las convicciones propias, sin fingir una personalidad solo para obtener aprobación.",
        example: "Compartir una opinión con respeto aunque sea distinta a la mayoría."
      },
      {
        name: "Libertad",
        definition: "Es la capacidad de tomar decisiones y actuar, considerando las circunstancias, la influencia del entorno y las consecuencias de nuestros actos.",
        example: "Elegir qué hacer por convicción y no únicamente por miedo al rechazo."
      }
    ];

    const tabs = [...glossary.querySelectorAll("[data-concept]")];
    const panel = glossary.querySelector("#glossary-panel");
    const number = glossary.querySelector("#concept-number");
    const kicker = glossary.querySelector("#concept-kicker");
    const title = glossary.querySelector("#concept-name");
    const definition = glossary.querySelector("#concept-definition");
    const example = glossary.querySelector("#concept-example");
    const counter = glossary.querySelector("#concept-progress-text");
    const progressFill = glossary.querySelector("#concept-progress-fill");
    const previous = glossary.querySelector("#concept-prev");
    const next = glossary.querySelector("#concept-next");
    let activeConcept = 0;

    function selectConcept(index, moveFocus = false) {
      activeConcept = Math.max(0, Math.min(concepts.length - 1, index));
      const concept = concepts[activeConcept];
      const formattedNumber = String(activeConcept + 1).padStart(2, "0");

      tabs.forEach((tab, tabIndex) => {
        const active = tabIndex === activeConcept;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        if (active) panel.setAttribute("aria-labelledby", tab.id);
      });

      number.textContent = formattedNumber;
      kicker.textContent = `CONCEPTO ${formattedNumber} / 04`;
      title.textContent = concept.name;
      definition.textContent = concept.definition;
      example.textContent = concept.example;
      counter.innerHTML = `${formattedNumber} <span>/ 04</span>`;
      progressFill.style.width = `${((activeConcept + 1) / concepts.length) * 100}%`;
      previous.disabled = activeConcept === 0;
      next.disabled = activeConcept === concepts.length - 1;

      panel.classList.remove("is-changing");
      void panel.offsetWidth;
      panel.classList.add("is-changing");

      if (moveFocus) tabs[activeConcept].focus();
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => selectConcept(index));
      tab.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          const direction = event.key === "ArrowRight" ? 1 : -1;
          const nextIndex = (activeConcept + direction + concepts.length) % concepts.length;
          selectConcept(nextIndex, true);
        }
        if (event.key === "Home" || event.key === "End") {
          event.preventDefault();
          selectConcept(event.key === "Home" ? 0 : concepts.length - 1, true);
        }
      });
    });

    previous.addEventListener("click", () => selectConcept(activeConcept - 1));
    next.addEventListener("click", () => selectConcept(activeConcept + 1));
    selectConcept(0);
  }

  // Phrase cards: mark each one as explored and update the small progress meter.
  const phraseCards = [...document.querySelectorAll("[data-phrase-card]")];
  const phraseCount = document.querySelector("#phrase-progress-count");
  const phraseFill = document.querySelector("#phrase-progress-fill");

  function refreshPhraseProgress() {
    const explored = phraseCards.filter((card) => card.dataset.explored === "true").length;
    if (phraseCount) phraseCount.innerHTML = `${explored} <span>/ ${phraseCards.length}</span> exploradas`;
    if (phraseFill) phraseFill.style.width = phraseCards.length ? `${(explored / phraseCards.length) * 100}%` : "0%";
  }

  phraseCards.forEach((card) => {
    card.addEventListener("toggle", () => {
      if (card.open) {
        card.dataset.explored = "true";
        card.classList.add("is-explored");
        const state = card.querySelector(".phrase-state");
        const action = card.querySelector(".phrase-action");
        if (state) state.textContent = "Explorada";
        if (action) action.textContent = "Ocultar reflexión";
      }
      refreshPhraseProgress();
    });
  });
  refreshPhraseProgress();

})();