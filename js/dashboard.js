// Main Dashboard controller for English Arena.
// The dashboard intentionally renders only personalized navigation and recent
// activity and feedback remain available through the shared navigation.
document.addEventListener("DOMContentLoaded", async () => {
  const { nav, storage, data } = window.EnglishArena;
  const user = nav.init("dashboard", "Grade 12 Exam Preparation");
  if (!user) return;

  const escapeHtml = nav.escapeHtml;
  const welcomeHeading = document.getElementById("welcome-heading");
  const recentResultsBox = document.getElementById("recent-results-box");
  const guidanceBox = document.getElementById("dashboard-guidance-content");

  if (welcomeHeading) {
    welcomeHeading.textContent = `Good morning, ${user.username}.`;
  }

  if (!recentResultsBox) return;

  const formatDate = (iso) => {
    const date = new Date(iso);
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

  try {
    const history = storage.getProgress().history || [];

    if (history.length === 0) {
      recentResultsBox.innerHTML = `<p class="dashboard-empty-state">No quiz activity yet.</p>`;
    } else {
      const resultsHtml = history.slice(0, 3).map((attempt) => {
        const scoreClass =
          attempt.percentage >= 75 ? "is-good" : attempt.percentage >= 50 ? "is-mid" : "is-low";
        return `
          <article class="dashboard-result-row">
            <div>
              <h3>${escapeHtml(attempt.quizName || "Quiz attempt")}</h3>
              <p>${escapeHtml(attempt.subject || "English")} · ${formatDate(attempt.date)} · ${formatDuration(attempt.timeSpentSeconds)}</p>
            </div>
            <span class="dashboard-result-score ${scoreClass}">${attempt.correctCount}/${attempt.totalQuestions}</span>
          </article>
        `;
      }).join("");

      recentResultsBox.innerHTML = `<div class="dashboard-results-list">${resultsHtml}</div>`;
    }

    if (!guidanceBox) return;
    const dataset = await data.load("..");
    const analytics = storage.computeAnalytics(dataset.allQuestions);
    const firstWeakTopic = analytics.weakTopics[0];
    let guidance;
    if (analytics.mistakeCount > 0) {
      guidance = {
        label: "Revision recommended",
        title: `Review ${analytics.mistakeCount} missed question${analytics.mistakeCount === 1 ? "" : "s"}.`,
        detail: firstWeakTopic && firstWeakTopic.activeMistakes > 0 ? `${firstWeakTopic.topic} currently has ${firstWeakTopic.activeMistakes} active mistake${firstWeakTopic.activeMistakes === 1 ? "" : "s"}.` : "Your mistake list is the clearest place to continue.",
        href: `quiz.html?mode=mistakes${firstWeakTopic ? `&topic=${encodeURIComponent(firstWeakTopic.topic)}` : ""}`,
        action: "Open mistake review"
      };
    } else if (firstWeakTopic) {
      guidance = {
        label: "Focus area",
        title: `Strengthen ${firstWeakTopic.topic}.`,
        detail: `Your recorded accuracy is ${firstWeakTopic.accuracy}% across ${firstWeakTopic.attempts} attempt${firstWeakTopic.attempts === 1 ? "" : "s"}.`,
        href: `quiz.html?mode=mistakes&topic=${encodeURIComponent(firstWeakTopic.topic)}`,
        action: "Start targeted practice"
      };
    } else if (history.length === 0) {
      guidance = {
        label: "Start with real content",
        title: "Build your first study record.",
        detail: "Study Library contains English learning items, including practice questions and connected teacher resources.",
        href: "library.html",
        action: "Open Study Library"
      };
    } else {
      guidance = {
        label: "Keep your momentum",
        title: "Continue a focused practice session.",
        detail: "Your current history does not show an active weakness. A mixed session will keep your progress moving.",
        href: "library.html",
        action: "Continue in Study Library"
      };
    }
    guidanceBox.innerHTML = `<div class="dashboard-guidance-copy"><span class="dashboard-guidance-label">${escapeHtml(guidance.label)}</span><strong>${escapeHtml(guidance.title)}</strong><p>${escapeHtml(guidance.detail)}</p></div><a class="btn btn-primary btn-sm" href="${guidance.href}">${escapeHtml(guidance.action)} <span aria-hidden="true">→</span></a>`;
  } catch (error) {
    recentResultsBox.innerHTML = `<p class="dashboard-empty-state">No quiz activity yet.</p>`;
    if (guidanceBox) guidanceBox.innerHTML = `<div class="dashboard-guidance-copy"><span class="dashboard-guidance-label">Study Library</span><strong>Choose a focused learning path.</strong><p>Open the Study Library to explore teacher resources and practice questions.</p></div><a class="btn btn-primary btn-sm" href="library.html">Open Study Library <span aria-hidden="true">→</span></a>`;
  }
});
