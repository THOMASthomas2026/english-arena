// Main Dashboard controller for English Arena
document.addEventListener("DOMContentLoaded", async () => {
  const { nav, storage, data } = window.EnglishArena;
  const user = nav.init("dashboard", "Grade 12 Exam Preparation");
  if (!user) return;

  const escapeHtml = nav.escapeHtml;

  const welcomeHeading = document.getElementById("welcome-heading");
  const statGoalText = document.getElementById("stat-goal-text");
  const statGoalFill = document.getElementById("stat-goal-fill");
  const statGoalSub = document.getElementById("stat-goal-sub");
  const statStreak = document.getElementById("stat-streak");
  const statStreakSub = document.getElementById("stat-streak-sub");
  const statXP = document.getElementById("stat-xp");
  const statAccuracy = document.getElementById("stat-accuracy");
  const statOverallSub = document.getElementById("stat-overall-sub");

  const grammarMeta = document.getElementById("grammar-meta");
  const examMeta = document.getElementById("exam-meta");
  const vocabMeta = document.getElementById("vocab-meta");
  const readingMeta = document.getElementById("reading-meta");

  const continueBox = document.getElementById("continue-learning-box");
  const weakTopicsBox = document.getElementById("weak-topics-box");
  const recentResultsBox = document.getElementById("recent-results-box");

  const dashboardReadingSize = document.getElementById("dashboard-reading-size");
  if (dashboardReadingSize) nav.renderReadingControls(dashboardReadingSize);

  welcomeHeading.textContent = `Good morning, ${user.username}.`;
  const dashTgBtn = document.getElementById("dashboard-telegram-btn");
  if (dashTgBtn) {
    dashTgBtn.innerHTML = `${nav.ICONS.telegram}<span>Contact Me on Telegram</span>`;
  }

  try {
    const dataset = await data.load("..");
    const analytics = storage.computeAnalytics(dataset.allQuestions);
    const { progress } = analytics;

    // 2. Daily goal
    const goalPercent = Math.min(
      100,
      Math.round((analytics.todayQuestions / progress.dailyGoal) * 100)
    );
    statGoalText.textContent = `${analytics.todayQuestions} / ${progress.dailyGoal}`;
    statGoalFill.style.width = `${goalPercent}%`;
    statGoalSub.textContent =
      analytics.todayQuestions >= progress.dailyGoal
        ? "Daily goal reached!"
        : `${Math.max(0, progress.dailyGoal - analytics.todayQuestions)} questions left today`;

    // 3. Streak
    statStreak.textContent = `${analytics.effectiveStreak} ${analytics.effectiveStreak === 1 ? "day" : "days"}`;
    statStreakSub.textContent =
      analytics.effectiveStreak > 0 ? "Keep your momentum alive" : "Complete a lesson or quiz today";

    // 4. XP
    statXP.textContent = `${progress.xp} XP`;

    // 5. Overall stats (honest empty state when 0 quizzes)
    if (analytics.totalQuizzes === 0) {
      statAccuracy.textContent = "—";
      statOverallSub.textContent = "No quizzes completed yet";
    } else {
      statAccuracy.textContent = `${analytics.overallAccuracy}%`;
      statOverallSub.textContent = `${analytics.totalQuizzes} ${analytics.totalQuizzes === 1 ? "quiz" : "quizzes"} · ${analytics.totalCorrect}/${analytics.totalAnswered} correct`;
    }

    // Module summaries from real dataset
    grammarMeta.textContent = `${progress.lessonsCompleted.length} / ${dataset.lessons.length} lessons completed`;
    examMeta.textContent = `300+ English learning items across practice & exam questions`;

    const structuredVocabularyCount = dataset.vocabulary
      ? new Set(dataset.vocabulary.map((entry) => entry.id.replace(/^grade(?:11|12)-/, ""))).size
      : 0;
    const vocabCount = structuredVocabularyCount || dataset.allQuestions.filter(
      (q) => q.category === "Vocabulary Completion" || q.category === "Substitution" || q.topic === "Vocabulary"
    ).length;
    vocabMeta.textContent = `${vocabCount} vocabulary entries`;

    const readingCount = dataset.allQuestions.filter(
      (q) => q.category === "Reading Comprehension" || q.category === "Paragraph Coherence"
    ).length;
    readingMeta.textContent = `${dataset.reading.passages.length} passages · ${readingCount} questions`;

    // 10. Continue Learning & Recommended Next Step
    const nextLesson = dataset.lessons.find(
      (lesson) => !progress.lessonsCompleted.includes(lesson.id)
    );
    const recommendedHtml = nextLesson
      ? `
        <div class="list-row">
          <div>
            <div class="list-row-title">Recommended Next: ${escapeHtml(nextLesson.topicTitle)}</div>
            <div class="list-row-sub">${escapeHtml(nextLesson.category)} · ${escapeHtml(nav.formatSourceName(nextLesson.source))}</div>
          </div>
          <a href="grammar.html?lesson=${encodeURIComponent(nextLesson.id)}" class="btn btn-secondary btn-sm">Study</a>
        </div>
      `
      : "";

    if (progress.lastActivity && progress.lastActivity.href) {
      continueBox.innerHTML = `
        <div class="stack-list">
          <div class="list-row">
            <div>
              <div class="list-row-title">${escapeHtml(progress.lastActivity.label)}</div>
              <div class="list-row-sub">Last active ${formatRelativeDate(progress.lastActivity.at)}</div>
            </div>
            <a href="${escapeHtml(progress.lastActivity.href)}" class="btn btn-primary btn-sm">Resume</a>
          </div>
          ${recommendedHtml}
        </div>
      `;
    } else {
      continueBox.innerHTML = `
        <div class="empty-state">
          <p>You have not started a lesson or quiz yet. Begin with <strong>English Tenses &amp; State Verbs</strong> or take a quick topic check.</p>
          <div class="hero-actions">
            <a href="grammar.html?lesson=lesson_tenses" class="btn btn-primary btn-sm">Start Lesson 1</a>
            <a href="quiz.html?preset=learning_tenses" class="btn btn-secondary btn-sm">Practice Tenses</a>
          </div>
        </div>
      `;
    }

    // 11. Weak Topics
    if (analytics.weakTopics.length === 0) {
      weakTopicsBox.closest("section")?.classList.add("is-empty-optional");
      weakTopicsBox.innerHTML = `
        <div class="empty-state">
          ${
            analytics.totalQuizzes === 0
              ? "No weak topics recorded yet. Complete a quiz to identify grammar or vocabulary areas that need extra review."
              : "No weak topics right now — great consistency across your completed quizzes!"
          }
        </div>
      `;
    } else {
      weakTopicsBox.closest("section")?.classList.remove("is-empty-optional");
      const listHtml = analytics.weakTopics
        .slice(0, 4)
        .map(
          (item) => `
          <div class="list-row">
            <div>
              <div class="list-row-title">${escapeHtml(item.topic)}</div>
              <div class="list-row-sub">${item.activeMistakes} active mistake(s)${item.attempts > 0 ? ` · ${item.accuracy}% accuracy` : ""}</div>
            </div>
            <a href="quiz.html?mode=topic&topic=${encodeURIComponent(item.topic)}" class="btn btn-secondary btn-sm">Practice</a>
          </div>
        `
        )
        .join("");
      weakTopicsBox.innerHTML = `<div class="stack-list">${listHtml}</div>`;
    }

    // 12. Recent Quiz Results
    if (progress.history.length === 0) {
      recentResultsBox.innerHTML = `
        <div class="empty-state">
          No quiz results yet. Once you submit a quiz in Learning Mode or Exam Mode, your score, accuracy, and time spent will appear here.
        </div>
      `;
    } else {
      const rowsHtml = progress.history
        .slice(0, 5)
        .map((attempt) => {
          const scoreBadgeClass =
            attempt.percentage >= 75
              ? "badge-ok"
              : attempt.percentage >= 50
                ? "badge-warn"
                : "badge-danger";
          return `
          <div class="list-row">
            <div>
              <div class="list-row-title">${escapeHtml(attempt.quizName)}</div>
              <div class="list-row-sub">${escapeHtml(attempt.subject)} · ${formatDate(attempt.date)} · ${formatDuration(attempt.timeSpentSeconds)}</div>
            </div>
            <div class="list-row-meta">
              <span class="badge ${scoreBadgeClass}">${attempt.correctCount}/${attempt.totalQuestions} (${attempt.percentage}%)</span>
              <span class="list-row-sub">+${attempt.xpEarned} XP</span>
            </div>
          </div>
        `;
        })
        .join("");
      recentResultsBox.innerHTML = `<div class="stack-list">${rowsHtml}</div>`;
    }
  } catch (err) {
    recentResultsBox.innerHTML = `<div class="empty-state">Unable to load study data: ${escapeHtml(err.message)}</div>`;
  }

  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  }

  function formatRelativeDate(iso) {
    if (!iso) return "recently";
    return formatDate(iso);
  }

  function formatDuration(seconds) {
    const s = Math.max(0, Number(seconds) || 0);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
  }
});
