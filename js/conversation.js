document.addEventListener("DOMContentLoaded", async () => {
  const { nav, storage, sound } = window.EnglishArena;
  const user = nav.init("conversation", "Spoken English · 210 Dialogues");
  if (!user) return;

  const categoryFilters = document.getElementById("conversation-category-filters");
  const searchInput = document.getElementById("conversation-search");
  const cardArea = document.getElementById("conversation-card-area");
  const metaArea = document.getElementById("conversation-meta");
  const progressFill = document.getElementById("conversation-progress");

  let dataset;
  try {
    const response = await fetch("../data/conversation-practice.json");
    if (!response.ok) throw new Error(`Unable to load dialogue data (${response.status})`);
    dataset = await response.json();
  } catch (error) {
    cardArea.innerHTML = `<div class="empty-state">Unable to load Conversation Practice: ${nav.escapeHtml(error.message)}</div>`;
    return;
  }

  let activeCategory = "all";
  let searchTerm = "";
  let visibleItems = [...dataset.items];
  let currentIndex = 0;
  let answerRevealed = false;

  categoryFilters.innerHTML = [
    '<button type="button" class="filter-pill is-active" data-category="all">All 210</button>',
    ...dataset.categories.map(
      (category) =>
        `<button type="button" class="filter-pill" data-category="${category.number}">${nav.escapeHtml(category.name)} · ${category.count}</button>`
    )
  ].join("");

  function applyFilters() {
    visibleItems = dataset.items.filter((item) => {
      const categoryMatches =
        activeCategory === "all" || item.categoryNum === Number(activeCategory);
      const haystack = `${item.question} ${item.category} ${item.answers.join(" ")}`.toLowerCase();
      return categoryMatches && (!searchTerm || haystack.includes(searchTerm));
    });
    currentIndex = 0;
    answerRevealed = false;
    renderCard();
  }

  function renderCard() {
    if (visibleItems.length === 0) {
      metaArea.innerHTML = '<span class="badge badge-warn">No matching dialogues</span>';
      progressFill.style.width = "0%";
      cardArea.innerHTML = '<div class="empty-state">No dialogues match this search. Try another word or category.</div>';
      return;
    }

    const item = visibleItems[currentIndex];
    const answersHtml = item.answers
      .map(
        (answer, index) =>
          `<div class="conversation-answer-option">
            <span class="conversation-answer-key">${String.fromCharCode(65 + index)}</span>
            <span>${nav.escapeHtml(answer)}</span>
          </div>`
      )
      .join("");

    metaArea.innerHTML = `
      <div class="badge-group">
        <span class="badge">${nav.escapeHtml(item.category)}</span>
        <span class="badge">Prompt ${item.number} / ${dataset.categories.find((c) => c.number === item.categoryNum).count}</span>
      </div>
      <span class="topic-meta">${currentIndex + 1} of ${visibleItems.length}</span>
    `;
    progressFill.style.width = `${((currentIndex + 1) / visibleItems.length) * 100}%`;

    cardArea.innerHTML = `
      <article class="conversation-dialogue" aria-live="polite">
        <div class="conversation-speaker-row">
          <div class="conversation-avatar speaker-selam">S</div>
          <div class="conversation-bubble conversation-bubble-question">
            <span class="conversation-speaker">Selam asks</span>
            <p>${nav.escapeHtml(item.question)}</p>
          </div>
          ${sound && sound.canSpeak()
            ? `<button id="conversation-speak-question" type="button" class="icon-btn conversation-speak-btn" aria-label="Listen to the question" title="Listen">${nav.ICONS.soundOn}</button>`
            : ""}
        </div>

        <div id="conversation-answer-panel" class="conversation-answer-panel" ${answerRevealed ? "" : "hidden"}>
          <div class="conversation-speaker-row conversation-speaker-row-answer">
            <div class="conversation-avatar speaker-bekalu">B</div>
            <div class="conversation-bubble conversation-bubble-answer">
              <span class="conversation-speaker">Natural possible answers</span>
              ${answersHtml}
            </div>
          </div>
        </div>
      </article>

      <div class="quiz-controls conversation-controls">
        <div class="quiz-controls-group">
          <button id="conversation-reveal-btn" type="button" class="btn btn-primary">
            ${answerRevealed ? "Hide Answer" : "Show Natural Answers"}
          </button>
          ${sound && sound.canSpeak()
            ? `<button id="conversation-speak-answer" type="button" class="btn btn-secondary" ${answerRevealed ? "" : "disabled"}>Listen to Answer</button>`
            : ""}
        </div>
        <div class="quiz-controls-group">
          <button id="conversation-prev-btn" type="button" class="btn btn-ghost" ${currentIndex === 0 ? "disabled" : ""}>Previous</button>
          <button id="conversation-next-btn" type="button" class="btn btn-ghost" ${currentIndex === visibleItems.length - 1 ? "disabled" : ""}>Next</button>
        </div>
      </div>
    `;

    storage.setLastActivity({
      type: "conversation",
      label: `Conversation Practice · ${item.category}`,
      href: "conversation.html"
    });

    document.getElementById("conversation-reveal-btn").addEventListener("click", () => {
      if (sound) sound.stopSpeaking();
      answerRevealed = !answerRevealed;
      if (sound && answerRevealed) sound.playSelect();
      renderCard();
    });

    const speakQuestion = document.getElementById("conversation-speak-question");
    if (speakQuestion) {
      speakQuestion.addEventListener("click", () => {
        if (sound) sound.speak(nav.cleanSpeechText(item.question));
      });
    }

    const speakAnswer = document.getElementById("conversation-speak-answer");
    if (speakAnswer) {
      speakAnswer.addEventListener("click", () => {
        if (sound) sound.speak(item.answers.join(". Or, "));
      });
    }

    document.getElementById("conversation-prev-btn").addEventListener("click", () => {
      if (currentIndex > 0) {
        if (sound) sound.stopSpeaking();
        currentIndex -= 1;
        answerRevealed = false;
        renderCard();
      }
    });

    document.getElementById("conversation-next-btn").addEventListener("click", () => {
      if (currentIndex < visibleItems.length - 1) {
        if (sound) sound.stopSpeaking();
        currentIndex += 1;
        answerRevealed = false;
        renderCard();
      }
    });
  }

  categoryFilters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    categoryFilters.querySelectorAll("[data-category]").forEach((filter) =>
      filter.classList.toggle("is-active", filter === button)
    );
    activeCategory = button.dataset.category;
    if (sound) sound.playSelect();
    applyFilters();
  });

  searchInput.addEventListener("input", () => {
    searchTerm = searchInput.value.trim().toLowerCase();
    applyFilters();
  });

  document.getElementById("conversation-random-btn").addEventListener("click", () => {
    if (visibleItems.length === 0) return;
    if (visibleItems.length > 1) {
      let next = currentIndex;
      while (next === currentIndex) next = Math.floor(Math.random() * visibleItems.length);
      currentIndex = next;
    }
    answerRevealed = false;
    if (sound) sound.playSelect();
    renderCard();
  });

  document.getElementById("conversation-reset-btn").addEventListener("click", () => {
    activeCategory = "all";
    searchTerm = "";
    searchInput.value = "";
    categoryFilters.querySelectorAll("[data-category]").forEach((filter) =>
      filter.classList.toggle("is-active", filter.dataset.category === "all")
    );
    if (sound) sound.stopSpeaking();
    applyFilters();
  });

  document.addEventListener("keydown", (event) => {
    if (event.target.matches("input, textarea, select")) return;
    if (event.key === "ArrowLeft" && currentIndex > 0) {
      currentIndex -= 1;
      answerRevealed = false;
      renderCard();
    }
    if (event.key === "ArrowRight" && currentIndex < visibleItems.length - 1) {
      currentIndex += 1;
      answerRevealed = false;
      renderCard();
    }
  });

  applyFilters();
});
