// Grammar Academy controller
document.addEventListener("DOMContentLoaded", async () => {
  const { nav, storage, data, sound } = window.EnglishArena;
  const user = nav.init("grammar", "Grammar Academy · Grade 12 Rules & Practice");
  if (!user) return;

  const escapeHtml = nav.escapeHtml;
  const lessonListEl = document.getElementById("lesson-list");
  const topicSelectEl = document.getElementById("grammar-topic-select");
  const lessonDetailEl = document.getElementById("lesson-detail");
  const progressBadge = document.getElementById("grammar-progress-badge");
  const readingSizeEl = document.getElementById("grammar-reading-size");
  if (readingSizeEl) nav.renderReadingControls(readingSizeEl);

  const dataset = await data.load("..");
  const lessons = dataset.lessons;
  const params = new URLSearchParams(window.location.search);
  let activeLessonId = params.get("lesson") || (lessons[0] && lessons[0].id);

  if (!lessons.some((l) => l.id === activeLessonId) && lessons.length > 0) {
    activeLessonId = lessons[0].id;
  }

  function renderSidebar() {
    const progress = storage.getProgress();
    progressBadge.textContent = `${progress.lessonsCompleted.length} / ${lessons.length} Completed`;

    if (topicSelectEl) {
      topicSelectEl.innerHTML = lessons
        .map((lesson, index) => `<option value="${escapeHtml(lesson.id)}">${index + 1}. ${escapeHtml(lesson.topicTitle)}</option>`)
        .join("");
      topicSelectEl.value = activeLessonId;
    }

    lessonListEl.innerHTML = "";
    lessons.forEach((lesson) => {
      const done = progress.lessonsCompleted.includes(lesson.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `lesson-nav-btn ${lesson.id === activeLessonId ? "is-active" : ""}`;
      btn.innerHTML = `
        <span>${escapeHtml(lesson.topicTitle)}</span>
        <span>${done ? "✓" : ""}</span>
      `;
      btn.addEventListener("click", () => {
        if (sound) sound.stopSpeaking();
        activeLessonId = lesson.id;
        renderSidebar();
        renderDetail();
      });
      lessonListEl.appendChild(btn);
    });
  }

  topicSelectEl?.addEventListener("change", () => {
    if (!topicSelectEl.value || topicSelectEl.value === activeLessonId) return;
    if (sound) sound.stopSpeaking();
    activeLessonId = topicSelectEl.value;
    renderSidebar();
    renderDetail();
  });

  function formatExplanationParagraphs(text) {
    const raw = String(text || "").trim();
    if (!raw) return "";
    // Split on explicit newlines or long sentence breaks (2 sentences per paragraph for textbook scannability)
    const explicitLines = raw.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    if (explicitLines.length > 1) {
      return explicitLines.map((line) => `<p class="lesson-prose">${escapeHtml(line)}</p>`).join("");
    }
    const sentences = raw.match(/[^.!?]+[.!?]+(?:\s|$)/g);
    if (!sentences || sentences.length <= 2) {
      return `<p class="lesson-prose">${escapeHtml(raw)}</p>`;
    }
    const paragraphs = [];
    for (let i = 0; i < sentences.length; i += 2) {
      paragraphs.push(sentences.slice(i, i + 2).join(" ").trim());
    }
    return paragraphs.map((p) => `<p class="lesson-prose">${escapeHtml(p)}</p>`).join("");
  }

  function renderDetail() {
    const lesson = lessons.find((l) => l.id === activeLessonId) || lessons[0];
    if (!lesson) {
      lessonDetailEl.innerHTML = `<div class="empty-state">No grammar lessons found.</div>`;
      return;
    }

    const progress = storage.getProgress();
    const isDone = progress.lessonsCompleted.includes(lesson.id);

    const linkedQuestions = dataset.allQuestions.filter(
      (q) => q.topic === lesson.category || q.category === lesson.category
    );

    const examplesHtml = (lesson.examples || [])
      .map((ex) => `<li>${escapeHtml(ex)}</li>`)
      .join("");
    const notesHtml = (lesson.importantNotes || [])
      .map((note) => `<li>${escapeHtml(note)}</li>`)
      .join("");
    const previewQuestions = linkedQuestions.slice(0, 3);
    const previewHtml = previewQuestions
      .map(
        (q, i) => `
          <div class="list-row">
            <div>
              <div class="list-row-title">Sample ${i + 1}: ${escapeHtml(q.question || q.prompt || "")}</div>
              <div class="list-row-sub">${escapeHtml(nav.formatSourceName(q.source))} · ${escapeHtml(q.category)}</div>
            </div>
          </div>
        `
      )
      .join("");

    lessonDetailEl.innerHTML = `
      <article class="lesson-article">
        <div class="section-header">
          <div class="badge-group">
            <span class="badge">${escapeHtml(lesson.category)}</span>
            <span class="badge">${escapeHtml(nav.formatSourceName(lesson.source))} · pp. ${escapeHtml(lesson.pages)}</span>
          </div>
          <div class="quiz-controls-group">
            ${
              sound && sound.canSpeak()
                ? `<button id="listen-lesson-btn" type="button" class="btn btn-secondary btn-sm">Listen</button>`
                : ""
            }
            <button id="toggle-lesson-btn" type="button" class="btn btn-sm ${isDone ? "btn-primary" : "btn-secondary"}">
              ${isDone ? "✓ Lesson Completed" : "Mark Completed (+15 XP)"}
            </button>
          </div>
        </div>

        <h2 class="lesson-title">${escapeHtml(lesson.topicTitle)}</h2>
        <p class="lesson-intro">
          Review the core rule, structured explanation, and authentic textbook examples below, then test your understanding on ${linkedQuestions.length} related Grade 12 exam question(s).
        </p>

        <section class="callout callout-rule">
          <h4>Core Grammar Rule</h4>
          <p class="lesson-prose">${escapeHtml(lesson.grammarRule)}</p>
        </section>

        <section class="callout callout-explanation">
          <h4>Detailed Explanation</h4>
          ${formatExplanationParagraphs(lesson.explanation)}
        </section>

        <section class="callout callout-examples">
          <h4>Worked Examples</h4>
          <ol>${examplesHtml}</ol>
        </section>

        ${
          notesHtml
            ? `<section class="callout callout-note">
                <h4>Important Exam Notes</h4>
                <ul>${notesHtml}</ul>
              </section>`
            : ""
        }

        <section class="callout callout-practice">
          <div class="section-header">
            <div>
              <h4>Related Practice Questions</h4>
              <p class="lesson-prose">${linkedQuestions.length} question(s) linked to ${escapeHtml(lesson.category)}</p>
            </div>
            <a href="quiz.html?mode=topic&quizMode=learning&topic=${encodeURIComponent(lesson.category)}" class="btn btn-primary btn-sm">
              Practice ${escapeHtml(lesson.category)}
            </a>
          </div>
          ${
            previewHtml
              ? `<div class="stack-list">${previewHtml}</div>`
              : `<div class="empty-state">No direct quiz items tagged under ${escapeHtml(lesson.category)} yet — try the mixed Grammar section in Exam Arena.</div>`
          }
        </section>
      </article>
    `;

    storage.setLastActivity({
      type: "lesson",
      id: lesson.id,
      label: lesson.topicTitle,
      href: `grammar.html?lesson=${encodeURIComponent(lesson.id)}`
    });

    const listenBtn = document.getElementById("listen-lesson-btn");
    if (listenBtn && sound) {
      listenBtn.addEventListener("click", () => {
        sound.speak(`${lesson.topicTitle}. ${lesson.grammarRule} Examples: ${(lesson.examples || []).join(" ")}`);
      });
    }

    const toggleBtn = document.getElementById("toggle-lesson-btn");
    toggleBtn.addEventListener("click", () => {
      const result = storage.toggleLessonCompleted(lesson.id, lesson.topicTitle);
      if (sound && result.completed) sound.playCorrect();
      renderSidebar();
      renderDetail();
    });
  }

  renderSidebar();
  renderDetail();
});
