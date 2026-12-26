document.addEventListener("DOMContentLoaded", () => {
  const { storage } = window.EnglishArena;
  const loginDialog = document.getElementById("login-dialog");
  const themeToggle = document.querySelector(".theme-toggle");
  const menuToggle = document.querySelector(".mobile-menu-toggle");
  const navigation = document.getElementById("primary-navigation");

  // These assets are deliberately opt-in: the interface must never imply that
  // a substitute image or synthetic recording is Getaw's authentic material.
  const getawPortrait = document.querySelector(".hero-portrait");
  const getawPortraitImage = getawPortrait?.querySelector("img");
  if (getawPortraitImage && getawPortrait) {
    getawPortraitImage.addEventListener("load", () => getawPortrait.removeAttribute("hidden"), { once: true });
    getawPortraitImage.addEventListener("error", () => getawPortrait.setAttribute("hidden", ""), { once: true });
    if (getawPortraitImage.complete) {
      if (getawPortraitImage.naturalWidth > 0) getawPortrait.removeAttribute("hidden");
      else getawPortrait.setAttribute("hidden", "");
    }
  }

  const voiceButton = document.querySelector("[data-getaw-audio]");
  const voicePlayer = document.querySelector("[data-getaw-audio-player]");
  const voiceStatus = document.querySelector("[data-getaw-audio-status]");
  if (voiceButton && voicePlayer && voiceStatus) {
    voicePlayer.src = "assets/audio/getaw-amharic.mp3";
    voicePlayer.addEventListener("canplay", () => {
      voiceButton.disabled = false;
      voiceButton.removeAttribute("aria-disabled");
      voiceButton.setAttribute("aria-label", "Play Getaw's Amharic message");
      voiceStatus.textContent = "Play Getaw's authentic Amharic message";
    }, { once: true });
    voicePlayer.addEventListener("error", () => {
      voiceButton.disabled = true;
      voiceButton.setAttribute("aria-disabled", "true");
      voiceStatus.textContent = "Authentic voice recording coming soon";
    }, { once: true });
    voiceButton.addEventListener("click", async () => {
      if (voicePlayer.paused) await voicePlayer.play();
      else voicePlayer.pause();
    });
    voicePlayer.addEventListener("play", () => {
      voiceButton.classList.add("is-playing");
      voiceButton.querySelector(".hero-audio-icon").textContent = "❚❚";
      voiceButton.setAttribute("aria-label", "Pause Getaw's Amharic message");
      voiceStatus.textContent = "Playing Getaw's message";
    });
    voicePlayer.addEventListener("pause", () => {
      voiceButton.classList.remove("is-playing");
      voiceButton.querySelector(".hero-audio-icon").textContent = "▶";
      voiceButton.setAttribute("aria-label", "Play Getaw's Amharic message");
      voiceStatus.textContent = "Getaw's message paused";
    });
    voicePlayer.addEventListener("ended", () => voicePlayer.dispatchEvent(new Event("pause")));
  }
  fetch("data/content-stats.json", { cache: "no-cache" })
    .then((response) => response.ok ? response.json() : null)
    .then((stats) => {
      if (!stats) return;
      const englishQuestions = Number(stats.questionBanks?.english?.records) || 0;
      const aptitudeQuestions = Number(stats.questionBanks?.aptitude?.records) || 0;
      const grade12EnglishScored = Number(stats.questionBanks?.english?.sources?.grade12EnglishScored) || 0;
      const aptitudeTopics = Number(stats.questionBanks?.aptitude?.topics) || 0;
      const vocabularyPractice = Number(stats.resources?.vocabularyPracticeItems) || 0;
      const grade12NoteTopics = Number(stats.resources?.grade12NoteTopics) || 0;
      const grade12NoteSections = Number(stats.resources?.grade12NoteSections) || 0;
      const values = {
        "english-total": `${englishQuestions + vocabularyPractice}+`,
        "english-question-count": `${englishQuestions}+`,
        "aptitude-count": `${aptitudeQuestions}+`,
        "grade12-english-scored": `${grade12EnglishScored}+`,
        "aptitude-topics": `${aptitudeTopics}+`,
        "vocabulary-practice-count": `${vocabularyPractice}+`,
        "grade12-note-topics": `${grade12NoteTopics}+`,
        "grade12-note-sections": `${grade12NoteSections}+`
      };
      document.querySelectorAll("[data-content-stat]").forEach((element) => {
        const value = values[element.dataset.contentStat];
        if (value !== undefined) element.textContent = value;
      });
    })
    .catch(() => {
      // Keep verified fallback values already rendered in the HTML.
    });

  function syncThemeButton() {
    const dark = storage.getTheme() === "dark";
    themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    themeToggle.innerHTML = dark
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z"/></svg>';
  }

  function closeNavigation() {
    menuToggle.setAttribute("aria-expanded", "false");
    navigation.classList.remove("is-open");
  }

  storage.applyTheme(storage.getTheme());
  syncThemeButton();
  themeToggle.addEventListener("click", () => {
    storage.toggleTheme();
    syncThemeButton();
  });

  document.querySelectorAll("[data-open-login]").forEach((button) => {
    button.addEventListener("click", () => {
      const destination = button.dataset.authDestination;
      const url = new URL(window.location.href);
      if (destination) url.searchParams.set("returnTo", destination);
      else url.searchParams.delete("returnTo");
      window.history.replaceState({}, "", url);
      if (typeof loginDialog.showModal === "function") loginDialog.showModal();
      else loginDialog.setAttribute("open", "");
    });
  });
  document.querySelectorAll("[data-close-login]").forEach((button) => {
    button.addEventListener("click", () => loginDialog.close());
  });
  loginDialog.addEventListener("click", (event) => {
    if (event.target === loginDialog) loginDialog.close();
  });

  const openContributionDialogs = new Set();
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let savedScrollY = 0;

  function lockPageScroll(dialog) {
    if (openContributionDialogs.size === 0) {
      savedScrollY = window.scrollY;
      document.body.style.setProperty("--contribution-modal-scroll-top", `${-savedScrollY}px`);
      document.body.classList.add("contribution-modal-open");
    }
    openContributionDialogs.add(dialog);
  }

  function restorePageScroll(dialog) {
    if (!openContributionDialogs.delete(dialog) || openContributionDialogs.size > 0) return;

    document.body.classList.remove("contribution-modal-open");
    document.body.style.removeProperty("--contribution-modal-scroll-top");
    const previousScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, savedScrollY);
    document.documentElement.style.scrollBehavior = previousScrollBehavior;
  }

  function closeContributionDialog(dialog) {
    if (!dialog.open || dialog.classList.contains("is-closing")) return;
    dialog.classList.add("is-closing");
    window.setTimeout(() => {
      if (dialog.open) dialog.close();
    }, reducedMotionQuery.matches ? 0 : 220);
  }

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const activeDialogs = Array.from(openContributionDialogs);
    const dialog = activeDialogs[activeDialogs.length - 1];
    if (!dialog) return;
    event.preventDefault();
    closeContributionDialog(dialog);
  }, true);

  document.querySelectorAll(".contribution-section [aria-haspopup='dialog'][aria-controls]").forEach((button) => {
    const dialogId = button.getAttribute("aria-controls");
    const dialog = document.getElementById(dialogId);
    if (!(dialog instanceof HTMLDialogElement)) {
      throw new Error(`Contribution dialog "${dialogId}" was not found.`);
    }

    button.addEventListener("click", () => {
      if (dialog.open) return;
      dialog.classList.remove("is-closing");
      dialog.showModal();
      lockPageScroll(dialog);
    });
  });

  document.querySelectorAll(".contribution-dialog").forEach((dialog) => {
    dialog.querySelectorAll("[data-close-contribution]").forEach((button) => {
      button.addEventListener("click", () => closeContributionDialog(dialog));
    });
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeContributionDialog(dialog);
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeContributionDialog(dialog);
    });
    dialog.addEventListener("close", () => {
      dialog.classList.remove("is-closing");
      restorePageScroll(dialog);
    });
  });

  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    navigation.classList.toggle("is-open", !isOpen);
  });
  navigation.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeNavigation);
  });

  if (window.location.hash === "#login") {
    loginDialog.showModal();
  }
});
