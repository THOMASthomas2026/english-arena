document.addEventListener("DOMContentLoaded", async () => {
  const { nav, storage } = window.EnglishArena;
  const user = nav.init("library", "Study Library");
  if (!user) return;

  const grid = document.getElementById("library-grid");
  const search = document.getElementById("library-search");
  const categoryFilter = document.getElementById("library-category-filter");
  const status = document.getElementById("library-status");
  const reader = document.getElementById("library-reader");
  const readerTitle = document.getElementById("reader-title");
  const readerContent = document.getElementById("reader-content");
  let library;
  let activeCategory = "all";

  const escapeHtml = (value) => String(value || "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));

  try {
    const response = await fetch("../data/study-library.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("Unable to load the Study Library");
    library = await response.json();
  } catch (error) {
    status.textContent = "The Study Library could not be loaded. Please refresh and try again.";
    return;
  }

  function renderFilters() {
    categoryFilter.innerHTML = library.categories.map((category) =>
      `<option value="${escapeHtml(category.id)}">${escapeHtml(category.label)}</option>`
    ).join("");
    categoryFilter.value = activeCategory;
  }

  function matches(material, query) {
    const haystack = [material.title, material.sourceTitle, material.description, ...(material.topics || [])]
      .join(" ").toLowerCase();
    return haystack.includes(query.toLowerCase());
  }

  function renderMaterials() {
    const query = search.value.trim();
    const materials = library.materials.filter((material) =>
      (activeCategory === "all" || material.category === activeCategory) && (!query || matches(material, query))
    );
    status.textContent = `${materials.length} of ${library.materials.length} supplied PDF resources shown`;
    grid.innerHTML = materials.length ? materials.map((material) => `
      <article class="library-card surface-card">
        <div class="library-card-topline"><span class="badge">${escapeHtml(material.format)}</span><span>Original source</span></div>
        <h2>${escapeHtml(material.title)}</h2>
        <p>${escapeHtml(material.description)}</p>
        <div class="library-topic-list">${material.topics.map((topic) => `<span>${escapeHtml(topic)}</span>`).join("")}</div>
        <div class="library-card-actions">
          <button type="button" class="btn btn-primary" data-read-material="${escapeHtml(material.id)}">Open PDF</button>
          <a class="btn btn-secondary" href="${escapeHtml(material.file)}" download>${escapeHtml(material.sourceFiles[0].label)}</a>
        </div>
      </article>
    `).join("") : `
      <div class="library-empty surface-card"><strong>No supplied resource matches that search.</strong><span>Try another file name or group.</span></div>
    `;
    grid.querySelectorAll("[data-read-material]").forEach((button) => {
      button.addEventListener("click", () => openReader(library.materials.find((item) => item.id === button.dataset.readMaterial)));
    });
  }

  function openReader(material) {
    if (!material) return;
    storage.recordLibraryActivity({ resourceId: material.id, type: "resource-open" });
    readerTitle.textContent = material.title;
    readerContent.innerHTML = `
      <div class="library-reader-tools">
        <span>Use the PDF controls to navigate and zoom.</span>
        <a href="${escapeHtml(material.file)}" target="_blank" rel="noopener noreferrer">Open in a new tab</a>
        <a href="${escapeHtml(material.file)}" download>Download original</a>
      </div>
      <iframe title="${escapeHtml(material.title)}" src="${escapeHtml(material.file)}"></iframe>`;
    reader.hidden = false;
    document.body.classList.add("library-reader-open");
  }

  function closeReader() {
    reader.hidden = true;
    readerContent.innerHTML = "";
    document.body.classList.remove("library-reader-open");
  }

  categoryFilter.addEventListener("change", () => { activeCategory = categoryFilter.value; renderMaterials(); });
  search.addEventListener("input", renderMaterials);
  reader.querySelectorAll("[data-close-reader]").forEach((element) => element.addEventListener("click", closeReader));
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !reader.hidden) closeReader(); });
  renderFilters();
  renderMaterials();
});
