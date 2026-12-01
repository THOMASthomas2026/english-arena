// Vocabulary Practice controller
document.addEventListener("DOMContentLoaded", async () => {
  const { nav, data, storage, sound } = window.EnglishArena;
  const user = nav.init("vocabulary", "Vocabulary · Completion, Synonyms & Idioms");
  if (!user) return;

  const escapeHtml = nav.escapeHtml;
  const filterBar = document.getElementById("vocab-filters");
  const cardArea = document.getElementById("vocab-card-area");
  const readingSizeEl = document.getElementById("vocab-reading-size");
  if (readingSizeEl) nav.renderReadingControls(readingSizeEl);

  const dataset = await data.load("..");
  const allVocab = dataset.allQuestions.filter(
    (q) =>
      q.category === "Vocabulary Completion" ||
      q.category === "Substitution" ||
      q.topic === "Vocabulary"
  );

  let currentFilter = "all";
  let filteredItems = [...allVocab];
  let currentIndex = 0;
  let answerRevealed = false;

  function applyFilter(filterKey) {
    currentFilter = filterKey;
    if (filterKey === "all") {
      filteredItems = [...allVocab];
    } else if (filterKey === "collocations") {
      filteredItems = allVocab.filter(
        (q) =>
          q.tags &&
          (q.tags.includes("collocations") ||
            q.tags.includes("affixes") ||
            q.tags.includes("word-building"))
      );
    } else {
      filteredItems = allVocab.filter((q) => q.category === filterKey);
    }
    currentIndex = 0;
    answerRevealed = false;
    renderCard();
  }

  function renderCard() {
    if (filteredItems.length === 0) {
      cardArea.innerHTML = `<div class="empty-state">No vocabulary cards match this filter.</div>`;
      return;
    }

    const item = filteredItems[currentIndex];
    const isSaved = storage.isBookmarked(item.id);

    const optionsPreview = Object.entries(item.options)
      .map(([letter, text]) => `<div class="list-row"><span><strong>${letter})</strong> ${escapeHtml(text)}</span></div>`)
      .join("");

    cardArea.innerHTML = `
      <div class="quiz-meta-row">
        <div class="badge-group">
          <span class="badge">${escapeHtml(item.category)}</span>
          <span class="badge">${escapeHtml(nav.formatSourceName(item.source))} · #${item.originalQuestionNumber}</span>
        </div>
        <div class="quiz-controls-group">
          <button id="bookmark-vocab-btn" type="button" class="btn btn-secondary btn-xs bookmark-btn ${isSaved ? "is-bookmarked" : ""}" aria-pressed="${isSaved ? "true" : "false"}">
            ${isSaved ? nav.ICONS.bookmarkFilled : nav.ICONS.bookmarkOutline}
            <span>${isSaved ? "Saved" : "Save"}</span>
          </button>
          <span class="topic-meta">Card ${currentIndex + 1} of ${filteredItems.length}</span>
        </div>
      </div>

      <div class="progress-track quiz-progress-track">
        <div class="progress-fill" style="width: ${((currentIndex + 1) / filteredItems.length) * 100}%"></div>
      </div>

      <div class="study-front">
        <p class="quiz-prompt">${escapeHtml(item.question)}</p>
        <div class="stack-list">${optionsPreview}</div>
      </div>

      <div id="vocab-answer-box" class="callout callout-explanation" ${answerRevealed ? "" : "hidden"}>
        <h4>Answer &amp; Detailed Explanation</h4>
        ${nav.renderExplanationHtml(item)}
      </div>

      <div class="quiz-controls">
        <div class="quiz-controls-group">
          <button id="reveal-vocab-btn" type="button" class="btn btn-primary">
            ${answerRevealed ? "Hide Answer" : "Show Answer & Explanation"}
          </button>
          ${
            sound && sound.canSpeak()
              ? `<button id="speak-vocab-btn" type="button" class="btn btn-secondary">${answerRevealed ? "Listen to Explanation" : "Listen to Question"}</button>`
              : ""
          }
          <a href="about.html?qid=${encodeURIComponent(item.id)}#feedback" class="btn btn-ghost btn-sm">Report Issue</a>
        </div>
        <div class="quiz-controls-group">
          <button id="prev-vocab-btn" type="button" class="btn btn-ghost" ${currentIndex === 0 ? "disabled" : ""}>Previous</button>
          <button id="next-vocab-btn" type="button" class="btn btn-ghost" ${currentIndex === filteredItems.length - 1 ? "disabled" : ""}>Next</button>
        </div>
      </div>
    `;

    storage.setLastActivity({
      type: "vocabulary",
      label: `Vocabulary Practice (${currentFilter === "all" ? "All" : currentFilter})`,
      href: "vocabulary.html"
    });

    const bookmarkVocabBtn = document.getElementById("bookmark-vocab-btn");
    if (bookmarkVocabBtn) {
      bookmarkVocabBtn.addEventListener("click", () => {
        const res = storage.toggleBookmark(item.id);
        if (sound && res.bookmarked) sound.playSelect();
        renderCard();
      });
    }

    document.getElementById("reveal-vocab-btn").addEventListener("click", () => {
      if (sound) sound.stopSpeaking();
      answerRevealed = !answerRevealed;
      if (sound && answerRevealed) sound.playSelect();
      renderCard();
    });

    const speakBtn = document.getElementById("speak-vocab-btn");
    if (speakBtn && sound) {
      speakBtn.addEventListener("click", () => {
        if (answerRevealed) {
          sound.speak(nav.buildExplanationSpeechText(item));
        } else {
          const opts = Object.entries(item.options || {})
            .map(([l, t]) => `Option ${l}: ${nav.cleanSpeechText(t)}.`)
            .join(" ");
          sound.speak(`${nav.cleanSpeechText(item.question)}. ${opts}`);
        }
      });
    }

    document.getElementById("prev-vocab-btn").addEventListener("click", () => {
      if (currentIndex > 0) {
        if (sound) sound.stopSpeaking();
        currentIndex -= 1;
        answerRevealed = false;
        renderCard();
      }
    });

    document.getElementById("next-vocab-btn").addEventListener("click", () => {
      if (currentIndex < filteredItems.length - 1) {
        if (sound) sound.stopSpeaking();
        currentIndex += 1;
        answerRevealed = false;
        renderCard();
      }
    });
  }

  filterBar.addEventListener("click", (event) => {
    const btn = event.target.closest(".filter-pill");
    if (!btn) return;
    filterBar.querySelectorAll(".filter-pill").forEach((p) => p.classList.toggle("is-active", p === btn));
    applyFilter(btn.dataset.filter || "all");
  });

  renderCard();
});
