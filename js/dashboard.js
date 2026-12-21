// Main Dashboard controller for English Arena.
// The dashboard intentionally renders only personalized navigation and recent
// activity; progress, feedback, saved questions, and study data remain in
// their dedicated pages and storage modules.
document.addEventListener("DOMContentLoaded", () => {
  const { nav, storage } = window.EnglishArena;
  const user = nav.init("dashboard", "Grade 12 Exam Preparation");
  if (!user) return;

  const escapeHtml = nav.escapeHtml;
  const welcomeHeading = document.getElementById("welcome-heading");
  const recentResultsBox = document.getElementById("recent-results-box");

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
      return;
    }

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
  } catch (error) {
    recentResultsBox.innerHTML = `<p class="dashboard-empty-state">No quiz activity yet.</p>`;
  }
});
