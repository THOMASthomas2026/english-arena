document.addEventListener("DOMContentLoaded", async () => {
  const { nav, storage, data, sound } = window.EnglishArena;
  const user = nav.init("library", "Study Library");
  if (!user) return;

  const grid = document.getElementById("library-grid");
  const search = document.getElementById("library-search");
  const categoryFilter = document.getElementById("library-category-filter");
  const status = document.getElementById("library-status");
  const reader = document.getElementById("library-reader");
  const readerTitle = document.getElementById("reader-title");
  const readerContent = document.getElementById("reader-content");
  const pathGrid = document.getElementById("library-path-grid");
  const continueCopy = document.getElementById("library-continue-copy");
  const continueAction = document.getElementById("library-continue-action");
  const startPractice = document.getElementById("library-start-practice");
  const statLessons = document.getElementById("library-stat-lessons");
  const statQuestions = document.getElementById("library-stat-questions");
  const statAccuracy = document.getElementById("library-stat-accuracy");
  const statTopics = document.getElementById("library-stat-topics");
  const statStreak = document.getElementById("library-stat-streak");
  const learningView = document.getElementById("library-learning-view");
  const pathSelect = document.getElementById("library-session-path");
  const topicsSelect = document.getElementById("library-session-topics");
  const modeSelect = document.getElementById("library-session-mode");
  const orderSelect = document.getElementById("library-session-order");
  const countSelect = document.getElementById("library-session-count");
  const customCount = document.getElementById("library-session-custom-count");
  const timerWrap = document.getElementById("library-session-timer-wrap");
  const durationSelect = document.getElementById("library-session-duration");
  const availability = document.getElementById("library-session-availability");
  const breakdown = document.getElementById("library-session-breakdown");
  const generateButton = document.getElementById("library-session-generate");
  const sessionWorkspace = document.getElementById("library-session-workspace");
  const sessionResults = document.getElementById("library-session-results");
  const sessionQuestion = document.getElementById("library-session-question");
  const sessionQuestionNumber = document.getElementById("library-session-question-number");
  const sessionOptions = document.getElementById("library-session-options");
  const sessionFeedback = document.getElementById("library-session-feedback");
  const sessionCounter = document.getElementById("library-session-counter");
  const sessionProgress = document.getElementById("library-session-progress");
  const sessionSource = document.getElementById("library-session-source");
  const sessionQnav = document.getElementById("library-session-qnav");
  const sessionUnanswered = document.getElementById("library-session-unanswered");
  const sessionModeBadge = document.getElementById("library-session-mode-badge");
  const sessionTimer = document.getElementById("library-session-timer");
  const sessionFlag = document.getElementById("library-session-flag");
  const sessionSave = document.getElementById("library-session-save");
  const sessionListen = document.getElementById("library-session-listen");
  const sessionPrevious = document.getElementById("library-session-previous");
  const sessionNext = document.getElementById("library-session-next");
  const sessionSubmit = document.getElementById("library-session-submit");
  const sessionBack = document.getElementById("library-learning-back");
  const conversationWorkspace = document.getElementById("library-conversation-workspace");
  const conversationTopic = document.getElementById("library-conversation-topic");
  const conversationProgress = document.getElementById("library-conversation-progress");
  const conversationKicker = document.getElementById("library-conversation-kicker");
  const conversationPrompt = document.getElementById("library-conversation-prompt");
  const conversationResponse = document.getElementById("library-conversation-response");
  const conversationResponseInput = document.getElementById("library-conversation-response-input");
  const conversationStatus = document.getElementById("library-conversation-status");
  const conversationToggleResponse = document.getElementById("library-conversation-toggle-response");
  const conversationPrevious = document.getElementById("library-conversation-previous");
  const conversationPractice = document.getElementById("library-conversation-practice");
  const conversationNext = document.getElementById("library-conversation-next");
  let library;
  let activeCategory = "all";
  let selectedPath = "entrance";
  let dataset;
  let session = null;
  let sessionTimerId = null;
  let conversations = [];
  let conversationSession = null;

  try {
    const response = await fetch("../data/study-library.json");
    if (!response.ok) throw new Error("Unable to load study library");
    library = await response.json();
  } catch (error) {
    status.textContent = "The Study Library is temporarily unavailable. Please refresh and try again.";
    return;
  }
  dataset = await data.load("..");
  try {
    const conversationResponseData = await fetch("../data/basic-conversations.json", { cache: "no-cache" });
    if (conversationResponseData.ok) {
      const rawConversations = await conversationResponseData.json();
      conversations = rawConversations
        .filter((item) => !/source item|answer line/i.test(`${item.prompt} ${item.response}`))
        .map((item) => ({ ...item, responseParts: conversationResponseParts(item.response) }));
    }
  } catch (error) {
    conversations = [];
  }

  const repairText = (value) => String(value || "");
  const escapeHtml = (value) => repairText(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
  const questionAnswer = (question) => question.correctAnswer || question.answer || "";
  function conversationResponseParts(value) {
    return String(value || "")
      .split(/\s*\/\/\s*|\s{2,}/)
      .map((part) => part.replace(/\s+/g, " ").trim())
      .filter(Boolean);
  }

  const learningPaths = [
    { id: "entrance", label: "Entrance Exam Preparation", description: "Build confidence with timed self-test and selective English practice.", icon: "quiz", href: "#library-learning", cta: "Practice exam questions" },
    { id: "grade12", label: "Grade 12 English", description: "Read the teacher’s notes and move from a concept directly into practice.", icon: "reading", href: "#library-learning", cta: "Open Grade 12 Notes" },
    { id: "grammar", label: "Grammar and Language Skills", description: "Strengthen tenses, voice, clauses, agreement, and sentence structure.", icon: "grammar", href: "#library-learning", cta: "Start grammar practice" },
    { id: "vocabulary", label: "Vocabulary Development", description: "Grow the words and meanings you need for confident communication.", icon: "vocabulary", href: "#library-learning", cta: "Build vocabulary" },
    { id: "reasoning", label: "Verbal Reasoning and Analogies", description: "Train relationships, patterns, and analogy reasoning from Grade 12 notes.", icon: "progress", href: "#library-learning", cta: "Practice analogies" },
    { id: "reading", label: "Reading Comprehension", description: "Improve main-idea, inference, detail, and vocabulary-in-context skills.", icon: "reading", href: "#library-learning", cta: "Read and practice" },
    { id: "beginner", label: "Beginner English", description: "Use guided introductions and everyday prompts to build speaking confidence.", icon: "conversation", href: "#library-learning", cta: "Open beginner material" },
    { id: "conversation", label: "Everyday Conversations", description: "Listen, repeat, adapt natural answer examples, and practise real dialogue.", icon: "conversation", href: "#library-learning", cta: "Open Conversation Studio" }
  ];

  function renderLearningPaths() {
    if (!pathGrid) return;
    pathGrid.innerHTML = learningPaths.map((path) => `
      <a class="library-path-card surface-card" href="${path.href}" data-library-path="${path.id}">
        <span class="library-path-icon" aria-hidden="true">${nav.ICONS[path.icon] || nav.ICONS.reading}</span>
        <span class="library-path-body"><strong>${escapeHtml(path.label)}</strong><span>${escapeHtml(path.description)}</span></span>
        <span class="library-path-arrow" aria-hidden="true">${nav.ICONS.arrowRight}</span>
      </a>
    `).join("");
  }

  function renderLearningOverview() {
    const progress = storage.getProgress();
    const activity = progress.libraryActivity || {};
    const questions = Math.max(0, Number(activity.questionsAnswered) || 0);
    const correct = Math.max(0, Number(activity.questionsCorrect) || 0);
    if (statLessons) statLessons.textContent = String((activity.openedResources || []).length);
    if (statQuestions) statQuestions.textContent = String(questions);
    if (statAccuracy) statAccuracy.textContent = `${questions ? Math.round((correct / questions) * 100) : 0}%`;
    if (statTopics) statTopics.textContent = String((activity.completedTopics || []).length);
    if (statStreak) statStreak.textContent = String(Math.max(0, Number(progress.streakDays) || 0));

    const lastResource = library.materials.find((material) => material.id === activity.lastResourceId);
    if (lastResource) {
      continueAction.dataset.continueTarget = "resource";
      continueCopy.textContent = `Continue with ${lastResource.title}. Your progress is saved to this student profile.`;
      continueAction.textContent = "Continue reading";
      continueAction.dataset.resourceId = lastResource.id;
      continueAction.href = "#source-materials";
      continueAction.onclick = () => {
        const sourceMaterials = document.querySelector(".library-source-materials");
        if (sourceMaterials) sourceMaterials.open = true;
        openReader(lastResource);
      };
    } else if (progress.lastActivity?.href && progress.lastActivity.type !== "library") {
      const lastHref = String(progress.lastActivity.href);
      const isConversation = lastHref.includes("conversation");
      const isQuiz = lastHref.includes("quiz") || lastHref.includes("aptitude");
      continueAction.dataset.continueTarget = isConversation ? "conversation" : isQuiz ? "entrance" : "grade12";
      continueCopy.textContent = `Continue ${progress.lastActivity.label || "your last session"} from Study Library.`;
      continueAction.textContent = "Continue in Study Library";
      continueAction.href = "#library-learning";
      continueAction.onclick = (event) => {
        event.preventDefault();
        if (isConversation) {
          const material = library.materials.find((item) => item.id === "conversations");
          if (material) openReader(material);
        } else {
          openLearningView(isQuiz ? "entrance" : "grade12");
        }
      };
    }
  }

  const pathQuestions = (path) => {
    if (path === "reasoning") return dataset.teacherAnalogies;
    if (path === "entrance") return [...dataset.selectiveEnglish, ...dataset.examPdf1];
    if (path === "grammar" || path === "grade12") return [...dataset.grammarPdf2, ...dataset.selectiveEnglish];
    if (path === "reading") return dataset.allQuestions.filter((q) => /reading|passage|comprehension/i.test(`${q.topic} ${q.category}`));
    if (path === "vocabulary") return dataset.allQuestions.filter((q) => /vocab|synonym|antonym|meaning/i.test(`${q.topic} ${q.category}`));
    return [];
  };

  const shuffle = (items) => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const optionEntries = (question) => Array.isArray(question.options)
    ? question.options.map((option, index) => ({ key: option.key || String.fromCharCode(65 + index), value: option.text || option.value || option }))
    : Object.entries(question.options || {}).map(([key, value]) => ({ key, value }));

  function selectedTopics() {
    return topicsSelect?.value ? [topicsSelect.value] : [];
  }

  function renderSessionTopics() {
    const pool = pathQuestions(selectedPath);
    const topics = Array.from(new Set(pool.map((q) => q.topic || q.category || "General")));
    topicsSelect.innerHTML = topics.length
      ? topics.map((topic) => `<option value="${escapeHtml(topic)}">${escapeHtml(topic)}</option>`).join("")
      : `<option value="all">This path uses speaking/material practice</option>`;
    Array.from(topicsSelect.options).forEach((option, index) => { option.selected = index === 0; });
    document.getElementById("library-session-open-notes").hidden = selectedPath !== "grade12";
    updateSessionAvailability();
  }

  function filteredSessionPool() {
    let pool = pathQuestions(selectedPath);
    const topics = selectedTopics();
    if (topics.length && !topics.includes("all")) pool = pool.filter((q) => topics.includes(q.topic || q.category || "General"));
    const progress = storage.getProgress();
    if (orderSelect.value === "incorrect") {
      const ids = new Set(Object.keys(progress.mistakes || {}));
      pool = pool.filter((q) => ids.has(q.id));
    } else if (orderSelect.value === "flagged") {
      const ids = new Set(progress.flaggedQuestions || []);
      pool = pool.filter((q) => ids.has(q.id));
    } else if (orderSelect.value === "unattempted") {
      const attempted = new Set((progress.history || []).flatMap((item) => item.questionIds || []));
      pool = pool.filter((q) => !attempted.has(q.id));
    }
    return pool;
  }

  function requestedCount(available) {
    if (countSelect.value === "all") return available;
    if (countSelect.value === "custom") return Math.max(1, Number(customCount.value) || 0);
    return Number(countSelect.value);
  }

  function updateSessionAvailability() {
    if (!availability || !topicsSelect) return;
    const available = filteredSessionPool().length;
    const requested = requestedCount(available);
    const generated = Math.min(available, requested || 0);
    availability.textContent = `Available questions: ${available} · Requested: ${requested || "—"} · Generated: ${generated}`;
    breakdown.textContent = available && requested > available
      ? "The request exceeds this collection; the session will use every eligible question."
      : available ? "Only eligible, non-duplicated questions will be included." : "No questions match this selection yet.";
    generateButton.disabled = !available || !requested;
  }

  function openLearningView(pathId = "entrance") {
    selectedPath = pathId;
    pathSelect.innerHTML = learningPaths.map((path) => `<option value="${path.id}">${escapeHtml(path.label)}</option>`).join("");
    pathSelect.value = pathId;
    document.getElementById("library-learning-title").textContent = `${learningPaths.find((path) => path.id === pathId)?.label || "Learning"} session`;
    document.getElementById("library-learning-description").textContent = pathQuestions(pathId).length
      ? "Configure a real question session from the available English Arena question bank."
      : "This learning path is available as a teacher-provided reading or speaking resource.";
    learningView.hidden = false;
    conversationWorkspace.hidden = true;
    document.querySelector(".library-learning-config").hidden = false;
    document.querySelector(".library-paths")?.setAttribute("hidden", "");
    document.querySelector(".library-continue")?.setAttribute("hidden", "");
    document.querySelector(".library-stat-strip")?.setAttribute("hidden", "");
    document.querySelector(".library-hero")?.scrollIntoView({ behavior: "smooth", block: "start" });
    renderSessionTopics();
  }

  function visibleConversations() {
    if (!conversationSession || conversationSession.topic === "all") return conversations;
    return conversations.filter((item) => item.topic === conversationSession.topic);
  }

  function renderConversationTopics() {
    const topics = ["all", ...new Set(conversations.map((item) => item.topic).filter(Boolean))];
    conversationTopic.innerHTML = topics.map((topic) => `<option value="${escapeHtml(topic)}">${topic === "all" ? "All conversation prompts" : escapeHtml(topic)}</option>`).join("");
    conversationTopic.value = conversationSession.topic;
  }

  function renderConversation() {
    const list = visibleConversations();
    if (!list.length) {
      conversationStatus.textContent = "No conversation prompts are available for this topic.";
      conversationPrompt.textContent = "";
      conversationResponse.textContent = "";
      conversationPractice.disabled = true;
      return;
    }
    conversationSession.index = Math.max(0, Math.min(conversationSession.index, list.length - 1));
    const item = list[conversationSession.index];
    const key = `${item.topic}-${item.number}`;
    conversationKicker.textContent = `${item.topic || "Conversation"} · Source prompt ${item.number || conversationSession.index + 1}`;
    conversationPrompt.textContent = item.prompt || "No prompt available.";
    conversationResponse.innerHTML = item.responseParts?.length > 1
      ? `<ul class="conversation-model-list">${item.responseParts.map((part) => `<li>${escapeHtml(part)}</li>`).join("")}</ul>`
      : `<p>${escapeHtml(item.responseParts?.[0] || item.response || "No natural answer example is available for this prompt.")}</p>`;
    conversationResponse.hidden = false;
    conversationToggleResponse.textContent = "Hide examples";
    conversationToggleResponse.setAttribute("aria-pressed", "false");
    conversationProgress.style.width = `${((conversationSession.index + 1) / list.length) * 100}%`;
    conversationStatus.textContent = conversationSession.practiced.has(key) ? "Practiced in this session" : `Prompt ${conversationSession.index + 1} of ${list.length}`;
    conversationPractice.disabled = conversationSession.practiced.has(key);
    conversationPractice.textContent = conversationSession.practiced.has(key) ? "Practiced" : "Mark practiced";
    conversationPrevious.disabled = conversationSession.index === 0;
    conversationNext.disabled = conversationSession.index === list.length - 1;
  }

  function speakConversation(text) {
    if (sound?.speak) sound.speak(text);
  }

  function openConversationView() {
    selectedPath = "conversation";
    learningView.hidden = false;
    document.querySelector(".library-learning-config").hidden = true;
    sessionWorkspace.hidden = true;
    sessionResults.hidden = true;
    conversationWorkspace.hidden = false;
    document.querySelector(".library-paths")?.setAttribute("hidden", "");
    document.querySelector(".library-continue")?.setAttribute("hidden", "");
    document.querySelector(".library-stat-strip")?.setAttribute("hidden", "");
    conversationSession = { topic: "all", index: 0, practiced: new Set() };
    renderConversationTopics();
    renderConversation();
    storage.recordLibraryActivity({ resourceId: "conversations", type: "practice-start" });
    learningView.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderSessionNavigator() {
    const answered = Object.keys(session.answers).length;
    sessionUnanswered.textContent = `${session.questions.length - answered} unanswered`;
    sessionQnav.innerHTML = session.questions.map((question, index) => {
      const isAnswered = Boolean(session.answers[question.id]);
      const isFlagged = session.flagged.has(question.id);
      const current = index === session.currentIndex;
      return `<button type="button" class="qnav-item ${isAnswered ? "is-answered" : ""} ${isFlagged ? "is-flagged" : ""} ${current ? "is-current" : ""}" aria-label="Question ${index + 1}: ${isAnswered ? "answered" : "unanswered"}${isFlagged ? ", flagged" : ""}">${index + 1}${isFlagged ? " ⚑" : ""}</button>`;
    }).join("");
    sessionQnav.querySelectorAll("button").forEach((button, index) => button.addEventListener("click", () => { session.currentIndex = index; renderSessionQuestion(); }));
  }

  function renderSessionQuestion() {
    const question = session.questions[session.currentIndex];
    const entries = optionEntries(question).sort((left, right) => left.key.localeCompare(right.key));
    const chosen = session.answers[question.id];
    const answerKey = questionAnswer(question);
    const learningMode = session.mode !== "exam";
    sessionCounter.textContent = `Question ${session.currentIndex + 1} of ${session.questions.length}`;
    sessionQuestionNumber.textContent = `Question ${session.currentIndex + 1} · ${question.topic || question.category || "English Arena"}`;
    sessionProgress.style.width = `${((session.currentIndex + 1) / session.questions.length) * 100}%`;
    sessionQuestion.textContent = question.question;
    sessionSource.textContent = `${question.source || question.category || "English Arena"}${question.originalQuestionNumber ? ` · #${question.originalQuestionNumber}` : ""}`;
    sessionModeBadge.textContent = `${session.mode[0].toUpperCase()}${session.mode.slice(1)} Mode`;
    sessionFlag.textContent = session.flagged.has(question.id) ? "Unflag" : "Flag";
    sessionSave.textContent = storage.isBookmarked(question.id) ? "Saved" : "Save";
    sessionOptions.innerHTML = entries.map((entry) => `<button type="button" class="option-card ${chosen === entry.key ? "is-selected" : ""}" data-session-answer="${escapeHtml(entry.key)}"><span class="option-letter">${escapeHtml(entry.key)}</span><span>${escapeHtml(entry.value)}</span></button>`).join("");
    sessionOptions.querySelectorAll("[data-session-answer]").forEach((button) => button.addEventListener("click", () => {
      session.answers[question.id] = button.dataset.sessionAnswer;
      renderSessionQuestion();
    }));
    sessionFeedback.hidden = !(learningMode && chosen);
    if (learningMode && chosen) {
      const correct = chosen === answerKey;
      const details = question.explanationDetails || {};
      const correctEntry = entries.find((entry) => entry.key === answerKey);
      const correctText = correctEntry ? `${correctEntry.key}. ${correctEntry.value}` : answerKey || "the correct option";
      const whyCorrect = details.whyCorrect || question.explanation || `Option ${correctText} follows the rule tested by this question.`;
      const categoryText = `${question.category || ""} ${question.topic || ""}`.toLowerCase();
      const wrongReason = /quantitative|aptitude|reasoning/.test(categoryText)
        ? "does not produce the result shown by the worked calculation"
        : /vocab|meaning|completion/.test(categoryText)
          ? "does not match the meaning required by the sentence"
          : /reading|passage|comprehension/.test(categoryText)
            ? "is not supported by the evidence or main idea in the passage"
            : /analogy/.test(categoryText)
              ? "does not preserve the relationship in the stem"
              : "does not fit the grammar or meaning of the complete sentence";
      const whyOthersWrong = details.whyOthersWrong || entries
        .filter((entry) => entry.key !== answerKey)
        .map((entry) => `${entry.key} (${entry.value}) ${wrongReason}. The correct choice is ${answerKey}.`)
        .join(" ");
      const concept = details.ruleOrConcept || (/quantitative|aptitude|reasoning/.test(categoryText)
        ? "Solve the relationship or calculation step by step, then check the result against every option."
        : /vocab|meaning|completion/.test(categoryText)
          ? "Use the meaning and grammar of the complete sentence to choose the word that fits in context."
          : /reading|passage|comprehension/.test(categoryText)
            ? "Base the answer on evidence in the passage rather than on a detail that is only implied."
            : /analogy/.test(categoryText)
              ? "Name the relationship between the two words first, then find the option with the same relationship."
              : "Read the whole sentence and apply the grammar pattern before selecting an answer.");
      const rule = `<div class="explanation-detail"><strong>Concept to remember</strong><p>${escapeHtml(concept)}</p></div>`;
      const example = Array.isArray(details.examples) && details.examples.length
        ? `<div class="explanation-detail"><strong>Example</strong><p>${escapeHtml(details.examples[0])}</p></div>`
        : "";
      const answerLabel = correct ? "Correct answer" : `Review the correct answer: ${escapeHtml(answerKey || "See explanation")}`;
      sessionFeedback.className = `feedback-box ${correct ? "is-correct" : "is-wrong"}`;
      sessionFeedback.innerHTML = `<strong>${answerLabel}</strong><p class="explanation-answer"><b>${escapeHtml(correctText)}</b></p><div class="explanation-detail"><strong>Why this answer is correct</strong><p>${escapeHtml(whyCorrect)}</p></div><div class="explanation-detail explanation-distractors"><strong>Why the other choices are not correct</strong><p>${escapeHtml(whyOthersWrong)}</p></div>${rule}${example}`;
    }
    sessionPrevious.disabled = session.currentIndex === 0;
    sessionNext.hidden = session.currentIndex === session.questions.length - 1;
    sessionSubmit.hidden = session.mode !== "exam" && session.currentIndex !== session.questions.length - 1;
    renderSessionNavigator();
  }

  function finishSession() {
    if (!session || session.finished) return;
    session.finished = true;
    window.clearInterval(sessionTimerId);
    let correct = 0;
    let incorrect = 0;
    const incorrectIds = [];
    const correctIds = [];
    session.questions.forEach((question) => {
      const answer = session.answers[question.id];
      if (!answer) return;
      const answerKey = questionAnswer(question);
      storage.recordLibraryActivity({ resourceId: `session-${session.path}`, topicId: question.topic || question.category || "General", type: "question-answer", correct: answer === answerKey });
      if (answer === answerKey) { correct += 1; correctIds.push(question.id); } else { incorrect += 1; incorrectIds.push(question.id); }
    });
    selectedTopics().forEach((topic) => storage.recordLibraryActivity({ resourceId: `session-${session.path}`, topicId: topic, type: "topic-complete" }));
    const unanswered = session.questions.length - correct - incorrect;
    const percentage = Math.round((correct / Math.max(1, session.questions.length)) * 100);
    storage.recordQuizAttempt({ quizName: `Study Library · ${session.path}`, subject: session.path, mode: session.mode, totalQuestions: session.questions.length, correctCount: correct, incorrectCount: incorrect, unansweredCount: unanswered, percentage, timeSpentSeconds: Math.max(1, Math.round((Date.now() - session.startedAt) / 1000)), correctQuestionIds: correctIds, incorrectQuestionIds: incorrectIds, questionIds: session.questions.map((q) => q.id), resumeHref: "library.html#library-learning" });
    document.getElementById("library-results-score").textContent = `${correct} / ${session.questions.length} · ${percentage}%`;
    document.getElementById("library-results-stats").textContent = `Correct ${correct} · Incorrect ${incorrect} · Unanswered ${unanswered}`;
    document.getElementById("library-results-breakdown").textContent = incorrect ? "Review the highlighted mistakes and generate a revision session from your progress." : "Excellent work. Generate another session to keep building mastery.";
    sessionWorkspace.hidden = true;
    sessionResults.hidden = false;
    renderLearningOverview();
  }

  function generateSession() {
    const pool = filteredSessionPool();
    let questions = orderSelect.value === "random" ? shuffle(pool) : [...pool];
    questions = questions.slice(0, Math.min(requestedCount(pool.length), pool.length));
    if (!questions.length) return;
    const savedFlags = new Set(storage.getFlaggedQuestions ? storage.getFlaggedQuestions() : []);
    session = { path: selectedPath, mode: modeSelect.value, questions, answers: {}, flagged: new Set(questions.filter((question) => savedFlags.has(question.id)).map((question) => question.id)), currentIndex: 0, startedAt: Date.now(), finished: false };
    sessionWorkspace.hidden = false;
    sessionResults.hidden = true;
    sessionSubmit.hidden = session.mode !== "exam";
    sessionTimer.hidden = session.mode !== "exam";
    if (session.mode === "exam") {
      let seconds = Number(durationSelect.value) * 60;
      sessionTimer.textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:00`;
      sessionTimerId = window.setInterval(() => { seconds -= 1; sessionTimer.textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`; if (seconds <= 0) finishSession(); }, 1000);
    }
    storage.recordLibraryActivity({ resourceId: `session-${selectedPath}`, type: "practice-start" });
    renderSessionQuestion();
    sessionWorkspace.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderFilters() {
    const categories = [{ id: "all", label: "All materials" }, ...library.categories.filter((category) => category.id !== "all")];
    if (categoryFilter) {
      categoryFilter.innerHTML = categories.map((category) => `<option value="${escapeHtml(category.id)}">${escapeHtml(category.label)}</option>`).join("");
      categoryFilter.value = activeCategory;
      categoryFilter.onchange = () => { activeCategory = categoryFilter.value; renderMaterials(); };
    }
  }

  function matches(material, query) {
    const haystack = [material.title, material.sourceTitle, material.description, material.topics.join(" "), material.format].join(" ").toLowerCase();
    return haystack.includes(query.toLowerCase());
  }

  function renderMaterials() {
    const query = search.value.trim();
    const materials = library.materials.filter((material) =>
      (activeCategory === "all" || material.category === activeCategory) && (!query || matches(material, query))
    );
    status.textContent = `${materials.length} ${materials.length === 1 ? "resource" : "resources"} available`;
    if (!materials.length) {
      grid.innerHTML = `<div class="library-empty surface-card"><strong>No materials found.</strong><span>Try another search or category.</span></div>`;
      return;
    }
    grid.innerHTML = materials.map((material) => `
      <article class="library-card surface-card">
        <div class="library-card-topline"><span class="badge">${escapeHtml(material.format)}</span><span>${escapeHtml(material.counts)}</span></div>
        <h2>${escapeHtml(material.title)}</h2>
        <p>${escapeHtml(material.description)}</p>
        <div class="library-topic-list">${material.topics.slice(0, 5).map((topic) => `<span>${escapeHtml(topic)}</span>`).join("")}</div>
        <div class="library-card-facts">
          <div><span>Answers</span><strong>${escapeHtml(material.answers)}</strong></div>
          <div><span>Best use</span><strong>${escapeHtml(material.availability)}</strong></div>
        </div>
        <div class="library-card-actions">
          <button type="button" class="btn btn-primary" data-read-material="${material.id}">${material.reader === "download" ? "View details" : "Read resource"}</button>
          <div class="library-source-links" aria-label="Original source files">
            ${(material.sourceFiles || [{ label: `Download original ${material.format}`, file: material.file }]).map((source) => `<a class="btn btn-secondary" href="${escapeHtml(source.file)}" download>${escapeHtml(source.label)}</a>`).join("")}
          </div>
          ${material.practiceHref ? `<a class="library-practice-link" href="${material.practiceHref}">Practice in English Arena <span aria-hidden="true">→</span></a>` : ""}
        </div>
      </article>
    `).join("");
    grid.querySelectorAll("[data-read-material]").forEach((button) => {
      button.addEventListener("click", () => openReader(library.materials.find((item) => item.id === button.dataset.readMaterial)));
    });
  }

  function openReader(material) {
    readerTitle.textContent = material.title;
    if (material.reader === "pdf") {
      storage.recordLibraryActivity({ resourceId: material.id });
      readerContent.innerHTML = `
        <div class="library-reader-tools">
          <span>Use the PDF viewer controls to navigate and zoom.</span>
          <a href="${material.file}" target="_blank" rel="noopener noreferrer">Open in a new tab</a>
          <a href="${material.file}" download>Download original</a>
        </div>
        <iframe title="${escapeHtml(material.title)}" src="${material.file}"></iframe>`;
    } else if (material.reader === "text" && material.textFile) {
      storage.recordLibraryActivity({ resourceId: material.id });
      readerContent.innerHTML = `<div class="library-text-loading">Loading the extracted document text…</div>`;
      reader.hidden = false;
      document.body.classList.add("library-reader-open");
      loadTextReader(material);
    } else {
      readerContent.innerHTML = `
        <div class="library-doc-preview">
          <span class="library-eyebrow">ORIGINAL ${escapeHtml(material.format)}</span>
          <h3>${escapeHtml(material.sourceTitle)}</h3>
          <p>${escapeHtml(material.description)}</p>
          <p><strong>Topics:</strong> ${escapeHtml(material.topics.join(", "))}</p>
          <p>${escapeHtml(material.answers)}</p>
          <a class="btn btn-primary" href="${material.file}" download>Download the original document</a>
          ${material.practiceHref ? `<a class="btn btn-secondary" href="${material.practiceHref}">Open the related English Arena module</a>` : ""}
        </div>`;
    }
    reader.hidden = false;
    document.body.classList.add("library-reader-open");
  }

  async function loadTextReader(material) {
    try {
      const response = await fetch(material.textFile);
      if (!response.ok) throw new Error("Unable to load extracted text");
      const text = await response.text();
      const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      const headings = lines.filter((line) =>
        line.length > 3 && (line === line.toUpperCase() || /^\d+[.)]\s+[^.]+$/.test(line))
      ).slice(0, 40);
      const headingButtons = headings.map((heading, index) =>
        `<button type="button" class="library-text-nav-btn" data-text-heading="${index}">${escapeHtml(heading.slice(0, 72))}</button>`
      ).join("");
      const body = lines.map((line, index) => {
        const isList = /^(☞|||[-•])/.test(line);
        const isQuestion = /^(\d+)[.)]\s+/.test(line);
        const isHeading = headings.includes(line);
        const tag = isHeading ? "h3" : isQuestion ? "div" : isList ? "li" : "p";
        const className = isHeading ? "library-text-heading" : isQuestion ? "library-text-question" : isList ? "library-text-list-item" : "library-text-line";
        return `<${tag} class="${className}" data-text-line="${index}">${escapeHtml(line.replace(/^(☞|||[-•])\s*/, ""))}</${tag}>`;
      }).join("");
      readerContent.innerHTML = `
        <div class="library-text-reader">
          <div class="library-text-reader-toolbar">
            <label>Find in document <input class="app-input" type="search" data-text-search placeholder="Search this document"></label>
            <a href="${material.file}" download>Download original ${escapeHtml(material.format)}</a>
          </div>
          <div class="library-text-layout">
            <aside class="library-text-toc" aria-label="Document sections">${headingButtons || "<span>No section headings detected</span>"}</aside>
            <article class="library-text-content">${body}</article>
          </div>
        </div>`;
      const content = readerContent.querySelector(".library-text-content");
      readerContent.querySelector("[data-text-search]")?.addEventListener("input", (event) => {
        const query = event.target.value.trim().toLowerCase();
        readerContent.querySelectorAll("[data-text-line]").forEach((line) => {
          line.hidden = Boolean(query && !line.textContent.toLowerCase().includes(query));
        });
      });
      readerContent.querySelectorAll("[data-text-heading]").forEach((button) => {
        button.addEventListener("click", () => {
          const heading = headings[Number(button.dataset.textHeading)];
          const target = Array.from(content.querySelectorAll(".library-text-heading")).find((item) => item.textContent === heading);
          target?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });
    } catch (error) {
      readerContent.innerHTML = `<div class="library-doc-preview"><strong>The readable text could not be loaded.</strong><p>You can still download the original document.</p><a class="btn btn-primary" href="${material.file}" download>Download original</a></div>`;
    }
  }

  function closeReader() {
    reader.hidden = true;
    readerContent.innerHTML = "";
    document.body.classList.remove("library-reader-open");
  }

  pathGrid.addEventListener("click", (event) => {
    const path = event.target.closest("[data-library-path]");
    if (!path) return;
    event.preventDefault();
    if (path.dataset.libraryPath === "conversation") {
      openConversationView();
      return;
    }
    if (path.dataset.libraryPath === "beginner") {
      const material = library.materials.find((item) => item.id === "beginners");
      if (material) {
        openReader(material);
        return;
      }
    }
    openLearningView(path.dataset.libraryPath);
  });
  startPractice?.addEventListener("click", (event) => {
    event.preventDefault();
    openLearningView("entrance");
  });
  continueAction?.addEventListener("click", (event) => {
    if (continueAction.getAttribute("href") !== "#library-learning" || continueAction.dataset.continueTarget) return;
    event.preventDefault();
    openLearningView("entrance");
  });
  pathSelect.addEventListener("change", () => {
    selectedPath = pathSelect.value;
    if (selectedPath === "conversation") openConversationView();
    else renderSessionTopics();
  });
  topicsSelect.addEventListener("change", updateSessionAvailability);
  orderSelect.addEventListener("change", updateSessionAvailability);
  countSelect.addEventListener("change", () => { customCount.hidden = countSelect.value !== "custom"; updateSessionAvailability(); });
  customCount.addEventListener("input", updateSessionAvailability);
  modeSelect.addEventListener("change", () => { timerWrap.hidden = modeSelect.value !== "exam"; updateSessionAvailability(); });
  generateButton.addEventListener("click", generateSession);
  sessionBack.addEventListener("click", () => {
    learningView.hidden = true;
    conversationWorkspace.hidden = true;
    document.querySelector(".library-learning-config").hidden = false;
    document.querySelector(".library-paths")?.removeAttribute("hidden");
    document.querySelector(".library-continue")?.removeAttribute("hidden");
    document.querySelector(".library-stat-strip")?.removeAttribute("hidden");
  });
  sessionPrevious.addEventListener("click", () => { if (session.currentIndex > 0) { session.currentIndex -= 1; renderSessionQuestion(); } });
  sessionNext.addEventListener("click", () => { if (session.currentIndex < session.questions.length - 1) { session.currentIndex += 1; renderSessionQuestion(); } else if (session.mode !== "exam") finishSession(); });
  sessionSubmit.addEventListener("click", finishSession);
  conversationTopic.addEventListener("change", () => { conversationSession.topic = conversationTopic.value; conversationSession.index = 0; renderConversation(); });
  conversationPrevious.addEventListener("click", () => { if (conversationSession.index > 0) { conversationSession.index -= 1; renderConversation(); } });
  conversationNext.addEventListener("click", () => { if (conversationSession.index < visibleConversations().length - 1) { conversationSession.index += 1; renderConversation(); } });
  conversationPractice.addEventListener("click", () => {
    const item = visibleConversations()[conversationSession.index];
    if (!item) return;
    conversationSession.practiced.add(`${item.topic}-${item.number}`);
    storage.recordLibraryActivity({ resourceId: "conversations", topicId: item.topic || "General Conversation", type: "conversation-practice" });
    renderConversation();
  });
  document.getElementById("library-conversation-listen-prompt").addEventListener("click", () => speakConversation(conversationPrompt.textContent));
  document.getElementById("library-conversation-listen-response").addEventListener("click", () => {
    const item = visibleConversations()[conversationSession.index];
    if (item) speakConversation((item.responseParts || [item.response]).join(". "));
  });
  conversationToggleResponse.addEventListener("click", () => {
    conversationResponse.hidden = !conversationResponse.hidden;
    conversationToggleResponse.textContent = conversationResponse.hidden ? "Show model" : "Hide model";
    conversationToggleResponse.setAttribute("aria-pressed", String(conversationResponse.hidden));
  });
  sessionFlag.addEventListener("click", () => { const id = session.questions[session.currentIndex].id; session.flagged.has(id) ? session.flagged.delete(id) : session.flagged.add(id); storage.toggleFlag(id); renderSessionQuestion(); });
  sessionSave.addEventListener("click", () => { storage.toggleBookmark(session.questions[session.currentIndex].id); renderSessionQuestion(); });
    sessionListen.addEventListener("click", () => {
      const question = session.questions[session.currentIndex];
      if (!question || !sound?.speak) return;
      const options = Object.entries(question.options || {}).map(([letter, text]) => `Option ${letter}: ${nav.cleanSpeechText(text)}.`).join(" ");
      const chosen = session.answers[question.id];
      sound.speak(chosen ? nav.buildExplanationSpeechText(question) : `${nav.cleanSpeechText(question.question)}. ${options}`);
    });
  document.getElementById("library-results-retry").addEventListener("click", () => { session.finished = false; session.answers = {}; session.flagged = new Set(); session.currentIndex = 0; session.startedAt = Date.now(); sessionResults.hidden = true; sessionWorkspace.hidden = false; renderSessionQuestion(); });
  document.getElementById("library-results-home").addEventListener("click", () => sessionBack.click());
  document.getElementById("library-session-open-notes").addEventListener("click", () => {
    const material = library.materials.find((item) => item.id === "grade12-note");
    if (material) openReader(material);
  });

  search.addEventListener("input", renderMaterials);
  reader.querySelectorAll("[data-close-reader]").forEach((element) => element.addEventListener("click", closeReader));
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !reader.hidden) closeReader(); });
  renderFilters();
  renderMaterials();
  renderLearningPaths();
  renderLearningOverview();

  const requestedResource = new URLSearchParams(window.location.search).get("resource");
  if (requestedResource) {
    const material = library.materials.find((item) => item.id === requestedResource);
    if (material) openReader(material);
  }
});
