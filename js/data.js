// Asynchronous JSON data loader with file:// fallback for English Arena
window.EnglishArena = window.EnglishArena || {};

window.EnglishArena.data = (() => {
  let cache = null;
  let loadPromise = null;

  async function fetchJSON(relativePath) {
    const response = await fetch(relativePath, { cache: "no-cache" });
    if (!response.ok) {
      throw new Error(`Failed to load ${relativePath} (${response.status})`);
    }
    return response.json();
  }

  async function load(basePath = "..") {
    if (cache) return cache;
    if (loadPromise) return loadPromise;

    loadPromise = (async () => {
      try {
        if (window.location.protocol === "file:") {
          throw new Error("Local file protocol uses fallback bundle");
        }
        const [contentMap, flagsDoc, lessonsDoc, readingDoc, pdf1Doc, pdf2Doc, selectiveEnglishDoc, vocabularyDoc, teacherAnalogiesDoc, satEntranceDoc] =
          await Promise.all([
            fetchJSON(`${basePath}/data/content-map.json`),
            fetchJSON(`${basePath}/data/source-flags.json`),
            fetchJSON(`${basePath}/data/grammar-lessons.json`),
            fetchJSON(`${basePath}/data/reading-passages.json`),
            fetchJSON(`${basePath}/data/questions-exam-pdf1.json`),
            fetchJSON(`${basePath}/data/questions-grammar-pdf2.json`),
            fetchJSON(`${basePath}/data/questions-selective-english.json`),
            fetchJSON(`${basePath}/data/vocabulary.json`),
            fetchJSON(`${basePath}/data/grade12-verbal-analogies.json`),
            fetchJSON(`${basePath}/data/library-sat-entrance-2015-2017.json`)
          ]);

        cache = normalize({
          contentMap,
          sourceFlags: flagsDoc.flags || [],
          lessons: lessonsDoc.lessons || [],
          reading: readingDoc,
          examPdf1: pdf1Doc.questions || [],
          grammarPdf2: pdf2Doc.questions || [],
          selectiveEnglish: selectiveEnglishDoc.questions || [],
          teacherAnalogies: teacherAnalogiesDoc.questions || [],
          satEntrance: satEntranceDoc.questions || [],
          vocabulary: vocabularyDoc
        });
      } catch (err) {
        const bundle = window.EnglishArena.DATA_BUNDLE;
        if (!bundle) {
          throw err;
        }
        cache = normalize(bundle);
      }
      return cache;
    })();

    return loadPromise;
  }

  function normalize(raw) {
    const teacherAnalogies = (raw.teacherAnalogies || []).map((q) => ({
      ...q,
      id: q.id || `teacher_analogy_${q.number}`,
      source: q.source || "For-grade-12-Note.docx",
      originalQuestionNumber: q.originalQuestionNumber || q.number,
      category: q.category || "Teacher Note · Verbal Analogies",
      topic: q.topic || q.type || "Verbal Analogies",
      correctAnswer: q.correctAnswer || q.answer
    }));
    const satEntrance = (raw.satEntrance || []).map((q) => ({
      ...q,
      source: q.source || "Eng ans SAT Entrance Exam 2015-2017.pdf",
      category: q.category || "Entrance & SAT",
      topic: q.topic || q.section || "Entrance & SAT",
      originalQuestionNumber: q.originalQuestionNumber || q.number
    }));
    const allQuestions = [
      ...satEntrance,
      ...(raw.examPdf1 || []),
      ...(raw.grammarPdf2 || []),
      ...(raw.selectiveEnglish || []),
      ...teacherAnalogies
    ];
    const questionsById = new Map();
    allQuestions.forEach((q) => questionsById.set(q.id, q));

    const passagesById = new Map();
    ((raw.reading && raw.reading.passages) || []).forEach((p) =>
      passagesById.set(p.id, p)
    );

    const categories = Array.from(new Set(allQuestions.map((q) => q.category)));
    const topics = Array.from(new Set(allQuestions.map((q) => q.topic)));

    return {
      contentMap: raw.contentMap,
      sourceFlags: raw.sourceFlags || [],
      lessons: raw.lessons || [],
      reading: raw.reading || { passages: [], essayNotes: null },
      passagesById,
      examPdf1: raw.examPdf1 || [],
      grammarPdf2: raw.grammarPdf2 || [],
      selectiveEnglish: raw.selectiveEnglish || [],
      teacherAnalogies,
      satEntrance,
      vocabulary: Array.isArray(raw.vocabulary)
        ? raw.vocabulary
        : [
            ...((raw.vocabulary && raw.vocabulary.grade11) || []),
            ...((raw.vocabulary && raw.vocabulary.grade12) || [])
          ],
      vocabularyByGrade: {
        "11": (raw.vocabulary && raw.vocabulary.grade11) || [],
        "12": (raw.vocabulary && raw.vocabulary.grade12) || []
      },
      vocabularyQuiz: (raw.vocabulary && raw.vocabulary.vocabularyQuiz) || [],
      allQuestions,
      questionsById,
      categories,
      topics
    };
  }

  return { load };
})();
