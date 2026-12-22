// Integrated Study Library for English Arena.
// Runs all 7 learning experiences inside pages/library.html using English Arena's
// shared data, storage, sound, navigation, explanation, and UI conventions.
document.addEventListener("DOMContentLoaded", async () => {
  const { nav, storage, data, sound } = window.EnglishArena;
  const user = nav.init("library", "Study Library");
  if (!user) return;

  const escapeHtml = nav.escapeHtml;
  const overviewView = document.getElementById("library-overview-view");
  const activeView = document.getElementById("library-active-view");
  const activeTitle = document.getElementById("library-active-title");
  const activeMeta = document.getElementById("library-active-meta");
  const activeMount = document.getElementById("library-active-mount");
  const backBtn = document.getElementById("library-back-btn");
  const tabButtons = Array.from(document.querySelectorAll("[data-lib-tab]"));
  const quickExamBtn = document.getElementById("library-quick-exam-btn");

  const pathGrid = document.getElementById("library-path-grid");
  const sourceGrid = document.getElementById("library-source-grid");
  const searchInput = document.getElementById("library-search");
  const filterSelect = document.getElementById("library-category-filter");
  const statusEl = document.getElementById("library-status");
  const progressStrip = document.getElementById("library-progress-strip");

  let activeTimerId = null;
  function stopActiveTimer() {
    if (activeTimerId) {
      clearInterval(activeTimerId);
      activeTimerId = null;
    }
    if (sound) sound.stopSpeaking();
  }

  function speakText(text) {
    if (!text) return;
    const cleaned = nav.cleanSpeechText ? nav.cleanSpeechText(text) : String(text);
    if (sound && typeof sound.speak === "function") {
      sound.speak(cleaned);
    } else if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(cleaned);
      u.lang = "en-US";
      u.rate = 0.9;
      window.speechSynthesis.speak(u);
    }
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  function renderProgressStrip() {
    if (!progressStrip) return;
    const progress = storage.getProgress();
    const lessonsDone = (progress.lessonsCompleted || []).length;
    const quizzesDone = (progress.history || []).length;
    const convPracticed = (progress.libraryActivity && progress.libraryActivity.conversationsPracticed) || 0;
    const savedCount = (progress.bookmarks || []).length;
    progressStrip.innerHTML = `
      <span class="library-progress-chip"><strong>${lessonsDone}</strong> grammar lessons done</span>
      <span class="library-progress-chip"><strong>${quizzesDone}</strong> quizzes completed</span>
      <span class="library-progress-chip"><strong>${convPracticed}</strong> speaking prompts practiced</span>
      <span class="library-progress-chip"><strong>${savedCount}</strong> saved questions</span>
    `;
  }

  // Load core library metadata + shared dataset + extracted PDF datasets in parallel
  let libraryMeta, dataset, satData, notesData, basicConvs, beginnerText, aptitudeData;
  try {
    const [metaRes, ds, satRes, notesRes, convRes, begRes, aptRes] = await Promise.all([
      fetch("../data/study-library.json", { cache: "no-cache" }),
      data.load(".."),
      fetch("../data/library-sat-entrance-2015-2017.json", { cache: "no-cache" }),
      fetch("../data/grade12-notes.json", { cache: "no-cache" }),
      fetch("../data/basic-conversations.json", { cache: "no-cache" }),
      fetch("../data/basic-english-beginners-extracted.txt", { cache: "no-cache" }),
      fetch("../data/aptitude-original-questions.json", { cache: "no-cache" })
    ]);
    libraryMeta = await metaRes.json();
    dataset = ds;
    satData = await satRes.json();
    notesData = await notesRes.json();
    basicConvs = await convRes.json();
    beginnerText = await begRes.text();
    aptitudeData = await aptRes.json();
  } catch (err) {
    statusEl.textContent = "Study Library data could not be loaded. Please refresh and try again.";
    return;
  }

  const satQuestions = Array.isArray(satData?.questions) ? satData.questions : [];
  const noteTitles = {
    gender: "Gender forms",
    "extreme-adjectives": "Extreme adjectives",
    "participle-adjectives": "-ing and -ed adjectives",
    "spoken-english": "Introductions, requests & instructions",
    "opinions-advice": "Opinions & advice",
    "social-expressions": "Wishes, sympathy & celebrations",
    invitations: "Invitations & polite responses",
    "plans-agreement": "Plans, certainty & agreement",
    directions: "Asking for & giving directions",
    telephone: "Telephone conversations",
    "essay-overview": "The four essay purposes",
    expository: "Expository writing",
    descriptive: "Descriptive writing",
    narrative: "Narrative writing",
    argumentative: "Argumentative writing",
    "verbal-analogies": "Verbal analogies",
    "sentence-completion": "Sentence completion"
  };
  const allNotesTopics = (Array.isArray(notesData?.topics) ? notesData.topics : []).map((topic) => ({
    ...topic,
    title: topic.title || noteTitles[topic.id] || String(topic.id || "Grade 12 topic").replace(/[-_]+/g, " "),
    summary: topic.summary || topic.intro || "",
    pageRange: topic.pageRange || topic.pages || ""
  }));
  const allAptitudeQuestions = Array.isArray(aptitudeData?.questions) ? aptitudeData.questions : [];
  const allConversations = (Array.isArray(basicConvs) ? basicConvs : [])
    .filter((item) => !/source item|answer line/i.test(`${item.prompt} ${item.response}`))
    .map((item) => ({
      ...item,
      responseParts: String(item.response || "").split(/\s*\/\/\s*|\s{2,}/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean)
    }));
  const beginnerPrompts = String(beginnerText || "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^[^A-Za-z?]+/, "").trim())
    .filter((line) => line.includes("?") && line.length < 180)
    .slice(0, 24);
  const beginnerAnswers = [
    "People usually call me Dagi.",
    "My name is Dagim, and it means rising or growing.",
    "My hometown is Addis Ababa.",
    "I come from Ethiopia.",
    "I am living in Addis Ababa now.",
    "I have lived there for five years.",
    "I can speak Amharic and English.",
    "My mother tongue is Amharic.",
    "No, I am not an only child; I have one brother.",
    "I have one brother and no sisters.",
    "My father's name is Bekele.",
    "My mother's name is Almaz.",
    "My father is a teacher.",
    "My mother is a nurse.",
    "There are four people in my family.",
    "I am the youngest child in my family.",
    "My best friend is Yonatan because he is kind and helpful.",
    "My role model is my father because he works hard and supports our family.",
    "My mother inspires me most because she is patient and dedicated.",
    "I help my family by cleaning the house and helping my younger brother study.",
    "My favorite subject is English because I enjoy communicating with people.",
    "I find mathematics difficult, but I am working hard to improve.",
    "My favorite teacher is Mrs. Hana because she explains lessons clearly.",
    "I like my school because it helps me learn, build confidence, and make good friends."
  ];

  const ENGLISH_SETS = [
    { id: "sat_2025", label: "2025 English Entrance Exam", questions: satQuestions.filter((q) => q.topic === "English Entrance 2025") },
    { id: "sat_2024", label: "2024 English Entrance Exam", questions: satQuestions.filter((q) => q.topic === "English Entrance 2024") },
    { id: "sat_2022", label: "2022 English Entrance Exam", questions: satQuestions.filter((q) => q.topic === "English Entrance 2022") },
    { id: "sat_verbal", label: "DBU SAT Verbal Reasoning", questions: satQuestions.filter((q) => q.topic === "SAT Verbal Reasoning") },
    { id: "selective", label: "Selective English (333.pdf)", questions: dataset.selectiveEnglish || [] },
    { id: "analogies", label: "Grade 12 Verbal Analogies (11.pdf)", questions: dataset.teacherAnalogies || [] },
    { id: "self_test", label: "Full 105-Question Self-Test", questions: dataset.examPdf1 || [] },
    { id: "grammar_bank", label: "Grammar Bank (54 Questions)", questions: dataset.grammarPdf2 || [] },
    { id: "all_library", label: "All Entrance & English Questions", questions: [...(dataset.allQuestions || [])] }
  ];

  // Shared embedded Exam / Question Engine (used by BOTH English Exam Arena & Aptitude!)
  function mountQuestionEngine({ title, sets, defaultSetId, isAptitude = false }) {
    stopActiveTimer();
    const initialSet = sets.find((s) => s.id === defaultSetId) || sets[0];
    let session = null;

    function renderSetup() {
      stopActiveTimer();
      activeMount.innerHTML = `
        <section class="surface-card library-module-controls">
          <label>1. Practice Mode
            <select id="lib-q-mode" class="app-select">
              <option value="learning">Learning Mode (Untimed · Instant explanations)</option>
              <option value="exam">Exam Mode (Countdown · Flagging · Auto-submit)</option>
            </select>
          </label>
          <label>2. Question Set
            <select id="lib-q-set" class="app-select">
              ${sets.map((s) => `<option value="${escapeHtml(s.id)}" ${s.id === initialSet.id ? "selected" : ""}>${escapeHtml(s.label)} (${s.questions.length})</option>`).join("")}
            </select>
          </label>
          <label>3. Question Count
            <select id="lib-q-count" class="app-select">
              <option value="10">10 questions</option>
              <option value="20" selected>20 questions</option>
              <option value="40">40 questions</option>
              <option value="all">All available</option>
            </select>
          </label>
          <div class="library-inline-actions" style="align-self:end;">
            <button id="lib-q-start" type="button" class="btn btn-primary">Start Session</button>
          </div>
        </section>
        <section class="surface-card" style="padding:18px 22px;">
          <p id="lib-q-preview" class="topic-meta" style="margin:0;"></p>
        </section>
      `;
      const setSel = document.getElementById("lib-q-set");
      const modeSel = document.getElementById("lib-q-mode");
      const countSel = document.getElementById("lib-q-count");
      const preview = document.getElementById("lib-q-preview");
      const startBtn = document.getElementById("lib-q-start");

      const updatePreview = () => {
        const chosen = sets.find((s) => s.id === setSel.value) || sets[0];
        const total = countSel.value === "all" ? chosen.questions.length : Math.min(Number(countSel.value), chosen.questions.length);
        preview.textContent = modeSel.value === "exam"
          ? `${total} questions ready from "${chosen.label}" · Exam countdown: ${Math.max(5, total)} min`
          : `${total} questions ready from "${chosen.label}" · Untimed Learning Mode with instant feedback`;
        startBtn.disabled = chosen.questions.length === 0;
      };
      setSel.addEventListener("change", updatePreview);
      modeSel.addEventListener("change", updatePreview);
      countSel.addEventListener("change", updatePreview);
      updatePreview();

      startBtn.addEventListener("click", () => {
        const chosen = sets.find((s) => s.id === setSel.value) || sets[0];
        const pool = countSel.value === "all" ? [...chosen.questions] : chosen.questions.slice(0, Number(countSel.value));
        if (!pool.length) return;
        const quizMode = modeSel.value;
        session = {
          name: chosen.label,
          subject: isAptitude ? "Aptitude" : chosen.label,
          mode: quizMode,
          questions: pool,
          index: 0,
          answers: {},
          flagged: new Set(),
          seconds: quizMode === "exam" ? Math.max(5, pool.length) * 60 : 0,
          elapsed: 0
        };
        storage.recordLibraryActivity({ resourceId: isAptitude ? "aptitude" : "exam", type: "practice-start" });
        renderWorkspace();
        activeTimerId = setInterval(() => {
          if (!session) return stopActiveTimer();
          session.elapsed += 1;
          if (session.mode === "exam") {
            session.seconds -= 1;
            if (session.seconds <= 0) {
              stopActiveTimer();
              renderResults();
              return;
            }
          }
          const timerEl = document.getElementById("lib-timer");
          if (timerEl) timerEl.textContent = formatTime(session.mode === "exam" ? session.seconds : session.elapsed);
        }, 1000);
      });
    }

    function renderWorkspace() {
      const q = session.questions[session.index];
      const opts = q.options || {};
      const selected = session.answers[q.id];
      const isFlagged = session.flagged.has(q.id);
      const isBookmarked = storage.isBookmarked(q.id);
      const answeredCount = Object.keys(session.answers).length;
      const pct = Math.round(((session.index + 1) / session.questions.length) * 100);
      const promptText = nav.formatQuestionText ? nav.formatQuestionText(q.question) : q.question;

      activeMount.innerHTML = `
        <section class="quiz-workspace">
          <main class="surface-card">
            <div class="quiz-meta-row">
              <div class="badge-group">
                <span class="badge">${session.mode === "exam" ? "Exam Mode" : "Learning Mode"}</span>
                <span class="badge">${escapeHtml(q.topic || session.name)}</span>
              </div>
              <div class="quiz-status-group">
                ${!isAptitude ? `<button id="lib-bm-btn" type="button" class="btn btn-secondary btn-sm bookmark-btn ${isBookmarked ? "is-bookmarked" : ""}" aria-pressed="${isBookmarked}">${isBookmarked ? "Saved" : "Save"}</button>` : ""}
                <button id="lib-listen-btn" type="button" class="btn btn-secondary btn-sm">Listen</button>
                <span class="topic-meta">Question ${session.index + 1} of ${session.questions.length}</span>
                <span id="lib-timer" class="timer-pill">${formatTime(session.mode === "exam" ? session.seconds : session.elapsed)}</span>
              </div>
            </div>
            <div class="progress-track quiz-progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
            <h2 class="quiz-prompt">${escapeHtml(promptText)}</h2>
            <div class="options-list">
              ${Object.entries(opts).map(([key, val]) => {
                let cls = "option-btn";
                if (session.mode === "learning" && selected) {
                  if (key === q.correctAnswer) cls += " is-correct";
                  else if (key === selected && key !== q.correctAnswer) cls += " is-wrong";
                } else if (selected === key) {
                  cls += " is-selected";
                }
                return `<button type="button" class="${cls}" data-opt="${escapeHtml(key)}"><span class="option-key">${escapeHtml(key)}</span><span class="option-main">${escapeHtml(val)}</span></button>`;
              }).join("")}
            </div>
            ${session.mode === "learning" && selected ? `
              <div class="feedback-box ${selected === q.correctAnswer ? "is-correct" : "is-wrong"}">
                <div class="feedback-title">${selected === q.correctAnswer ? "✓ Correct!" : `✕ Incorrect (Answer: ${escapeHtml(q.correctAnswer)})`}</div>
                <div>${nav.renderExplanationHtml ? nav.renderExplanationHtml(q) : escapeHtml(q.explanation || "")}</div>
              </div>
            ` : ""}
            <div class="quiz-controls">
              <div class="quiz-controls-group">
                <button id="lib-prev-btn" type="button" class="btn btn-ghost" ${session.index === 0 ? "disabled" : ""}>Previous</button>
                <button id="lib-next-btn" type="button" class="btn btn-secondary" ${session.index >= session.questions.length - 1 ? "disabled" : ""}>Next</button>
                <button id="lib-flag-btn" type="button" class="btn btn-secondary ${isFlagged ? "is-flagged" : ""}" aria-pressed="${isFlagged}">${isFlagged ? "Unflag" : "Flag"}</button>
              </div>
              <button id="lib-submit-btn" type="button" class="btn btn-primary">Submit Session</button>
            </div>
          </main>
          <aside class="surface-card">
            <div class="section-header"><h3>Questions</h3><span class="topic-meta">${session.questions.length - answeredCount} left</span></div>
            <div class="qnav-grid">
              ${session.questions.map((item, idx) => {
                const classes = ["qnav-btn"];
                if (idx === session.index) classes.push("is-current");
                if (session.answers[item.id]) classes.push("is-answered");
                if (session.flagged.has(item.id)) classes.push("is-flagged");
                return `<button type="button" class="${classes.join(" ")}" data-jump="${idx}">${idx + 1}</button>`;
              }).join("")}
            </div>
            <div class="qnav-footer">
              <button id="lib-exit-btn" type="button" class="btn btn-ghost btn-full">Change Question Set</button>
            </div>
          </aside>
        </section>
      `;

      activeMount.querySelectorAll("[data-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const choice = btn.dataset.opt;
          session.answers[q.id] = choice;
          const ok = choice === q.correctAnswer;
          if (session.mode === "learning" && sound) {
            if (ok && sound.playCorrect) sound.playCorrect();
            else if (!ok && sound.playWrong) sound.playWrong();
          }
          storage.recordLibraryActivity({ resourceId: isAptitude ? "aptitude" : "exam", type: "question-answer", correct: ok });
          renderWorkspace();
        });
      });
      activeMount.querySelectorAll("[data-jump]").forEach((btn) => {
        btn.addEventListener("click", () => { session.index = Number(btn.dataset.jump); renderWorkspace(); });
      });
      document.getElementById("lib-prev-btn")?.addEventListener("click", () => { if (session.index > 0) { session.index -= 1; renderWorkspace(); } });
      document.getElementById("lib-next-btn")?.addEventListener("click", () => { if (session.index < session.questions.length - 1) { session.index += 1; renderWorkspace(); } });
      document.getElementById("lib-flag-btn")?.addEventListener("click", () => {
        if (session.flagged.has(q.id)) session.flagged.delete(q.id);
        else session.flagged.add(q.id);
        renderWorkspace();
      });
      document.getElementById("lib-bm-btn")?.addEventListener("click", () => {
        storage.toggleBookmark(q.id);
        renderProgressStrip();
        renderWorkspace();
      });
      document.getElementById("lib-listen-btn")?.addEventListener("click", () => speakText(promptText));
      document.getElementById("lib-exit-btn")?.addEventListener("click", renderSetup);
      document.getElementById("lib-submit-btn")?.addEventListener("click", async () => {
        const unanswered = session.questions.length - Object.keys(session.answers).length;
        if (unanswered > 0) {
          const ok = await nav.confirmModal({
            title: "Submit Session?",
            message: `You still have ${unanswered} unanswered question${unanswered === 1 ? "" : "s"}. Submit now?`,
            confirmLabel: "Submit"
          });
          if (!ok) return;
        }
        stopActiveTimer();
        renderResults();
      });
    }

    function renderResults() {
      let correctCount = 0;
      let incorrectCount = 0;
      let unansweredCount = 0;
      const correctIds = [];
      const incorrectIds = [];
      session.questions.forEach((q) => {
        const a = session.answers[q.id];
        if (!a) unansweredCount += 1;
        else if (a === q.correctAnswer) { correctCount += 1; correctIds.push(q.id); }
        else { incorrectCount += 1; incorrectIds.push(q.id); }
      });
      const pct = Math.round((correctCount / session.questions.length) * 100);
      storage.recordQuizAttempt({
        quizName: `Study Library · ${session.name}`,
        subject: session.subject,
        mode: session.mode,
        totalQuestions: session.questions.length,
        correctCount,
        incorrectCount,
        unansweredCount,
        percentage: pct,
        timeSpentSeconds: session.elapsed,
        questionIds: session.questions.map((q) => q.id),
        correctQuestionIds: correctIds,
        incorrectQuestionIds: incorrectIds,
        resumeHref: `library.html#${isAptitude ? "aptitude" : "exam"}`
      });
      renderProgressStrip();

      activeMount.innerHTML = `
        <section class="surface-card" style="padding:24px; display:grid; gap:18px;">
          <div class="results-summary">
            <span class="badge">${escapeHtml(session.name)}</span>
            <h2>Session Complete</h2>
            <div class="results-score">${correctCount} / ${session.questions.length} (${pct}%)</div>
            <p class="results-meta">Time spent: ${formatTime(session.elapsed)} · Recorded to your student profile</p>
          </div>
          <div class="stats-grid results-stats-grid">
            <div class="surface-card stat-card"><div class="stat-label">Correct</div><div class="stat-value stat-value-ok">${correctCount}</div></div>
            <div class="surface-card stat-card"><div class="stat-label">Incorrect</div><div class="stat-value stat-value-danger">${incorrectCount}</div></div>
            <div class="surface-card stat-card"><div class="stat-label">Unanswered</div><div class="stat-value stat-value-warn">${unansweredCount}</div></div>
          </div>
          <div class="library-inline-actions">
            <button id="lib-retry-btn" type="button" class="btn btn-primary">Retry This Set</button>
            <button id="lib-newset-btn" type="button" class="btn btn-secondary">Choose Another Set</button>
          </div>
          <div class="review-list">
            ${session.questions.map((q, idx) => {
              const a = session.answers[q.id];
              const ok = a === q.correctAnswer;
              return `
                <article class="review-item">
                  <div class="badge-group"><span class="badge">Q${idx + 1}</span><span class="badge ${ok ? "badge-ok" : "badge-danger"}">${!a ? "Unanswered" : ok ? "Correct" : `Wrong (${escapeHtml(a)})`}</span></div>
                  <p style="margin:8px 0; font-weight:700; color:var(--text-primary);">${escapeHtml(q.question)}</p>
                  <div>${nav.renderExplanationHtml ? nav.renderExplanationHtml(q) : escapeHtml(q.explanation || "")}</div>
                </article>
              `;
            }).join("")}
          </div>
        </section>
      `;
      document.getElementById("lib-retry-btn")?.addEventListener("click", () => {
        session.index = 0;
        session.answers = {};
        session.flagged = new Set();
        session.elapsed = 0;
        session.seconds = session.mode === "exam" ? Math.max(5, session.questions.length) * 60 : 0;
        renderWorkspace();
      });
      document.getElementById("lib-newset-btn")?.addEventListener("click", renderSetup);
    }

    activeTitle.textContent = title;
    const allSet = sets.find((s) => s.id === "all_library" || s.id === "apt_all");
    const uniqueCount = allSet ? allSet.questions.length : sets.reduce((s, x) => s + x.questions.length, 0);
    activeMeta.textContent = `${uniqueCount} items available`;
    renderSetup();
  }

  // Embedded Grade 12 Notes view
  function mountNotes() {
    stopActiveTimer();
    activeTitle.textContent = "Grade 12 Notes (11.pdf)";
    activeMeta.textContent = `${allNotesTopics.length} topics`;
    let idx = 0;

    function renderNote() {
      const topic = allNotesTopics[idx];
      if (!topic) return;
      const sections = topic.sections || [];
      const done = (storage.getProgress().lessonsCompleted || []).includes(topic.id);
      const topicSpeech = [topic.title, topic.intro, topic.prerequisites, ...(topic.objectives || []), ...sections.flatMap((section) => [section.title, section.text]), topic.summary].filter(Boolean).join(". ");
      activeMount.innerHTML = `
        <section class="surface-card library-module-controls">
          <label>Choose a topic
            <select id="lib-note-select" class="app-select">
              ${allNotesTopics.map((t, i) => `<option value="${i}" ${i === idx ? "selected" : ""}>${i + 1}. ${escapeHtml(t.title || `Topic ${i + 1}`)}</option>`).join("")}
            </select>
          </label>
          <div class="library-inline-actions" style="align-self:end;">
            <button id="lib-note-prev" type="button" class="btn btn-secondary btn-sm" ${idx === 0 ? "disabled" : ""}>Previous</button>
            <button id="lib-note-next" type="button" class="btn btn-secondary btn-sm" ${idx >= allNotesTopics.length - 1 ? "disabled" : ""}>Next</button>
            <button id="lib-note-listen" type="button" class="btn btn-secondary btn-sm">Listen</button>
            <button id="lib-note-complete" type="button" class="btn btn-primary btn-sm">${done ? "Studied ✓" : "Mark studied"}</button>
          </div>
        </section>
        <article class="surface-card library-lesson-card">
          <span class="library-eyebrow">Topic ${idx + 1} of ${allNotesTopics.length}${topic.pageRange ? ` · Pages ${escapeHtml(topic.pageRange)}` : ""}</span>
          <h3>${escapeHtml(topic.title)}</h3>
          ${topic.unit ? `<p class="topic-meta">${escapeHtml(topic.unit)}</p>` : ""}
          ${topic.intro ? `<p class="library-note-intro">${escapeHtml(topic.intro)}</p>` : ""}
          ${Array.isArray(topic.objectives) && topic.objectives.length ? `<section class="library-lesson-section"><h4>Learning objectives</h4><ul>${topic.objectives.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></section>` : ""}
          ${topic.prerequisites ? `<section class="library-lesson-section"><h4>Before you begin</h4><p>${escapeHtml(topic.prerequisites)}</p></section>` : ""}
          ${sections.map((sec) => `
            <section class="library-lesson-section">
              <h4>${escapeHtml(sec.heading || sec.title || "Lesson section")}</h4>
              ${sec.text ? `<p>${escapeHtml(sec.text)}</p>` : ""}
              ${Array.isArray(sec.paragraphs) ? sec.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("") : ""}
              ${Array.isArray(sec.bullets) && sec.bullets.length ? `<ul>${sec.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>` : ""}
              ${Array.isArray(sec.examples) && sec.examples.length ? `<ul>${sec.examples.map((ex) => `<li><strong>Example:</strong> ${escapeHtml(typeof ex === "string" ? ex : ex.text || JSON.stringify(ex))}</li>`).join("")}</ul>` : ""}
            </section>
          `).join("")}
          ${topic.workedExample ? `<section class="library-lesson-section library-worked-example"><h4>Worked example</h4><p><strong>${escapeHtml(topic.workedExample.question || "Example")}</strong></p><p>${escapeHtml(topic.workedExample.given || "")}</p>${Array.isArray(topic.workedExample.steps) ? `<ol>${topic.workedExample.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>` : ""}<p><strong>Answer:</strong> ${escapeHtml(topic.workedExample.answer || "")}</p><p>${escapeHtml(topic.workedExample.lesson || "")}</p></section>` : ""}
          ${topic.summary ? `<section class="library-lesson-section"><h4>Key takeaway</h4><p>${escapeHtml(topic.summary)}</p></section>` : ""}
          ${Array.isArray(topic.commonMistakes) && topic.commonMistakes.length ? `<section class="library-lesson-section"><h4>Common mistakes</h4><ul>${topic.commonMistakes.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></section>` : ""}
          ${Array.isArray(topic.examTips) && topic.examTips.length ? `<section class="library-lesson-section"><h4>Exam tips</h4><ul>${topic.examTips.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></section>` : ""}
          ${topic.selfCheck ? `<details class="library-lesson-section"><summary>Self-check: ${escapeHtml(topic.selfCheck.question || "Check your understanding")}</summary><p><strong>Answer:</strong> ${escapeHtml(topic.selfCheck.answer || "")}</p><p>${escapeHtml(topic.selfCheck.explanation || "")}</p></details>` : ""}
          <p class="topic-meta">Source: structured Grade 12 note content from the supplied PDF/DOCX materials.</p>
        </article>
      `;
      document.getElementById("lib-note-select").addEventListener("change", (e) => { idx = Number(e.target.value); renderNote(); });
      document.getElementById("lib-note-prev").addEventListener("click", () => { if (idx > 0) { idx -= 1; renderNote(); } });
      document.getElementById("lib-note-next").addEventListener("click", () => { if (idx < allNotesTopics.length - 1) { idx += 1; renderNote(); } });
      document.getElementById("lib-note-listen").addEventListener("click", () => {
        speakText(topicSpeech);
      });
      document.getElementById("lib-note-complete").addEventListener("click", () => {
        storage.toggleLessonCompleted(topic.id, topic.title);
        renderProgressStrip();
        renderNote();
      });
    }
    renderNote();
  }

  // Embedded Grammar Academy view
  function mountGrammar() {
    stopActiveTimer();
    const lessons = (Array.isArray(dataset.lessons) ? dataset.lessons : []).map((lesson) => ({
      ...lesson,
      title: lesson.title || lesson.topicTitle || lesson.category || "Grammar lesson",
      summary: lesson.summary || lesson.explanation || "",
      sections: Array.isArray(lesson.sections) ? lesson.sections : []
    }));
    activeTitle.textContent = "Grammar Academy";
    activeMeta.textContent = `${lessons.length} lessons`;
    let idx = 0;

    function renderLesson() {
      const lesson = lessons[idx];
      if (!lesson) return;
      const done = (storage.getProgress().lessonsCompleted || []).includes(lesson.id);
      const lessonSpeech = [lesson.title, lesson.grammarRule, lesson.explanation, ...(lesson.examples || []), ...(lesson.importantNotes || [])].filter(Boolean).join(". ");
      activeMount.innerHTML = `
        <section class="surface-card library-module-controls">
          <label>Choose a grammar topic
            <select id="lib-gram-select" class="app-select">
              ${lessons.map((l, i) => `<option value="${i}" ${i === idx ? "selected" : ""}>${i + 1}. ${escapeHtml(l.title)}</option>`).join("")}
            </select>
          </label>
          <div class="library-inline-actions" style="align-self:end;">
            <button id="lib-gram-done" type="button" class="btn ${done ? "btn-secondary" : "btn-primary"} btn-sm">${done ? "✓ Completed" : "Mark Complete"}</button>
            <button id="lib-gram-listen" type="button" class="btn btn-secondary btn-sm">Listen</button>
          </div>
        </section>
        <article class="surface-card library-lesson-card">
          <span class="library-eyebrow">Lesson ${idx + 1} of ${lessons.length}${lesson.pages ? ` · Source pages ${escapeHtml(lesson.pages)}` : ""}</span>
          <h3>${escapeHtml(lesson.title)}</h3>
          ${lesson.category ? `<p class="topic-meta">${escapeHtml(lesson.category)}${lesson.source ? ` · ${escapeHtml(lesson.source)}` : ""}</p>` : ""}
          ${lesson.grammarRule ? `<section class="library-lesson-section"><h4>Grammar rule</h4><p>${escapeHtml(lesson.grammarRule)}</p></section>` : ""}
          ${lesson.explanation ? `<section class="library-lesson-section"><h4>Explanation</h4><p>${escapeHtml(lesson.explanation)}</p></section>` : ""}
          ${(lesson.sections || []).map((s) => `
            <section class="library-lesson-section">
              <h4>${escapeHtml(s.heading || s.title || "Rule")}</h4>
              ${s.body ? `<p>${escapeHtml(s.body)}</p>` : ""}
              ${Array.isArray(s.points) ? `<ul>${s.points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}</ul>` : ""}
              ${Array.isArray(s.examples) ? `<ul>${s.examples.map((ex) => `<li><strong>Example:</strong> ${escapeHtml(ex)}</li>`).join("")}</ul>` : ""}
            </section>
          `).join("")}
          ${Array.isArray(lesson.examples) && lesson.examples.length ? `<section class="library-lesson-section"><h4>Examples</h4><ul>${lesson.examples.map((example) => `<li>${escapeHtml(example)}</li>`).join("")}</ul></section>` : ""}
          ${Array.isArray(lesson.importantNotes) && lesson.importantNotes.length ? `<section class="library-lesson-section"><h4>Important notes</h4><ul>${lesson.importantNotes.map((note) => `<li>${escapeHtml(note)}</li>`).join("")}</ul></section>` : ""}
          ${Array.isArray(lesson.tags) && lesson.tags.length ? `<p class="topic-meta">Topics: ${lesson.tags.map((tag) => escapeHtml(tag)).join(" · ")}</p>` : ""}
          <div class="library-inline-actions">
            <button id="lib-gram-prev" type="button" class="btn btn-ghost btn-sm" ${idx === 0 ? "disabled" : ""}>Previous</button>
            <button id="lib-gram-next" type="button" class="btn btn-secondary btn-sm" ${idx >= lessons.length - 1 ? "disabled" : ""}>Next</button>
          </div>
        </article>
      `;
      document.getElementById("lib-gram-select").addEventListener("change", (e) => { idx = Number(e.target.value); renderLesson(); });
      document.getElementById("lib-gram-done").addEventListener("click", () => {
        storage.toggleLessonCompleted(lesson.id, lesson.title);
        renderProgressStrip();
        renderLesson();
      });
      document.getElementById("lib-gram-listen").addEventListener("click", () => speakText(lessonSpeech));
      document.getElementById("lib-gram-prev").addEventListener("click", () => { if (idx > 0) { idx -= 1; renderLesson(); } });
      document.getElementById("lib-gram-next").addEventListener("click", () => { if (idx < lessons.length - 1) { idx += 1; renderLesson(); } });
    }
    renderLesson();
  }

  // Embedded Vocabulary Center view
  function mountVocabulary() {
    stopActiveTimer();
    const vocab = dataset.vocabulary || [];
    activeTitle.textContent = "Vocabulary Center";
    activeMeta.textContent = `${vocab.length} words`;
    let query = "";
    let grade = "all";

    function renderList() {
      const q = query.trim().toLowerCase();
      const filtered = vocab.filter((v) => {
        const gOk = grade === "all" || String(v.grade) === grade;
        const hay = `${v.word} ${v.meaning || v.definition || ""} ${(v.synonyms || []).join(" ")} ${(v.antonyms || []).join(" ")}`.toLowerCase();
        return gOk && (!q || hay.includes(q));
      });
      const grid = document.getElementById("lib-vocab-grid");
      const count = document.getElementById("lib-vocab-count");
      if (count) count.textContent = `${filtered.length} words shown (showing first ${Math.min(filtered.length, 36)})`;
      if (!grid) return;
      grid.innerHTML = filtered.slice(0, 36).map((v) => `
        <article class="library-vocab-item">
          <div class="library-path-topline">
            <h4>${escapeHtml(v.word)}</h4>
            <button type="button" class="btn btn-ghost btn-xs" data-vocab-speak="${escapeHtml(v.word)}">Listen</button>
          </div>
          <p><strong>Meaning:</strong> ${escapeHtml(v.meaning || v.definition || "—")}</p>
          ${Array.isArray(v.synonyms) && v.synonyms.length ? `<p><strong>Synonyms:</strong> ${escapeHtml(v.synonyms.slice(0, 4).join(", "))}</p>` : ""}
          ${Array.isArray(v.antonyms) && v.antonyms.length ? `<p><strong>Antonyms:</strong> ${escapeHtml(v.antonyms.slice(0, 4).join(", "))}</p>` : ""}
          ${v.example ? `<p style="color:var(--text-secondary);"><em>"${escapeHtml(v.example)}"</em></p>` : ""}
        </article>
      `).join("") || `<p class="dashboard-empty-state">No vocabulary words match your search.</p>`;
      grid.querySelectorAll("[data-vocab-speak]").forEach((btn) => {
        btn.addEventListener("click", () => speakText(btn.dataset.vocabSpeak));
      });
    }

    activeMount.innerHTML = `
      <section class="surface-card library-module-controls">
        <label>Search word, meaning, synonym, or antonym
          <input id="lib-vocab-search" class="app-input" type="search" placeholder="Search vocabulary…">
        </label>
        <label>Grade
          <select id="lib-vocab-grade" class="app-select">
            <option value="all">All grades</option>
            <option value="11">Grade 11</option>
            <option value="12">Grade 12</option>
          </select>
        </label>
      </section>
      <p id="lib-vocab-count" class="topic-meta" style="margin:0;"></p>
      <div id="lib-vocab-grid" class="library-vocab-grid"></div>
    `;
    document.getElementById("lib-vocab-search").addEventListener("input", (e) => { query = e.target.value; renderList(); });
    document.getElementById("lib-vocab-grade").addEventListener("change", (e) => { grade = e.target.value; renderList(); });
    renderList();
  }

  // Embedded Reading Comprehension view
  function mountReading() {
    stopActiveTimer();
    const passages = Array.isArray(dataset.reading?.passages) ? dataset.reading.passages.filter((passage) => passage && passage.text) : [];
    activeTitle.textContent = "Reading Comprehension";
    const readingQuestionCount = passages.reduce((count, passage) => count + (passage.questionIds || []).length, 0);
    activeMeta.textContent = `${passages.length} passages · ${readingQuestionCount} questions`;
    let idx = 0;

    function renderPassage() {
      const p = passages[idx];
      if (!p) {
        activeMount.innerHTML = '<p class="dashboard-empty-state">Reading passages are unavailable.</p>';
        return;
      }
      const linked = (p.questionIds || []).map((id) => dataset.questionsById.get(id)).filter((question) => question && question.question && question.options);
      activeMount.innerHTML = `
        <section class="surface-card" style="padding:16px; display:flex; flex-wrap:wrap; gap:8px;">
          ${passages.map((item, i) => `<button type="button" class="filter-pill ${i === idx ? "is-active" : ""}" data-pidx="${i}">${escapeHtml(item.title || `Passage ${i + 1}`)}</button>`).join("")}
        </section>
        <div class="reading-layout">
          <article class="surface-card library-lesson-card">
            <div class="library-path-topline">
              <div>
                <span class="library-eyebrow">Passage ${escapeHtml(String(p.number || idx + 1))}${p.pages ? ` · Source page ${escapeHtml(p.pages)}` : ""}</span>
                <h3>${escapeHtml(p.title || `Passage ${idx + 1}`)}</h3>
              </div>
              <button id="lib-read-listen" type="button" class="btn btn-secondary btn-sm">Listen</button>
            </div>
            <p class="passage-text" style="white-space:pre-line; line-height:1.8;">${escapeHtml(p.text)}</p>
          </article>
          <section class="library-workspace-body">
            ${linked.map((q, qi) => `
              <article class="surface-card reading-question-card" style="padding:18px; display:grid; gap:10px;">
                <strong>Question ${escapeHtml(String(q.originalQuestionNumber || q.number || qi + 1))}. ${escapeHtml(q.question)}</strong>
                <div class="options-list">
                  ${Object.entries(q.options || {}).map(([k, v]) => `<button type="button" class="option-btn" data-rq="${escapeHtml(q.id)}" data-rk="${escapeHtml(k)}"><span class="option-key">${escapeHtml(k)}</span><span class="option-main">${escapeHtml(v)}</span></button>`).join("")}
                </div>
                <div id="lib-rq-fb-${escapeHtml(q.id)}" class="feedback-box" hidden></div>
              </article>
            `).join("") || `<p class="dashboard-empty-state">No linked questions found for this passage.</p>`}
          </section>
        </div>
      `;
      activeMount.querySelectorAll("[data-pidx]").forEach((btn) => {
        btn.addEventListener("click", () => { idx = Number(btn.dataset.pidx); renderPassage(); });
      });
      document.getElementById("lib-read-listen")?.addEventListener("click", () => speakText(p.text || p.body || ""));
      activeMount.querySelectorAll("[data-rq]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const q = linked.find((item) => item.id === btn.dataset.rq);
          const choice = btn.dataset.rk;
          const ok = choice === q.correctAnswer;
          const fb = document.getElementById(`lib-rq-fb-${q.id}`);
          fb.hidden = false;
          fb.className = `feedback-box ${ok ? "is-correct" : "is-wrong"}`;
          fb.innerHTML = `<div class="feedback-title">${ok ? "✓ Correct!" : `✕ Incorrect (Answer: ${escapeHtml(q.correctAnswer)})`}</div><div>${nav.renderExplanationHtml ? nav.renderExplanationHtml(q) : escapeHtml(q.explanation || "")}</div>`;
        });
      });
    }
    renderPassage();
  }

  // Embedded Conversation Studio view (shares exact per-student storage keys!)
  function mountConversation(preset = "dialogues") {
    stopActiveTimer();
    activeTitle.textContent = "Conversation Studio";
    activeMeta.textContent = `${allConversations.length} dialogues · ${beginnerPrompts.length} beginner prompts`;
    const studentKey = user.studentId || "default";
    const PRACTICED_KEY = `english_arena_conv_practiced_${studentKey}`;
    const ROLEPLAY_KEY = `english_arena_conv_roleplay_${studentKey}`;
    const loadPracticed = () => {
      try { const p = JSON.parse(localStorage.getItem(PRACTICED_KEY) || "[]"); return new Set(Array.isArray(p) ? p : []); }
      catch { return new Set(); }
    };
    const savePracticed = (s) => { try { localStorage.setItem(PRACTICED_KEY, JSON.stringify(Array.from(s))); } catch {} };
    let practiced = loadPracticed();
    let topic = "all";
    let idx = 0;

    function visible() {
      return topic === "all" ? allConversations : allConversations.filter((c) => c.topic === topic);
    }

    function render() {
      const list = visible();
      idx = Math.max(0, Math.min(idx, list.length - 1));
      const item = list[idx];
      const key = `${item.topic}-${item.number}`;
      const isDone = practiced.has(key);
      const topics = ["all", ...new Set(allConversations.map((c) => c.topic))];
      let savedNote = "";
      try { savedNote = localStorage.getItem(ROLEPLAY_KEY) || ""; } catch {}

      activeMount.innerHTML = `
        <section class="surface-card library-module-controls">
          <label>Conversation topic
            <select id="lib-conv-topic" class="app-select">
              ${topics.map((t) => `<option value="${escapeHtml(t)}" ${t === topic ? "selected" : ""}>${escapeHtml(t === "all" ? "All dialogues" : t)}</option>`).join("")}
            </select>
          </label>
          <div class="library-inline-actions" style="align-self:end;">
            <span class="badge">Prompt ${idx + 1} of ${list.length}</span>
            <button id="lib-conv-listen-all" type="button" class="btn btn-secondary btn-sm">Listen to dialogue</button>
          </div>
        </section>
        <article class="surface-card library-lesson-card">
          <span class="library-eyebrow">${escapeHtml(item.topic)} · Prompt ${item.number}</span>
          <div class="library-conv-turn"><span>Question</span><p>${escapeHtml(item.prompt)}</p></div>
          <div class="library-conv-turn"><span>Model answers</span><p>${escapeHtml((item.responseParts || [item.response]).join(" / "))}</p></div>
          <div class="library-inline-actions">
            <button id="lib-conv-prev" type="button" class="btn btn-secondary btn-sm" ${idx === 0 ? "disabled" : ""}>Previous</button>
            <button id="lib-conv-mark" type="button" class="btn btn-primary btn-sm" ${isDone ? "disabled" : ""}>${isDone ? "✓ Practiced" : "Mark practiced"}</button>
            <button id="lib-conv-next" type="button" class="btn btn-secondary btn-sm" ${idx >= list.length - 1 ? "disabled" : ""}>Next</button>
          </div>
        </article>
        <section class="surface-card library-lesson-card">
          <h3>Role-play response</h3>
          <textarea id="lib-conv-note" class="app-textarea" rows="3" placeholder="Write your own answer…">${escapeHtml(savedNote)}</textarea>
          <div class="library-inline-actions">
            <button id="lib-conv-note-save" type="button" class="btn btn-primary btn-sm">Save practice note</button>
            <button id="lib-conv-note-listen" type="button" class="btn btn-secondary btn-sm">Listen to my response</button>
            <span id="lib-conv-note-status" class="topic-meta" role="status"></span>
          </div>
        </section>
        <section class="surface-card library-lesson-card" id="lib-beginner-section">
          <h3>Beginner speaking prompts (Basic English for Beginners 2019.pdf)</h3>
          <div class="library-beginner-grid">
            ${beginnerPrompts.map((bp, i) => `<article class="library-beginner-card"><div class="library-beginner-heading"><small>Prompt ${i + 1}</small><span>${escapeHtml(bp)}</span></div><div class="library-inline-actions"><button type="button" class="btn btn-secondary btn-sm" data-bp="${i}">Listen</button><button type="button" class="btn btn-ghost btn-sm" data-bp-answer="${i}" aria-expanded="false">Show answer</button></div><p class="library-beginner-answer" data-bp-answer-text="${i}" hidden><strong>Model answer:</strong> ${escapeHtml(beginnerAnswers[i] || "Answer in your own words and include one supporting detail.")}</p></article>`).join("")}
          </div>
        </section>
      `;
      document.getElementById("lib-conv-topic").addEventListener("change", (e) => { topic = e.target.value; idx = 0; render(); });
      document.getElementById("lib-conv-listen-all").addEventListener("click", () => speakText(`${item.prompt}. ${(item.responseParts || [item.response]).join(". ")}`));
      document.getElementById("lib-conv-prev").addEventListener("click", () => { if (idx > 0) { idx -= 1; render(); } });
      document.getElementById("lib-conv-next").addEventListener("click", () => { if (idx < list.length - 1) { idx += 1; render(); } });
      document.getElementById("lib-conv-mark").addEventListener("click", () => {
        practiced.add(key);
        savePracticed(practiced);
        storage.recordLibraryActivity({ resourceId: "conversations", type: "conversation-practice" });
        renderProgressStrip();
        render();
      });
      document.getElementById("lib-conv-note-save").addEventListener("click", () => {
        const v = document.getElementById("lib-conv-note").value.trim();
        const st = document.getElementById("lib-conv-note-status");
        if (!v) { st.textContent = "Write a response first."; return; }
        try { localStorage.setItem(ROLEPLAY_KEY, v); st.textContent = "Saved to your student profile."; }
        catch { st.textContent = "Unable to save note right now."; }
      });
      document.getElementById("lib-conv-note-listen").addEventListener("click", () => speakText(document.getElementById("lib-conv-note").value));
      activeMount.querySelectorAll("[data-bp]").forEach((btn) => {
        btn.addEventListener("click", () => speakText(beginnerPrompts[Number(btn.dataset.bp)]));
      });
      activeMount.querySelectorAll("[data-bp-answer]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const answer = activeMount.querySelector(`[data-bp-answer-text="${btn.dataset.bpAnswer}"]`);
          if (!answer) return;
          const shouldShow = answer.hidden;
          answer.hidden = !shouldShow;
          btn.setAttribute("aria-expanded", String(shouldShow));
          btn.textContent = shouldShow ? "Hide answer" : "Show answer";
        });
      });
      if (preset === "beginner") {
        document.getElementById("lib-beginner-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    render();
  }

  // Tab switcher (keeps EVERYTHING inside pages/library.html!)
  function openTab(tabId, preset) {
    stopActiveTimer();
    const valid = ["overview", "exam", "notes", "grammar", "vocabulary", "reading", "conversation", "aptitude"];
    const next = valid.includes(tabId) ? tabId : "overview";
    tabButtons.forEach((btn) => {
      const active = btn.dataset.libTab === next;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    if (next === "overview") {
      overviewView.hidden = false;
      activeView.hidden = true;
      history.replaceState(null, "", "#overview");
      return;
    }
    overviewView.hidden = true;
    activeView.hidden = false;
    history.replaceState(null, "", `#${next}`);

    if (next === "exam") mountQuestionEngine({ title: "English & Entrance Exam Arena", sets: ENGLISH_SETS, defaultSetId: preset || "sat_2025", isAptitude: false });
    else if (next === "notes") mountNotes();
    else if (next === "grammar") mountGrammar();
    else if (next === "vocabulary") mountVocabulary();
    else if (next === "reading") mountReading();
    else if (next === "conversation") mountConversation(preset);
    else if (next === "aptitude") {
      const topics = [...new Set(allAptitudeQuestions.map((q) => q.topic))];
      const sets = [
        { id: "apt_all", label: "All Aptitude Questions", questions: allAptitudeQuestions },
        ...topics.map((t) => ({ id: `apt_${t.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`, label: t, questions: allAptitudeQuestions.filter((q) => q.topic === t) }))
      ];
      mountQuestionEngine({ title: "Aptitude & Reasoning", sets, defaultSetId: "apt_all", isAptitude: true });
    }
  }

  // Render overview cards + sources
  const paths = libraryMeta.learningPaths || [];
  const categories = [{ id: "all", label: "All experiences" }, ...new Map(paths.map((p) => [p.type, { id: p.type, label: p.typeLabel }])).values()];
  filterSelect.innerHTML = categories.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.label)}</option>`).join("");

  function renderOverviewCards() {
    const query = searchInput.value.trim().toLowerCase();
    const type = filterSelect.value;
    const visible = paths.filter((p) => {
      const hay = [p.title, p.description, p.typeLabel, ...(p.tags || [])].join(" ").toLowerCase();
      return (type === "all" || p.type === type) && (!query || hay.includes(query));
    });
    pathGrid.innerHTML = visible.length ? visible.map((p) => `
      <article class="library-path-card surface-card">
        <div class="library-path-topline"><span class="library-path-icon" aria-hidden="true">${escapeHtml(p.icon)}</span><span class="badge">${escapeHtml(p.typeLabel)}</span></div>
        <h3>${escapeHtml(p.title)}</h3>
        <p>${escapeHtml(p.description)}</p>
        <div class="library-path-actions">
          <button type="button" class="btn btn-primary btn-sm" data-open-lib="${escapeHtml(p.id)}">${escapeHtml(p.actionLabel || "Open")}</button>
        </div>
      </article>
    `).join("") : `<div class="library-empty surface-card"><strong>No learning experience matches that search.</strong><span>Try another topic or choose all experiences.</span></div>`;
    pathGrid.querySelectorAll("[data-open-lib]").forEach((btn) => {
      btn.addEventListener("click", () => openTab(btn.dataset.openLib));
    });
    statusEl.textContent = `${visible.length} of ${paths.length} learning experiences shown`;
    document.getElementById("library-path-count").textContent = `${paths.length} integrated experiences`;
  }

  sourceGrid.innerHTML = (libraryMeta.materials || []).map((m) => `
    <article class="library-source-card">
      <div class="library-source-name">
        <span class="library-source-mark" aria-hidden="true">${escapeHtml(m.mark)}</span>
        <div>
          <h3>${escapeHtml(m.title)}</h3>
          <p>${escapeHtml(m.description)}</p>
        </div>
      </div>
      <div class="library-topic-list">${m.topics.map((t) => `<span>${escapeHtml(t)}</span>`).join("")}</div>
      <div class="library-source-actions">
        <button type="button" class="btn btn-secondary btn-xs" data-open-src="${escapeHtml(m.categoryId)}" data-open-preset="${escapeHtml(m.preset || "")}">Study inside library →</button>
      </div>
    </article>
  `).join("");
  sourceGrid.querySelectorAll("[data-open-src]").forEach((btn) => {
    btn.addEventListener("click", () => openTab(btn.dataset.openSrc, btn.dataset.openPreset));
  });

  tabButtons.forEach((btn) => btn.addEventListener("click", () => openTab(btn.dataset.libTab)));
  backBtn.addEventListener("click", () => openTab("overview"));
  quickExamBtn.addEventListener("click", () => openTab("exam", "sat_2025"));
  searchInput.addEventListener("input", renderOverviewCards);
  filterSelect.addEventListener("change", renderOverviewCards);

  renderProgressStrip();
  renderOverviewCards();
  storage.recordLibraryActivity({ resourceId: "study-library-hub", type: "resource-open" });

  const initialHash = window.location.hash.replace("#", "");
  if (initialHash && initialHash !== "overview") {
    openTab(initialHash);
  }
});
