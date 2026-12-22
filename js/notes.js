document.addEventListener("DOMContentLoaded", async () => {
  const { nav, data, storage, sound } = window.EnglishArena;
  const user = nav.init("notes", "Grade 12 English Notes");
  if (!user) return;

  const topicSelect = document.getElementById("notes-topic-select");
  const article = document.getElementById("notes-article");
  const searchInput = document.getElementById("notes-search");
  const searchSummary = document.getElementById("notes-search-summary");
  const progress = document.getElementById("notes-progress");
  const breadcrumb = document.getElementById("notes-breadcrumb");
  const readingTime = document.getElementById("notes-reading-time");
  const progressFill = document.getElementById("notes-reading-progress-fill");
  const progressText = document.getElementById("notes-reading-progress-text");
  const statusMessage = document.getElementById("notes-status");
  const lessonDataUrl = "../data/grade12-notes.json";

  const chapters = [
    {
      id: "gender",
      title: "Gender forms",
      group: "Grammar foundations",
      pages: "1",
      starts: [/^Words denoting Gender$/i],
      explanation: "Some English nouns distinguish male and female people or animals with different words or endings. A few pairs in the supplied note are reversed or dated: a widow is female and a widower is male, while conductor, manager, and poet are normally gender-neutral."
    },
    {
      id: "extreme-adjectives",
      title: "Extreme adjectives",
      group: "Grammar foundations",
      pages: "1",
      starts: [/^Extreme adjectives$/i],
      explanation: "An extreme adjective already expresses a strong degree: freezing means very cold, so very freezing is usually unnatural. Use absolutely or completely for emphasis; use very with ordinary adjectives such as cold."
    },
    {
      id: "participle-adjectives",
      title: "-ing and -ed adjectives",
      group: "Grammar foundations",
      pages: "1–2",
      starts: [/^Participle Adjectives/i],
      explanation: "An -ing adjective describes the person or thing that causes a feeling; an -ed adjective describes the person experiencing it: the lesson is confusing, so the students are confused."
    },
    {
      id: "spoken-english",
      title: "Introductions, requests & instructions",
      group: "Spoken English",
      pages: "10–11",
      starts: [/^Spoken English/i, /^Introducing people$/i, /^Expressions which are used to introduce others$/i, /^Introducing oneself$/i, /^Making Request/i, /^Accepting the request/i, /^Refusing a request$/i, /^Polite responses for suggestion/i, /^Giving instruction$/i],
      explanation: "Use conventional greetings when introducing people, and modal questions such as could you or would you mind to make requests polite. A request asks for help; an instruction explains what someone should do."
    },
    {
      id: "opinions-advice",
      title: "Opinions & advice",
      group: "Spoken English",
      pages: "11",
      starts: [/^Expressions used to ask for opinions/i, /^To give an opinion/i, /^Saying you don.t have an opinion/i, /^Expressions used to ask for advices/i, /^Expressions used to give advice/i],
      explanation: "Separate asking for a view from giving one. Advice commonly uses should, ought to, had better, or If I were you, I would; use the base verb after should and would."
    },
    {
      id: "social-expressions",
      title: "Wishes, sympathy & celebrations",
      group: "Spoken English",
      pages: "11–12",
      starts: [/^To wish somebody success/i, /^When you meet a sick person/i, /^Expressions for someone who failed/i, /^Birth Day Celebration/i, /^Marriage ceremony/i, /^Condolence and sympathy/i],
      explanation: "Choose a response that fits the event and the relationship. For illness or bereavement, acknowledge the person's situation and offer a kind, appropriate wish rather than changing the subject."
    },
    {
      id: "invitations",
      title: "Invitations & polite responses",
      group: "Spoken English",
      pages: "11–12",
      starts: [/^Inviting someone/i, /^Accepting invitations/i, /^Polite refusal of invitation/i, /^The responses for/i],
      explanation: "Would you like…? and Would you care to…? are common invitations. Accept warmly or decline politely with thanks and, when suitable, a brief reason."
    },
    {
      id: "plans-agreement",
      title: "Plans, certainty & agreement",
      group: "Spoken English",
      pages: "12–13",
      starts: [/^Expressions which are used to express the subjects/i, /^When you are not sure/i, /^Expressions which are used to express strong agreement/i, /^Expressing tentative agreement/i, /^Expressing direct disagreement/i, /^Expressing indirect disagreement/i],
      explanation: "Use planning to, intend to, and be going to for plans; may, might, perhaps, and I think signal uncertainty. Disagree with the idea respectfully, and support a claim with a reason."
    },
    {
      id: "directions",
      title: "Asking for & giving directions",
      group: "Spoken English",
      pages: "13",
      starts: [/^ASKING AND TELLING DIRECTIONS$/i, /^Asking for directions$/i, /^GIVING\/ SHOWING DIRECTION$/i, /^Expressions used to say I don.t know directions/i],
      explanation: "Begin politely with Excuse me. Give directions in a clear sequence using landmarks, turn left/right, go straight ahead, and distance phrases. If unsure, say so plainly."
    },
    {
      id: "telephone",
      title: "Telephone conversations",
      group: "Spoken English",
      pages: "13–14",
      starts: [/^Telephoning$/i, /^Asking who somebody is/i],
      explanation: "Telephone English uses brief identification and turn-taking phrases. Say This is [name] or Speaking when answering; ask May I ask who's calling? to identify a caller politely."
    },
    {
      id: "essay-overview",
      title: "The four essay purposes",
      group: "Writing",
      pages: "15–16",
      starts: [/^TYPES OF ESSAYS$/i],
      explanation: "Choose the essay type by its purpose: explain (expository), create a vivid picture (descriptive), narrate events (narrative), or persuade with reasons and evidence (argumentative). A focused thesis guides the whole essay."
    },
    {
      id: "expository",
      title: "Expository writing",
      group: "Writing",
      pages: "15",
      starts: [/^EXPOSITORY WRITING/i],
      explanation: "Explain a subject or process clearly and objectively. Definitions, steps, examples, classifications, comparisons, and cause-and-effect links help readers understand how or why something happens."
    },
    {
      id: "descriptive",
      title: "Descriptive writing",
      group: "Writing",
      pages: "15",
      starts: [/^DESCRIPTIVE WRITING$/i],
      explanation: "Use precise sensory details and carefully chosen adjectives to help readers picture a person, place, or scene. Keep the description focused on the image rather than turning it into an explanation."
    },
    {
      id: "narrative",
      title: "Narrative writing",
      group: "Writing",
      pages: "15–16",
      starts: [/^NARATIVE WRITING$/i, /^NARRATIVE WRITING$/i],
      explanation: "A narrative presents events in a meaningful sequence. Establish who, where, and when; use transitions such as first, next, after that, and finally to make the order clear."
    },
    {
      id: "argumentative",
      title: "Argumentative writing",
      group: "Writing",
      pages: "16",
      starts: [/^ARGUMENTATIVE WRITING$/i],
      explanation: "State a clear claim, support it with relevant facts and examples, and organize each paragraph around one reason. A conclusion should reinforce the claim rather than introduce unrelated points."
    },
  ];

  let sourceText = "";
  let guideTopics = [];
  let verbalAnalogies = [];
  let readingContent = { passages: [], essayNotes: null };
  try {
    const [noteResponse, guideResponse, analogyResponse, readingResponse] = await Promise.all([
      fetch("../data/grade12-note.txt"),
      fetch(lessonDataUrl),
      fetch("../data/grade12-verbal-analogies.json"),
      fetch("../data/reading-passages.json")
    ]);
    if (!noteResponse.ok) throw new Error(`Unable to load the note (${noteResponse.status})`);
    if (!guideResponse.ok) throw new Error(`Unable to load structured lesson content (${guideResponse.status})`);
    if (!analogyResponse.ok) throw new Error(`Unable to load verbal analogy practice (${analogyResponse.status})`);
    if (!readingResponse.ok) throw new Error(`Unable to load reading comprehension content (${readingResponse.status})`);
    const guideData = await guideResponse.json();
    const analogyData = await analogyResponse.json();
    const readingData = await readingResponse.json();
    if (!Array.isArray(guideData.topics)) throw new Error("The Grade 12 lesson data has an invalid format.");
    if (!Array.isArray(analogyData.questions) || analogyData.questions.length !== 50) {
      throw new Error("The verbal analogy bank must contain 50 questions.");
    }
    sourceText = await noteResponse.text();
    guideTopics = guideData.topics;
    verbalAnalogies = analogyData.questions;
    readingContent = readingData;
  } catch (error) {
    article.innerHTML = `<div class="empty-state">${nav.escapeHtml(error.message)}</div>`;
    progress.textContent = "Unavailable";
    return;
  }

  sourceText = String(sourceText || "");
  const platformData = await data.load("..");

  const sections = [];
  let current = null;
  let inAptitudeMaterial = false;
  let inMovedExamPractice = false;

  sourceText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).forEach((line) => {
    if (/^16\.\s*The teacher spoke/i.test(line)) {
      inMovedExamPractice = true;
      current = null;
      return;
    }
    if (inMovedExamPractice) return;

    if (/^SCHOLASTIC APTITUDE TEST ENGLISH$/i.test(line)) {
      inAptitudeMaterial = true;
      current = null;
      return;
    }

    if (inAptitudeMaterial) {
      if (/^Spoken English/i.test(line)) inAptitudeMaterial = false;
      else return;
    }

    const chapter = chapters.find((item) => item.starts.some((pattern) => pattern.test(line)));
    if (chapter) {
      current = sections.find((section) => section.id === chapter.id);
      if (!current) {
        current = { ...chapter, items: [] };
        sections.push(current);
      }

      const isStandaloneHeading = chapter.starts.some((pattern) => {
        const match = line.match(pattern);
        return match && match[0].length === line.length;
      });
      if (!isStandaloneHeading && current.id === "english-practice") current.items.push(line);
      return;
    }

    if (current) {
      if (current.id === "gender" && /^Widow[-\s…]+widower$/i.test(line)) {
        current.items.push("Widower — widow (the supplied note lists these in reverse order)");
      } else if (current.id === "gender" && /^conduct[-\s…]+conductress$/i.test(line)) {
        current.items.push("Conductor (gender-neutral; the supplied note lists an uncommon feminine form)");
      } else if (current.id === "gender" && /^manager[-\s…]+manageress$/i.test(line)) {
        current.items.push("Manager (gender-neutral; manageress is now uncommon)");
      } else if (current.id === "gender" && /^Poet[-\s…]+poetess$/i.test(line)) {
        current.items.push("Poet (gender-neutral; poetess is now uncommon)");
      } else if (current.id === "gender" && /^Steward[.…\s]+Stewards$/i.test(line)) {
        current.items.push("Steward — stewardess (traditional form; steward is widely used for any gender)");
      } else {
        current.items.push(line);
      }
    }
  });

  const guidesById = new Map(guideTopics.map((topic) => [topic.id, topic]));
  const missingTopics = chapters.filter((chapter) => !sections.some((section) => section.id === chapter.id));
  const missingGuides = sections.filter((section) => !guidesById.has(section.id));
  if (missingTopics.length || missingGuides.length) {
    const details = [
      ...missingTopics.map((chapter) => `Source section not found: ${chapter.title}`),
      ...missingGuides.map((section) => `Structured guide not found: ${section.id}`)
    ];
    article.innerHTML = `<div class="empty-state">${details.map(nav.escapeHtml).join("<br>")}</div>`;
    progress.textContent = "Some lessons are unavailable";
    return;
  }
  sections.forEach((section) => {
    Object.assign(section, guidesById.get(section.id));
  });

  const analogyGuide = guidesById.get("verbal-analogies");
  if (!analogyGuide) {
    article.innerHTML = '<div class="empty-state">The verbal analogy lesson guide is unavailable.</div>';
    progress.textContent = "Unavailable";
    return;
  }
  sections.push({
    ...analogyGuide,
    id: "verbal-analogies",
    title: "Verbal analogies",
    pages: "3–7",
    items: [],
    practice: verbalAnalogies
  });
  const sentenceCompletionGuide = guidesById.get("sentence-completion");
  if (!sentenceCompletionGuide) {
    article.innerHTML = '<div class="empty-state">The sentence-completion lesson guide is unavailable.</div>';
    progress.textContent = "Unavailable";
    return;
  }
  sections.push({
    ...sentenceCompletionGuide,
    id: "sentence-completion",
    title: "Sentence completion",
    pages: "3–7",
    items: []
  });

  const readingPassages = Array.isArray(readingContent.passages) ? readingContent.passages : [];
  if (readingPassages.length) {
    sections.push({
      id: "reading-comprehension",
      title: "Reading comprehension",
      unit: "Reading Comprehension",
      pages: readingPassages.map((passage) => passage.pages).filter(Boolean).join(", "),
      intro: "Read each passage carefully, identify evidence in the text, and answer the linked questions before checking the explanation.",
      objectives: ["Locate explicit evidence in a passage.", "Infer meaning from context.", "Use the passage rather than outside knowledge to choose an answer."],
      prerequisites: "Read the title and passage once for the main idea, then return to the relevant sentence when answering each question.",
      sections: [],
      workedExample: {
        question: "What should you do before selecting an answer?",
        given: "A reading question is linked to a specific passage.",
        approach: "Return to the sentence or paragraph that supports the choice.",
        steps: ["Read the question carefully.", "Find the supporting evidence in the passage.", "Reject options that are not supported by the text."],
        answer: "Use evidence from the passage.",
        lesson: "Reading comprehension answers should be grounded in the passage."
      },
      commonMistakes: ["Choosing an option because it is generally true but not stated in the passage.", "Reading only the question and not the surrounding paragraph."],
      examTips: ["Read the passage for its main idea first.", "Underline or remember the sentence that supports each answer.", "Watch for answers that exaggerate or contradict the passage."],
      summary: "Strong reading answers come from evidence, careful wording, and the relationship between the question and the passage.",
      selfCheck: { question: "Where should the evidence for a reading answer come from?", answer: "From the passage.", explanation: "Use the passage text and its implications, not assumptions from outside the text." },
      items: [],
      readingPassages
    });
  }

  function formatItem(item) {
    const options = item.split(/\s+(?=[A-E][).]\s)/);
    if (options.length > 1 || /^[A-E][).]\s/.test(item)) {
      return options.map((option) => {
        const safeOption = nav.escapeHtml(option);
        return `<div class="notes-choice">${safeOption}</div>`;
      }).join("");
    }

    if (/^\d{1,2}[).]\s/.test(item)) {
      return `<div class="notes-list-item notes-numbered-item">${nav.escapeHtml(item)}</div>`;
    }
    if (/^(E\.g\.|Example:)/i.test(item)) {
      return `<div class="notes-example">${nav.escapeHtml(item)}</div>`;
    }
    return `<p class="lesson-prose">${nav.escapeHtml(item)}</p>`;
  }

  const progressKey = `english_arena_notes_progress_v1_${user.studentId}`;
  let completedTopics = new Set();
  let progressWritable = true;
  try {
    const rawProgress = localStorage.getItem(progressKey);
    const savedTopics = rawProgress ? JSON.parse(rawProgress) : [];
    if (!Array.isArray(savedTopics) || savedTopics.some((id) => typeof id !== "string")) {
      throw new TypeError("Saved Notes progress has an invalid format.");
    }
    completedTopics = new Set(savedTopics.filter((id) => sections.some((section) => section.id === id)));
  } catch (error) {
    progressWritable = false;
    statusMessage.textContent = `Notes progress could not be loaded: ${error.message}`;
    console.error("Failed to load Grade 12 Notes progress.", error);
  }

  let activeIndex = 0;
  let analogyIndex = 0;
  const analogyAnswers = {};
  let readingPassageIndex = 0;
  const readingAnswers = {};

  function updateProgressSummary() {
    progress.textContent = `${completedTopics.size} of ${sections.length} topics studied`;
  }

  function renderTopicSelector(filteredIndexes = sections.map((_, index) => index)) {
    const groups = [];
    filteredIndexes.forEach((index) => {
      const section = sections[index];
      let group = groups.find((item) => item.unit === section.unit);
      if (!group) {
        group = { unit: section.unit, indexes: [] };
        groups.push(group);
      }
      group.indexes.push(index);
    });

    topicSelect.innerHTML = groups.map((group) => `
      <optgroup label="${nav.escapeHtml(group.unit)}">
        ${group.indexes.map((index) => {
          const section = sections[index];
          const label = `${String(index + 1).padStart(2, "0")} · ${section.title}${completedTopics.has(section.id) ? " · Studied" : ""}`;
          return `<option value="${nav.escapeHtml(section.id)}">${nav.escapeHtml(label)}</option>`;
        }).join("")}
      </optgroup>
    `).join("");
    topicSelect.value = sections[activeIndex]?.id || "";
  }

  function sectionSearchText(section) {
    return [
      section.title,
      section.unit,
      section.intro,
      section.prerequisites,
      section.sections.map((item) => `${item.title} ${item.text}`).join(" "),
      JSON.stringify(section.workedExample),
      section.commonMistakes.join(" "),
      section.examTips.join(" "),
      section.summary,
      section.selfCheck.question,
      section.selfCheck.answer,
      section.items.join(" "),
      (section.analogyTypes || []).map((item) => `${item.type} ${item.example} ${item.explanation}`).join(" "),
      (section.practice || []).map((item) => `${item.question} ${item.type} ${item.explanation}`).join(" "),
      (section.readingPassages || []).map((passage) => `${passage.title} ${passage.text}`).join(" ")
    ].join(" ").toLowerCase();
  }

  function listCard(title, items, className = "") {
    return `
      <section class="notes-card ${className}">
        <h3>${nav.escapeHtml(title)}</h3>
        <ul>${items.map((item) => `<li>${nav.escapeHtml(item)}</li>`).join("")}</ul>
      </section>
    `;
  }

  function renderWorkedExample(example) {
    return `
      <section class="notes-card notes-example-card">
        <span class="notes-card-eyebrow">Worked example</span>
        <h3>${nav.escapeHtml(example.question)}</h3>
        <dl class="notes-example-details">
          <div><dt>Given</dt><dd>${nav.escapeHtml(example.given)}</dd></div>
          <div><dt>Approach</dt><dd>${nav.escapeHtml(example.approach)}</dd></div>
        </dl>
        <ol class="notes-solution-steps">${example.steps.map((step) => `<li>${nav.escapeHtml(step)}</li>`).join("")}</ol>
        <p class="notes-answer"><strong>Answer:</strong> ${nav.escapeHtml(example.answer)}</p>
        <p class="notes-takeaway"><strong>Key lesson:</strong> ${nav.escapeHtml(example.lesson)}</p>
        ${example.listen ? `
          <div class="notes-example-audio">
            <button type="button" class="btn btn-secondary btn-sm" data-worked-question-listen ${sound && sound.canSpeak() ? "" : "disabled"}>Listen to question</button>
            <button type="button" class="btn btn-ghost btn-sm" data-worked-answer-listen ${sound && sound.canSpeak() ? "" : "disabled"}>Listen to answer</button>
          </div>
        ` : ""}
      </section>
    `;
  }

  function renderAnalogyTypes(types) {
    return `
      <section id="notes-analogy-types" class="notes-card notes-analogy-types">
        <h3>Twenty common analogy relationships</h3>
        <dl>
          ${types.map((item, index) => `
            <div class="notes-analogy-type">
              <dt><span>${String(index + 1).padStart(2, "0")}</span>${nav.escapeHtml(item.type)}</dt>
              <dd><strong>${nav.escapeHtml(item.example)}</strong> — ${nav.escapeHtml(item.explanation)}</dd>
            </div>
          `).join("")}
        </dl>
      </section>
    `;
  }

  function renderAnalogyPractice(questions) {
    const question = questions[analogyIndex];
    if (!question) return "";
    const chosen = analogyAnswers[question.number];
    const answered = Boolean(chosen);
    const correct = answered && chosen === question.answer;

    return `
      <section id="notes-analogy-practice" class="notes-card notes-analogy-practice">
        <div class="notes-practice-header">
          <div>
            <span class="notes-card-eyebrow">Interactive practice · ${nav.escapeHtml(question.type)}</span>
            <h3>Question ${question.number} of ${questions.length}</h3>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-analogy-listen aria-label="Listen to question ${question.number} and its choices" ${sound && sound.canSpeak() ? "" : "disabled"}>Listen to question</button>
        </div>
        <p class="notes-analogy-prompt">${nav.escapeHtml(question.question)}</p>
        <div class="notes-analogy-options" role="group" aria-label="Answer choices">
          ${Object.entries(question.options).map(([letter, text]) => {
            let stateClass = "";
            let stateText = "";
            if (answered) {
              if (letter === question.answer) {
                stateClass = "is-correct";
                stateText = "Correct answer";
              } else if (letter === chosen) {
                stateClass = "is-wrong";
                stateText = "Your answer";
              }
            }
            return `
              <div class="notes-analogy-option-row">
                <button type="button" class="notes-analogy-option ${stateClass}" data-analogy-answer="${letter}" aria-pressed="${chosen === letter}">
                  <span class="notes-analogy-key">${letter}</span>
                  <span>${nav.escapeHtml(text)}</span>
                  ${stateText ? `<span class="notes-analogy-state">${stateText}</span>` : ""}
                </button>
                <button type="button" class="btn btn-ghost btn-sm" data-analogy-option-listen="${letter}" aria-label="Listen to option ${letter}: ${nav.escapeHtml(text)}" ${sound && sound.canSpeak() ? "" : "disabled"}>Listen</button>
              </div>
            `;
          }).join("")}
        </div>
        ${answered ? `
          <div class="notes-analogy-feedback ${correct ? "is-correct" : "is-wrong"}">
            <strong>${correct ? "Correct!" : `Not quite — the answer is ${question.answer}.`}</strong>
            <p>${nav.escapeHtml(question.explanation)}</p>
            <button type="button" class="btn btn-ghost btn-sm" data-analogy-explanation-listen aria-label="Listen to the correct answer and explanation" ${sound && sound.canSpeak() ? "" : "disabled"}>Listen to correct answer</button>
          </div>
        ` : ""}
        <div class="notes-analogy-navigation">
          <button type="button" class="btn btn-secondary" data-analogy-previous ${analogyIndex === 0 ? "disabled" : ""}>Previous</button>
          <span>${Object.keys(analogyAnswers).length} of ${questions.length} answered</span>
          <button type="button" class="btn btn-primary" data-analogy-next ${analogyIndex === questions.length - 1 ? "disabled" : ""}>Next</button>
        </div>
      </section>
    `;
  }

  function readingWordCount(section) {
    const text = [
      section.title,
      section.intro,
      section.objectives.join(" "),
      section.prerequisites,
      section.sections.map((item) => `${item.title} ${item.text}`).join(" "),
      JSON.stringify(section.workedExample),
      section.commonMistakes.join(" "),
      section.examTips.join(" "),
      section.summary,
      section.selfCheck.question,
      section.selfCheck.answer,
      section.selfCheck.explanation,
      (section.analogyTypes || []).map((item) => `${item.type}. ${item.example}. ${item.explanation}`).join(". "),
      section.items.join(" "),
      (section.practice || []).map((item) => `${item.question} ${item.explanation}`).join(" "),
      (section.readingPassages || []).map((passage) => `${passage.title} ${passage.text}`).join(" ")
    ].join(" ");
    return text.trim().split(/\s+/).filter(Boolean).length;
  }

  function updateReadingProgress() {
    const topicArticle = article.querySelector(".notes-topic-article");
    if (!topicArticle) return;
    const top = window.scrollY + topicArticle.getBoundingClientRect().top;
    const seen = window.scrollY + window.innerHeight - top;
    const percent = Math.max(0, Math.min(100, Math.round((seen / topicArticle.scrollHeight) * 100)));
    progressFill.style.width = `${percent}%`;
    progressFill.setAttribute("aria-valuenow", String(percent));
    progressText.textContent = `${percent}% read`;
  }

  function topicSpeechText(section) {
    return nav.cleanSpeechText([
      section.title,
      section.intro,
      "Learning objectives.",
      section.objectives.join(". "),
      "Prerequisite knowledge.",
      section.prerequisites,
      ...section.sections.flatMap((item) => [item.title, item.text]),
      "Worked example.",
      section.workedExample.question,
      section.workedExample.given,
      section.workedExample.approach,
      section.workedExample.steps.join(". "),
      `Answer: ${section.workedExample.answer}.`,
      section.workedExample.lesson,
      "Common mistakes.",
      section.commonMistakes.join(". "),
      "Examination tips.",
      section.examTips.join(". "),
      "Summary.",
      section.summary,
      `Self check: ${section.selfCheck.question}`,
      `Answer: ${section.selfCheck.answer}.`,
      ...section.items,
      ...(section.analogyTypes || []).flatMap((item) => [
        `${item.type}. ${item.example}.`,
        item.explanation
      ]),
      ...(section.practice || []).flatMap((item) => [
        `Question ${item.number}: ${item.question}.`,
        Object.entries(item.options).map(([letter, text]) => `Option ${letter}: ${text}.`).join(" "),
        `Correct answer: ${item.answer}. ${item.explanation}`
      ]),
      ...(section.readingPassages || []).flatMap((passage) => [passage.title, passage.text])
    ].join(". "));
  }

  function renderReadingSection(section, index) {
    const passage = section.readingPassages[readingPassageIndex] || section.readingPassages[0];
    if (!passage) return;
    const linkedQuestions = (passage.questionIds || [])
      .map((id) => platformData.questionsById.get(id))
      .filter(Boolean);
    const complete = completedTopics.has(section.id);
    const questionsHtml = linkedQuestions.map((question) => {
      const chosen = readingAnswers[question.id];
      const answered = Boolean(chosen);
      const correct = answered && chosen === question.correctAnswer;
      const options = Object.entries(question.options || {}).map(([letter, text]) => {
        let state = "";
        if (answered && letter === question.correctAnswer) state = "is-correct";
        if (answered && letter === chosen && letter !== question.correctAnswer) state = "is-wrong";
        return `<button type="button" class="option-btn ${state}" data-notes-reading-answer="${nav.escapeHtml(question.id)}" data-letter="${nav.escapeHtml(letter)}" ${answered ? "disabled" : ""}><span class="option-main"><span class="option-key">${nav.escapeHtml(letter)}</span><span>${nav.escapeHtml(text)}</span></span>${answered && letter === chosen ? `<span class="option-state-tag">${correct ? "Correct" : "Your answer"}</span>` : ""}</button>`;
      }).join("");
      return `<article class="notes-card reading-question-card"><div class="quiz-meta-row"><span class="badge">Question ${nav.escapeHtml(String(question.originalQuestionNumber || question.number || ""))}</span><div class="quiz-controls-group"><button type="button" class="btn btn-secondary btn-xs" data-notes-reading-listen="${nav.escapeHtml(question.id)}" ${sound && sound.canSpeak() ? "" : "disabled"}>Listen to Question</button><button type="button" class="btn btn-ghost btn-xs" data-notes-reading-bookmark="${nav.escapeHtml(question.id)}">${storage.isBookmarked(question.id) ? "Saved" : "Save"}</button></div></div><p class="quiz-prompt quiz-prompt-compact">${nav.escapeHtml(nav.formatQuestionText(question.question))}</p><div class="options-list">${options}</div>${answered ? `<div class="feedback-box ${correct ? "is-correct" : "is-wrong"}"><div class="feedback-title">${correct ? "Correct!" : `Incorrect — answer is ${nav.escapeHtml(question.correctAnswer)}`}</div>${nav.renderExplanationHtml(question)}<button type="button" class="btn btn-secondary btn-xs" data-notes-reading-explain="${nav.escapeHtml(question.id)}" ${sound && sound.canSpeak() ? "" : "disabled"}>Listen to Explanation</button></div>` : ""}</article>`;
    }).join("");

    activeIndex = index;
    breadcrumb.textContent = `English / Grade 12 / ${section.unit} / ${section.title}`;
    readingTime.textContent = `About ${Math.max(1, Math.ceil(readingWordCount(section) / 200))} min · Source pages ${section.pages}`;
    renderTopicSelector();
    article.innerHTML = `<article class="notes-topic-article notes-reading-topic"><header class="notes-topic-header"><div class="notes-article-meta"><span class="badge">${nav.escapeHtml(section.unit)}</span><span class="topic-meta">Source: Grade 12 reading passages</span></div><h2 class="lesson-title">${nav.escapeHtml(section.title)}</h2><p class="notes-topic-intro">${nav.escapeHtml(section.intro)}</p><div class="notes-topic-actions"><button type="button" class="btn btn-secondary btn-sm" data-notes-listen ${sound && sound.canSpeak() ? "" : "disabled"}>${sound && sound.canSpeak() ? "Listen to lesson" : "Speech unavailable"}</button><button type="button" class="btn btn-ghost btn-sm" data-notes-complete aria-pressed="${complete}">${complete ? "Studied · Mark again" : "Mark as studied"}</button></div></header><nav class="notes-toc" aria-label="Reading passages"><strong>Passages</strong>${section.readingPassages.map((item, passageIndex) => `<button type="button" class="btn btn-ghost btn-sm ${item.id === passage.id ? "is-active" : ""}" data-notes-reading-passage="${passageIndex}">Passage ${item.number}: ${nav.escapeHtml(item.title)}</button>`).join("")}</nav><section class="notes-card notes-reading-passage"><div class="notes-practice-header"><div><span class="notes-card-eyebrow">Passage ${passage.number}</span><h3>${nav.escapeHtml(passage.title)}</h3></div><button type="button" class="btn btn-secondary btn-sm" data-notes-reading-passage-listen ${sound && sound.canSpeak() ? "" : "disabled"}>Listen to Passage</button></div><p class="passage-text">${nav.escapeHtml(passage.text)}</p></section><div class="notes-reading-questions">${questionsHtml || '<p class="empty-state">No linked questions are available for this passage.</p>'}</div><nav class="notes-topic-navigation" aria-label="Lesson navigation"><button type="button" class="btn btn-secondary" data-notes-previous ${index === 0 ? "disabled" : ""}>Previous topic</button><span>Topic ${index + 1} of ${sections.length}</span><button type="button" class="btn btn-primary" data-notes-next ${index === sections.length - 1 ? "disabled" : ""}>Next topic</button></nav></article>`;

    const completeButton = article.querySelector("[data-notes-complete]");
    completeButton.addEventListener("click", () => {
      if (!progressWritable) return;
      const next = new Set(completedTopics);
      if (next.has(section.id)) next.delete(section.id); else next.add(section.id);
      localStorage.setItem(progressKey, JSON.stringify([...next]));
      completedTopics = next;
      updateProgressSummary();
      renderReadingSection(section, index);
    });
    article.querySelectorAll("[data-notes-reading-passage]").forEach((button) => button.addEventListener("click", () => {
      readingPassageIndex = Number(button.dataset.notesReadingPassage);
      renderReadingSection(section, index);
    }));
    article.querySelectorAll("[data-notes-reading-answer]").forEach((button) => button.addEventListener("click", () => {
      readingAnswers[button.dataset.notesReadingAnswer] = button.dataset.letter;
      renderReadingSection(section, index);
    }));
    article.querySelectorAll("[data-notes-reading-bookmark]").forEach((button) => button.addEventListener("click", () => {
      storage.toggleBookmark(button.dataset.notesReadingBookmark);
      renderReadingSection(section, index);
    }));
    article.querySelectorAll("[data-notes-reading-listen]").forEach((button) => button.addEventListener("click", () => {
      const question = platformData.questionsById.get(button.dataset.notesReadingListen);
      if (question && sound) sound.speak(`${question.question}. ${Object.entries(question.options || {}).map(([letter, text]) => `Option ${letter}: ${text}`).join(". ")}`);
    }));
    article.querySelectorAll("[data-notes-reading-explain]").forEach((button) => button.addEventListener("click", () => {
      const question = platformData.questionsById.get(button.dataset.notesReadingExplain);
      if (question && sound) sound.speak(nav.buildExplanationSpeechText(question));
    }));
    article.querySelector("[data-notes-reading-passage-listen]")?.addEventListener("click", () => sound?.speak(`${passage.title}. ${passage.text}`));
    article.querySelector("[data-notes-listen]")?.addEventListener("click", () => sound?.speak(`${section.title}. ${section.intro}. ${passage.text}`));
    article.querySelector("[data-notes-previous]")?.addEventListener("click", () => { if (index > 0) renderSection(index - 1); });
    article.querySelector("[data-notes-next]")?.addEventListener("click", () => { if (index < sections.length - 1) renderSection(index + 1); });
    updateReadingProgress();
  }

  function toggleReadAloud(text, readingMessage) {
    if (!sound) return;
    if (window.speechSynthesis && window.speechSynthesis.speaking) {
      sound.stopSpeaking();
      statusMessage.textContent = "Read-aloud stopped.";
      return;
    }
    const started = sound.speak(text, () => {
      statusMessage.textContent = "Read-aloud finished.";
    });
    statusMessage.textContent = started
      ? readingMessage
      : "Read-aloud is not available in this browser.";
  }

  function renderSection(index) {
    activeIndex = index;
    const section = sections[index];
    if (!section) {
      article.innerHTML = '<div class="empty-state">No section found.</div>';
      return;
    }
    if (sound) sound.stopSpeaking();
    if (section.readingPassages) {
      renderReadingSection(section, index);
      return;
    }
    const wordCount = readingWordCount(section);
    const estimatedMinutes = Math.max(1, Math.ceil(wordCount / 200));
    const complete = completedTopics.has(section.id);
    breadcrumb.textContent = `English / Grade 12 / ${section.unit} / ${section.title}`;
    readingTime.textContent = `About ${estimatedMinutes} min · Source pages ${section.pages}`;
    renderTopicSelector();

    article.innerHTML = `
      <article class="notes-topic-article">
        <header class="notes-topic-header">
          <div class="notes-article-meta">
            <span class="badge">${nav.escapeHtml(section.unit)}</span>
            <span class="topic-meta">Source: supplied Grade 12 note · pp. ${nav.escapeHtml(section.pages)}</span>
          </div>
          <h2 class="lesson-title">${nav.escapeHtml(section.title)}</h2>
          <p class="notes-topic-intro">${nav.escapeHtml(section.intro)}</p>
          <div class="notes-topic-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-notes-listen ${sound && sound.canSpeak() ? "" : "disabled"}>
              ${sound && sound.canSpeak() ? "Listen to lesson" : "Speech unavailable"}
            </button>
            <button type="button" class="btn btn-ghost btn-sm" data-notes-complete aria-pressed="${complete}">
              ${complete ? "Studied · Mark again" : "Mark as studied"}
            </button>
          </div>
        </header>

        <nav class="notes-toc" aria-label="On this topic">
          <strong>On this topic</strong>
          <a href="#notes-objectives">Objectives</a>
          <a href="#notes-explanation">Explanation</a>
          ${section.analogyTypes ? '<a href="#notes-analogy-types">Analogy types</a>' : ""}
          <a href="#notes-example">Worked example</a>
          ${section.practice ? '<a href="#notes-analogy-practice">Practice 1–50</a>' : ""}
          <a href="#notes-practice">Self-check</a>
          <a href="#notes-source">Source excerpt</a>
        </nav>

        ${listCard("Learning objectives", section.objectives, "notes-objectives-card")}
        <section class="notes-card notes-prerequisite-card">
          <span class="notes-card-eyebrow">Before you begin</span>
          <h3>Prerequisite knowledge</h3>
          <p>${nav.escapeHtml(section.prerequisites)}</p>
        </section>

        <div id="notes-explanation" class="notes-explanation-grid">
          ${section.sections.map((item, sectionIndex) => `
            <section id="notes-subsection-${sectionIndex + 1}" class="notes-card notes-explanation-card">
              <span class="notes-card-index">${String(sectionIndex + 1).padStart(2, "0")}</span>
              <h3>${nav.escapeHtml(item.title)}</h3>
              <p>${nav.escapeHtml(item.text)}</p>
            </section>
          `).join("")}
        </div>

        <div id="notes-example">${renderWorkedExample(section.workedExample)}</div>
        ${section.analogyTypes ? renderAnalogyTypes(section.analogyTypes) : ""}
        ${section.practice ? renderAnalogyPractice(section.practice) : ""}
        <div class="notes-guidance-grid">
          ${listCard("Common mistakes", section.commonMistakes, "notes-mistakes-card")}
          ${listCard("Examination strategy", section.examTips, "notes-exam-tip-card")}
        </div>
        <section class="notes-card notes-summary-card">
          <span class="notes-card-eyebrow">Key takeaways</span>
          <h3>Summary</h3>
          <p>${nav.escapeHtml(section.summary)}</p>
        </section>
        <details id="notes-practice" class="notes-card notes-self-check">
          <summary>Self-check: ${nav.escapeHtml(section.selfCheck.question)}</summary>
          <div class="notes-self-check-answer">
            <p><strong>Answer:</strong> ${nav.escapeHtml(section.selfCheck.answer)}</p>
            <p>${nav.escapeHtml(section.selfCheck.explanation)}</p>
          </div>
        </details>
        <details id="notes-source" class="notes-card notes-source-details">
          <summary>Original source excerpt · Grade 12 note, pp. ${nav.escapeHtml(section.pages)}</summary>
          <div class="notes-source-items">${section.items.length
            ? section.items.map(formatItem).join("")
            : '<p class="lesson-prose">No extractable source text was matched to this topic. See the original document for the complete page.</p>'}
          </div>
        </details>
        <nav class="notes-topic-navigation" aria-label="Lesson navigation">
          <button type="button" class="btn btn-secondary" data-notes-previous ${index === 0 ? "disabled" : ""}>Previous topic</button>
          <span>Topic ${index + 1} of ${sections.length}</span>
          <button type="button" class="btn btn-primary" data-notes-next ${index === sections.length - 1 ? "disabled" : ""}>Next topic</button>
        </nav>
      </article>
    `;

    const listenButton = article.querySelector("[data-notes-listen]");
    listenButton.addEventListener("click", () => {
      if (!sound) return;
      if (window.speechSynthesis.speaking) {
        sound.stopSpeaking();
        listenButton.textContent = "Listen to lesson";
        statusMessage.textContent = "Read-aloud stopped.";
        return;
      }
      const started = sound.speak(topicSpeechText(section), () => {
        listenButton.textContent = "Listen to lesson";
        statusMessage.textContent = "Read-aloud finished.";
      }, () => {
        listenButton.textContent = "Listen to lesson";
        statusMessage.textContent = "Read-aloud could not be started in this browser.";
      });
      if (!started) {
        statusMessage.textContent = "Read-aloud is not available in this browser.";
        return;
      }
      listenButton.textContent = "Stop listening";
      statusMessage.textContent = `Reading ${section.title} aloud.`;
    });

    const workedQuestionListen = article.querySelector("[data-worked-question-listen]");
    if (workedQuestionListen) {
      workedQuestionListen.addEventListener("click", () => {
        toggleReadAloud(
          `${section.workedExample.question}. Answer choices: ${section.workedExample.given}`,
          "Reading the worked-example question aloud."
        );
      });
    }

    const workedAnswerListen = article.querySelector("[data-worked-answer-listen]");
    if (workedAnswerListen) {
      workedAnswerListen.addEventListener("click", () => {
        toggleReadAloud(
          `The answer is ${section.workedExample.answer}. ${section.workedExample.lesson}`,
          "Reading the worked-example answer aloud."
        );
      });
    }

    if (section.practice) {
      article.querySelectorAll("[data-analogy-answer]").forEach((button) => {
        button.addEventListener("click", () => {
          const question = section.practice[analogyIndex];
          const answer = button.dataset.analogyAnswer;
          analogyAnswers[question.number] = answer;
          if (sound) answer === question.answer ? sound.playCorrect() : sound.playWrong();
          renderSection(activeIndex);
          statusMessage.textContent = answer === question.answer
            ? `Question ${question.number} answered correctly.`
            : `Question ${question.number} answered incorrectly. The correct answer is ${question.answer}.`;
        });
      });

      const analogyListen = article.querySelector("[data-analogy-listen]");
      if (analogyListen) {
        analogyListen.addEventListener("click", () => {
          const question = section.practice[analogyIndex];
          const speechText = `${question.question}. ${Object.entries(question.options).map(([letter, text]) => `Option ${letter}: ${text}`).join(". ")}`;
          toggleReadAloud(`Question ${question.number}. ${speechText}`, `Reading question ${question.number} aloud.`);
        });
      }

      article.querySelectorAll("[data-analogy-option-listen]").forEach((button) => {
        button.addEventListener("click", () => {
          const question = section.practice[analogyIndex];
          const letter = button.dataset.analogyOptionListen;
          toggleReadAloud(`Option ${letter}: ${question.options[letter]}`, `Reading option ${letter} aloud.`);
        });
      });

      const explanationListen = article.querySelector("[data-analogy-explanation-listen]");
      if (explanationListen) {
        explanationListen.addEventListener("click", () => {
          const question = section.practice[analogyIndex];
          const answerText = question.options[question.answer];
          toggleReadAloud(
            `The correct answer is ${question.answer}: ${answerText}. ${question.explanation}`,
            `Reading the answer to question ${question.number} aloud.`
          );
        });
      }

      article.querySelector("[data-analogy-previous]").addEventListener("click", () => {
        if (analogyIndex > 0) {
          analogyIndex -= 1;
          renderSection(activeIndex);
        }
      });
      article.querySelector("[data-analogy-next]").addEventListener("click", () => {
        if (analogyIndex < section.practice.length - 1) {
          analogyIndex += 1;
          renderSection(activeIndex);
        }
      });
    }

    article.querySelector("[data-notes-complete]").addEventListener("click", (event) => {
      if (!progressWritable) {
        statusMessage.textContent = "Notes progress cannot be saved because the existing saved progress could not be read.";
        return;
      }
      const button = event.currentTarget;
      const next = new Set(completedTopics);
      if (next.has(section.id)) next.delete(section.id);
      else next.add(section.id);
      try {
        localStorage.setItem(progressKey, JSON.stringify([...next]));
        completedTopics = next;
        button.setAttribute("aria-pressed", String(completedTopics.has(section.id)));
        button.textContent = completedTopics.has(section.id) ? "Studied · Mark again" : "Mark as studied";
        renderTopicSelector();
        updateProgressSummary();
        statusMessage.textContent = completedTopics.has(section.id) ? "Topic marked as studied." : "Study mark removed.";
      } catch (error) {
        console.error("Failed to save Grade 12 Notes progress.", error);
        statusMessage.textContent = `Notes progress could not be saved: ${error.message}`;
      }
    });

    article.querySelector("[data-notes-previous]").addEventListener("click", () => {
      if (activeIndex > 0) renderSection(activeIndex - 1);
    });
    article.querySelector("[data-notes-next]").addEventListener("click", () => {
      if (activeIndex < sections.length - 1) renderSection(activeIndex + 1);
    });
    updateReadingProgress();
  }

  function applySearch() {
    const query = searchInput.value.trim().toLowerCase();
    if (!query) {
      searchSummary.hidden = true;
      renderTopicSelector();
      renderSection(activeIndex);
      return;
    }

    const matchingIndexes = [];
    sections.forEach((section, index) => {
      if (sectionSearchText(section).includes(query)) {
        matchingIndexes.push(index);
      }
    });

    searchSummary.hidden = false;
    searchSummary.textContent = matchingIndexes.length
      ? `${matchingIndexes.length} matching topic${matchingIndexes.length === 1 ? "" : "s"}`
      : "No topics match this search.";
    renderTopicSelector(matchingIndexes);
    if (matchingIndexes.length && !matchingIndexes.includes(activeIndex)) renderSection(matchingIndexes[0]);
  }

  topicSelect.addEventListener("change", () => {
    const nextIndex = sections.findIndex((section) => section.id === topicSelect.value);
    if (nextIndex < 0) return;
    searchInput.value = "";
    searchSummary.hidden = true;
    renderTopicSelector();
    renderSection(nextIndex);
  });
  searchInput.addEventListener("input", applySearch);
  window.addEventListener("scroll", updateReadingProgress, { passive: true });
  window.addEventListener("resize", updateReadingProgress);
  renderTopicSelector();
  renderSection(0);
  updateProgressSummary();
});
