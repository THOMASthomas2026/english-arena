document.addEventListener("DOMContentLoaded", async () => {
  const { nav, storage } = window.EnglishArena;
  const user = nav.init("conversation", "Conversation Studio");
  if (!user) return;

  const topicSelect = document.getElementById("conversation-topic");
  const countEl = document.getElementById("conversation-count");
  const card = document.getElementById("conversation-card");
  const progressFill = document.getElementById("conversation-progress-fill");
  const previous = document.getElementById("conversation-previous");
  const next = document.getElementById("conversation-next");
  const practice = document.getElementById("conversation-practice");
  const beginnerPrompts = document.getElementById("beginner-prompts");
  const roleplayResponse = document.getElementById("roleplay-response");
  const roleplayStatus = document.getElementById("roleplay-status");
  const listenAll = document.getElementById("conversation-listen-all");

  const repairText = (value) => String(value || "");
  const escapeHtml = (value) => repairText(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
  const responseParts = (value) => String(value || "")
    .split(/\s*\/\/\s*|\s{2,}/)
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const speak = (text) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = .88;
    window.speechSynthesis.speak(utterance);
  };

  let conversations = [];
  let beginnerText = "";
  try {
    const [conversationResponse, beginnerResponse] = await Promise.all([
      fetch("../data/basic-conversations.json"),
      fetch("../data/basic-english-beginners-extracted.txt")
    ]);
    const rawConversations = await conversationResponse.json();
    conversations = rawConversations
      .filter((item) => !/source item|answer line/i.test(`${item.prompt} ${item.response}`))
      .map((item) => ({ ...item, responseParts: responseParts(item.response) }));
    beginnerText = await beginnerResponse.text();
  } catch (error) {
    card.innerHTML = "<p>Conversation materials could not be loaded. Please refresh and try again.</p>";
    return;
  }

  storage.recordLibraryActivity({ resourceId: "conversations", type: "practice-start" });
  const studentKey = user.studentId || "default";
  const PRACTICED_KEY = `english_arena_conv_practiced_${studentKey}`;
  const ROLEPLAY_KEY = `english_arena_conv_roleplay_${studentKey}`;
  const loadPracticed = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(PRACTICED_KEY) || "[]");
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch (error) {
      return new Set();
    }
  };
  const savePracticed = (set) => {
    try {
      localStorage.setItem(PRACTICED_KEY, JSON.stringify(Array.from(set)));
    } catch (error) {
      // Ignore storage quota errors
    }
  };
  try {
    const savedNote = localStorage.getItem(ROLEPLAY_KEY);
    if (savedNote && roleplayResponse) roleplayResponse.value = savedNote;
  } catch (error) {
    // Ignore storage read errors
  }

  let topic = "all";
  let index = 0;
  const practiced = loadPracticed();

  function visibleConversations() {
    return topic === "all" ? conversations : conversations.filter((item) => item.topic === topic);
  }

  function renderTopics() {
    const topics = ["all", ...new Set(conversations.map((item) => item.topic))];
    topicSelect.innerHTML = topics.map((item) => {
      const count = item === "all" ? conversations.length : conversations.filter((entry) => entry.topic === item).length;
      const label = item === "all" ? "All conversations" : item;
      return `<option value="${escapeHtml(item)}">${escapeHtml(label)} · ${count} prompts</option>`;
    }).join("");
    topicSelect.value = topic;
  }

  function renderCard() {
    const list = visibleConversations();
    if (!list.length) return;
    index = Math.max(0, Math.min(index, list.length - 1));
    const item = list[index];
    const key = `${item.topic}-${item.number}`;
    const isPracticed = practiced.has(key);
    countEl.textContent = `Prompt ${index + 1} of ${list.length}`;
    progressFill.style.width = `${((index + 1) / list.length) * 100}%`;
    previous.disabled = index === 0;
    next.disabled = index >= list.length - 1;
    card.innerHTML = `
      <div class="conversation-card-kicker">${escapeHtml(item.topic)} · Source prompt ${item.number}</div>
      <div class="conversation-turn conversation-turn-prompt"><span>Student prompt</span><p>${escapeHtml(item.prompt)}</p><button class="btn btn-ghost btn-sm" type="button" data-speak="prompt">Listen</button></div>
      <div class="conversation-turn conversation-turn-response"><span>Natural answer examples</span><div data-model-response><ul class="conversation-model-list">${(item.responseParts || [item.response]).map((part) => `<li>${escapeHtml(part)}</li>`).join("")}</ul></div><div class="conversation-turn-actions"><button class="btn btn-ghost btn-sm" type="button" data-toggle-response aria-pressed="false">Hide examples</button><button class="btn btn-ghost btn-sm" type="button" data-speak="response">Listen</button></div></div>
      <div class="conversation-coaching"><strong>Practice cue</strong><span>Answer first in your own words. Then listen to the model and notice the useful expression.</span></div>
      <div class="conversation-practice-state" aria-live="polite">${isPracticed ? "✓ Practiced (saved to your profile)" : "Not practiced yet"}</div>`;
    card.querySelector('[data-speak="prompt"]').addEventListener("click", () => speak(item.prompt));
    card.querySelector('[data-speak="response"]').addEventListener("click", () => speak((item.responseParts || [item.response]).join(". ")));
    card.querySelector("[data-toggle-response]").addEventListener("click", (event) => {
      const response = card.querySelector("[data-model-response]");
      response.hidden = !response.hidden;
      event.currentTarget.textContent = response.hidden ? "Show model" : "Hide model";
      event.currentTarget.setAttribute("aria-pressed", String(response.hidden));
    });
    if (listenAll) {
      listenAll.onclick = () => speak(`${item.prompt}. ${(item.responseParts || [item.response]).join(". ")}`);
    }
    practice.textContent = isPracticed ? "Practiced" : "Mark practiced";
    practice.disabled = isPracticed;
  }

  topicSelect.addEventListener("change", () => { topic = topicSelect.value; index = 0; renderCard(); });
  previous.addEventListener("click", () => { if (index > 0) { index -= 1; renderCard(); } });
  next.addEventListener("click", () => { if (index < visibleConversations().length - 1) { index += 1; renderCard(); } });
  practice.addEventListener("click", () => {
    const item = visibleConversations()[index];
    practiced.add(`${item.topic}-${item.number}`);
    savePracticed(practiced);
    storage.recordLibraryActivity({ resourceId: "conversations", type: "conversation-practice" });
    renderCard();
  });
  document.getElementById("roleplay-listen").addEventListener("click", () => speak(roleplayResponse.value));
  document.getElementById("roleplay-save").addEventListener("click", () => {
    const value = roleplayResponse.value.trim();
    if (!value) { roleplayStatus.textContent = "Write a response first."; return; }
    try {
      localStorage.setItem(ROLEPLAY_KEY, value);
    } catch (error) {
      roleplayStatus.textContent = "Unable to save note on this device right now.";
      return;
    }
    storage.recordLibraryActivity({ resourceId: "conversations", topicId: "role-play", type: "topic-complete" });
    roleplayStatus.textContent = "Your practice note is saved to your student profile on this device.";
  });

  const promptLines = beginnerText.split(/\r?\n/)
    .map((line) => line.replace(/^[^A-Za-z?]+/, "").trim())
    .filter((line) => line.includes("?") && line.length < 180)
    .slice(0, 24);
  const beginnerAnswers = [
    "My nickname is [your nickname].",
    "My name means [explain the meaning of your name].",
    "My hometown is [your hometown]. It is a [quiet/beautiful/growing] place.",
    "I come from [your town or country].",
    "I am living in [your current town or neighborhood] now.",
    "I have lived there for [number] years.",
    "I can speak [languages you speak].",
    "My mother tongue is [your first language].",
    "No, I am not an only child. I have [number] brothers and sisters.",
    "I have [number] brothers and [number] sisters.",
    "My father's name is [your father's name].",
    "My mother's name is [your mother's name].",
    "My father is a [job/profession].",
    "My mother is a [job/profession].",
    "There are [number] people in my family.",
    "I am the [eldest/youngest/middle] child in my family.",
    "My best friend is [name]. We enjoy [shared activity] together.",
    "My role model is [person] because [reason].",
    "[Person] inspires me most because [reason].",
    "I help my family by [household task or responsibility].",
    "My favorite subject is [subject] because [reason].",
    "I find [subject] difficult, but I am improving by practising regularly.",
    "My favorite teacher is [teacher's name] because [reason].",
    "I like my school because it gives me a friendly place to learn and grow."
  ];
  beginnerPrompts.innerHTML = promptLines.map((prompt, promptIndex) => `
    <article class="beginner-prompt-card">
      <div class="beginner-prompt-heading"><span>${promptIndex + 1}</span><strong>${escapeHtml(prompt)}</strong></div>
      <div class="beginner-prompt-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-beginner-listen="${promptIndex}">Listen</button>
        <button type="button" class="btn btn-secondary btn-sm" data-beginner-answer="${promptIndex}" aria-expanded="false">Show answer</button>
      </div>
      <p class="beginner-prompt-answer" data-beginner-answer-text="${promptIndex}" hidden><strong>Model answer:</strong> ${escapeHtml(beginnerAnswers[promptIndex] || "Answer in your own words and include one supporting detail.")}</p>
    </article>
  `).join("");
  beginnerPrompts.querySelectorAll("[data-beginner-listen]").forEach((button) => button.addEventListener("click", () => speak(promptLines[Number(button.dataset.beginnerListen)])));
  beginnerPrompts.querySelectorAll("[data-beginner-answer]").forEach((button) => button.addEventListener("click", () => {
    const answer = beginnerPrompts.querySelector(`[data-beginner-answer-text="${button.dataset.beginnerAnswer}"]`);
    const isHidden = answer.hidden;
    answer.hidden = !isHidden;
    button.textContent = isHidden ? "Hide answer" : "Show answer";
    button.setAttribute("aria-expanded", String(isHidden));
  }));

  renderTopics();
  renderCard();
});
