// Modular Quiz Engine supporting Learning Mode, Exam Mode, Random, Topic, Category, Full Exam, and Mistake Retry
document.addEventListener("DOMContentLoaded", async () => {
  const { nav, storage, data, sound } = window.EnglishArena;
  const user = nav.init("quiz", "Exam Arena · Learning & Timed Exam Modes");
  if (!user) return;

  const escapeHtml = nav.escapeHtml;
  const dataset = await data.load("..");

  // DOM references
  const setupPanel = document.getElementById("setup-panel");
  const setupQuizMode = document.getElementById("setup-quiz-mode");
  const setupScope = document.getElementById("setup-scope");
  const setupFilterLabel = document.getElementById("setup-filter-label");
  const setupFilterValue = document.getElementById("setup-filter-value");
  const setupRandomCountControl = document.getElementById("setup-random-count-control");
  const setupRandomCount = document.getElementById("setup-random-count");
  const setupRandomCountHelp = document.getElementById("setup-random-count-help");
  const setupQuestionCount = document.getElementById("setup-question-count");
  const setupCustomCountControl = document.getElementById("setup-custom-count-control");
  const setupCustomCount = document.getElementById("setup-custom-count");
  const setupAvailability = document.getElementById("setup-availability");
  const startQuizBtn = document.getElementById("start-quiz-btn");
  const launchFullExamBtn = document.getElementById("launch-full-exam-btn");

  const workspace = document.getElementById("quiz-workspace");
  const modeBadge = document.getElementById("quiz-mode-badge");
  const sourceBadge = document.getElementById("quiz-source-badge");
  const bookmarkBtn = document.getElementById("bookmark-btn");
  const quizSpeakBtn = document.getElementById("quiz-speak-btn");
  const reportQuestionLink = document.getElementById("report-question-link");
  const counterEl = document.getElementById("quiz-counter");
  const timerEl = document.getElementById("quiz-timer");
  const examTopProgress = document.getElementById("exam-top-progress");
  const timerToggleBtn = document.getElementById("timer-toggle-btn");
  const navigatorToggleBtn = document.getElementById("navigator-toggle-btn");
  const progressFill = document.getElementById("quiz-progress-fill");
  const passageBox = document.getElementById("passage-context");
  const passageTitle = document.getElementById("passage-context-title");
  const passageText = document.getElementById("passage-context-text");
  const promptEl = document.getElementById("quiz-prompt");
  const optionsListEl = document.getElementById("options-list");
  const scratchpadEl = document.getElementById("quiz-scratchpad");
  const feedbackBox = document.getElementById("feedback-box");
  const feedbackTitle = document.getElementById("feedback-title");
  const feedbackExplanation = document.getElementById("feedback-explanation");
  const prevBtn = document.getElementById("prev-btn");
  const nextBtn = document.getElementById("next-btn");
  const flagBtn = document.getElementById("flag-btn");
  const submitQuizBtn = document.getElementById("submit-quiz-btn");
  const unansweredCountEl = document.getElementById("unanswered-count");
  const qnavGrid = document.getElementById("qnav-grid");
  const exitSetupBtn = document.getElementById("exit-setup-btn");

  const resultsPanel = document.getElementById("results-panel");
  const resultsModeBadge = document.getElementById("results-mode-badge");
  const resultsHeading = document.getElementById("results-heading");
  const resultsScore = document.getElementById("results-score");
  const resultsMeta = document.getElementById("results-meta");
  const resTotal = document.getElementById("res-total");
  const resCorrect = document.getElementById("res-correct");
  const resIncorrect = document.getElementById("res-incorrect");
  const resUnanswered = document.getElementById("res-unanswered");
  const topicBreakdownList = document.getElementById("topic-breakdown-list");
  const reviewList = document.getElementById("review-list");
  const retrySameBtn = document.getElementById("retry-same-btn");

  // Active session state
  let session = {
    quizName: "",
    subject: "",
    quizMode: "learning", // "learning" | "exam"
    scopeMode: "topic",   // "topic" | "category" | "random" | "full_all" | "full_selective" | "full_exam" | "mistakes"
    questions: [],
    currentIndex: 0,
    answers: {},
    scratchpad: {},
    flagged: new Set(),
    submitted: false,
    startedAt: 0,
    timerId: null,
    remainingSeconds: 0,
    resumeHref: "quiz.html"
  };
  let quizSpeaking = false;
  const draftKey = `english_arena_exam_draft_${user.studentId}_english`;

  function saveDraft() {
    if (!session.questions.length || session.submitted || session.quizMode !== "exam") return;
    try {
      localStorage.setItem(draftKey, JSON.stringify({
        quizName: session.quizName,
        subject: session.subject,
        quizMode: session.quizMode,
        scopeMode: session.scopeMode,
        questionIds: session.questions.map((q) => q.id),
        currentIndex: session.currentIndex,
        answers: session.answers,
        scratchpad: session.scratchpad,
        flagged: Array.from(session.flagged),
        startedAt: session.startedAt,
        remainingSeconds: session.remainingSeconds,
        resumeHref: session.resumeHref,
        savedAt: Date.now()
      }));
    } catch (error) {
      console.warn("English exam draft could not be saved.", error);
    }
  }

  function clearDraft() {
    try { localStorage.removeItem(draftKey); } catch (error) { /* ignore storage errors */ }
  }

  function shuffle(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function formatMMSS(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function updateExamChrome() {
    const total = session.questions.length || 1;
    const currentProgress = ((session.currentIndex + 1) / total) * 100;
    if (examTopProgress) examTopProgress.style.width = `${currentProgress}%`;
  }

  function toggleTimerVisibility() {
    if (!timerEl || !timerToggleBtn) return;
    const hidden = timerEl.hidden;
    timerEl.hidden = !hidden;
    timerToggleBtn.textContent = hidden ? "Hide Timer" : "Show Timer";
    timerToggleBtn.setAttribute("aria-pressed", hidden ? "false" : "true");
  }

  function toggleNavigatorMode() {
    const zen = document.body.classList.toggle("exam-zen-mode");
    navigatorToggleBtn?.classList.toggle("is-active", zen);
    navigatorToggleBtn?.setAttribute("aria-pressed", String(zen));
    if (navigatorToggleBtn) navigatorToggleBtn.textContent = zen ? "Show Navigator" : "Zen Mode";
  }

  function populateFilterDropdown() {
    const scope = setupScope.value;
    setupFilterValue.innerHTML = "";
    const usesRandomCount = scope === "random";
    setupFilterValue.hidden = usesRandomCount;
    setupRandomCountControl.hidden = !usesRandomCount;

    if (scope === "topic") {
      setupFilterLabel.textContent = "3. Select Topic";
      setupFilterValue.disabled = false;
      dataset.topics.forEach((topic) => {
        const opt = document.createElement("option");
        opt.value = topic;
        opt.textContent = topic;
        setupFilterValue.appendChild(opt);
      });
    } else if (scope === "category") {
      setupFilterLabel.textContent = "3. Select Exam Section";
      setupFilterValue.disabled = false;
      dataset.categories.forEach((cat) => {
        const opt = document.createElement("option");
        opt.value = cat;
        opt.textContent = cat;
        setupFilterValue.appendChild(opt);
      });
    } else if (scope === "random") {
      setupFilterLabel.textContent = "3. Random Question Count";
      setupFilterValue.disabled = true;
      setupRandomCount.max = String(dataset.allQuestions.length);
      setupRandomCountHelp.textContent =
        `Enter a whole number from 1 to ${dataset.allQuestions.length}. Questions are selected randomly without repeats.`;
    } else if (["sat_2025", "sat_2024", "sat_2022", "sat_verbal"].includes(scope)) {
      setupFilterLabel.textContent = "3. Entrance Set";
      setupFilterValue.disabled = true;
      const labels = {
        sat_2025: "2025 English Entrance Exam",
        sat_2024: "2024 English Entrance Exam",
        sat_2022: "2022 English Entrance Exam",
        sat_verbal: "DBU SAT Verbal Reasoning"
      };
      const opt = document.createElement("option");
      opt.value = scope;
      opt.textContent = labels[scope];
      setupFilterValue.appendChild(opt);
    } else if (scope === "full_selective") {
      setupFilterLabel.textContent = "3. Practice Set";
      setupFilterValue.disabled = true;
      const opt = document.createElement("option");
      opt.value = "all_selective";
      opt.textContent = "All 108 Selective English Questions";
      setupFilterValue.appendChild(opt);
    } else if (scope === "teacher_analogies") {
      setupFilterLabel.textContent = "3. Practice Set";
      setupFilterValue.disabled = true;
      const opt = document.createElement("option");
      opt.value = "teacher_analogies";
      opt.textContent = "Grade 12 Note · 50 Verbal Analogies";
      setupFilterValue.appendChild(opt);
    } else if (scope === "full_all") {
      setupFilterLabel.textContent = "3. Question Set";
      setupFilterValue.disabled = true;
      const opt = document.createElement("option");
      opt.value = "all_english";
      opt.textContent = `All ${dataset.allQuestions.length} English Questions`;
      setupFilterValue.appendChild(opt);
    } else if (scope === "mistakes") {
      setupFilterLabel.textContent = "3. Mistake Review";
      setupFilterValue.disabled = true;
      const count = Object.keys(storage.getProgress().mistakes || {}).length;
      const opt = document.createElement("option");
      opt.value = "all";
      opt.textContent = count > 0 ? `All ${count} Missed Question${count === 1 ? "" : "s"}` : "No active mistakes yet";
      setupFilterValue.appendChild(opt);
    } else if (scope === "bookmarks") {
      setupFilterLabel.textContent = "3. Saved Questions";
      setupFilterValue.disabled = true;
      const count = storage.getBookmarks().length;
      const opt = document.createElement("option");
      opt.value = "all";
      opt.textContent = count > 0 ? `All ${count} Saved Question${count === 1 ? "" : "s"}` : "No saved questions yet";
      setupFilterValue.appendChild(opt);
    } else {
      setupFilterLabel.textContent = "3. Exam Scope";
      setupFilterValue.disabled = true;
      const opt = document.createElement("option");
      opt.value = "all_105";
      opt.textContent = "Full 105-Question Grade 12 Self-Test";
      setupFilterValue.appendChild(opt);
    }
    updateAvailabilityPreview();
  }

  function getRequestedRandomCount() {
    const count = Number(setupRandomCount.value);
    if (
      !Number.isSafeInteger(count) ||
      count < 1 ||
      count > dataset.allQuestions.length
    ) {
      return null;
    }
    return count;
  }

  function buildQuestionPool(scope, filterValue) {
    if (scope === "topic") {
      return dataset.allQuestions.filter((q) => q.topic === filterValue || q.category === filterValue);
    }
    if (scope === "category") {
      return dataset.allQuestions.filter((q) => q.category === filterValue);
    }
    if (scope === "random") {
      const count = getRequestedRandomCount();
      return count === null ? [] : shuffle(dataset.allQuestions).slice(0, count);
    }
    if (["sat_2025", "sat_2024", "sat_2022", "sat_verbal"].includes(scope)) {
      const topicByScope = {
        sat_2025: "English Entrance 2025",
        sat_2024: "English Entrance 2024",
        sat_2022: "English Entrance 2022",
        sat_verbal: "SAT Verbal Reasoning"
      };
      return dataset.satEntrance.filter((q) => q.topic === topicByScope[scope]);
    }
    if (scope === "full_exam") {
      return [...dataset.examPdf1];
    }
    if (scope === "teacher_analogies") {
      return [...dataset.teacherAnalogies];
    }
    if (scope === "full_selective") {
      return [...dataset.selectiveEnglish];
    }
    if (scope === "full_all") {
      return [...dataset.allQuestions];
    }
    if (scope === "mistakes") {
      const progress = storage.getProgress();
      const mistakeIds = Object.keys(progress.mistakes);
      let pool = mistakeIds.map((id) => dataset.questionsById.get(id)).filter(Boolean);
      if (filterValue && filterValue !== "all") {
        pool = pool.filter((q) => q.topic === filterValue || q.category === filterValue);
      }
      return pool;
    }
    if (scope === "bookmarks") {
      const bookmarkIds = storage.getBookmarks();
      return bookmarkIds.map((id) => dataset.questionsById.get(id)).filter(Boolean);
    }
    return [];
  }

  function updateAvailabilityPreview() {
    if (setupScope.value === "random" && getRequestedRandomCount() === null) {
      setupAvailability.textContent =
        `Enter a whole number from 1 to ${dataset.allQuestions.length}.`;
      startQuizBtn.disabled = true;
      return;
    }

    const pool = buildQuestionPool(setupScope.value, setupFilterValue.value);
    if (pool.length === 0) {
      setupAvailability.textContent = "No questions match this selection.";
      startQuizBtn.disabled = true;
    } else {
      const mins = setupScope.value === "full_exam" ? 105 : Math.max(5, pool.length);
      const questionLabel = pool.length === 1 ? "question" : "questions";
      setupAvailability.textContent =
        setupQuizMode.value === "exam"
          ? `${pool.length} ${questionLabel} ready · Exam countdown: ${mins} min`
          : `${pool.length} ${questionLabel} ready · Untimed Learning Mode`;
      if (setupQuestionCount) {
        Array.from(setupQuestionCount.options).forEach((option) => {
          option.disabled = option.value !== "all" && Number(option.value) > pool.length;
        });
        if (setupQuestionCount.value !== "all" && setupQuestionCount.value !== "custom" && Number(setupQuestionCount.value) > pool.length) {
          setupQuestionCount.value = "all";
        }
        if (setupCustomCount) {
          setupCustomCount.max = String(pool.length);
          if (setupQuestionCount.value === "custom") {
            setupCustomCountControl.hidden = false;
            const customCount = Number(setupCustomCount.value);
            if (Number.isSafeInteger(customCount) && customCount > pool.length) {
              setupCustomCount.value = String(pool.length);
            }
          } else {
            setupCustomCountControl.hidden = true;
          }
        }
      }
      startQuizBtn.disabled = false;
    }
  }

  function stopTimer() {
    if (session.timerId) {
      clearInterval(session.timerId);
      session.timerId = null;
    }
  }

  function startTimer() {
    stopTimer();
    if (session.quizMode === "exam") {
      const examMinutes =
        session.scopeMode === "full_exam" ? 105 : Math.max(5, session.questions.length);
      if (!session.remainingSeconds || session.remainingSeconds <= 0) session.remainingSeconds = examMinutes * 60;
      timerEl.textContent = formatMMSS(session.remainingSeconds);
      timerEl.classList.remove("is-low");

      session.timerId = setInterval(() => {
        session.remainingSeconds -= 1;
        timerEl.textContent = formatMMSS(session.remainingSeconds);
        if (session.remainingSeconds <= 60) {
          timerEl.classList.add("is-low");
        }
        if (session.remainingSeconds <= 0) {
          stopTimer();
          finalizeQuiz(true);
        }
      }, 1000);
    } else {
      timerEl.classList.remove("is-low");
      timerEl.textContent = "00:00";
      session.timerId = setInterval(() => {
        const elapsed = Math.floor((Date.now() - session.startedAt) / 1000);
        timerEl.textContent = formatMMSS(elapsed);
      }, 1000);
    }
  }

  function beginSession({ quizName, subject, quizMode, scopeMode, questions, resumeHref, restoreState = null }) {
    if (!questions || questions.length === 0) {
      setupAvailability.textContent = "Cannot start: no questions found for this mode.";
      return;
    }

    stopTimer();
    if (sound) sound.stopSpeaking();
    session = {
      quizName,
      subject,
      quizMode,
      scopeMode,
      questions,
      currentIndex: Math.min(restoreState?.currentIndex || 0, questions.length - 1),
      answers: restoreState?.answers || {},
      scratchpad: restoreState?.scratchpad || {},
      flagged: new Set(restoreState?.flagged || []),
      submitted: false,
      startedAt: restoreState?.startedAt || Date.now(),
      timerId: null,
      remainingSeconds: restoreState?.remainingSeconds || 0,
      resumeHref: resumeHref || "quiz.html"
    };

    setupPanel.hidden = true;
    resultsPanel.hidden = true;
    workspace.hidden = false;

    modeBadge.textContent =
      quizMode === "exam" ? "Exam Mode (Timed)" : "Learning Mode";
    // Review flags are useful in learning and exam sessions; exam drafts additionally persist them.
    flagBtn.hidden = false;

    if (quizMode === "exam") document.dispatchEvent(new CustomEvent("english-arena:timed-exam-start"));

    startTimer();
    renderQuestion();
    saveDraft();
  }

  function updateBookmarkButton(q) {
    if (!bookmarkBtn || !q) return;
    const saved = storage.isBookmarked(q.id);
    bookmarkBtn.classList.toggle("is-bookmarked", saved);
    bookmarkBtn.setAttribute("aria-pressed", saved ? "true" : "false");
    bookmarkBtn.innerHTML = `${saved ? nav.ICONS.bookmarkFilled : nav.ICONS.bookmarkOutline}<span>${saved ? "Saved" : "Save"}</span>`;
  }

  function updateSpeakButtonLabel(q, chosen) {
    if (!quizSpeakBtn || !sound) return;
    quizSpeakBtn.hidden = !sound.canSpeak();
    quizSpeakBtn.setAttribute("aria-pressed", quizSpeaking ? "true" : "false");
    if (quizSpeaking) {
      quizSpeakBtn.textContent = "Stop Listening";
      return;
    }
    const showExplanation = session.quizMode === "learning" && Boolean(chosen) && Boolean(q);
    quizSpeakBtn.textContent = showExplanation ? "Listen to Explanation" : "Listen to Question";
  }

  function setQuizSpeaking(value) {
    quizSpeaking = Boolean(value);
    const q = session.questions[session.currentIndex];
    updateSpeakButtonLabel(q, q && session.answers[q.id]);
    quizSpeakBtn?.classList.toggle("is-speaking", quizSpeaking);
  }

  function goToQuestion(index) {
    if (index < 0 || index >= session.questions.length) return;
    if (sound) sound.stopSpeaking();
    setQuizSpeaking(false);
    session.currentIndex = index;
    renderQuestion();
  }

  function renderQuestion() {
    const q = session.questions[session.currentIndex];
    const total = session.questions.length;
    const chosen = session.answers[q.id];
    const isLearning = session.quizMode === "learning";
    updateExamChrome();
    setQuizSpeaking(false);

    sourceBadge.textContent = `${nav.formatSourceName(q.source)} · #${q.originalQuestionNumber}`;
    updateBookmarkButton(q);
    updateSpeakButtonLabel(q, chosen);
    if (scratchpadEl) scratchpadEl.value = session.scratchpad[q.id] || "";

    if (reportQuestionLink) {
      reportQuestionLink.href = `about.html?qid=${encodeURIComponent(q.id)}#feedback`;
    }

    counterEl.textContent = `Question ${session.currentIndex + 1} of ${total}`;

    const answeredCount = Object.keys(session.answers).length;
    progressFill.style.width = `${(answeredCount / total) * 100}%`;
    unansweredCountEl.textContent = `${total - answeredCount} unanswered`;

    // Reading passage context when present
    if (q.passageId && dataset.passagesById.has(q.passageId)) {
      const passage = dataset.passagesById.get(q.passageId);
      passageTitle.textContent = `Passage ${passage.number}: ${passage.title}`;
      passageText.textContent = passage.text;
      passageBox.hidden = false;
    } else {
      passageBox.hidden = true;
    }

    promptEl.textContent = nav.formatQuestionText(q.question);

    // Render options (supports 4 or 5 choices dynamically)
    optionsListEl.innerHTML = "";
    Object.entries(q.options || {}).forEach(([letter, text]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.setAttribute("aria-pressed", letter === chosen ? "true" : "false");

      let stateLabel = "";
      if (chosen) {
        if (isLearning && q.correctAnswer) {
          if (letter === q.correctAnswer) {
            btn.classList.add("is-correct");
            stateLabel = letter === chosen ? "✓ Your Answer (Correct)" : "✓ Correct Answer";
          } else if (letter === chosen) {
            btn.classList.add("is-wrong");
            stateLabel = "✕ Your Answer";
          }
        } else if (letter === chosen) {
          btn.classList.add("is-selected");
          stateLabel = "● Selected";
        }
      }

      const mainWrap = document.createElement("span");
      mainWrap.className = "option-main";

      const keyEl = document.createElement("span");
      keyEl.className = "option-key";
      keyEl.textContent = letter;

      const textEl = document.createElement("span");
      textEl.textContent = text;

      mainWrap.appendChild(keyEl);
      mainWrap.appendChild(textEl);
      btn.appendChild(mainWrap);

      if (stateLabel) {
        const stateTag = document.createElement("span");
        stateTag.className = "option-state-tag";
        stateTag.textContent = stateLabel;
        btn.appendChild(stateTag);
      }

      btn.addEventListener("click", () => handleSelectAnswer(letter));
      optionsListEl.appendChild(btn);
    });

    // Learning mode feedback (students can still change their answer before proceeding)
    if (isLearning && chosen) {
      feedbackBox.classList.remove("is-correct", "is-wrong", "is-info");
      if (!q.correctAnswer) {
        feedbackBox.classList.add("is-info");
        feedbackTitle.textContent = "Practice Review Item";
      } else {
        const isCorrect = chosen === q.correctAnswer;
        feedbackBox.classList.add(isCorrect ? "is-correct" : "is-wrong");
        feedbackTitle.textContent = isCorrect
          ? `✓ Correct! (${q.correctAnswer})`
          : `✕ Incorrect — Correct answer is ${q.correctAnswer}`;
      }
      feedbackExplanation.innerHTML = nav.renderExplanationHtml(q);
      feedbackBox.hidden = false;
    } else {
      feedbackBox.hidden = true;
      feedbackExplanation.innerHTML = "";
    }

    prevBtn.disabled = session.currentIndex === 0;
    nextBtn.disabled = session.currentIndex === total - 1;

    if (!flagBtn.hidden) {
      const isFlagged = session.flagged.has(q.id);
      flagBtn.textContent = isFlagged ? "Unflag Question" : "Flag Question";
      flagBtn.classList.toggle("is-flagged", isFlagged);
      flagBtn.setAttribute("aria-pressed", isFlagged ? "true" : "false");
      flagBtn.title = isFlagged ? "Remove review flag from this question" : "Flag this question for review";
    }

    renderQuestionNav();
    saveDraft();
  }

  function renderQuestionNav() {
    qnavGrid.innerHTML = "";
    session.questions.forEach((q, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "qnav-btn";
      const isAnswered = Boolean(session.answers[q.id]);
      const isFlagged = session.flagged.has(q.id);
      const isCurrent = idx === session.currentIndex;
      btn.setAttribute("aria-label", `Question ${idx + 1}: ${isAnswered ? "answered" : "unanswered"}${isFlagged ? ", flagged for review" : ""}${isCurrent ? ", current question" : ""}`);
      btn.title = btn.getAttribute("aria-label");
      btn.innerHTML = `<span class="qnav-number">${idx + 1}</span>${isFlagged ? '<span class="qnav-flag-indicator" aria-label="Flagged for review">⚑</span>' : ""}`;
      if (isAnswered) btn.classList.add("is-answered");
      if (isFlagged) btn.classList.add("is-flagged");
      if (isCurrent) btn.classList.add("is-current");

      btn.addEventListener("click", () => {
        goToQuestion(idx);
      });
      qnavGrid.appendChild(btn);
    });
  }

  function handleSelectAnswer(letter) {
    if (session.submitted) return;
    const q = session.questions[session.currentIndex];
    session.answers[q.id] = letter;
    if (sound) {
      sound.stopSpeaking();
      if (session.quizMode === "learning" && q.correctAnswer) {
        if (letter === q.correctAnswer) sound.playCorrect();
        else sound.playWrong();
      } else {
        sound.playSelect();
      }
    }
    renderQuestion();
    saveDraft();
  }

  if (bookmarkBtn) {
    bookmarkBtn.addEventListener("click", () => {
      const q = session.questions[session.currentIndex];
      if (!q) return;
      const res = storage.toggleBookmark(q.id);
      if (sound && res.bookmarked) sound.playSelect();
      updateBookmarkButton(q);
    });
  }

  if (quizSpeakBtn && sound) {
    quizSpeakBtn.addEventListener("click", () => {
      const q = session.questions[session.currentIndex];
      if (!q) return;
      if (quizSpeaking) {
        sound.stopSpeaking();
        setQuizSpeaking(false);
        return;
      }
      const chosen = session.answers[q.id];
      const shouldExplain = !session.submitted && session.quizMode === "learning" && Boolean(chosen);

      const optionsSpeech = Object.entries(q.options || {})
        .map(([letter, text]) => `Option ${letter}: ${nav.cleanSpeechText(text)}.`)
        .join(" ");
      const speechText = shouldExplain
        ? nav.buildExplanationSpeechText(q)
        : `${nav.cleanSpeechText(q.question)}. ${optionsSpeech}`;

      const started = sound.speak(
        speechText,
        () => setQuizSpeaking(false),
        () => {
          setQuizSpeaking(false);
          quizSpeakBtn.title = "Speech could not be started in this browser";
        },
        () => {
          quizSpeakBtn.title = "Stop reading this question";
          setQuizSpeaking(true);
        }
      );
      if (!started) setQuizSpeaking(false);
    });
  }

  timerToggleBtn?.addEventListener("click", toggleTimerVisibility);
  navigatorToggleBtn?.addEventListener("click", toggleNavigatorMode);

  function finalizeQuiz(autoSubmitted = false) {
    if (session.submitted) return;
    session.submitted = true;
    stopTimer();
    if (sound) sound.stopSpeaking();

    const elapsedSeconds = Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));
    const totalQuestions = session.questions.length;

    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    const correctQuestionIds = [];
    const incorrectQuestionIds = [];

    const topicStats = new Map();

    session.questions.forEach((q) => {
      const topicName = q.topic || q.category || "General";
      if (!topicStats.has(topicName)) {
        topicStats.set(topicName, { topic: topicName, total: 0, correct: 0 });
      }
      const stat = topicStats.get(topicName);
      stat.total += 1;

      const chosen = session.answers[q.id];
      if (!chosen) {
        unansweredCount += 1;
      } else if (q.correctAnswer && chosen === q.correctAnswer) {
        correctCount += 1;
        stat.correct += 1;
        correctQuestionIds.push(q.id);
      } else {
        incorrectCount += 1;
        incorrectQuestionIds.push(q.id);
      }
    });

    const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    const { record } = storage.recordQuizAttempt({
      quizName: session.quizName,
      subject: session.subject,
      mode: session.scopeMode === "full_exam" ? "full_exam" : session.quizMode,
      totalQuestions,
      correctCount,
      incorrectCount,
      unansweredCount,
      percentage,
      timeSpentSeconds: elapsedSeconds,
      correctQuestionIds,
      incorrectQuestionIds,
      resumeHref: session.resumeHref
    });

    workspace.hidden = true;
    resultsPanel.hidden = false;
    if (sound) sound.playComplete();
    clearDraft();

    resultsModeBadge.textContent = autoSubmitted
      ? "Time Expired · Auto-Submitted"
      : `${session.quizMode === "exam" ? "Exam Mode" : "Learning Mode"} Complete`;
    resultsHeading.textContent =
      percentage >= 80 ? `Well done, ${user.username}!` : `Review & Keep Practicing, ${user.username}`;
    resultsScore.textContent = `${correctCount} / ${totalQuestions} (${percentage}%)`;
    resultsMeta.textContent = `Time spent: ${formatMMSS(elapsedSeconds)} · +${record.xpEarned} XP earned`;

    resTotal.textContent = String(totalQuestions);
    resCorrect.textContent = String(correctCount);
    resIncorrect.textContent = String(incorrectCount);
    resUnanswered.textContent = String(unansweredCount);

    if (topicBreakdownList) {
      topicBreakdownList.innerHTML = Array.from(topicStats.values())
        .sort((a, b) => a.topic.localeCompare(b.topic))
        .map((t) => {
          const pct = t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0;
          const badgeClass = pct >= 75 ? "badge-ok" : pct >= 50 ? "badge-warn" : "badge-danger";
          return `
            <div class="list-row">
              <div>
                <div class="list-row-title">${escapeHtml(t.topic)}</div>
                <div class="list-row-sub">${t.correct} / ${t.total} correct</div>
              </div>
              <span class="badge ${badgeClass}">${pct}%</span>
            </div>
          `;
        })
        .join("");
    }

    reviewList.innerHTML = "";
    session.questions.forEach((q, index) => {
      const chosen = session.answers[q.id];
      const isCorrect = Boolean(chosen && q.correctAnswer && chosen === q.correctAnswer);
      const statusText = !chosen
        ? "○ Unanswered"
        : isCorrect
        ? "✓ Correct"
        : "✕ Incorrect";
      const badgeClass = !chosen
        ? "badge-warn"
        : isCorrect
        ? "badge-ok"
        : "badge-danger";

      const chosenDisplay = chosen
        ? `${chosen}. ${q.options[chosen] || ""}`
        : "No answer selected";
      const correctDisplay = q.correctAnswer
        ? `${q.correctAnswer}. ${q.options[q.correctAnswer] || ""}`
        : "No answer key in source";

      const item = document.createElement("article");
      item.className = "review-item";
      const isSaved = storage.isBookmarked(q.id);
      item.innerHTML = `
        <div class="quiz-meta-row">
          <span><strong>Q${index + 1}</strong> · ${escapeHtml(nav.formatSourceName(q.source))} (#${q.originalQuestionNumber})</span>
          <div class="quiz-controls-group">
            <button type="button" class="btn btn-ghost btn-xs bookmark-btn ${isSaved ? "is-bookmarked" : ""}" data-review-bookmark="${q.id}">
              ${isSaved ? nav.ICONS.bookmarkFilled : nav.ICONS.bookmarkOutline}
              <span>${isSaved ? "Saved" : "Save"}</span>
            </button>
            <span class="badge ${badgeClass}">${statusText}</span>
          </div>
        </div>
        <p class="review-question">${escapeHtml(nav.formatQuestionText(q.question))}</p>
        ${sound && sound.canSpeak() ? `<button type="button" class="btn btn-secondary btn-xs review-listen-btn" data-review-listen="${q.id}">Listen to Question &amp; Options</button>` : ""}
        ${session.scratchpad[q.id] ? `<div class="exam-review-note"><strong>Scratchpad:</strong> ${escapeHtml(session.scratchpad[q.id])}</div>` : ""}
        <div><strong>Your answer:</strong> ${escapeHtml(chosenDisplay)}</div>
        ${nav.renderExplanationHtml(q)}
        <div class="review-actions">
          <a href="about.html?qid=${encodeURIComponent(q.id)}#feedback" class="btn btn-ghost btn-xs">Report Issue</a>
        </div>
      `;
      reviewList.appendChild(item);
    });

    reviewList.querySelectorAll("[data-review-bookmark]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qId = btn.dataset.reviewBookmark;
        if (!qId) return;
        const res = storage.toggleBookmark(qId);
        if (sound && res.bookmarked) sound.playSelect();
        btn.classList.toggle("is-bookmarked", res.bookmarked);
        btn.innerHTML = `${res.bookmarked ? nav.ICONS.bookmarkFilled : nav.ICONS.bookmarkOutline}<span>${res.bookmarked ? "Saved" : "Save"}</span>`;
      });
    });
    reviewList.querySelectorAll("[data-review-listen]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const q = session.questions.find((item) => item.id === btn.dataset.reviewListen);
        if (!q || !sound) return;
        const options = Object.entries(q.options || {}).map(([letter, text]) => `Option ${letter}: ${nav.cleanSpeechText(text)}.`).join(" ");
        sound.speak(`${nav.cleanSpeechText(q.question)}. ${options}`);
      });
    });
  }

  // Setup listeners
  setupScope.addEventListener("change", populateFilterDropdown);
  setupQuizMode.addEventListener("change", updateAvailabilityPreview);
  setupFilterValue.addEventListener("change", updateAvailabilityPreview);
  setupRandomCount.addEventListener("input", updateAvailabilityPreview);
  setupQuestionCount?.addEventListener("change", updateAvailabilityPreview);
  setupCustomCount?.addEventListener("input", updateAvailabilityPreview);

  startQuizBtn.addEventListener("click", () => {
    const scope = setupScope.value;
    const filterVal = setupFilterValue.value;
    const quizMode = setupQuizMode.value;
    let pool = buildQuestionPool(scope, filterVal);
    if (setupQuestionCount && scope !== "random" && setupQuestionCount.value !== "all") {
      const requestedCount = setupQuestionCount.value === "custom"
        ? Number(setupCustomCount?.value)
        : Number(setupQuestionCount.value);
      if (!Number.isSafeInteger(requestedCount) || requestedCount < 1 || requestedCount > pool.length) {
        setupAvailability.textContent = `Enter a whole number from 1 to ${pool.length}.`;
        setupCustomCount?.focus();
        return;
      }
      pool = shuffle(pool).slice(0, requestedCount);
    }

    let quizName = "Practice Quiz";
    let subject = "Mixed Topics";
    if (scope === "topic") {
      quizName = `${filterVal} Practice`;
      subject = filterVal;
    } else if (scope === "category") {
      quizName = `${filterVal} Section`;
      subject = filterVal;
    } else if (scope === "random") {
      quizName = `Random Mix (${pool.length} Qs)`;
      subject = "Mixed Topics";
    } else if (["sat_2025", "sat_2024", "sat_2022", "sat_verbal"].includes(scope)) {
      const labels = {
        sat_2025: "2025 English Entrance Exam",
        sat_2024: "2024 English Entrance Exam",
        sat_2022: "2022 English Entrance Exam",
        sat_verbal: "DBU SAT Verbal Reasoning"
      };
      quizName = `${labels[scope]} (${pool.length} Questions)`;
      subject = labels[scope];
    } else if (scope === "full_exam") {
      quizName = "Full 105-Question Self-Test";
      subject = "Full 105-Question Self-Test";
    } else if (scope === "full_selective") {
      quizName = "Selective English Practice (108 Questions)";
      subject = "Selective English Practice";
    } else if (scope === "teacher_analogies") {
      quizName = `Grade 12 Verbal Analogies (${pool.length} Questions)`;
      subject = "Verbal Analogies";
    } else if (scope === "full_all") {
      quizName = `All English Questions (${pool.length})`;
      subject = "All English Questions";
    } else if (scope === "mistakes") {
      quizName = `Mistake Review (${pool.length} Qs)`;
      subject = "Mistake Review";
    } else if (scope === "bookmarks") {
      quizName = `Saved Questions (${pool.length} Qs)`;
      subject = "Saved Questions";
    }

    beginSession({
      quizName,
      subject,
      quizMode,
      scopeMode: scope,
      questions: pool,
      resumeHref: `quiz.html?mode=${encodeURIComponent(scope)}&quizMode=${encodeURIComponent(quizMode)}`
    });
  });

  launchFullExamBtn.addEventListener("click", () => {
    beginSession({
      quizName: "Full 105-Question Self-Test",
      subject: "Full 105-Question Self-Test",
      quizMode: "exam",
      scopeMode: "full_exam",
      questions: [...dataset.examPdf1],
      resumeHref: "quiz.html?preset=full_exam"
    });
  });

  prevBtn.addEventListener("click", () => {
    if (session.currentIndex > 0) {
      goToQuestion(session.currentIndex - 1);
    }
  });

  nextBtn.addEventListener("click", () => {
    if (session.currentIndex < session.questions.length - 1) {
      goToQuestion(session.currentIndex + 1);
    }
  });

  flagBtn.addEventListener("click", () => {
    const q = session.questions[session.currentIndex];
    if (session.flagged.has(q.id)) {
      session.flagged.delete(q.id);
    } else {
      session.flagged.add(q.id);
    }
    storage.toggleFlag(q.id);
    renderQuestion();
    saveDraft();
  });

  submitQuizBtn.addEventListener("click", async () => {
    if (session.submitted) return;
    const unanswered = session.questions.length - Object.keys(session.answers).length;
    if (unanswered > 0) {
      const ok = await nav.confirmModal({
        title: "Submit Quiz Early?",
        message: `You still have ${unanswered} unanswered question(s). Do you want to submit now?`,
        confirmLabel: "Submit Quiz"
      });
      if (!ok) return;
    }
    finalizeQuiz(false);
  });

  exitSetupBtn.addEventListener("click", () => {
    saveDraft();
    stopTimer();
    if (sound) sound.stopSpeaking();
    workspace.hidden = true;
    resultsPanel.hidden = true;
    setupPanel.hidden = false;
  });

  retrySameBtn.addEventListener("click", () => {
    beginSession({
      quizName: session.quizName,
      subject: session.subject,
      quizMode: session.quizMode,
      scopeMode: session.scopeMode,
      questions: [...session.questions],
      resumeHref: session.resumeHref
    });
  });

  scratchpadEl?.addEventListener("input", () => {
    const q = session.questions[session.currentIndex];
    if (!q) return;
    session.scratchpad[q.id] = scratchpadEl.value;
    if (!scratchpadEl.value.trim()) delete session.scratchpad[q.id];
    saveDraft();
  });

  // Keyboard navigation (1-5 or A-E when active)
  document.addEventListener("keydown", (event) => {
    if (workspace.hidden || session.submitted) return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    const q = session.questions[session.currentIndex];
    if (!q) return;
    const keys = Object.keys(q.options || {});
    const upper = event.key.toUpperCase();
    const numIdx = Number(event.key) - 1;

    if (keys.includes(upper)) {
      handleSelectAnswer(upper);
    } else if (!Number.isNaN(numIdx) && numIdx >= 0 && numIdx < keys.length) {
      handleSelectAnswer(keys[numIdx]);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      prevBtn.click();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      nextBtn.click();
    } else if (upper === "F" && session.quizMode === "exam") {
      event.preventDefault();
      flagBtn.click();
    }
  });

  // Initialize setup dropdowns and handle URL deep links
  populateFilterDropdown();

  const urlParams = new URLSearchParams(window.location.search);
  const preset = urlParams.get("preset");
  const modeParam = urlParams.get("mode");
  const quizModeParam = urlParams.get("quizMode") || "learning";
  const topicParam = urlParams.get("topic");
  const categoryParam = urlParams.get("category");

  async function offerDraftResume() {
    if (preset || modeParam || topicParam || categoryParam) return;
    let draft = null;
    try { draft = JSON.parse(localStorage.getItem(draftKey) || "null"); } catch (error) { draft = null; }
    if (!draft || !Array.isArray(draft.questionIds) || !draft.questionIds.length) return;
    const questions = draft.questionIds.map((id) => dataset.questionsById.get(id)).filter(Boolean);
    if (questions.length !== draft.questionIds.length || draft.quizMode === "learning") return;
    const resume = await nav.confirmModal({
      title: "Resume saved exam?",
      message: "A timed English exam was saved on this device. Resume where you left off?",
      confirmLabel: "Resume Exam"
    });
    if (!resume) { clearDraft(); return; }
    beginSession({
      quizName: draft.quizName || "Saved English Exam",
      subject: draft.subject || "Saved English Exam",
      quizMode: draft.quizMode,
      scopeMode: draft.scopeMode || "random",
      questions,
      resumeHref: draft.resumeHref || "quiz.html",
      restoreState: draft
    });
  }

  if (["sat_2025", "sat_2024", "sat_2022", "sat_verbal"].includes(preset)) {
    const labels = {
      sat_2025: "2025 English Entrance Exam",
      sat_2024: "2024 English Entrance Exam",
      sat_2022: "2022 English Entrance Exam",
      sat_verbal: "DBU SAT Verbal Reasoning"
    };
    beginSession({
      quizName: labels[preset],
      subject: labels[preset],
      quizMode: "learning",
      scopeMode: preset,
      questions: buildQuestionPool(preset, "all"),
      resumeHref: `quiz.html?preset=${preset}`
    });
  } else if (preset === "full_exam") {
    launchFullExamBtn.click();
  } else if (preset === "selective_english") {
    beginSession({
      quizName: "Selective English Practice (108 Questions)",
      subject: "Selective English Practice",
      quizMode: "learning",
      scopeMode: "full_selective",
      questions: [...dataset.selectiveEnglish],
      resumeHref: "quiz.html?preset=selective_english"
    });
  } else if (preset === "teacher_analogies") {
    beginSession({
      quizName: "Grade 12 Note · Verbal Analogies",
      subject: "Verbal Analogies",
      quizMode: "learning",
      scopeMode: "teacher_analogies",
      questions: [...dataset.teacherAnalogies],
      resumeHref: "quiz.html?preset=teacher_analogies"
    });
  } else if (preset === "learning_tenses") {
    beginSession({
      quizName: "Tenses Practice",
      subject: "Tenses",
      quizMode: "learning",
      scopeMode: "topic",
      questions: buildQuestionPool("topic", "Tenses"),
      resumeHref: "quiz.html?preset=learning_tenses"
    });
  } else if (modeParam === "mistakes") {
    setupScope.value = "mistakes";
    populateFilterDropdown();
    updateAvailabilityPreview();
    const pool = buildQuestionPool("mistakes", topicParam || "all");
    if (pool.length > 0) {
      beginSession({
        quizName: topicParam && topicParam !== "all" ? `Mistake Retry: ${topicParam}` : "Mistake Retry: All Topics",
        subject: "Mistake Review",
        quizMode: "learning",
        scopeMode: "mistakes",
        questions: pool,
        resumeHref: `quiz.html?mode=mistakes${topicParam ? `&topic=${encodeURIComponent(topicParam)}` : ""}`
      });
    } else {
      setupAvailability.textContent = "Great job — you have no missed questions waiting for review.";
    }
  } else if (modeParam === "bookmarks") {
    setupScope.value = "bookmarks";
    populateFilterDropdown();
    updateAvailabilityPreview();
    const pool = buildQuestionPool("bookmarks", "all");
    if (pool.length > 0) {
      beginSession({
        quizName: `Saved Questions (${pool.length} Qs)`,
        subject: "Saved Questions",
        quizMode: quizModeParam === "exam" ? "exam" : "learning",
        scopeMode: "bookmarks",
        questions: pool,
        resumeHref: "quiz.html?mode=bookmarks"
      });
    } else {
      setupAvailability.textContent = "No saved questions yet. Click Save on any question to bookmark it for later.";
    }
  } else if (modeParam === "topic" && topicParam) {
    setupScope.value = "topic";
    setupQuizMode.value = quizModeParam === "exam" ? "exam" : "learning";
    populateFilterDropdown();
    setupFilterValue.value = topicParam;
    updateAvailabilityPreview();
    if (!startQuizBtn.disabled) startQuizBtn.click();
  } else if (modeParam === "category" && categoryParam) {
    setupScope.value = "category";
    setupQuizMode.value = quizModeParam === "exam" ? "exam" : "learning";
    populateFilterDropdown();
    setupFilterValue.value = categoryParam;
    updateAvailabilityPreview();
    if (!startQuizBtn.disabled) startQuizBtn.click();
  }
  offerDraftResume();
});
