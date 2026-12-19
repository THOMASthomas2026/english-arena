// Saved / Bookmarked Questions controller for English Arena
document.addEventListener("DOMContentLoaded", async () => {
  const { nav, storage, data, sound } = window.EnglishArena;
  const user = nav.init("saved", "Saved Questions · Revisit & Practice");
  if (!user) return;

  const escapeHtml = nav.escapeHtml;
  const dataset = await data.load("..");

  const countSub = document.getElementById("saved-count-sub");
  const topicFilter = document.getElementById("saved-topic-filter");
  const practiceBtn = document.getElementById("practice-saved-btn");
  const listEl = document.getElementById("saved-questions-list");
  const readingSizeEl = document.getElementById("saved-reading-size");

  if (readingSizeEl) nav.renderReadingControls(readingSizeEl);

  const revealedIds = new Set();

  function getSavedQuestions() {
    return storage
      .getBookmarks()
      .map((id) => dataset.questionsById.get(id))
      .filter(Boolean);
  }

  function populateTopicFilter(items) {
    const previous = topicFilter.value || "all";
    const topics = Array.from(new Set(items.map((q) => q.topic || q.category))).sort();
    topicFilter.innerHTML = `<option value="all">All Topics (${items.length})</option>`;
    topics.forEach((topic) => {
      const count = items.filter((q) => (q.topic || q.category) === topic).length;
      const opt = document.createElement("option");
      opt.value = topic;
      opt.textContent = `${topic} (${count})`;
      topicFilter.appendChild(opt);
    });
    if ([...topicFilter.options].some((o) => o.value === previous)) {
      topicFilter.value = previous;
    }
  }

  function render() {
    const saved = getSavedQuestions();
    populateTopicFilter(saved);

    const selectedTopic = topicFilter.value || "all";
    const filtered =
      selectedTopic === "all"
        ? saved
        : saved.filter((q) => (q.topic || q.category) === selectedTopic);

    countSub.textContent = `${saved.length} bookmarked ${saved.length === 1 ? "question" : "questions"} in your study list`;
    if (practiceBtn) {
      practiceBtn.classList.toggle("is-disabled", saved.length === 0);
      practiceBtn.setAttribute("aria-disabled", saved.length === 0 ? "true" : "false");
      if (saved.length === 0) {
        practiceBtn.href = "quiz.html";
        practiceBtn.textContent = "Start Practice in Exam Arena";
      } else {
        practiceBtn.href = "quiz.html?mode=saved";
        practiceBtn.textContent = `Practice Saved Questions (${saved.length})`;
      }
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>
            ${
              saved.length === 0
                ? "You have no saved questions yet. Tap the Save bookmark button on any question in Exam Arena, Vocabulary, or Reading to keep it here."
                : "No saved questions match the selected topic."
            }
          </p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = "";
    filtered.forEach((q, idx) => {
      const isRevealed = revealedIds.has(q.id);
      const optionsHtml = Object.entries(q.options || {})
        .map(
          ([letter, text]) =>
            `<div class="list-row"><span><strong>${escapeHtml(letter)})</strong> ${escapeHtml(text)}</span></div>`
        )
        .join("");

      const card = document.createElement("article");
      card.className = "review-item";
      card.innerHTML = `
        <div class="quiz-meta-row">
          <div class="badge-group">
            <span class="badge">${escapeHtml(q.topic || q.category)}</span>
            <span class="badge">${escapeHtml(nav.formatSourceName(q.source))} · #${q.originalQuestionNumber}</span>
          </div>
          <div class="quiz-controls-group">
            ${
              sound && sound.canSpeak()
                ? `<button type="button" class="btn btn-secondary btn-xs" data-listen-id="${q.id}">${isRevealed ? "Listen to Explanation" : "Listen to Question"}</button>`
                : ""
            }
            <button type="button" class="btn btn-ghost btn-xs bookmark-btn is-bookmarked" data-remove-id="${q.id}">
              ${nav.ICONS.bookmarkFilled}
              <span>Remove</span>
            </button>
          </div>
        </div>
        <p class="review-question">${idx + 1}. ${escapeHtml(nav.formatQuestionText(q.question))}</p>
        <div class="stack-list">${optionsHtml}</div>
        ${
          isRevealed
            ? `<div class="callout callout-explanation">${nav.renderExplanationHtml(q)}</div>`
            : ""
        }
        <div class="quiz-controls">
          <button type="button" class="btn btn-primary btn-sm" data-toggle-exp="${q.id}">
            ${isRevealed ? "Hide Explanation" : "Show Answer & Full Explanation"}
          </button>
          <a href="about.html?qid=${encodeURIComponent(q.id)}#feedback" class="btn btn-ghost btn-xs">Report Issue</a>
        </div>
      `;
      listEl.appendChild(card);
    });
  }

  listEl.addEventListener("click", (event) => {
    const toggleBtn = event.target.closest("[data-toggle-exp]");
    const removeBtn = event.target.closest("[data-remove-id]");
    const listenBtn = event.target.closest("[data-listen-id]");

    if (toggleBtn) {
      const qId = toggleBtn.dataset.toggleExp;
      if (sound) sound.stopSpeaking();
      if (revealedIds.has(qId)) revealedIds.delete(qId);
      else revealedIds.add(qId);
      render();
    } else if (removeBtn) {
      const qId = removeBtn.dataset.removeId;
      if (sound) sound.stopSpeaking();
      storage.toggleBookmark(qId);
      revealedIds.delete(qId);
      render();
    } else if (listenBtn && sound) {
      const qId = listenBtn.dataset.listenId;
      const q = dataset.questionsById.get(qId);
      if (!q) return;
      if (revealedIds.has(qId)) {
        sound.speak(nav.buildExplanationSpeechText(q));
      } else {
        const opts = Object.entries(q.options || {})
          .map(([l, t]) => `Option ${l}: ${nav.cleanSpeechText(t)}.`)
          .join(" ");
        sound.speak(`${nav.cleanSpeechText(q.question)}. ${opts}`);
      }
    }
  });

  topicFilter.addEventListener("change", () => {
    if (sound) sound.stopSpeaking();
    render();
  });

  render();
});
