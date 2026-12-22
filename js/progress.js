// My Progress & Mistake Review controller
document.addEventListener("DOMContentLoaded", async () => {
  const { nav, storage, data, sound } = window.EnglishArena;
  const user = nav.init("progress", "My Progress · Analytics, Badges & Mistakes");
  if (!user) return;

  const escapeHtml = nav.escapeHtml;
  const dataset = await data.load("..");

  const pQuizzes = document.getElementById("p-quizzes");
  const pBest = document.getElementById("p-best");
  const pAnswered = document.getElementById("p-answered");
  const pBreakdown = document.getElementById("p-breakdown");
  const pAccuracy = document.getElementById("p-accuracy");
  const pXP = document.getElementById("p-xp");
  const pStreak = document.getElementById("p-streak");
  const pGoalStatus = document.getElementById("p-goal-status");

  const goalForm = document.getElementById("goal-form");
  const goalInput = document.getElementById("goal-input");
  const goalSavedMsg = document.getElementById("goal-saved-msg");
  const topicMasteryBox = document.getElementById("topic-mastery-box");
  const badgesCount = document.getElementById("badges-count");
  const badgesGrid = document.getElementById("badges-grid");

  const mistakeTopicFilter = document.getElementById("mistake-topic-filter");
  const retryTopicBtn = document.getElementById("retry-topic-mistakes-btn");
  const retryAllBtn = document.getElementById("retry-all-mistakes-btn");
  const mistakesListEl = document.getElementById("mistakes-list");
  const fullHistoryEl = document.getElementById("full-history-list");
  const resetBtn = document.getElementById("reset-progress-btn");

  function formatDuration(seconds) {
    const s = Math.max(0, Number(seconds) || 0);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
  }

  function renderAll() {
    const analytics = storage.computeAnalytics(dataset.allQuestions);
    const { progress } = analytics;

    pQuizzes.textContent = String(analytics.totalQuizzes);
    pBest.textContent = analytics.totalQuizzes > 0 ? `Best score: ${analytics.bestScore}%` : "Best score: —";
    pAnswered.textContent = String(analytics.totalAnswered);
    pBreakdown.textContent = `${analytics.totalCorrect} correct · ${analytics.totalIncorrect} incorrect`;
    pAccuracy.textContent = analytics.totalAnswered > 0 ? `${analytics.overallAccuracy}%` : "—";
    pXP.textContent = `${progress.xp} XP earned`;
    pStreak.textContent = `${analytics.effectiveStreak} ${analytics.effectiveStreak === 1 ? "day" : "days"}`;
    pGoalStatus.textContent = `${analytics.todayQuestions} / ${progress.dailyGoal} today`;

    goalInput.value = String(progress.dailyGoal);

    // Topic mastery overview
    if (analytics.topicsMastered.length === 0 && analytics.weakTopics.length === 0) {
      topicMasteryBox.innerHTML = `<div class="empty-state">Complete a topic quiz to see topics mastered (80%+ with 0 mistakes) and topics requiring improvement.</div>`;
    } else {
      const masteredNames = analytics.topicsMastered.map((t) => `${t.topic} (${t.accuracy}%)`).join(", ") || "None yet";
      const weakNames = analytics.weakTopics.map((t) => `${t.topic}`).join(", ") || "None";
      topicMasteryBox.innerHTML = `
        <div class="stack-list">
          <div class="list-row">
            <div>
              <div class="list-row-title"><span class="badge badge-ok">✓ Topics Mastered</span></div>
              <div class="list-row-sub">${escapeHtml(masteredNames)}</div>
            </div>
          </div>
          <div class="list-row">
            <div>
              <div class="list-row-title"><span class="badge badge-warn">Needs Improvement</span></div>
              <div class="list-row-sub">${escapeHtml(weakNames)}</div>
            </div>
          </div>
        </div>
      `;
    }

    // Achievements
    const unlockedCount = analytics.unlockedBadges.filter((b) => b.unlocked).length;
    badgesCount.textContent = `${unlockedCount} / ${analytics.unlockedBadges.length} Unlocked`;
    badgesGrid.innerHTML = analytics.unlockedBadges
      .map(
        (b) => `
        <article class="badge-card ${b.unlocked ? "is-unlocked" : ""}">
          <span class="badge ${b.unlocked ? "badge-ok" : ""}">${b.unlocked ? "Unlocked" : "Locked"}</span>
          <h4>${escapeHtml(b.title)}</h4>
          <p>${escapeHtml(b.description)}</p>
        </article>
      `
      )
      .join("");

    // Populate mistake topic filter
    const mistakeEntries = Object.values(progress.mistakes)
      .map((entry) => ({
        entry,
        question: dataset.questionsById.get(entry.questionId)
      }))
      .filter((pair) => Boolean(pair.question));

    const previousFilter = mistakeTopicFilter.value || "all";
    const mistakeTopics = Array.from(new Set(mistakeEntries.map((m) => m.question.topic)));
    mistakeTopicFilter.innerHTML = `<option value="all">All Topics (${mistakeEntries.length})</option>`;
    mistakeTopics.forEach((topic) => {
      const count = mistakeEntries.filter((m) => m.question.topic === topic).length;
      const opt = document.createElement("option");
      opt.value = topic;
      opt.textContent = `${topic} (${count})`;
      mistakeTopicFilter.appendChild(opt);
    });
    if ([...mistakeTopicFilter.options].some((o) => o.value === previousFilter)) {
      mistakeTopicFilter.value = previousFilter;
    }

    renderMistakesList(mistakeEntries);

    // Full history
    if (progress.history.length === 0) {
      fullHistoryEl.innerHTML = `<div class="empty-state">No quiz history recorded yet.</div>`;
    } else {
      fullHistoryEl.innerHTML = progress.history
        .map((h) => {
          const d = new Date(h.date).toLocaleString();
          const badgeClass = h.percentage >= 75 ? "badge-ok" : h.percentage >= 50 ? "badge-warn" : "badge-danger";
          return `
            <div class="list-row">
              <div>
                <div class="list-row-title">${escapeHtml(h.quizName)}</div>
                <div class="list-row-sub">${escapeHtml(h.subject)} · ${escapeHtml(d)} · Time: ${formatDuration(h.timeSpentSeconds)} · Unanswered: ${h.unansweredCount}</div>
              </div>
              <div class="list-row-meta">
                <span class="badge ${badgeClass}">${h.correctCount}/${h.totalQuestions} (${h.percentage}%)</span>
                <span class="list-row-sub">+${h.xpEarned} XP</span>
              </div>
            </div>
          `;
        })
        .join("");
    }
  }

  function renderMistakesList(mistakeEntries) {
    const selectedTopic = mistakeTopicFilter.value || "all";
    const filtered =
      selectedTopic === "all"
        ? mistakeEntries
        : mistakeEntries.filter((m) => m.question.topic === selectedTopic);

    retryAllBtn.disabled = mistakeEntries.length === 0;
    retryTopicBtn.disabled = filtered.length === 0;

    if (filtered.length === 0) {
      mistakesListEl.innerHTML = `
        <div class="empty-state">
          ${
            mistakeEntries.length === 0
              ? "Your mistakes list is empty! Any incorrect answers from future quizzes will appear here for targeted practice."
              : "No missed questions in this topic."
          }
        </div>
      `;
      return;
    }

    mistakesListEl.innerHTML = "";
    filtered.forEach(({ entry, question }) => {
      const correctText = question.correctAnswer
        ? `${question.correctAnswer}. ${question.options[question.correctAnswer] || ""}`
        : "No key in source";

      const card = document.createElement("article");
      card.className = "review-item";
      card.innerHTML = `
        <div class="quiz-meta-row">
          <div class="badge-group">
            <span class="badge">${escapeHtml(question.topic)}</span>
            <span class="badge">${escapeHtml(nav.formatSourceName(question.source))} · #${question.originalQuestionNumber}</span>
          </div>
          <span class="badge badge-warn">Repeat Mastery: ${entry.masteryCount || 0} / 2</span>
        </div>
        <p class="review-question">${escapeHtml(question.question)}</p>
        ${sound && sound.canSpeak() ? `<button type="button" class="btn btn-secondary btn-sm mistake-listen-btn" data-qid="${question.id}">Listen to Question &amp; Options</button>` : ""}
        ${nav.renderExplanationHtml(question)}
        <div class="review-actions">
          <a href="about.html?qid=${encodeURIComponent(question.id)}#feedback" class="btn btn-ghost btn-sm">Report Issue</a>
          <button type="button" class="btn btn-ghost btn-sm clear-mistake-btn" data-qid="${question.id}">Remove from List</button>
        </div>
      `;
      mistakesListEl.appendChild(card);
    });

    mistakesListEl.querySelectorAll(".clear-mistake-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qId = btn.dataset.qid;
        if (!qId) return;
        if (sound) sound.playSelect();
        storage.removeMistakeManually(qId);
        renderAll();
      });
    });
    mistakesListEl.querySelectorAll(".mistake-listen-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const question = dataset.questionsById.get(btn.dataset.qid);
        if (!question || !sound) return;
        const options = Object.entries(question.options || {}).map(([letter, text]) => `Option ${letter}: ${nav.cleanSpeechText(text)}.`).join(" ");
        sound.speak(`${nav.cleanSpeechText(question.question)}. ${options}`);
      });
    });
  }

  goalForm.addEventListener("submit", (event) => {
    event.preventDefault();
    storage.setDailyGoal(goalInput.value);
    if (sound) sound.playCorrect();
    renderAll();
    goalSavedMsg.hidden = false;
    setTimeout(() => {
      goalSavedMsg.hidden = true;
    }, 2000);
  });

  mistakeTopicFilter.addEventListener("change", () => renderAll());

  retryAllBtn.addEventListener("click", () => {
    window.location.href = "quiz.html?mode=mistakes&topic=all";
  });

  retryTopicBtn.addEventListener("click", () => {
    const topic = mistakeTopicFilter.value || "all";
    window.location.href = `quiz.html?mode=mistakes&topic=${encodeURIComponent(topic)}`;
  });

  resetBtn.addEventListener("click", async () => {
    const confirmed = await nav.confirmModal({
      title: "Reset All Progress?",
      message: "This will permanently clear all XP, daily streaks, completed lessons, quiz history, and mistake tracking.",
      confirmLabel: "Reset Progress",
      danger: true
    });
    if (confirmed) {
      storage.resetAllProgress();
      renderAll();
    }
  });

  renderAll();
});
