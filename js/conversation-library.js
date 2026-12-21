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

  const repairText = (value) => String(value || "")
    .replace(/â€™/g, "’").replace(/â€œ/g, "“").replace(/â€/g, "”")
    .replace(/â€“/g, "–").replace(/â€”/g, "—").replace(/â€¦/g, "…")
    .replace(/Â/g, "");
  const escapeHtml = (value) => repairText(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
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
    conversations = await conversationResponse.json();
    beginnerText = await beginnerResponse.text();
  } catch (error) {
    card.innerHTML = "<p>Conversation materials could not be loaded. Please refresh and try again.</p>";
    return;
  }

  storage.recordLibraryActivity({ resourceId: "conversations", type: "practice-start" });
  let topic = "all";
  let index = 0;
  const practiced = new Set();

  function visibleConversations() {
    return topic === "all" ? conversations : conversations.filter((item) => item.topic === topic);
  }

  function renderTopics() {
    const topics = ["all", ...new Set(conversations.map((item) => item.topic))];
    topicSelect.innerHTML = topics.map((item) => `<option value="${escapeHtml(item)}">${item === "all" ? "All conversation prompts" : escapeHtml(item)}</option>`).join("");
    topicSelect.value = topic;
  }

  function renderCard() {
    const list = visibleConversations();
    if (!list.length) return;
    index = Math.max(0, Math.min(index, list.length - 1));
    const item = list[index];
    const key = `${item.topic}-${item.number}`;
    countEl.textContent = `Prompt ${index + 1} of ${list.length}`;
    progressFill.style.width = `${((index + 1) / list.length) * 100}%`;
    card.innerHTML = `
      <div class="conversation-card-kicker">${escapeHtml(item.topic)} · Source prompt ${item.number}</div>
      <div class="conversation-turn conversation-turn-prompt"><span>Student prompt</span><p>${escapeHtml(item.prompt)}</p><button class="btn btn-ghost btn-sm" type="button" data-speak="prompt">Listen</button></div>
      <div class="conversation-turn conversation-turn-response"><span>Teacher-provided model response</span><p data-model-response>${escapeHtml(item.response || "No model response was printed for this numbered item.")}</p><div class="conversation-turn-actions"><button class="btn btn-ghost btn-sm" type="button" data-toggle-response aria-pressed="false">Hide model</button><button class="btn btn-ghost btn-sm" type="button" data-speak="response">Listen</button></div></div>
      <div class="conversation-coaching"><strong>Practice cue</strong><span>Answer first in your own words. Then listen to the model and notice the useful expression.</span></div>
      <div class="conversation-practice-state" aria-live="polite">${practiced.has(key) ? "Practiced in this session" : "Not marked yet"}</div>`;
    card.querySelector('[data-speak="prompt"]').addEventListener("click", () => speak(item.prompt));
    card.querySelector('[data-speak="response"]').addEventListener("click", () => speak(item.response));
    card.querySelector("[data-toggle-response]").addEventListener("click", (event) => {
      const response = card.querySelector("[data-model-response]");
      response.hidden = !response.hidden;
      event.currentTarget.textContent = response.hidden ? "Show model" : "Hide model";
      event.currentTarget.setAttribute("aria-pressed", String(response.hidden));
    });
    if (listenAll) {
      listenAll.onclick = () => speak(`${item.prompt}. ${item.response}`);
    }
    practice.textContent = practiced.has(key) ? "Practiced" : "Mark practiced";
    practice.disabled = practiced.has(key);
  }

  topicSelect.addEventListener("change", () => { topic = topicSelect.value; index = 0; renderCard(); });
  previous.addEventListener("click", () => { index -= 1; renderCard(); });
  next.addEventListener("click", () => { index += 1; renderCard(); });
  practice.addEventListener("click", () => {
    const item = visibleConversations()[index];
    practiced.add(`${item.topic}-${item.number}`);
    storage.recordLibraryActivity({ resourceId: "conversations", type: "conversation-practice" });
    renderCard();
  });
  document.getElementById("roleplay-listen").addEventListener("click", () => speak(roleplayResponse.value));
  document.getElementById("roleplay-save").addEventListener("click", () => {
    const value = roleplayResponse.value.trim();
    if (!value) { roleplayStatus.textContent = "Write a response first."; return; }
    storage.recordLibraryActivity({ resourceId: "conversations", topicId: "role-play", type: "topic-complete" });
    roleplayStatus.textContent = "Your practice note is saved for this student profile.";
  });

  const promptLines = beginnerText.split(/\r?\n/)
    .map((line) => line.replace(/^[^A-Za-z?]+/, "").trim())
    .filter((line) => line.includes("?") && line.length < 180)
    .slice(0, 24);
  beginnerPrompts.innerHTML = promptLines.map((prompt, promptIndex) => `<button type="button" class="beginner-prompt" data-beginner-prompt="${promptIndex}"><span>${promptIndex + 1}</span><strong>${escapeHtml(prompt)}</strong><em>Listen</em></button>`).join("");
  beginnerPrompts.querySelectorAll("[data-beginner-prompt]").forEach((button) => button.addEventListener("click", () => speak(promptLines[Number(button.dataset.beginnerPrompt)])));

  renderTopics();
  renderCard();
});
