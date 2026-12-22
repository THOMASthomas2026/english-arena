// Reading Comprehension controller
document.addEventListener("DOMContentLoaded", async () => {
  const { nav, data, storage, sound } = window.EnglishArena;
  const user = nav.init("reading", "Reading Comprehension · Passages & Essay Guide");
  if (!user) return;

  const escapeHtml = nav.escapeHtml;
  const tabsEl = document.getElementById("passage-tabs");
  const workspaceEl = document.getElementById("reading-workspace");
  const essayGridEl = document.getElementById("essay-notes-grid");
  const readingSizeEl = document.getElementById("reading-reading-size");
  if (readingSizeEl) nav.renderReadingControls(readingSizeEl);

  const dataset = await data.load("..");
  const passages = dataset.reading.passages || [];
  let activePassageId = passages[0] && passages[0].id;
  const selectedAnswers = {};

  function renderTabs() {
    tabsEl.innerHTML = "";
    passages.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `filter-pill ${p.id === activePassageId ? "is-active" : ""}`;
      btn.textContent = `Passage ${p.number}: ${p.title}`;
      btn.addEventListener("click", () => {
        if (sound) sound.stopSpeaking();
        activePassageId = p.id;
        renderTabs();
        renderWorkspace();
      });
      tabsEl.appendChild(btn);
    });
  }

  function renderWorkspace() {
    const passage = passages.find((p) => p.id === activePassageId);
    if (!passage) return;

    const linkedQuestions = (passage.questionIds || [])
      .map((id) => dataset.questionsById.get(id))
      .filter(Boolean);

    const questionsHtml = linkedQuestions
      .map((q) => {
        const chosen = selectedAnswers[q.id];
        const isAnswered = Boolean(chosen);
        const isCorrect = chosen === q.correctAnswer;

        const optionsHtml = Object.entries(q.options)
          .map(([letter, text]) => {
            let cls = "option-btn";
            let stateLabel = "";
            if (isAnswered) {
              if (letter === q.correctAnswer) {
                cls += " is-correct";
                stateLabel = letter === chosen ? "✓ Your Answer (Correct)" : "✓ Correct Answer";
              } else if (letter === chosen) {
                cls += " is-wrong";
                stateLabel = "✕ Your Answer";
              }
            }
            return `
              <button type="button" class="${cls}" data-qid="${q.id}" data-letter="${letter}" ${isAnswered ? "disabled" : ""}>
                <span class="option-main">
                  <span class="option-key">${letter}</span>
                  <span>${escapeHtml(text)}</span>
                </span>
                ${stateLabel ? `<span class="option-state-tag">${stateLabel}</span>` : ""}
              </button>
            `;
          })
          .join("");

        const feedbackHtml = isAnswered
          ? `
            <div class="feedback-box ${isCorrect ? "is-correct" : "is-wrong"}">
              <div class="feedback-title">${isCorrect ? "✓ Correct!" : `✕ Incorrect — Answer is ${q.correctAnswer}`}</div>
              ${nav.renderExplanationHtml(q)}
              <div class="quiz-feedback-actions">
                ${
                  sound && sound.canSpeak()
                    ? `<button type="button" class="btn btn-secondary btn-xs" data-read-explain="${q.id}">Listen to Explanation</button>`
                    : "<span></span>"
                }
                <a href="about.html?qid=${encodeURIComponent(q.id)}#feedback" class="btn btn-ghost btn-xs">Report Issue</a>
              </div>
            </div>
          `
          : "";

        const isSaved = storage.isBookmarked(q.id);
        return `
          <article class="surface-card reading-question-card">
            <div class="quiz-meta-row">
              <span class="badge">Question ${q.originalQuestionNumber}</span>
              <div class="quiz-controls-group">
              ${sound && sound.canSpeak() ? `<button type="button" class="btn btn-secondary btn-xs" data-read-question="${q.id}">Listen to Question</button>` : ""}
              <button type="button" class="btn btn-ghost btn-xs bookmark-btn ${isSaved ? "is-bookmarked" : ""}" data-reading-bookmark="${q.id}">
                ${isSaved ? nav.ICONS.bookmarkFilled : nav.ICONS.bookmarkOutline}
                <span>${isSaved ? "Saved" : "Save"}</span>
              </button>
              </div>
            </div>
            <p class="quiz-prompt quiz-prompt-compact">${escapeHtml(nav.formatQuestionText(q.question))}</p>
            <div class="options-list">${optionsHtml}</div>
            ${feedbackHtml}
          </article>
        `;
      })
      .join("");

    workspaceEl.innerHTML = `
      <div>
        <div class="section-header">
          <div>
            <span class="badge">Passage ${passage.number}</span>
            <h3 class="passage-heading">${escapeHtml(passage.title)}</h3>
          </div>
          ${
            sound && sound.canSpeak()
              ? `<button id="listen-passage-btn" type="button" class="btn btn-secondary btn-sm">Listen to Passage</button>`
              : ""
          }
        </div>
        <div class="passage-text">${escapeHtml(passage.text)}</div>
      </div>
      <div class="stack-list">${questionsHtml}</div>
    `;

    storage.setLastActivity({
      type: "reading",
      label: `Reading: ${passage.title}`,
      href: "reading.html"
    });

    const listenBtn = document.getElementById("listen-passage-btn");
    if (listenBtn && sound) {
      listenBtn.addEventListener("click", () => {
        sound.speak(`${passage.title}. ${passage.text}`);
      });
    }

    workspaceEl.querySelectorAll("[data-reading-bookmark]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qId = btn.dataset.readingBookmark;
        if (!qId) return;
        const res = storage.toggleBookmark(qId);
        if (sound && res.bookmarked) sound.playSelect();
        renderWorkspace();
      });
    });

    workspaceEl.querySelectorAll("[data-read-explain]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qObj = dataset.questionsById.get(btn.dataset.readExplain);
        if (sound && qObj) sound.speak(nav.buildExplanationSpeechText(qObj));
      });
    });
    workspaceEl.querySelectorAll("[data-read-question]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qObj = dataset.questionsById.get(btn.dataset.readQuestion);
        if (!qObj || !sound) return;
        const options = Object.entries(qObj.options || {}).map(([letter, text]) => `Option ${letter}: ${nav.cleanSpeechText(text)}.`).join(" ");
        sound.speak(`${nav.cleanSpeechText(qObj.question)}. ${options}`);
      });
    });

    workspaceEl.querySelectorAll(".option-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qId = btn.dataset.qid;
        const letter = btn.dataset.letter;
        if (!qId || !letter) return;
        selectedAnswers[qId] = letter;
        const qObj = dataset.questionsById.get(qId);
        if (sound && qObj) {
          if (letter === qObj.correctAnswer) sound.playCorrect();
          else sound.playWrong();
        }
        renderWorkspace();
      });
    });
  }

  function renderEssayNotes() {
    const essayNotes = dataset.reading.essayNotes;
    if (!essayNotes || !essayNotes.types) return;
    essayGridEl.innerHTML = essayNotes.types
      .map(
        (t) => `
        <article class="callout callout-note">
          <h4>${escapeHtml(t.name)}</h4>
          <p class="lesson-prose">${escapeHtml(t.purpose)}</p>
          <p class="lesson-prose"><strong>Examples:</strong> ${escapeHtml((t.examples || []).join(" · "))}</p>
        </article>
      `
      )
      .join("");
  }

  renderTabs();
  renderWorkspace();
  renderEssayNotes();
});
