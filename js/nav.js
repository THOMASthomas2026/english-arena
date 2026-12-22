// Shared responsive sidebar navigation, theme & text-size controls, modal dialog, and study helpers
window.EnglishArena = window.EnglishArena || {};

window.EnglishArena.nav = (() => {
  const TELEGRAM_URL = "https://t.me/saintgebrel";

  const CREDITS = {
    platform: "English Arena",
    tagline: "Learn English. Practice confidently. Improve every day.",
    materialsAuthor: "Derese Getaneh Woldemariam (MA in TEFL)",
    developer: "Thomas Tadege Eshibel"
  };

  const ICONS = {
    brand:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    dashboard:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
    grammar:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    quiz:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>',
    vocabulary:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 9 4.9-9 4.9L3 6.9 12 2Z"/><path d="m3 12 9 4.9 9-4.9"/><path d="m3 17.1 9 4.9 9-4.9"/></svg>',
    reading:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    conversation:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/><path d="M8 9h8"/><path d="M8 13h5"/></svg>',
    saved:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>',
    bookmarkOutline:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>',
    bookmarkFilled:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>',
    progress:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    about:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
    sun:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
    moon:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    telegram:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
    soundOn:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    soundOff:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
    menu:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
    close:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    logout:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    arrowRight:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>'
  };

  const NAV_GROUPS = [
    {
      label: "Main",
      items: [
        { id: "dashboard", label: "Dashboard", href: "dashboard.html", icon: ICONS.dashboard }
      ]
    },
    {
      label: "Learn",
      items: [
        { id: "grammar", label: "Grammar Academy", href: "grammar.html", icon: ICONS.grammar },
        { id: "vocabulary", label: "Vocabulary", href: "vocabulary.html", icon: ICONS.vocabulary },
        { id: "reading", label: "Reading", href: "reading.html", icon: ICONS.reading },
        { id: "conversation", label: "Conversation", href: "conversation.html", icon: ICONS.conversation },
        { id: "aptitude", label: "Aptitude Academy", href: "aptitude.html", icon: ICONS.quiz }
      ]
    },
    {
      label: "Study Resources",
      items: [
        { id: "notes", label: "Grade 12 Notes", href: "notes.html", icon: ICONS.reading },
        { id: "library", label: "Study Library", href: "library.html", icon: ICONS.reading }
      ]
    },
    {
      label: "Practice & Track",
      items: [
        { id: "quiz", label: "Exam Arena", href: "quiz.html", icon: ICONS.quiz },
        { id: "saved", label: "Saved Questions", href: "saved.html", icon: ICONS.saved },
        { id: "progress", label: "My Progress", href: "progress.html", icon: ICONS.progress }
      ]
    },
    {
      label: "Support",
      items: [
        { id: "about", label: "About & Feedback", href: "about.html", icon: ICONS.about },
        { id: "contact", label: "Contact Me", href: TELEGRAM_URL, icon: ICONS.telegram, external: true }
      ]
    }
  ];

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatSourceName(source) {
    if (!source) return "Grade 12 Prep";
    if (source.includes("Debrebrehan")) return "Grade 12 Self-Test";
    if (source.includes("Bright_Academy")) return "Bright Academy Grammar";
    if (source.includes("Selective English Questions")) return "Selective English Practice";
    return source;
  }

  function createGlobalFooter() {
    const footer = document.createElement("footer");
    footer.className = "app-global-footer";
    footer.setAttribute("aria-label", "English Arena footer");
    footer.innerHTML = `
      <div class="app-footer-brand">
        <img src="../assets/images/english-arena-mark.svg" alt="English Arena logo" class="app-footer-logo">
        <span>English Arena</span>
      </div>
      <p class="app-footer-tagline">Learn. Practice. Achieve.</p>
      <div class="app-footer-meta">
        <span>© 2026 English Arena. All rights reserved.</span>
        <a href="https://thomi.pages.dev/" target="_blank" rel="noopener noreferrer">Designed &amp; Developed by Thomas Tadege Eshibel</a>
        <a href="about.html">About &amp; Feedback</a>
      </div>
    `;
    return footer;
  }

  function init(activeId, subtitle = "Grade 12 Exam Prep") {
    const { storage, sound } = window.EnglishArena;
    const user = storage.requireAuth("../index.html");
    if (!user) return null;

    const shell = document.querySelector(".arena-shell");
    const headerMount = document.getElementById("app-topbar");
    if (!shell || !headerMount) return user;

    const soundEnabled = sound ? sound.isEnabled() : true;
    const currentTheme = storage.getTheme();

    headerMount.className = "surface-card mobile-topbar";
    headerMount.innerHTML = `
      <div class="mobile-topbar-left">
        <button id="sidebar-open-btn" type="button" class="icon-btn" aria-label="Open navigation menu" aria-expanded="false" aria-controls="app-sidebar">
          ${ICONS.menu}
        </button>
        <a class="brand" href="dashboard.html">
          <img class="brand-logo" src="../assets/images/english-arena-mark.svg" alt="English Arena">
          <div class="brand-text">
            <span class="brand-sub">${escapeHtml(subtitle)}</span>
          </div>
        </a>
      </div>
      <div class="mobile-topbar-right">
        <button id="mobile-theme-btn" type="button" class="icon-btn" aria-label="Toggle Light or Dark Mode" title="Switch Theme">
          ${currentTheme === "dark" ? ICONS.sun : ICONS.moon}
        </button>
        <button id="mobile-sound-btn" type="button" class="icon-btn" aria-label="Toggle sound">
          ${soundEnabled ? ICONS.soundOn : ICONS.soundOff}
        </button>
      </div>
    `;

    const backdrop = document.createElement("div");
    backdrop.id = "sidebar-backdrop";
    backdrop.className = "sidebar-backdrop";

    const sidebar = document.createElement("aside");
    sidebar.id = "app-sidebar";
    sidebar.className = "app-sidebar";
    sidebar.setAttribute("aria-label", "Main Navigation");
    sidebar.setAttribute("aria-hidden", String(window.matchMedia("(max-width: 1024px)").matches));
    backdrop.setAttribute("aria-hidden", "true");

    const groupsHtml = NAV_GROUPS.map((group) => {
      const linksHtml = group.items
        .map((link) => {
          const activeClass = link.id === activeId ? "is-active" : "";
          return `
            <a class="sidebar-link ${activeClass}" href="${link.href}"${link.external ? ' target="_blank" rel="noopener noreferrer"' : ""}>
              <span class="sidebar-icon">${link.icon}</span>
              <span>${link.label}</span>
            </a>
          `;
        })
        .join("");
      return `
        <div class="sidebar-group">
          <div class="sidebar-group-label">${group.label}</div>
          ${linksHtml}
        </div>
      `;
    }).join("");

    sidebar.innerHTML = `
      <div class="sidebar-header">
        <a class="brand" href="dashboard.html">
          <img class="brand-logo" src="../assets/images/english-arena-mark.svg" alt="English Arena">
          <div class="brand-text">
            <span class="brand-sub">Grade 12 Exam Prep</span>
          </div>
        </a>
        <button id="sidebar-close-btn" type="button" class="icon-btn sidebar-close-btn" aria-label="Close menu">
          ${ICONS.close}
        </button>
      </div>

      <nav class="sidebar-nav">
        ${groupsHtml}
      </nav>

      <div class="sidebar-footer">
        <button id="sidebar-sound-btn" type="button" class="btn btn-secondary btn-sm sidebar-action-btn">
          ${soundEnabled ? ICONS.soundOn : ICONS.soundOff}
          <span>${soundEnabled ? "Sound: On" : "Sound: Off"}</span>
        </button>

        <button id="logout-btn" type="button" class="btn btn-ghost btn-sm sidebar-action-btn">
          ${ICONS.logout}
          <span>Log Out</span>
        </button>
      </div>
    `;

    const desktopThemeCorner = document.createElement("div");
    desktopThemeCorner.className = "desktop-top-actions";
    desktopThemeCorner.innerHTML = `
      <div class="theme-switch-row theme-switch-corner" role="group" aria-label="Color Theme">
        <button id="theme-light-btn" type="button" class="theme-chip ${currentTheme === "light" ? "is-active" : ""}" data-theme-choice="light">
          ${ICONS.sun}
          <span>Light</span>
        </button>
        <button id="theme-dark-btn" type="button" class="theme-chip ${currentTheme === "dark" ? "is-active" : ""}" data-theme-choice="dark">
          ${ICONS.moon}
          <span>Dark</span>
        </button>
      </div>
    `;
    headerMount.insertAdjacentElement("afterend", desktopThemeCorner);

    const layout = document.createElement("div");
    layout.className = "app-layout";
    shell.parentNode.insertBefore(layout, shell);
    layout.appendChild(backdrop);
    layout.appendChild(sidebar);
    layout.appendChild(shell);
    shell.appendChild(createGlobalFooter());

    function setDrawerOpen(open) {
      sidebar.classList.toggle("is-open", open);
      backdrop.classList.toggle("is-open", open);
      const openButton = document.getElementById("sidebar-open-btn");
      if (openButton) openButton.setAttribute("aria-expanded", String(open));
      backdrop.setAttribute("aria-hidden", String(!open));
      sidebar.setAttribute("aria-hidden", String(!open && window.matchMedia("(max-width: 1024px)").matches));
      document.body.classList.toggle("drawer-open", open && window.matchMedia("(max-width: 1024px)").matches);
    }

    document.getElementById("sidebar-open-btn").addEventListener("click", () => setDrawerOpen(true));
    document.getElementById("sidebar-close-btn").addEventListener("click", () => setDrawerOpen(false));
    backdrop.addEventListener("click", () => setDrawerOpen(false));
    sidebar.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setDrawerOpen(false));
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setDrawerOpen(false);
    });
    window.addEventListener("resize", () => {
      if (!window.matchMedia("(max-width: 1024px)").matches) {
        setDrawerOpen(false);
        sidebar.removeAttribute("aria-hidden");
      } else if (!sidebar.classList.contains("is-open")) {
        sidebar.setAttribute("aria-hidden", "true");
      }
    });

    function updateSoundButtons(isOn) {
      const sideBtn = document.getElementById("sidebar-sound-btn");
      const mobBtn = document.getElementById("mobile-sound-btn");
      if (sideBtn) {
        sideBtn.innerHTML = `${isOn ? ICONS.soundOn : ICONS.soundOff}<span>${isOn ? "Sound: On" : "Sound: Off"}</span>`;
      }
      if (mobBtn) {
        mobBtn.innerHTML = isOn ? ICONS.soundOn : ICONS.soundOff;
      }
    }

    function handleSoundToggle() {
      if (!sound) return;
      const isOn = sound.toggle();
      updateSoundButtons(isOn);
    }

    function updateThemeButtons(theme) {
      const mobThemeBtn = document.getElementById("mobile-theme-btn");
      if (mobThemeBtn) {
        mobThemeBtn.innerHTML = theme === "dark" ? ICONS.sun : ICONS.moon;
        mobThemeBtn.setAttribute("aria-label", theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode");
      }
      document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.themeChoice === theme);
      });
    }

    function applyThemeChoice(theme) {
      const next = storage.setTheme(theme);
      updateThemeButtons(next);
    }

    const mobThemeBtn = document.getElementById("mobile-theme-btn");
    const lightBtn = document.getElementById("theme-light-btn");
    const darkBtn = document.getElementById("theme-dark-btn");
    if (mobThemeBtn) {
      mobThemeBtn.addEventListener("click", () => applyThemeChoice(storage.toggleTheme()));
    }
    if (lightBtn) lightBtn.addEventListener("click", () => applyThemeChoice("light"));
    if (darkBtn) darkBtn.addEventListener("click", () => applyThemeChoice("dark"));

    const sideSoundBtn = document.getElementById("sidebar-sound-btn");
    const mobSoundBtn = document.getElementById("mobile-sound-btn");
    if (sideSoundBtn) sideSoundBtn.addEventListener("click", handleSoundToggle);
    if (mobSoundBtn) mobSoundBtn.addEventListener("click", handleSoundToggle);

    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        document.dispatchEvent(new CustomEvent("english-arena:logout"));
        if (sound) sound.stopSpeaking();
        storage.clearUser();
        window.location.href = "../index.html";
      });
    }

    return user;
  }

  // Apply the persistent large reading setting without per-page controls.
  function renderReadingControls(container) {
    if (!container || !window.EnglishArena.storage) return;
    const storage = window.EnglishArena.storage;
    const current = storage.getReadingSize();
    const options = [
      { value: "small", label: "Small", description: "Compact reading" },
      { value: "normal", label: "Normal", description: "Recommended" },
      { value: "large", label: "Large", description: "Comfortable reading" }
    ];
    container.innerHTML = options.map((option) => `
      <button type="button" class="reading-size-option${option.value === current ? " is-active" : ""}"
        data-reading-size-option="${option.value}" aria-pressed="${option.value === current}">
        <strong>${option.label}</strong><span>${option.description}</span>
      </button>
    `).join("");
    container.querySelectorAll("[data-reading-size-option]").forEach((button) => {
      button.addEventListener("click", () => {
        const selected = storage.setReadingSize(button.dataset.readingSizeOption);
        container.querySelectorAll("[data-reading-size-option]").forEach((item) => {
          const active = item.dataset.readingSizeOption === selected;
          item.classList.toggle("is-active", active);
          item.setAttribute("aria-pressed", String(active));
        });
      });
    });
  }

  function cleanSpeechText(text) {
    return String(text || "")
      .replace(/_{2,}|-{3,}/g, " blank ")
      .replace(/[✓✕○●★☆→←↑↓•·※◆◇■□]+/g, " ")
      .replace(/\s*\/\s*/g, " or ")
      .replace(/["'`*#]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  // Keep fill-in-the-blank prompts visually consistent across every question
  // surface. Some source files use underscores, dot leaders, or a lone
  // ellipsis for the missing answer; all of those become a clear answer line.
  function formatQuestionText(text) {
    return String(text || "")
      .replace(/_+/g, "_____")
      .replace(/[.…·]{4,}/g, "________")
      .replace(/-{3,}/g, "_____")
      .replace(/(?:\.\s*){3,}/g, "_____")
      .replace(/\s{2,}/g, " ")
      .replace(/_+/g, "_____")
      .trim();
  }

  function getRuleHeading(q) {
    if (!q) return "Concept";
    if (q.category === "Grammar") return "Grammar Rule";
    if (q.category === "Reading Comprehension") return "Passage Evidence & Strategy";
    if (q.category === "Substitution" || q.topic === "Vocabulary") return "Word Meaning & Usage";
    if (q.category === "Paragraph Coherence" || q.category === "Communicative Activities") return "Coherence Rule";
    return "Concept";
  }

  // Build structured educational explanation HTML with clean visible core & collapsible extra study details
  function renderExplanationHtml(q) {
    if (!q) return "";
    const coreParts = [];
    const moreParts = [];
    const details = q.explanationDetails || null;

    if (q.correctAnswer) {
      const optionText = (q.options && q.options[q.correctAnswer]) || "";
      coreParts.push(
        `<div class="explanation-row"><strong>Correct Answer:</strong> ${escapeHtml(q.correctAnswer)}${optionText ? `. ${escapeHtml(optionText)}` : ""}</div>`
      );
    } else {
      coreParts.push(
        `<div class="explanation-row"><strong>Correct Answer:</strong> Not provided in the current study guide.</div>`
      );
    }

    if (details && details.whyCorrect) {
      coreParts.push(
        `<div class="explanation-row"><strong>Why?</strong> ${escapeHtml(details.whyCorrect)}</div>`
      );
    } else if (q.explanation) {
      coreParts.push(
        `<div class="explanation-row"><strong>Why?</strong> ${escapeHtml(q.explanation)}</div>`
      );
    } else {
      coreParts.push(
        `<div class="explanation-row"><strong>Why?</strong> A detailed explanation has not been added for this item yet.</div>`
      );
    }

    if (q.explanation && details && details.whyCorrect) {
      coreParts.push(
        `<div class="explanation-row"><span class="badge explanation-source-badge">Teacher Key Note</span> ${escapeHtml(q.explanation)}</div>`
      );
    }

    if (details && details.ruleOrConcept) {
      coreParts.push(
        `<div class="explanation-row"><strong>${escapeHtml(getRuleHeading(q))}:</strong> ${escapeHtml(details.ruleOrConcept)}</div>`
      );
    }

    if (details) {
      if (details.whyOthersWrong) {
        moreParts.push(
          `<div class="explanation-row"><strong>Why Not the Others?</strong> ${escapeHtml(details.whyOthersWrong)}</div>`
        );
      }
      if (Array.isArray(details.examples) && details.examples.length > 0) {
        const exList = details.examples.map((ex) => `<li>${escapeHtml(ex)}</li>`).join("");
        moreParts.push(
          `<div class="explanation-row"><strong>Examples:</strong><ul class="explanation-examples">${exList}</ul></div>`
        );
      }
      if (details.memoryTip) {
        moreParts.push(
          `<div class="explanation-row"><strong>Remember This:</strong> ${escapeHtml(details.memoryTip)}</div>`
        );
      }
      if (details.commonMistake) {
        moreParts.push(
          `<div class="explanation-row"><strong>Common Mistake to Avoid:</strong> ${escapeHtml(details.commonMistake)}</div>`
        );
      }
    }

    const collapsibleHtml =
      moreParts.length > 0
        ? `<details class="explanation-more">
            <summary>Why Not the Others?, Examples &amp; Remember This</summary>
            <div class="explanation-more-body">${moreParts.join("")}</div>
          </details>`
        : "";

    const flagHtml = q.sourceFlag
      ? `<div class="callout callout-note explanation-flag-note"><strong>Exam Note:</strong> ${escapeHtml(q.sourceFlag)}</div>`
      : "";

    return `<div class="explanation-sections">${coreParts.join("")}${collapsibleHtml}${flagHtml}</div>`;
  }

  // Build clear, natural spoken narration text for a question + its full explanation
  function buildExplanationSpeechText(q) {
    if (!q) return "";
    const details = q.explanationDetails;
    if (!q.correctAnswer && !q.explanation && (!details || !details.whyCorrect)) {
      return "A detailed explanation is not available for this question yet.";
    }

    const pieces = [];
    const correctText = q.correctAnswer && q.options ? q.options[q.correctAnswer] || "" : "";
    if (q.correctAnswer) {
      pieces.push(`The correct answer is ${q.correctAnswer}${correctText ? `, ${correctText}` : ""}.`);
    } else {
      pieces.push("An answer key is not provided for this practice item.");
    }

    if (details) {
      if (details.whyCorrect) pieces.push(details.whyCorrect);
      if (details.ruleOrConcept) pieces.push(`${getRuleHeading(q)}: ${details.ruleOrConcept}`);
      if (details.whyOthersWrong) pieces.push(`Why the other choices do not fit: ${details.whyOthersWrong}`);
      if (Array.isArray(details.examples) && details.examples.length > 0) {
        pieces.push(`Examples: ${details.examples.join(" ")}`);
      }
      if (details.memoryTip) pieces.push(`Remember this: ${details.memoryTip}`);
    } else if (q.explanation) {
      pieces.push(q.explanation);
    }
    return cleanSpeechText(pieces.join(" "));
  }

  // Reusable styled confirmation modal dialog (replaces browser window.confirm)
  function confirmModal({ title, message, confirmLabel = "Confirm", danger = false }) {
    return new Promise((resolve) => {
      const backdrop = document.createElement("div");
      backdrop.className = "arena-modal-backdrop";
      backdrop.innerHTML = `
        <div class="arena-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <h3 id="modal-title">${escapeHtml(title)}</h3>
          <p>${escapeHtml(message)}</p>
          <div class="arena-modal-actions">
            <button type="button" class="btn btn-secondary" data-action="cancel">Cancel</button>
            <button type="button" class="btn ${danger ? "btn-danger" : "btn-primary"}" data-action="confirm">${escapeHtml(confirmLabel)}</button>
          </div>
        </div>
      `;

      function cleanup(result) {
        document.removeEventListener("keydown", onKey);
        backdrop.remove();
        resolve(result);
      }

      function onKey(e) {
        if (e.key === "Escape") cleanup(false);
      }

      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) cleanup(false);
      });
      backdrop.querySelector('[data-action="cancel"]').addEventListener("click", () => cleanup(false));
      backdrop.querySelector('[data-action="confirm"]').addEventListener("click", () => cleanup(true));
      document.addEventListener("keydown", onKey);
      document.body.appendChild(backdrop);
      backdrop.querySelector('[data-action="confirm"]').focus();
    });
  }

  return {
    init,
    escapeHtml,
    formatSourceName,
    confirmModal,
    renderReadingControls,
    renderExplanationHtml,
    buildExplanationSpeechText,
    cleanSpeechText,
    formatQuestionText,
    TELEGRAM_URL,
    CREDITS,
    ICONS
  };
})();
