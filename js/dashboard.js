// Main Dashboard controller for English Arena — powered strictly by real student data.
document.addEventListener("DOMContentLoaded", async () => {
  const { nav, storage, data } = window.EnglishArena;
  const user = nav.init("dashboard", "Grade 12 Exam Preparation");
  if (!user) return;

  const escapeHtml = nav.escapeHtml;
  const welcomeHeading = document.getElementById("welcome-heading");
  const recentResultsBox = document.getElementById("recent-results-box");
  const guidanceBox = document.getElementById("dashboard-guidance-content");
  const badgesGrid = document.getElementById("dashboard-badges-grid");
  const badgesSummary = document.getElementById("badges-summary");

  // Time-aware personalized greeting
  if (welcomeHeading) {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    welcomeHeading.textContent = `${greeting}, ${user.username}.`;
  }

  const formatDate = (iso) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "Recent";
    return date.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const formatDuration = (seconds) => {
    const totalSeconds = Math.max(0, Number(seconds) || 0);
    const minutes = Math.floor(totalSeconds / 60);
    const remaining = totalSeconds % 60;
    return minutes > 0 ? `${minutes}m ${remaining}s` : `${remaining}s`;
  };

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function renderStats(analytics, totalLessons) {
    const progress = analytics.progress;
    const goal = progress.dailyGoal || 20;
    const today = analytics.todayQuestions || 0;
    const goalPct = Math.min(100, Math.round((today / goal) * 100));

    setText("stat-today-goal", `${today} / ${goal}`);
    const goalFill = document.getElementById("stat-goal-fill");
    if (goalFill) goalFill.style.width = `${goalPct}%`;
    setText("stat-goal-note", today >= goal ? "Daily goal reached!" : `${goal - today} left for today's goal`);

    const streak = analytics.effectiveStreak || 0;
    setText("stat-streak", `${streak} ${streak === 1 ? "day" : "days"}`);
    setText("stat-xp-note", `${progress.xp || 0} XP earned`);

    setText("stat-accuracy", analytics.totalAnswered > 0 ? `${analytics.overallAccuracy}%` : "—");
    setText("stat-quizzes-note", `${analytics.totalQuizzes} ${analytics.totalQuizzes === 1 ? "quiz" : "quizzes"} completed`);

    const completedLessons = (progress.lessonsCompleted || []).length;
    setText("stat-lessons", `${completedLessons} / ${totalLessons}`);
    const vocabStudied = Object.keys(progress.vocabularyStats || {}).length;
    setText("stat-vocab-note", `${vocabStudied} vocab ${vocabStudied === 1 ? "word" : "words"} studied`);

    const mistakesPill = document.getElementById("shortcut-mistakes-count");
    if (mistakesPill) {
      mistakesPill.textContent = String(analytics.mistakeCount);
      mistakesPill.classList.toggle("is-warn", analytics.mistakeCount > 0);
    }
    setText("shortcut-bookmarks-count", String((progress.bookmarks || []).length));
  }

  function renderRecentResults(history) {
    if (!recentResultsBox) return;
    if (!history.length) {
      recentResultsBox.innerHTML = `<p class="dashboard-empty-state">No quiz activity yet. Start your first session to build your study record.</p>`;
      return;
    }
    const resultsHtml = history.slice(0, 4).map((attempt) => {
      const scoreClass =
        attempt.percentage >= 75 ? "is-good" : attempt.percentage >= 50 ? "is-mid" : "is-low";
      return `
        <article class="dashboard-result-row">
          <div>
            <h3>${escapeHtml(attempt.quizName || "Quiz attempt")}</h3>
            <p>${escapeHtml(attempt.subject || "English")} · ${escapeHtml(formatDate(attempt.date))} · ${formatDuration(attempt.timeSpentSeconds)}</p>
          </div>
          <span class="dashboard-result-score ${scoreClass}">${attempt.correctCount}/${attempt.totalQuestions} (${attempt.percentage}%)</span>
        </article>
      `;
    }).join("");
    recentResultsBox.innerHTML = `<div class="dashboard-results-list">${resultsHtml}</div>`;
  }

  function renderBadges(unlockedBadges) {
    if (!badgesGrid) return;
    const unlockedCount = unlockedBadges.filter((b) => b.unlocked).length;
    if (badgesSummary) badgesSummary.textContent = `${unlockedCount} / ${unlockedBadges.length}`;
    badgesGrid.innerHTML = unlockedBadges.map((badge) => `
      <div class="dashboard-badge-tile ${badge.unlocked ? "is-unlocked" : ""}">
        <strong>${badge.unlocked ? "✓ " : ""}${escapeHtml(badge.title)}</strong>
        <span>${escapeHtml(badge.description)}</span>
      </div>
    `).join("");
  }

  function renderGuidance(analytics) {
    if (!guidanceBox) return;
    const progress = analytics.progress;
    const history = progress.history || [];
    const firstWeakTopic = analytics.weakTopics[0];
    const lastActivity = progress.lastActivity;
    let guidance;

    if (analytics.mistakeCount > 0) {
      guidance = {
        label: "Revision recommended",
        title: `Review ${analytics.mistakeCount} missed question${analytics.mistakeCount === 1 ? "" : "s"}.`,
        detail: firstWeakTopic && firstWeakTopic.activeMistakes > 0
          ? `${firstWeakTopic.topic} currently has ${firstWeakTopic.activeMistakes} active mistake${firstWeakTopic.activeMistakes === 1 ? "" : "s"}.`
          : "Clearing missed questions strengthens your accuracy before exam day.",
        href: firstWeakTopic
          ? `quiz.html?mode=topic&topic=${encodeURIComponent(firstWeakTopic.topic)}`
          : "quiz.html",
        action: firstWeakTopic ? "Practice Weak Topic" : "Open Exam Arena",
        secondaryHref: lastActivity && lastActivity.href ? lastActivity.href : "library.html",
        secondaryAction: lastActivity && lastActivity.label ? "Continue where you left off" : "Open Study Library"
      };
    } else if (firstWeakTopic) {
      guidance = {
        label: "Focus area",
        title: `Strengthen ${firstWeakTopic.topic}.`,
        detail: `Your recorded accuracy is ${firstWeakTopic.accuracy}% across ${firstWeakTopic.attempts} attempt${firstWeakTopic.attempts === 1 ? "" : "s"}.`,
        href: `quiz.html?mode=topic&topic=${encodeURIComponent(firstWeakTopic.topic)}`,
        action: "Practice This Topic",
        secondaryHref: "library.html",
        secondaryAction: "Study Library"
      };
    } else if (lastActivity && lastActivity.href && lastActivity.label) {
      guidance = {
        label: "Continue learning",
        title: `Pick up: ${lastActivity.label}`,
        detail: "Jump right back into your most recent study session, or try a new practice module.",
        href: lastActivity.href,
        action: "Continue Learning",
        secondaryHref: "quiz.html?preset=full_exam",
        secondaryAction: "Full Exam Mode"
      };
    } else if (history.length === 0) {
      guidance = {
        label: "Start your journey",
        title: "Build your first study record.",
        detail: "Begin in Study Library to explore English, Grammar, Vocabulary, Reading, Speaking, and Aptitude.",
        href: "library.html",
        action: "Open Study Library",
        secondaryHref: "quiz.html",
        secondaryAction: "Quick Practice"
      };
    } else {
      guidance = {
        label: "Keep your momentum",
        title: "Ready for your next challenge.",
        detail: "You have no active mistakes right now. Try a timed exam or explore a new topic.",
        href: "quiz.html",
        action: "Open Exam Arena",
        secondaryHref: "aptitude.html",
        secondaryAction: "Aptitude Practice"
      };
    }

    guidanceBox.innerHTML = `
      <div class="dashboard-guidance-copy">
        <span class="dashboard-guidance-label">${escapeHtml(guidance.label)}</span>
        <strong>${escapeHtml(guidance.title)}</strong>
        <p>${escapeHtml(guidance.detail)}</p>
      </div>
      <div class="dashboard-guidance-actions">
        <a class="btn btn-primary btn-sm" href="${escapeHtml(guidance.href)}">${escapeHtml(guidance.action)} <span aria-hidden="true">→</span></a>
        <a class="btn btn-secondary btn-sm" href="${escapeHtml(guidance.secondaryHref)}">${escapeHtml(guidance.secondaryAction)}</a>
      </div>
    `;
  }

  try {
    const dataset = await data.load("..");
    const analytics = storage.computeAnalytics(dataset.allQuestions);
    const totalLessons = (dataset.lessons || []).length || 16;

    renderStats(analytics, totalLessons);
    renderRecentResults(analytics.progress.history || []);
    renderBadges(analytics.unlockedBadges || []);
    renderGuidance(analytics);
  } catch (error) {
    const analytics = storage.computeAnalytics([]);
    renderStats(analytics, 16);
    renderRecentResults(analytics.progress.history || []);
    renderBadges(analytics.unlockedBadges || []);
    renderGuidance(analytics);
  }
});
