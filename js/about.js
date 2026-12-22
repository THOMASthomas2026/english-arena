// About English Arena, Appearance Preferences & Feedback controller
document.addEventListener("DOMContentLoaded", async () => {
  const { nav, storage, data, sound } = window.EnglishArena;
  const user = nav.init("about", "About, Credits & Feedback");
  if (!user) return;

  const escapeHtml = nav.escapeHtml;
  const dataset = await data.load("..");

  // Telegram icons on links
  ["about-telegram-btn", "credits-telegram-btn", "feedback-telegram-btn"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      const label = el.textContent.trim();
      el.innerHTML = `${nav.ICONS.telegram}<span>${escapeHtml(label)}</span>`;
    }
  });

  // Theme control buttons synced with sidebar
  const themeMount = document.getElementById("settings-theme-controls");
  function renderThemeControl() {
    if (!themeMount) return;
    const current = storage.getTheme();
    themeMount.innerHTML = `
      <div class="quiz-controls-group">
        <button type="button" class="btn btn-sm ${current === "light" ? "btn-primary" : "btn-secondary"}" data-pref-theme="light">
          ${nav.ICONS.sun}
          <span>Light Mode</span>
        </button>
        <button type="button" class="btn btn-sm ${current === "dark" ? "btn-primary" : "btn-secondary"}" data-pref-theme="dark">
          ${nav.ICONS.moon}
          <span>Dark Mode</span>
        </button>
      </div>
    `;
  }
  if (themeMount) {
    renderThemeControl();
    themeMount.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-pref-theme]");
      if (!btn) return;
      const next = storage.setTheme(btn.dataset.prefTheme);
      document.querySelectorAll("[data-theme-choice]").forEach((chip) => {
        chip.classList.toggle("is-active", chip.dataset.themeChoice === next);
      });
      renderThemeControl();
    });
  }

  // Feedback form & prefill from ?qid=...
  const form = document.getElementById("feedback-form");
  const catInput = document.getElementById("fb-category");
  const qidInput = document.getElementById("fb-question-id");
  const qtextInput = document.getElementById("fb-question-text");
  const msgInput = document.getElementById("fb-message");
  const dtPreview = document.getElementById("fb-datetime-preview");
  const successBanner = document.getElementById("fb-success-banner");
  const successText = document.getElementById("fb-success-text");
  const historyList = document.getElementById("feedback-history-list");
  const clearBtn = document.getElementById("clear-feedback-btn");

  const params = new URLSearchParams(window.location.search);
  const qidParam = params.get("qid");
  if (qidParam) {
    qidInput.value = qidParam;
    const match = dataset.questionsById.get(qidParam);
    if (match) {
      qtextInput.value = match.question;
    }
  }

  function updateClock() {
    if (dtPreview) {
      dtPreview.textContent = `Timestamp: ${new Date().toLocaleString()}`;
    }
  }
  updateClock();
  setInterval(updateClock, 15000);

  function renderFeedbackHistory() {
    const list = storage.getFeedbackList();
    clearBtn.disabled = list.length === 0;
    if (list.length === 0) {
      historyList.innerHTML = `<div class="empty-state">No feedback notes recorded yet.</div>`;
      return;
    }
    historyList.innerHTML = list
      .map((item) => {
        const dt = new Date(item.createdAt).toLocaleString();
        return `
          <article class="list-row">
            <div>
              <div class="list-row-title">
                <span class="badge">${escapeHtml(item.category)}</span>
                ${item.questionId ? `<span class="badge">${escapeHtml(item.questionId)}</span>` : ""}
              </div>
              ${item.questionText ? `<div class="list-row-sub"><strong>Question:</strong> ${escapeHtml(item.questionText)}</div>` : ""}
              <div class="list-row-sub"><strong>Message:</strong> ${escapeHtml(item.message)}</div>
              <div class="list-row-sub">Recorded on ${escapeHtml(dt)}</div>
            </div>
            <a href="${nav.TELEGRAM_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-xs telegram-link-btn">Send via Telegram</a>
          </article>
        `;
      })
      .join("");
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const message = msgInput.value.trim();
    if (!message) return;

    const saved = storage.addFeedback({
      category: catInput.value,
      questionId: qidInput.value,
      questionText: qtextInput.value,
      message
    });

    if (sound) sound.playCorrect();
    successText.textContent = `Recorded "${saved.category}" on ${new Date(saved.createdAt).toLocaleString()} in your feedback log on this device. Need a direct reply? Tap Contact Me on Telegram.`;
    successBanner.hidden = false;
    msgInput.value = "";
    renderFeedbackHistory();
  });

  clearBtn.addEventListener("click", async () => {
    const ok = await nav.confirmModal({
      title: "Clear Feedback Log?",
      message: "Remove all feedback notes saved on this device?",
      confirmLabel: "Clear Log",
      danger: true
    });
    if (ok) {
      storage.clearFeedbackHistory();
      renderFeedbackHistory();
    }
  });

  renderFeedbackHistory();

  // Daily study goal & progress summary controls
  const goalInput = document.getElementById("settings-daily-goal");
  const goalBtn = document.getElementById("save-daily-goal-btn");
  const goalStatus = document.getElementById("settings-goal-status");
  const progressSummary = document.getElementById("settings-progress-summary");
  const resetProgressBtn = document.getElementById("reset-progress-btn");

  function renderProgressSummary() {
    const progress = storage.getProgress();
    if (goalInput) goalInput.value = String(progress.dailyGoal || 20);
    if (!progressSummary) return;
    const analytics = storage.computeAnalytics(dataset.allQuestions);
    progressSummary.innerHTML = `
      <span><strong>${analytics.totalQuizzes}</strong> quizzes completed</span>
      <span><strong>${analytics.overallAccuracy}%</strong> accuracy</span>
      <span><strong>${analytics.mistakeCount}</strong> active mistakes</span>
      <span><strong>${(progress.bookmarks || []).length}</strong> saved questions</span>
      <span><strong>${(progress.lessonsCompleted || []).length}</strong> grammar lessons done</span>
    `;
  }

  if (goalBtn && goalInput) {
    goalBtn.addEventListener("click", () => {
      const value = Math.round(Number(goalInput.value));
      if (!Number.isFinite(value) || value < 5 || value > 100) {
        if (goalStatus) goalStatus.textContent = "Enter a number from 5 to 100.";
        goalInput.focus();
        return;
      }
      storage.setDailyGoal(value);
      if (goalStatus) goalStatus.textContent = `Goal saved (${value} questions/day).`;
      renderProgressSummary();
    });
  }

  if (resetProgressBtn) {
    resetProgressBtn.addEventListener("click", async () => {
      const ok = await nav.confirmModal({
        title: "Reset Your Study Progress?",
        message: "This clears quiz history, active mistakes, bookmarks, streaks, and completed lessons for your profile on this device. This cannot be undone.",
        confirmLabel: "Reset Progress",
        danger: true
      });
      if (!ok) return;
      storage.resetAllProgress();
      if (goalStatus) goalStatus.textContent = "Progress reset.";
      renderProgressSummary();
    });
  }

  renderProgressSummary();
});
