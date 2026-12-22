document.addEventListener("DOMContentLoaded", async () => {
  const { nav, storage } = window.EnglishArena;
  const user = nav.init("library", "Study Library");
  if (!user) return;
  const pathGrid = document.getElementById("library-path-grid");
  const sourceGrid = document.getElementById("library-source-grid");
  const search = document.getElementById("library-search");
  const filter = document.getElementById("library-category-filter");
  const status = document.getElementById("library-status");
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  let library;

  try {
    const response = await fetch("../data/study-library.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("Unable to load the Study Library");
    library = await response.json();
  } catch (error) {
    status.textContent = "The Study Library could not be loaded. Please refresh and try again.";
    return;
  }

  const paths = library.learningPaths || [];
  const categories = [{ id: "all", label: "All experiences" }, ...new Map(paths.map((path) => [path.type, { id: path.type, label: path.typeLabel }])).values()];
  filter.innerHTML = categories.map((category) => `<option value="${escapeHtml(category.id)}">${escapeHtml(category.label)}</option>`).join("");

  function renderPaths() {
    const query = search.value.trim().toLowerCase();
    const type = filter.value;
    const visible = paths.filter((path) => {
      const haystack = [path.title, path.description, path.typeLabel, ...(path.tags || [])].join(" ").toLowerCase();
      return (type === "all" || path.type === type) && (!query || haystack.includes(query));
    });
    pathGrid.innerHTML = visible.length ? visible.map((path) => `
      <article class="library-path-card surface-card"><div class="library-path-topline"><span class="library-path-icon" aria-hidden="true">${escapeHtml(path.icon)}</span><span class="badge">${escapeHtml(path.typeLabel)}</span></div><h3>${escapeHtml(path.title)}</h3><p>${escapeHtml(path.description)}</p><div class="library-path-actions">${path.actions.map((action) => `<a class="btn ${action.primary ? "btn-primary" : "btn-secondary"} btn-sm" href="${escapeHtml(action.href)}">${escapeHtml(action.label)}</a>`).join("")}</div></article>`).join("") : `<div class="library-empty surface-card"><strong>No learning experience matches that search.</strong><span>Try another topic or choose all experiences.</span></div>`;
    status.textContent = `${visible.length} of ${paths.length} learning experiences shown`;
    document.getElementById("library-path-count").textContent = `${paths.length} connected experiences`;
  }

  sourceGrid.innerHTML = library.materials.map((material) => `<article class="library-source-card"><div class="library-source-name"><span class="library-source-mark" aria-hidden="true">${escapeHtml(material.mark)}</span><div><h3>${escapeHtml(material.title)}</h3><p>${escapeHtml(material.description)}</p></div></div><div class="library-topic-list">${material.topics.map((topic) => `<span>${escapeHtml(topic)}</span>`).join("")}</div><div class="library-source-actions">${material.actions.map((action) => `<a class="btn btn-ghost btn-xs" href="${escapeHtml(action.href)}">${escapeHtml(action.label)}</a>`).join("")}</div></article>`).join("");
  const progressStrip = document.getElementById("library-progress-strip");
  if (progressStrip) {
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
  search.addEventListener("input", renderPaths);
  filter.addEventListener("change", renderPaths);
  renderPaths();
  storage.recordLibraryActivity({ resourceId: "study-library-hub", type: "resource-open" });
});
