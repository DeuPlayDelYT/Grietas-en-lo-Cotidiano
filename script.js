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
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });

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

  // Editable review board: persists only in this browser.
  const checks = [...document.querySelectorAll("[data-review-check]")];
  const notes = [...document.querySelectorAll("[data-review-note]")];
  const countElement = document.querySelector("#review-count");
  const stateElement = document.querySelector("#review-state");
  const progress = document.querySelector("#review-progress");
  const fill = document.querySelector("#review-progress-fill");
  const toast = document.querySelector("#review-toast");
  const toastMessage = document.querySelector("#review-toast-message");
  const toastClose = document.querySelector("#review-toast-close");
  const saveState = document.querySelector("#review-save-state");

  // Keep the toast outside the clipped main content area.
  if (toast && toast.parentElement?.closest("main")) {
    document.body.appendChild(toast);
  }

  function readReviewState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function saveReviewState() {
    const data = { items: {} };
    checks.forEach((input) => {
      const id = input.dataset.reviewCheck;
      const note = notes.find((field) => field.dataset.reviewNote === id);
      data.items[id] = { checked: input.checked, note: note ? note.value : "Nada" };
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      if (saveState) saveState.classList.remove("save-error");
    } catch (error) {
      if (saveState) saveState.classList.add("save-error");
    }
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

  function showReviewAlert(label, note) {
    const message = `${label}: ${note.trim() || "Nada"}`;
    if (toastMessage) toastMessage.textContent = message;
    if (toast) {
      toast.classList.add("is-visible");
      window.clearTimeout(showReviewAlert.hideTimer);
      showReviewAlert.hideTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 6500);
    }

    // Native notification appears only on the browser/device performing the action.
    if ("Notification" in window) {
      const send = () => {
        if (Notification.permission === "granted") {
          try {
            new Notification("Trabajo revisado", {
              body: message,
              tag: `grietas-${label.toLowerCase().replace(/\s+/g, "-")}`
            });
          } catch (error) {
            // The in-page alert remains available.
          }
        }
      };
      if (Notification.permission === "granted") send();
      else if (Notification.permission === "default") Notification.requestPermission().then(send).catch(() => {});
    }
  }

  const stored = readReviewState();
  if (stored?.items) {
    checks.forEach((input) => {
      const item = stored.items[input.dataset.reviewCheck];
      if (!item) return;
      input.checked = Boolean(item.checked);
      const note = notes.find((field) => field.dataset.reviewNote === input.dataset.reviewCheck);
      if (note && typeof item.note === "string") note.value = item.note;
    });
  }

  checks.forEach((input) => {
    input.addEventListener("change", () => {
      saveReviewState();
      refreshReviewProgress();
      if (input.checked) {
        const note = notes.find((field) => field.dataset.reviewNote === input.dataset.reviewCheck);
        showReviewAlert(input.dataset.reviewLabel || "Casilla", note?.value || "Nada");
      }
    });
  });

  notes.forEach((field) => field.addEventListener("input", saveReviewState));
  if (toastClose) toastClose.addEventListener("click", () => toast?.classList.remove("is-visible"));
  refreshReviewProgress();
  if (checks.length) saveReviewState();

  document.querySelectorAll("[data-current-year]").forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });
})();