document.addEventListener("DOMContentLoaded", async () => {
  const { nav, sound } = window.EnglishArena;
  const user = nav.init("aptitude", "Aptitude Academy · Independent Practice");
  if (!user) return;

  const escapeHtml = nav.escapeHtml;
  const setupPanel = document.getElementById("setup-panel");
  const workspace = document.getElementById("quiz-workspace");
  const resultsPanel = document.getElementById("results-panel");
  const setupMode = document.getElementById("setup-quiz-mode");
  const setupTopic = document.getElementById("setup-topic");
  const setupSet = document.getElementById("setup-set");
  const setupAvailability = document.getElementById("setup-availability");
  const startBtn = document.getElementById("start-quiz-btn");
  const randomCountControl = document.getElementById("setup-random-count-control");
  const randomCountInput = document.getElementById("setup-random-count");
  const randomCountHelp = document.getElementById("setup-random-count-help");
  const start100ExamBtn = document.getElementById("start-100-exam-btn");

  function shuffle(items) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
  }

  let questions = [];
  try {
    const [originalsResponse, noteResponse, answerKeyResponse] = await Promise.all([
      fetch("../data/aptitude-original-questions.json"),
      fetch("../data/grade12-note.txt"),
      fetch("../data/grade12-english-practice-key.json")
    ]);
    if (!originalsResponse.ok) throw new Error(`Unable to load the original aptitude bank (${originalsResponse.status})`);
    if (!noteResponse.ok) throw new Error(`Unable to load Grade 12 English questions (${noteResponse.status})`);
    if (!answerKeyResponse.ok) throw new Error(`Unable to load the Grade 12 English answer guide (${answerKeyResponse.status})`);

    const [originalsData, noteText, answerKeyData] = await Promise.all([
      originalsResponse.json(),
      noteResponse.text(),
      answerKeyResponse.json()
    ]);
    const englishQuestions = parseGrade12EnglishQuestions(noteText, answerKeyData.answers || {});
    questions = [
      ...(originalsData.questions || []).filter((question) => !/verbal analogies/i.test(question.topic || "")),
      ...englishQuestions
    ];
    const invalidQuestion = questions.find((question) => (
      !question.id ||
      !question.question ||
      !question.options ||
      Object.keys(question.options).length !== 4 ||
      !["A", "B", "C", "D"].every((key) => question.options[key]) ||
      (question.correctAnswer !== null && !question.options[question.correctAnswer])
    ));
    if (invalidQuestion) throw new Error(`Question ${invalidQuestion.id || "(unknown)"} has incomplete options or an invalid answer key.`);
    const questionIds = new Set(questions.map((question) => question.id));
    if (questionIds.size !== questions.length) throw new Error("The combined question bank contains duplicate question IDs.");
  } catch (error) {
    setupAvailability.textContent = error.message;
    startBtn.disabled = true;
    start100ExamBtn.disabled = true;
    return;
  }

  function parseGrade12EnglishQuestions(noteText, answerKey) {
    const start = noteText.search(/^16\.\s*The teacher spoke/m);
    if (start < 0) throw new Error("Grade 12 English source questions 16–60 could not be found.");
    const lines = noteText.slice(start).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const sourceQuestions = [];
    let current = null;
    lines.forEach((line) => {
      if (/^(Part Three: Communications|Direction:)/i.test(line)) return;
      const questionStart = line.match(/^(\d{1,2})\.\s*(.*)$/);
      if (questionStart && Number(questionStart[1]) >= 16 && Number(questionStart[1]) <= 60) {
        if (current) sourceQuestions.push(current);
        current = { number: Number(questionStart[1]), text: questionStart[2] };
      } else if (current) {
        current.text += ` ${line}`;
      }
    });
    if (current) sourceQuestions.push(current);

    const parsedQuestions = sourceQuestions.map((sourceQuestion) => {
      const optionMarkers = Array.from(sourceQuestion.text.matchAll(/(?:^|\s)([A-D])\)\s*/g)).map((match) => ({
        letter: match[1],
        start: match.index + (match[0].startsWith(" ") ? 1 : 0),
        valueStart: match.index + match[0].length
      }));
      if (optionMarkers.length !== 4 || optionMarkers.map((marker) => marker.letter).join("") !== "ABCD") {
        throw new Error(`Could not reliably parse Grade 12 English question ${sourceQuestion.number}.`);
      }

      const question = sourceQuestion.text.slice(0, optionMarkers[0].start).trim().replace(/\s+/g, " ");
      const options = {};
      optionMarkers.forEach((marker, index) => {
        const nextMarker = optionMarkers[index + 1];
        options[marker.letter] = sourceQuestion.text
          .slice(marker.valueStart, nextMarker ? nextMarker.start : undefined)
          .trim()
          .replace(/\s+/g, " ");
      });
      if (!question || Object.values(options).some((option) => !option)) {
        throw new Error(`Grade 12 English question ${sourceQuestion.number} has empty question or option text.`);
      }

      const entry = answerKey[String(sourceQuestion.number)];
      const number = sourceQuestion.number;
      return {
        id: `grade12-english-${number}`,
        category: number < 56 ? "English Usage" : "English Communication",
        topic: "Grade 12 English Practice",
        question,
        options,
        correctAnswer: entry ? entry.correctAnswer : null,
        explanation: entry ? entry.explanation : "This item has no verified answer key and is not scored.",
        source: "Grade 12 English Note (DOCX)",
        page: String(number >= 56 ? 21 : 16 + Math.floor((number - 16) / 8))
      };
    });
    if (parsedQuestions.length !== 45) {
      throw new Error(`Expected 45 Grade 12 English questions, but parsed ${parsedQuestions.length}.`);
    }
    return parsedQuestions;
  }

  const topics = Array.from(new Set(questions.map((question) => question.topic))).sort();
  setupTopic.innerHTML = [
    '<option value="__all__">All Topics</option>',
    ...topics.map((topic) => `<option value="${escapeHtml(topic)}">${escapeHtml(topic)}</option>`)
  ].join("");
  setupTopic.value = "__all__";

  const session = {
    mode: "learning",
    questions: [],
    currentIndex: 0,
    answers: {},
    scratchpad: {},
    flagged: new Set(),
    startedAt: 0,
    timerId: null,
    remainingSeconds: 0
  };
  const draftKey = `english_arena_exam_draft_${user.studentId}_aptitude`;

  function saveDraft() {
    if (!session.questions.length || session.mode !== "exam") return;
    try {
      localStorage.setItem(draftKey, JSON.stringify({
        mode: session.mode,
        questionIds: session.questions.map((q) => q.id),
        currentIndex: session.currentIndex,
        answers: session.answers,
        scratchpad: session.scratchpad,
        flagged: Array.from(session.flagged),
        startedAt: session.startedAt,
        remainingSeconds: session.remainingSeconds,
        savedAt: Date.now()
      }));
    } catch (error) { console.warn("Aptitude exam draft could not be saved.", error); }
  }

  function clearDraft() {
    try { localStorage.removeItem(draftKey); } catch (error) { /* ignore storage errors */ }
  }

  function formatTime(seconds) {
    const value = Math.max(0, seconds);
    return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
  }

  const examTopProgress = document.getElementById("exam-top-progress");
  const timerToggleBtn = document.getElementById("timer-toggle-btn");
  const navigatorToggleBtn = document.getElementById("navigator-toggle-btn");

  function updateExamChrome() {
    const total = session.questions.length || 1;
    if (examTopProgress) examTopProgress.style.width = `${((session.currentIndex + 1) / total) * 100}%`;
  }

  function toggleTimerVisibility() {
    const timer = document.getElementById("quiz-timer");
    if (!timer || !timerToggleBtn) return;
    const hidden = timer.hidden;
    timer.hidden = !hidden;
    timerToggleBtn.textContent = hidden ? "Hide Timer" : "Show Timer";
    timerToggleBtn.setAttribute("aria-pressed", hidden ? "false" : "true");
  }

  function toggleNavigatorMode() {
    const zen = document.body.classList.toggle("exam-zen-mode");
    navigatorToggleBtn?.classList.toggle("is-active", zen);
    navigatorToggleBtn?.setAttribute("aria-pressed", String(zen));
    if (navigatorToggleBtn) navigatorToggleBtn.textContent = zen ? "Show Navigator" : "Zen Mode";
  }

  function getPool() {
    const topicPool = setupTopic.value === "__all__"
      ? [...questions]
      : questions.filter((question) => question.topic === setupTopic.value);

    if (setupSet.value === "mixed") return shuffle(questions);
    if (setupSet.value === "all") return [...questions];
    if (setupSet.value === "exam100") return shuffle(questions).slice(0, 100);
    if (setupSet.value === "random") {
      const requestedCount = Number(randomCountInput.value);
      if (!Number.isSafeInteger(requestedCount) || requestedCount < 1 || requestedCount > topicPool.length) return [];
      return shuffle(topicPool).slice(0, requestedCount);
    }
    return topicPool;
  }

  function updateAvailability() {
    const randomMode = setupSet.value === "random";
    randomCountControl.hidden = !randomMode;
    randomCountInput.max = String(setupTopic.value === "__all__" ? questions.length : questions.filter((question) => question.topic === setupTopic.value).length);
    randomCountHelp.textContent =
      `Enter a whole number from 1 to ${randomCountInput.max}. Questions are selected randomly without repeats.`;
    const pool = getPool();
    const requestedCount = Number(randomCountInput.value);
    if (randomMode && (!Number.isSafeInteger(requestedCount) || requestedCount < 1 || requestedCount > Number(randomCountInput.max))) {
      setupAvailability.textContent = `Enter a whole number from 1 to ${randomCountInput.max}.`;
      startBtn.disabled = true;
    } else {
      const unscored = pool.filter((question) => question.correctAnswer === null).length;
      const scored = pool.length - unscored;
      const modeLabel = setupMode.value === "exam" ? "Exam mode" : "Learning mode";
      setupAvailability.textContent = pool.length
        ? `${pool.length} questions ready · ${scored} scored${unscored ? ` · ${unscored} not scored` : ""} · ${modeLabel}`
        : "No questions match this topic.";
      startBtn.disabled = pool.length === 0 || (setupSet.value === "exam100" && pool.length < 100);
    }
    start100ExamBtn.disabled = questions.length < 100;
  }

  function stopTimer() {
    if (session.timerId) clearInterval(session.timerId);
    session.timerId = null;
  }

  function startTimer() {
    stopTimer();
    const timer = document.getElementById("quiz-timer");
    if (session.mode === "learning") {
      timer.textContent = "00:00";
      session.timerId = setInterval(() => {
        timer.textContent = formatTime(Math.floor((Date.now() - session.startedAt) / 1000));
      }, 1000);
    } else {
      if (!session.remainingSeconds || session.remainingSeconds <= 0) session.remainingSeconds = Math.max(5, session.questions.length) * 60;
      timer.textContent = formatTime(session.remainingSeconds);
      session.timerId = setInterval(() => {
        session.remainingSeconds -= 1;
        timer.textContent = formatTime(session.remainingSeconds);
        timer.classList.toggle("is-low", session.remainingSeconds <= 60);
        if (session.remainingSeconds <= 0) finalize(true);
      }, 1000);
    }
  }

  function begin(restoreState = null) {
    const pool = getPool();
    if (!pool.length) return;
    if (setupSet.value === "exam100" && pool.length < 100) {
      setupAvailability.textContent = "The question bank does not contain 100 questions yet.";
      return;
    }
    session.mode = setupSet.value === "exam100" ? "exam" : setupMode.value;
    session.questions = setupSet.value === "random" || setupSet.value === "exam100"
      ? pool
      : setupSet.value === "mixed" ? pool : shuffle(pool);
    session.currentIndex = Math.min(restoreState?.currentIndex || 0, pool.length - 1);
    session.answers = restoreState?.answers || {};
    session.scratchpad = restoreState?.scratchpad || {};
    session.flagged = new Set(restoreState?.flagged || []);
    session.startedAt = restoreState?.startedAt || Date.now();
    session.remainingSeconds = restoreState?.remainingSeconds || 0;
    setupPanel.hidden = true;
    resultsPanel.hidden = true;
    workspace.hidden = false;
    document.getElementById("quiz-mode-badge").textContent =
      session.mode === "exam" ? "Exam Mode (Timed)" : "Learning Mode";
    document.getElementById("flag-btn").hidden = session.mode !== "exam";
    if (session.mode === "exam") document.dispatchEvent(new CustomEvent("english-arena:timed-exam-start"));
    startTimer();
    renderQuestion();
    saveDraft();
  }

  function renderQuestion() {
    const q = session.questions[session.currentIndex];
    const chosen = session.answers[q.id];
    const total = session.questions.length;
    updateExamChrome();
    document.getElementById("quiz-counter").textContent = `Question ${session.currentIndex + 1} of ${total}`;
    document.getElementById("quiz-source-badge").textContent = `${q.source} · p. ${q.page}`;
    document.getElementById("quiz-progress-fill").style.width =
      `${(Object.keys(session.answers).length / total) * 100}%`;
    document.getElementById("unanswered-count").textContent =
      `${total - Object.keys(session.answers).length} unanswered`;
    document.getElementById("quiz-prompt").textContent = nav.formatQuestionText(q.question);
    const scratchpad = document.getElementById("aptitude-scratchpad");
    if (scratchpad) scratchpad.value = session.scratchpad[q.id] || "";

    const options = document.getElementById("options-list");
    options.innerHTML = "";
    Object.entries(q.options).forEach(([letter, text]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "option-btn";
      button.setAttribute("aria-pressed", chosen === letter ? "true" : "false");
      let stateLabel = "";

      if (chosen) {
        if (session.mode === "learning") {
          if (q.correctAnswer === null && letter === chosen) {
            button.classList.add("is-selected");
            stateLabel = "● Selected · Not scored";
          } else if (letter === q.correctAnswer) {
            button.classList.add("is-correct");
            stateLabel = letter === chosen ? "✓ Your Answer (Correct)" : "✓ Correct Answer";
          } else if (letter === chosen) {
            button.classList.add("is-wrong");
            stateLabel = "✕ Your Answer";
          }
        } else if (letter === chosen) {
          button.classList.add("is-selected");
          stateLabel = "● Selected";
        }
      }

      button.innerHTML = `
        <span class="option-main"><span class="option-key">${letter}</span><span>${escapeHtml(text)}</span></span>
        ${stateLabel ? `<span class="option-state-tag">${stateLabel}</span>` : ""}
      `;
      button.addEventListener("click", () => selectAnswer(letter));
      options.appendChild(button);
    });

    const feedback = document.getElementById("feedback-box");
    if (session.mode === "learning" && chosen) {
      const unscored = q.correctAnswer === null;
      const correct = !unscored && chosen === q.correctAnswer;
      feedback.hidden = false;
      feedback.className = `feedback-box ${unscored ? "is-unscored" : correct ? "is-correct" : "is-wrong"}`;
      document.getElementById("feedback-title").textContent = unscored
        ? "Not scored — the source answer is ambiguous"
        : correct ? `✓ Correct! (${q.correctAnswer})` : `✕ Incorrect — Correct answer is ${q.correctAnswer}`;
      document.getElementById("feedback-explanation").textContent = q.explanation;
      document.getElementById("feedback-source").textContent =
        `Source: ${q.source}, p. ${q.page}`;
    } else {
      feedback.hidden = true;
    }

    document.getElementById("prev-btn").disabled = session.currentIndex === 0;
    document.getElementById("next-btn").disabled = session.currentIndex === total - 1;
    const flag = document.getElementById("flag-btn");
    if (!flag.hidden) {
      const flagged = session.flagged.has(q.id);
      flag.textContent = flagged ? "Unflag Question" : "Flag Question";
    }
    renderNavigation();
    saveDraft();
  }

  function selectAnswer(letter) {
    const q = session.questions[session.currentIndex];
    session.answers[q.id] = letter;
    if (sound) {
      if (session.mode === "learning") {
        if (q.correctAnswer === null) sound.playSelect();
        else letter === q.correctAnswer ? sound.playCorrect() : sound.playWrong();
      } else {
        sound.playSelect();
      }
    }
    renderQuestion();
    saveDraft();
  }

  function renderNavigation() {
    const grid = document.getElementById("qnav-grid");
    grid.innerHTML = "";
    session.questions.forEach((q, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "qnav-btn";
      button.textContent = String(index + 1);
      if (session.answers[q.id]) button.classList.add("is-answered");
      if (session.flagged.has(q.id)) button.classList.add("is-flagged");
      if (index === session.currentIndex) button.classList.add("is-current");
      button.addEventListener("click", () => {
        session.currentIndex = index;
        renderQuestion();
      });
      grid.appendChild(button);
    });
  }

  function finalize(autoSubmitted = false) {
    stopTimer();
    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;
    let unscored = 0;
    session.questions.forEach((q) => {
      const chosen = session.answers[q.id];
      if (q.correctAnswer === null) unscored += 1;
      else if (!chosen) unanswered += 1;
      else if (chosen === q.correctAnswer) correct += 1;
      else incorrect += 1;
    });
    const total = session.questions.length;
    const scoredTotal = total - unscored;
    const percentage = scoredTotal ? Math.round((correct / scoredTotal) * 100) : 0;
    const elapsed = Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));

    const key = `english_arena_aptitude_${user.studentId}`;
    let historyStatus = "Aptitude history saved separately";
    try {
      const history = JSON.parse(localStorage.getItem(key) || "[]");
      if (!Array.isArray(history)) throw new TypeError("Stored Aptitude history is not a list.");
      const selectedSetName = setupSet.options[setupSet.selectedIndex]?.textContent || "Aptitude practice";
      const selectedTopicName = setupTopic.value === "__all__" ? "All Topics" : setupTopic.value;
      history.unshift({
        date: new Date().toISOString(),
        quizName: `${selectedSetName} · ${selectedTopicName}`,
        total,
        scoredTotal,
        correct,
        incorrect,
        unanswered,
        unscored,
        percentage,
        timeSpentSeconds: elapsed
      });
      localStorage.setItem(key, JSON.stringify(history.slice(0, 100)));
    } catch (error) {
      console.error("Failed to save Aptitude history.", error);
      historyStatus = `History was not saved: ${error.message}`;
    }

    workspace.hidden = true;
    resultsPanel.hidden = false;
    clearDraft();
    document.getElementById("results-heading").textContent =
      percentage >= 80 ? `Excellent, ${user.username}!` : `Review & Improve, ${user.username}`;
    document.getElementById("results-score").textContent =
      `${correct} / ${scoredTotal} scored (${percentage}%)`;
    document.getElementById("results-meta").textContent =
      `${autoSubmitted ? "Time expired · " : ""}Time spent: ${formatTime(elapsed)} · ${unscored} source-ambiguous item(s) excluded from score · ${historyStatus}`;
    document.getElementById("res-total").textContent = String(total);
    document.getElementById("res-correct").textContent = String(correct);
    document.getElementById("res-incorrect").textContent = String(incorrect);
    document.getElementById("res-unanswered").textContent = String(unanswered);
    document.getElementById("res-unscored").textContent = String(unscored);

    const review = document.getElementById("review-list");
    review.innerHTML = "";
    session.questions.forEach((q, index) => {
      const chosen = session.answers[q.id];
      const isUnscored = q.correctAnswer === null;
      const isCorrect = !isUnscored && chosen === q.correctAnswer;
      const status = isUnscored ? "Not scored · ambiguous" : !chosen ? "○ Unanswered" : isCorrect ? "✓ Correct" : "✕ Incorrect";
      const badge = isUnscored ? "badge-violet" : !chosen ? "badge-warn" : isCorrect ? "badge-ok" : "badge-danger";
      const item = document.createElement("article");
      item.className = "review-item";
      item.innerHTML = `
        <div class="quiz-meta-row">
          <span><strong>Q${index + 1}</strong> · ${escapeHtml(q.category)}</span>
          <span class="badge ${badge}">${status}</span>
        </div>
        <p class="review-question">${escapeHtml(nav.formatQuestionText(q.question))}</p>
        ${session.scratchpad[q.id] ? `<div class="exam-review-note"><strong>Scratchpad:</strong> ${escapeHtml(session.scratchpad[q.id])}</div>` : ""}
        <div><strong>Your answer:</strong> ${chosen ? `${chosen}. ${escapeHtml(q.options[chosen])}` : "No answer selected"}</div>
        <div><strong>${isUnscored ? "Answer key:" : "Correct answer:"}</strong> ${isUnscored ? "Not scored; the source does not establish one verified answer." : `${q.correctAnswer}. ${escapeHtml(q.options[q.correctAnswer])}`}</div>
        <div class="feedback-box ${isUnscored ? "is-unscored" : isCorrect ? "is-correct" : "is-wrong"}">
          <strong>${isUnscored ? "Not scored" : isCorrect ? "✓ Correct" : "Explanation"}</strong>
          <p>${escapeHtml(q.explanation)}</p>
          <p class="feedback-source">Source: ${escapeHtml(q.source)}, p. ${escapeHtml(q.page)}</p>
        </div>
      `;
      review.appendChild(item);
    });
  }

  setupTopic.addEventListener("change", updateAvailability);
  setupSet.addEventListener("change", updateAvailability);
  setupMode.addEventListener("change", updateAvailability);
  randomCountInput.addEventListener("input", updateAvailability);
  startBtn.addEventListener("click", begin);
  start100ExamBtn.addEventListener("click", () => {
    setupTopic.value = "__all__";
    setupSet.value = "exam100";
    setupMode.value = "exam";
    updateAvailability();
    begin();
  });
  document.getElementById("prev-btn").addEventListener("click", () => {
    if (session.currentIndex > 0) { session.currentIndex -= 1; renderQuestion(); }
  });
  document.getElementById("next-btn").addEventListener("click", () => {
    if (session.currentIndex < session.questions.length - 1) { session.currentIndex += 1; renderQuestion(); }
  });
  document.getElementById("flag-btn").addEventListener("click", () => {
    const q = session.questions[session.currentIndex];
    session.flagged.has(q.id) ? session.flagged.delete(q.id) : session.flagged.add(q.id);
    renderQuestion();
    saveDraft();
  });
  document.getElementById("submit-quiz-btn").addEventListener("click", async () => {
    const unanswered = session.questions.length - Object.keys(session.answers).length;
    if (unanswered > 0) {
      const ok = await nav.confirmModal({
        title: "Submit Aptitude Quiz?",
        message: `You still have ${unanswered} unanswered question(s). Submit now?`,
        confirmLabel: "Submit Quiz"
      });
      if (!ok) return;
    }
    finalize(false);
  });
  document.getElementById("exit-setup-btn").addEventListener("click", () => {
    saveDraft();
    stopTimer();
    workspace.hidden = true;
    resultsPanel.hidden = true;
    setupPanel.hidden = false;
  });
  document.getElementById("retry-same-btn").addEventListener("click", begin);
  document.getElementById("aptitude-scratchpad")?.addEventListener("input", (event) => {
    const q = session.questions[session.currentIndex];
    if (!q) return;
    session.scratchpad[q.id] = event.currentTarget.value;
    if (!event.currentTarget.value.trim()) delete session.scratchpad[q.id];
    saveDraft();
  });
  document.getElementById("quiz-speak-btn").addEventListener("click", () => {
    if (!sound) return;
    const q = session.questions[session.currentIndex];
    const chosen = session.answers[q.id];
    if (session.mode === "learning" && chosen) {
      const explanationSpeech = q.correctAnswer === null
        ? `${q.question}. ${q.explanation}`
        : nav.buildExplanationSpeechText(q);
      sound.speak(explanationSpeech);
      return;
    }
    sound.speak(`${q.question}. ${Object.entries(q.options).map(([key, value]) => `Option ${key}: ${value}`).join(". ")}`);
  });
  timerToggleBtn?.addEventListener("click", toggleTimerVisibility);
  navigatorToggleBtn?.addEventListener("click", toggleNavigatorMode);
  document.addEventListener("keydown", (event) => {
    if (workspace.hidden || ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    const q = session.questions[session.currentIndex];
    if (!q) return;
    const key = event.key.toUpperCase();
    const keys = Object.keys(q.options || {});
    const index = Number(event.key) - 1;
    if (q.options[key]) selectAnswer(key);
    else if (Number.isInteger(index) && index >= 0 && index < keys.length) selectAnswer(keys[index]);
    else if (event.key === "ArrowLeft") { event.preventDefault(); document.getElementById("prev-btn").click(); }
    else if (event.key === "ArrowRight") { event.preventDefault(); document.getElementById("next-btn").click(); }
    else if (key === "F" && session.mode === "exam") { event.preventDefault(); document.getElementById("flag-btn").click(); }
  });

  updateAvailability();

  async function offerDraftResume() {
    let draft = null;
    try { draft = JSON.parse(localStorage.getItem(draftKey) || "null"); } catch (error) { draft = null; }
    if (!draft || draft.mode !== "exam" || !Array.isArray(draft.questionIds) || !draft.questionIds.length) return;
    const restoredQuestions = draft.questionIds.map((id) => questions.find((question) => question.id === id)).filter(Boolean);
    if (restoredQuestions.length !== draft.questionIds.length) { clearDraft(); return; }
    const resume = await nav.confirmModal({
      title: "Resume saved aptitude exam?",
      message: "A timed Aptitude exam was saved on this device. Resume where you left off?",
      confirmLabel: "Resume Exam"
    });
    if (!resume) { clearDraft(); return; }
    setupSet.value = "all";
    session.mode = "exam";
    session.questions = restoredQuestions;
    setupPanel.hidden = true;
    resultsPanel.hidden = true;
    workspace.hidden = false;
    document.getElementById("quiz-mode-badge").textContent = "Exam Mode (Timed)";
    document.getElementById("flag-btn").hidden = false;
    session.currentIndex = Math.min(draft.currentIndex || 0, restoredQuestions.length - 1);
    session.answers = draft.answers || {};
    session.flagged = new Set(draft.flagged || []);
    session.startedAt = draft.startedAt || Date.now();
    session.remainingSeconds = draft.remainingSeconds || 0;
    startTimer();
    renderQuestion();
  }

  offerDraftResume();
});
