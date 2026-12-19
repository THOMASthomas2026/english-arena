// Grade-separated Vocabulary Learning Center controller.
document.addEventListener("DOMContentLoaded", async () => {
  const { nav, data, storage, sound } = window.EnglishArena;
  const user = nav.init("vocabulary", "Vocabulary Learning Center · Grade 11 & 12");
  if (!user) return;

  const esc = nav.escapeHtml;
  const gradeButtons = [...document.querySelectorAll("[data-grade]")];
  const searchEl = document.getElementById("vocab-search");
  const unitEl = document.getElementById("vocab-unit");
  const reviewEl = document.getElementById("vocab-review-only");
  const summaryEl = document.getElementById("vocab-summary");
  const quizBankStatusEl = document.getElementById("vocab-quiz-bank-status");
  const dayEl = document.getElementById("vocab-word-of-day");
  const cardsEl = document.getElementById("vocab-card-area");
  const detailsEl = document.getElementById("vocab-details");
  const practiceEl = document.getElementById("vocab-practice");
  const practiceButtons = [...document.querySelectorAll("[data-practice-mode]")];
  const changeModeButton = document.getElementById("vocab-change-mode");
  const examStartLink = document.getElementById("vocabulary-exam-start-link");
  const examSetup = document.getElementById("vocabulary-exam-setup");
  const examMode = document.getElementById("vocabulary-exam-mode");
  const examGrade = document.getElementById("vocabulary-exam-grade");
  const examCount = document.getElementById("vocabulary-exam-count");
  const examCustomCountWrap = document.getElementById("vocabulary-exam-custom-count-wrap");
  const examCustomCount = document.getElementById("vocabulary-exam-custom-count");
  const examAvailability = document.getElementById("vocabulary-exam-availability");
  const examWorkspace = document.getElementById("vocabulary-exam-workspace");
  const examCounter = document.getElementById("vocabulary-exam-counter");
  const examTimer = document.getElementById("vocabulary-exam-timer");
  const examFlag = document.getElementById("vocabulary-exam-flag");
  const examListen = document.getElementById("vocabulary-exam-listen");
  const examChangeSettings = document.getElementById("vocabulary-exam-change-settings");
  const examProgress = document.getElementById("vocabulary-exam-progress");
  const examType = document.getElementById("vocabulary-exam-type");
  const examQuestion = document.getElementById("vocabulary-exam-question");
  const examOptions = document.getElementById("vocabulary-exam-options");
  const examFeedback = document.getElementById("vocabulary-exam-feedback");
  const examPrevious = document.getElementById("vocabulary-exam-previous");
  const examNext = document.getElementById("vocabulary-exam-next");
  const examSubmit = document.getElementById("vocabulary-exam-submit");
  const examUnanswered = document.getElementById("vocabulary-exam-unanswered");
  const examQnav = document.getElementById("vocabulary-exam-qnav");
  const examResults = document.getElementById("vocabulary-exam-results");
  const examResultsScore = document.getElementById("vocabulary-exam-results-score");
  const examResultsSummary = document.getElementById("vocabulary-exam-results-summary");
  const examReview = document.getElementById("vocabulary-exam-review");
  const examRetry = document.getElementById("vocabulary-exam-retry");

  // Keep the assessment prominent: place the existing exam immediately after
  // the page header, before the library, without duplicating its markup.
  const examSection = document.querySelector(".vocabulary-exam");
  const librarySection = document.querySelector(".vocab-library-panel");
  if (examSection && librarySection && librarySection.parentElement) {
    librarySection.parentElement.insertBefore(examSection, librarySection);
  }

  const dataset = await data.load("..");
  const vocabularyByGrade = dataset.vocabularyByGrade || { "11": [], "12": [] };
  const vocabularyQuiz = dataset.vocabularyQuiz || [];
  let selectedGrade = "all";
  let selectedPracticeMode = "meaning";
  let practiceEntry = null;
  let examSession = { questions: [], currentIndex: 0, answers: {}, flagged: {}, submitted: false, mode: "learning", remainingSeconds: 0 };
  let examTimerId = null;
  const todayKey = new Date().toISOString().slice(0, 10);

  if (document.getElementById("vocab-reading-size")) nav.renderReadingControls(document.getElementById("vocab-reading-size"));

  const gradeEntries = () => {
    if (selectedGrade !== "all") return vocabularyByGrade[selectedGrade] || [];
    return [
      ...(vocabularyByGrade["11"] || []),
      ...(vocabularyByGrade["12"] || [])
    ].sort((a, b) => a.word.localeCompare(b.word) || Number(a.grade) - Number(b.grade));
  };
  const getStats = () => storage.getVocabularyStats();

  function renderUnitOptions() {
    const oldValue = unitEl.value;
    const units = [...new Set(gradeEntries().map((entry) => entry.unit).filter(Boolean))].sort();
    unitEl.innerHTML = `<option value="all">General vocabulary</option>${units.map((unit) => `<option value="${esc(unit)}">${esc(unit)}</option>`).join("")}`;
    if (units.includes(oldValue)) unitEl.value = oldValue;
  }

  function filteredEntries() {
    const query = searchEl.value.trim().toLowerCase();
    const unit = unitEl.value;
    const stats = getStats();
    return gradeEntries().filter((entry) => {
      const searchable = [entry.word, entry.meaning, ...(entry.synonyms || []), ...(entry.antonyms || [])].join(" ").toLowerCase();
      return (!query || searchable.includes(query)) &&
        (unit === "all" || entry.unit === unit) &&
        (!reviewEl.checked || stats[entry.id]);
    });
  }

  function renderWordOfDay() {
    const entries = gradeEntries();
    if (!entries.length) {
      dayEl.innerHTML = `<strong>${selectedGrade === "all" ? "Vocabulary" : `Grade ${selectedGrade} vocabulary`} is not available yet.</strong>`;
      return;
    }
    const index = [...todayKey].reduce((sum, char) => sum + char.charCodeAt(0), Number(selectedGrade) * 17) % entries.length;
    const entry = entries[index];
    if (!entry) {
      dayEl.innerHTML = "";
      return;
    }
    dayEl.innerHTML = `<strong>Word of the Day · ${selectedGrade === "all" ? "All grades" : `Grade ${selectedGrade}`}</strong><h3>${esc(entry.word)}</h3><p>${esc(entry.meaning)}</p>`;
  }

  function field(label, value) {
    if (!value || (Array.isArray(value) && value.length === 0)) return "";
    const content = Array.isArray(value) ? `<ul>${value.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>` : `<p>${esc(value)}</p>`;
    return `<div class="list-row"><strong>${label}</strong>${content}</div>`;
  }

  function speakEntry(entry, button) {
    if (!entry || !button || !sound || !sound.canSpeak()) {
      if (button) button.title = "Speech is not supported in this browser";
      return;
    }
    const wasSpeaking = button.classList.contains("is-speaking");
    document.querySelectorAll(".vocab-listen-btn.is-speaking").forEach((item) => item.classList.remove("is-speaking"));
    sound.stopSpeaking();
    if (wasSpeaking) {
      button.setAttribute("aria-label", `Listen to ${entry.word}`);
      return;
    }
    const reset = () => {
      button.classList.remove("is-speaking");
      button.setAttribute("aria-label", `Listen to ${entry.word}`);
      button.title = "Listen";
    };
    const started = sound.speak(entry.word, reset, () => {
      reset();
      button.title = "Speech could not be started in this browser";
    }, () => {
      button.classList.add("is-speaking");
      button.setAttribute("aria-label", `Stop listening to ${entry.word}`);
      button.title = "Stop listening";
    });
    if (!started) {
      reset();
      button.title = "Speech is not supported in this browser";
    }
  }

  function speakExamQuestion() {
    if (!examListen || !examQuestion || !sound || !sound.canSpeak()) {
      if (examListen) examListen.title = "Speech is not supported in this browser";
      return;
    }
    const wasSpeaking = examListen.classList.contains("is-speaking");
    sound.stopSpeaking();
    examListen.classList.remove("is-speaking");
    examListen.textContent = "Listen";
    examListen.setAttribute("aria-label", "Read the exact exam question aloud");
    if (wasSpeaking) return;
    const reset = () => {
      examListen.classList.remove("is-speaking");
      examListen.textContent = "Listen";
      examListen.setAttribute("aria-label", "Read the exact exam question aloud");
      examListen.title = "Listen";
    };
    const started = sound.speak(examQuestion.textContent, reset, () => {
      reset();
      examListen.title = "Speech could not be started in this browser";
    }, () => {
      examListen.classList.add("is-speaking");
      examListen.textContent = "Stop listening";
      examListen.setAttribute("aria-label", "Stop reading the exam question");
      examListen.title = "Stop listening";
    });
    if (!started) {
      reset();
      examListen.title = "Speech is not supported in this browser";
    }
  }

  function showDetails(entry, anchor = null) {
    if (!entry) return;
    if (anchor && anchor.parentElement) {
      anchor.parentElement.insertBefore(detailsEl, anchor.nextSibling);
    }
    detailsEl.hidden = false;
    detailsEl.innerHTML = `<div class="section-header"><div class="vocab-detail-title"><h3>${esc(entry.word)}</h3><button type="button" class="icon-btn vocab-listen-btn" id="vocab-detail-listen" aria-label="Listen to ${esc(entry.word)}" title="Listen">${nav.ICONS.soundOn}</button></div><button type="button" class="btn btn-ghost btn-sm" id="close-vocab-details">Close</button></div>${field("Part of Speech", entry.partOfSpeech)}${field("Meaning", entry.meaning)}${field("Synonyms", entry.synonyms)}${field("Antonyms", entry.antonyms)}${field("Example", entry.example)}${field("Amharic Meaning", entry.amharicMeaning)}<button type="button" class="btn btn-primary btn-sm" id="practice-detail-entry">Practice this entry</button>`;
    detailsEl.classList.toggle("is-inline", Boolean(anchor));
    document.getElementById("close-vocab-details").addEventListener("click", () => {
      detailsEl.hidden = true;
      detailsEl.classList.remove("is-inline");
      cardsEl.parentElement.appendChild(detailsEl);
    });
    document.getElementById("practice-detail-entry").addEventListener("click", () => { practiceEntry = entry; renderPractice(); });
    document.getElementById("vocab-detail-listen").addEventListener("click", (event) => speakEntry(entry, event.currentTarget));
  }

  function renderCards() {
    detailsEl.hidden = true;
    detailsEl.classList.remove("is-inline");
    const list = filteredEntries();
    summaryEl.textContent = `${list.length} of ${gradeEntries().length} ${selectedGrade === "all" ? "vocabulary" : `Grade ${selectedGrade}`} entries · ${Object.keys(getStats()).length} studied`;
    if (!list.length) {
      cardsEl.innerHTML = `<div class="empty-state">No vocabulary entries match these filters.</div>`;
      return;
    }
    cardsEl.innerHTML = list.map((entry) => {
      const stats = getStats()[entry.id];
      const synonyms = entry.synonyms || [];
      const antonyms = entry.antonyms || [];
      const meaning = entry.meaning;
      const gradeLabel = `<span class="vocab-meta-grade">${selectedGrade === "all" ? `Grade ${esc(entry.grade || "11 & 12")}` : `Grade ${selectedGrade}`}</span>`;
      const pos = entry.partOfSpeech ? `<span class="vocab-pos">${esc(entry.partOfSpeech)}</span>` : "";
      return `<article class="vocab-card"><div class="vocab-card-top">${gradeLabel}<button type="button" class="icon-btn vocab-listen-btn" data-entry-id="${esc(entry.id)}" aria-label="Listen to ${esc(entry.word)}" title="Listen">${nav.ICONS.soundOn}</button>${stats ? `<span class="topic-meta">Reviewed ${stats.studied}×</span>` : ""}</div><h3>${esc(entry.word)}</h3>${pos}<p>${esc(meaning)}</p>${synonyms.length ? `<p class="vocab-related"><strong>Synonyms:</strong> ${synonyms.slice(0, 2).map(esc).join(", ")}</p>` : ""}${antonyms.length ? `<p class="vocab-related"><strong>Antonyms:</strong> ${antonyms.slice(0, 2).map(esc).join(", ")}</p>` : ""}<button type="button" class="btn btn-secondary btn-sm vocab-details-btn" data-entry-id="${esc(entry.id)}">Open complete entry</button></article>`;
    }).join("");
    cardsEl.parentElement.appendChild(detailsEl);
  }

  function availablePracticeEntries(mode) {
    const entries = gradeEntries();
    if (mode === "review") return entries.filter((entry) => getStats()[entry.id]);
    if (mode === "incorrect") return entries.filter((entry) => (getStats()[entry.id] || {}).incorrect > 0);
    if (mode === "synonym") return entries.filter((entry) => entry.synonyms && entry.synonyms.length);
    if (mode === "antonym") return entries.filter((entry) => entry.antonyms && entry.antonyms.length);
    if (mode === "sentence") return entries.filter((entry) => entry.example);
    return entries.filter((entry) => entry.meaning);
  }

  function renderUnavailable(mode) {
    const names = { synonym: "synonym", antonym: "antonym", sentence: "example sentence", review: "studied" };
      practiceEl.innerHTML = `<p><strong>${mode === "review" ? "No studied vocabulary yet." : `This activity is not available for ${selectedGrade === "all" ? "the current collection" : `Grade ${selectedGrade}`} yet.`}</strong></p><p>Try Meaning Challenge or Vocabulary Matching to continue practising the available vocabulary.</p><button type="button" class="btn btn-secondary" id="use-meaning-practice">Open Meaning Challenge</button>`;
    const fallback = document.getElementById("use-meaning-practice");
    if (fallback) fallback.addEventListener("click", () => { selectedPracticeMode = "meaning"; practiceButtons.forEach((item) => item.classList.toggle("is-active", item.dataset.practiceMode === "meaning")); renderPractice(); });
  }

  function renderPractice() {
    const mode = selectedPracticeMode === "mixed"
      ? ["meaning", "synonym", "antonym"][Math.floor(Math.random() * 3)]
      : selectedPracticeMode;
    const pool = availablePracticeEntries(mode);
    if (!pool.length) { renderUnavailable(mode); return; }
    const entry = practiceEntry && pool.some((item) => item.id === practiceEntry.id) ? practiceEntry : pool[Math.floor(Math.random() * pool.length)];
    practiceEntry = entry;
    if (mode === "review") {
      practiceEl.innerHTML = `<p><strong>Review previously studied vocabulary</strong></p><div class="stack-list">${pool.slice(0, 12).map((item) => `<button type="button" class="btn btn-secondary review-entry-btn" data-entry-id="${esc(item.id)}">${esc(item.word)}</button>`).join("")}</div>`;
      practiceEl.querySelectorAll(".review-entry-btn").forEach((button) => button.addEventListener("click", () => showDetails(pool.find((item) => item.id === button.dataset.entryId))));
      return;
    }
    let options;
    let prompt;
    let relationshipAnswer = null;
    if (mode === "synonym" || mode === "antonym") {
      const answers = mode === "synonym" ? entry.synonyms : entry.antonyms;
      relationshipAnswer = answers && answers[0];
      const distractors = [...new Set(gradeEntries().flatMap((item) => mode === "synonym" ? (item.synonyms || []) : (item.antonyms || [])).filter((item) => !answers.includes(item)))].sort(() => 0.5 - Math.random()).slice(0, 3);
      options = [relationshipAnswer, ...distractors].sort(() => 0.5 - Math.random());
      prompt = `Choose a ${mode} for “${entry.word}”.`;
    } else {
      const distractors = pool.filter((item) => item.id !== entry.id).sort(() => 0.5 - Math.random()).slice(0, 3);
      options = [entry, ...distractors].sort(() => 0.5 - Math.random());
      prompt = `${mode === "matching" ? "Match" : "Choose the meaning of"} “${entry.word}”.`;
    }
    practiceEl.innerHTML = `<p><strong>${esc(prompt)}</strong></p><div class="stack-list">${options.map((option, index) => `<button type="button" class="btn btn-secondary vocab-answer-option" data-correct="${mode === "synonym" || mode === "antonym" ? option === relationshipAnswer : option.id === entry.id}" data-index="${index}">${esc(mode === "synonym" || mode === "antonym" ? option : option.meaning)}</button>`).join("")}</div><div id="vocab-feedback" class="callout callout-explanation" hidden></div>`;
    if (mode === "synonym" || mode === "antonym") {
      practiceEl.querySelectorAll(".vocab-answer-option").forEach((button) => button.addEventListener("click", () => answerPractice(button.dataset.correct === "true", entry, button)));
    } else {
      practiceEl.querySelectorAll(".vocab-answer-option").forEach((button) => button.addEventListener("click", () => answerPractice(button.dataset.correct === "true", entry, button)));
    }
  }

  function answerPractice(correct, entry, button) {
    practiceEl.querySelectorAll(".vocab-answer-option").forEach((option) => { option.disabled = true; if (option.dataset.correct === "true") option.classList.add("is-correct"); });
    if (!correct) button.classList.add("is-incorrect");
    const feedback = document.getElementById("vocab-feedback");
    feedback.hidden = false;
    feedback.innerHTML = `<strong>${correct ? "Correct." : "Incorrect."}</strong> ${esc(entry.meaning || "Review this entry.")}`;
    storage.recordVocabularyReview(entry.id, correct);
    renderCards();
  }

  function shuffleItems(items) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const next = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[next]] = [copy[next], copy[index]];
    }
    return copy;
  }

  function examPool() {
    return vocabularyQuiz.filter((question) => examGrade.value === "all" || String(question.grade) === examGrade.value);
  }

  function stopExamTimer() {
    if (examTimerId) window.clearInterval(examTimerId);
    examTimerId = null;
  }

  function formatExamTime(seconds) {
    const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
    const remainder = (seconds % 60).toString().padStart(2, "0");
    return `${minutes}:${remainder}`;
  }

  function startExamTimer() {
    stopExamTimer();
    if (examSession.mode !== "exam") {
      if (examTimer) { examTimer.hidden = false; examTimer.textContent = "Untimed Learning Mode"; }
      return;
    }
    examSession.remainingSeconds = Math.max(5, examSession.questions.length) * 60;
    const tick = () => {
      if (!examTimer) return;
      examTimer.hidden = false;
      examTimer.textContent = `Time ${formatExamTime(examSession.remainingSeconds)}`;
      if (examSession.remainingSeconds <= 0) {
        stopExamTimer();
        submitVocabularyExam(true);
        return;
      }
      examSession.remainingSeconds -= 1;
    };
    tick();
    examTimerId = window.setInterval(tick, 1000);
  }

  function updateExamAvailability() {
    if (!examCount) return;
    const available = examPool().length;
    if (examCustomCountWrap) examCustomCountWrap.hidden = examCount?.value !== "custom";
    const modeText = examMode && examMode.value === "exam" ? "Exam Mode · Countdown and flagging" : "Untimed Learning Mode";
    if (examAvailability) examAvailability.textContent = `${available} questions ready · ${modeText}.`;
    [...examCount.options].forEach((option) => {
      option.disabled = option.value !== "custom" && Number(option.value) > available;
    });
  }

  function requestedExamCount(available) {
    if (examCount?.value === "custom") {
      const custom = Number(examCustomCount?.value);
      return Number.isFinite(custom) ? Math.min(Math.floor(custom), available) : 0;
    }
    return Math.min(Number(examCount?.value), available);
  }

  function renderExamNavigation() {
    examQnav.innerHTML = examSession.questions.map((question, index) => {
      const answered = Object.prototype.hasOwnProperty.call(examSession.answers, question.id);
      const active = index === examSession.currentIndex ? "is-current" : "";
      const status = answered ? "is-answered" : "";
      const flagged = examSession.flagged[question.id] ? "is-flagged" : "";
      return `<button type="button" class="qnav-btn ${active} ${status} ${flagged}" data-exam-index="${index}" aria-label="Go to question ${index + 1}">${index + 1}</button>`;
    }).join("");
    examQnav.querySelectorAll("[data-exam-index]").forEach((button) => button.addEventListener("click", () => {
      examSession.currentIndex = Number(button.dataset.examIndex);
      renderExamQuestion();
    }));
    examUnanswered.textContent = `${examSession.questions.length - Object.keys(examSession.answers).length} unanswered`;
  }

  function renderExamQuestion() {
    const question = examSession.questions[examSession.currentIndex];
    if (!question) return;
    const selected = examSession.answers[question.id];
    examCounter.textContent = `Question ${examSession.currentIndex + 1} of ${examSession.questions.length}`;
    examProgress.style.width = `${((examSession.currentIndex + 1) / examSession.questions.length) * 100}%`;
    examType.textContent = `${question.grade === 11 ? "Grade 11" : "Grade 12"} · ${question.type} challenge`;
    examQuestion.textContent = nav.formatQuestionText(question.question);
    if (examFlag) {
      examFlag.hidden = !(examSession.mode === "exam" || examMode?.value === "exam");
      examFlag.textContent = examSession.flagged[question.id] ? "Unflag question" : "Flag question";
    }
    examOptions.innerHTML = question.options.map((option, index) => {
      const selectedClass = selected === option ? "is-selected" : "";
      const correctClass = examSession.submitted && option === question.correctAnswer ? "is-correct" : "";
      const wrongClass = examSession.submitted && selected === option && option !== question.correctAnswer ? "is-incorrect" : "";
      return `<button type="button" class="option-btn ${selectedClass} ${correctClass} ${wrongClass}" data-exam-answer="${esc(option)}"><span class="option-key">${String.fromCharCode(65 + index)}</span><span>${esc(option)}</span></button>`;
    }).join("");
    examOptions.querySelectorAll("[data-exam-answer]").forEach((button) => button.addEventListener("click", () => {
      if (examSession.submitted) return;
      examSession.answers[question.id] = button.dataset.examAnswer;
      renderExamQuestion();
    }));
    if (examSession.submitted || (examSession.mode === "learning" && selected)) {
      examFeedback.hidden = false;
      examFeedback.innerHTML = `<strong>${selected === question.correctAnswer ? "Correct" : "Review this answer"}</strong><p>${esc(question.explanation)}</p>`;
    } else {
      examFeedback.hidden = true;
      examFeedback.innerHTML = "";
    }
    examPrevious.disabled = examSession.currentIndex === 0;
    examNext.disabled = examSession.currentIndex === examSession.questions.length - 1;
    renderExamNavigation();
  }

  function startVocabularyExam() {
    const available = examPool();
    const requested = examCount?.value === "custom"
      ? Math.min(Math.floor(Number(examCustomCount?.value)), available.length)
      : Math.min(Number(examCount?.value), available.length);
    if (requested < 50) {
      if (examAvailability) {
        examAvailability.textContent = examCount?.value === "custom"
          ? "Enter a whole-number count from 50 up to the available questions."
          : "At least 50 verified vocabulary questions are required for an exam.";
      }
      return;
    }
    const selectedMode = examMode && examMode.value === "exam" ? "exam" : "learning";
    examSession = { questions: shuffleItems(available).slice(0, requested).map((question) => ({ ...question, options: shuffleItems(question.options) })), currentIndex: 0, answers: {}, flagged: {}, submitted: false, mode: selectedMode, remainingSeconds: 0 };
    examSetup.hidden = true;
    examResults.hidden = true;
    examWorkspace.hidden = false;
    if (examChangeSettings) examChangeSettings.hidden = false;
    startExamTimer();
    renderExamQuestion();
    examWorkspace.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function submitVocabularyExam(autoSubmitted = false) {
    stopExamTimer();
    examSession.submitted = true;
    const correct = examSession.questions.filter((question) => examSession.answers[question.id] === question.correctAnswer).length;
    const answered = Object.keys(examSession.answers).length;
    const percentage = Math.round((correct / examSession.questions.length) * 100);
    examSession.questions.forEach((question) => storage.recordVocabularyReview(question.vocabularyId, examSession.answers[question.id] === question.correctAnswer));
    examResultsScore.textContent = `${correct} / ${examSession.questions.length} · ${percentage}%`;
    examResultsSummary.textContent = `${answered} answered · ${examSession.questions.length - answered} unanswered · ${autoSubmitted ? "Time expired and the exam was submitted automatically. " : ""}Review each item to strengthen your vocabulary.`;
    examReview.innerHTML = examSession.questions.filter((question) => examSession.answers[question.id] !== question.correctAnswer).slice(0, 12).map((question) => `<div class="list-row"><strong>${esc(nav.formatQuestionText(question.question))}</strong><p>Correct answer: ${esc(question.correctAnswer)}</p></div>`).join("") || `<p class="topic-meta">Excellent work. Every answer was correct.</p>`;
    renderExamQuestion();
    examResults.hidden = false;
    examResults.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  [examMode, examGrade, examCount].forEach((element) => element && element.addEventListener("change", updateExamAvailability));
  if (examCustomCount) examCustomCount.addEventListener("input", updateExamAvailability);
  cardsEl.addEventListener("click", (event) => {
    const listenButton = event.target.closest(".vocab-listen-btn[data-entry-id]");
    if (listenButton) {
      const entry = gradeEntries().find((item) => item.id === listenButton.dataset.entryId);
      speakEntry(entry, listenButton);
      return;
    }
    const detailsButton = event.target.closest(".vocab-details-btn[data-entry-id]");
    if (detailsButton) {
      const card = detailsButton.closest(".vocab-card");
      showDetails(gradeEntries().find((entry) => entry.id === detailsButton.dataset.entryId), card);
    }
  });
  if (examStartLink) examStartLink.addEventListener("click", startVocabularyExam);
  if (examRetry) examRetry.addEventListener("click", () => { examSession.submitted = false; startVocabularyExam(); });
  if (examPrevious) examPrevious.addEventListener("click", () => { if (examSession.currentIndex > 0) { examSession.currentIndex -= 1; renderExamQuestion(); } });
  if (examNext) examNext.addEventListener("click", () => { if (examSession.currentIndex < examSession.questions.length - 1) { examSession.currentIndex += 1; renderExamQuestion(); } });
  if (examSubmit) examSubmit.addEventListener("click", submitVocabularyExam);
  if (examChangeSettings) examChangeSettings.addEventListener("click", () => {
    stopExamTimer();
    if (sound && sound.stopSpeaking) sound.stopSpeaking();
    examWorkspace.hidden = true;
    examResults.hidden = true;
    examSetup.hidden = false;
    examChangeSettings.hidden = true;
    updateExamAvailability();
    examSetup.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  if (examFlag) examFlag.addEventListener("click", () => {
    const question = examSession.questions[examSession.currentIndex];
    if (!question || examSession.mode !== "exam" || examSession.submitted) return;
    examSession.flagged[question.id] = !examSession.flagged[question.id];
    renderExamQuestion();
  });
  if (examListen) {
    examListen.setAttribute("aria-label", "Read the exact exam question aloud");
    examListen.addEventListener("click", speakExamQuestion);
  }

  function refresh() { renderUnitOptions(); renderWordOfDay(); renderCards(); renderPractice(); }

  gradeButtons.forEach((button) => button.addEventListener("click", () => {
    selectedGrade = button.dataset.grade;
    gradeButtons.forEach((item) => item.classList.toggle("is-active", item === button));
    practiceEntry = null;
    refresh();
  }));
  [searchEl, unitEl, reviewEl].forEach((element) => element.addEventListener(element === searchEl ? "input" : "change", renderCards));
  practiceButtons.forEach((button) => button.addEventListener("click", () => {
    selectedPracticeMode = button.dataset.practiceMode;
    practiceButtons.forEach((item) => item.classList.toggle("is-active", item === button));
    practiceEntry = null;
    renderPractice();
  }));
  if (changeModeButton) {
    changeModeButton.addEventListener("click", () => {
      const examHeading = document.getElementById("vocabulary-exam-heading");
      if (examHeading) {
        examHeading.scrollIntoView({ behavior: "smooth", block: "start" });
        if (examStartLink) examStartLink.focus({ preventScroll: true });
      }
    });
  }
  storage.setLastActivity({ type: "vocabulary", label: "Vocabulary Learning Center", href: "vocabulary.html" });
  if (quizBankStatusEl) {
    quizBankStatusEl.textContent = `${vocabularyQuiz.length} validated vocabulary questions available across Grade 11 and Grade 12.`;
  }
  updateExamAvailability();
  refresh();
});
