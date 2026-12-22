"use strict";

const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const dataDir = path.join(root, "data");

function readJson(fileName) {
  return JSON.parse(fs.readFileSync(path.join(dataDir, fileName), "utf8"));
}

function questionList(fileName) {
  const value = readJson(fileName);
  return Array.isArray(value) ? value : value.questions || [];
}

function normalizeQuestion(question, index, source) {
  return {
    ...question,
    id: question.id || `${source.replace(/[^a-z0-9]+/gi, "-")}-${question.number || index + 1}`,
    source
  };
}

function inspectQuestions(fileName) {
  const source = fileName.replace(/\.json$/i, "");
  const questions = questionList(fileName).map((question, index) => normalizeQuestion(question, index, source));
  const ids = new Set();
  const text = new Set();
  const invalid = [];
  const duplicateIds = [];
  const missingExplanations = [];

  questions.forEach((question, index) => {
    if (ids.has(question.id)) duplicateIds.push(question.id);
    ids.add(question.id);
    const prompt = String(question.question || "").trim().replace(/\s+/g, " ");
    if (prompt) text.add(prompt.toLowerCase());
    if (!prompt || !question.options || !Object.keys(question.options).length || !String(question.correctAnswer || question.answer || "").trim()) {
      invalid.push(index + 1);
    }
    if (!String(question.explanation || "").trim()) missingExplanations.push(index + 1);
  });

  return {
    records: questions.length,
    uniqueIds: ids.size,
    uniquePrompts: text.size,
    invalidRecords: invalid,
    duplicateIds,
    missingExplanations
  };
}

function uniqueValidItems(items, fields) {
  const keys = new Set();
  items.forEach((item) => {
    const values = fields.map((field) => String(item[field] || "").trim().replace(/\s+/g, " "));
    if (!values.some(Boolean)) return;
    keys.add(values.join("|").toLowerCase());
  });
  return keys.size;
}

const exam = inspectQuestions("questions-exam-pdf1.json");
const grammar = inspectQuestions("questions-grammar-pdf2.json");
const selective = inspectQuestions("questions-selective-english.json");
const analogies = inspectQuestions("grade12-verbal-analogies.json");
const satEntrance = inspectQuestions("library-sat-entrance-2015-2017.json");
const aptitude = inspectQuestions("aptitude-original-questions.json");
const conversations = questionList("basic-conversations.json");
const vocabulary = readJson("vocabulary.json");
const notes = readJson("grade12-notes.json");
const lessons = readJson("grammar-lessons.json");
const aptitudeTopics = new Set(
  questionList("aptitude-original-questions.json")
    .map((question) => String(question.topic || question.category || "").trim())
    .filter(Boolean)
).size;
const grade12NoteSections = (notes.topics || []).reduce(
  (total, topic) => total + (Array.isArray(topic.sections) ? topic.sections.length : 0),
  0
);
const grade12NoteText = noteTextForStats();
const grade12EnglishStart = grade12NoteText.indexOf("16.The teacher spoke");
const grade12EnglishPracticeQuestions = grade12EnglishStart < 0
  ? 0
  : Array.from(grade12NoteText.slice(grade12EnglishStart).matchAll(/^(?:1[6-9]|[2-5][0-9]|60)\.\s*/gm)).length;
const grade12AnswerKey = readJson("grade12-english-practice-key.json").answers || {};
const grade12EnglishScoredQuestions = Object.values(grade12AnswerKey).filter(
  (entry) => entry && entry.correctAnswer && entry.explanation
).length;

function noteTextForStats() {
  return fs.readFileSync(path.join(dataDir, "grade12-note.txt"), "utf8");
}

const englishBanks = [satEntrance, exam, grammar, selective, analogies];
const stats = {
  generatedAt: new Date().toISOString(),
  questionBanks: {
    english: {
      records: englishBanks.reduce((sum, bank) => sum + bank.records, 0) + grade12EnglishScoredQuestions,
      uniquePrompts: new Set([
        ...questionList("library-sat-entrance-2015-2017.json"),
        ...questionList("questions-exam-pdf1.json"),
        ...questionList("questions-grammar-pdf2.json"),
        ...questionList("questions-selective-english.json"),
        ...questionList("grade12-verbal-analogies.json")
      ].map((question) => String(question.question || "").trim().replace(/\s+/g, " ").toLowerCase()).filter(Boolean)).size + grade12EnglishScoredQuestions,
      sources: {
        entranceExam: exam.records,
        satEntrance: satEntrance.records,
        grammar: grammar.records,
        selectiveEnglish: selective.records,
        verbalAnalogies: analogies.records,
        grade12EnglishPractice: grade12EnglishPracticeQuestions,
        grade12EnglishScored: grade12EnglishScoredQuestions,
        grade12EnglishUnscored: grade12EnglishPracticeQuestions - grade12EnglishScoredQuestions
      }
    },
    aptitude: {
      records: aptitude.records,
      uniquePrompts: aptitude.uniquePrompts,
      topics: aptitudeTopics
    }
  },
  resources: {
    vocabularyEntries: uniqueValidItems([...(vocabulary.grade11 || []), ...(vocabulary.grade12 || [])], ["word"]),
    vocabularyPracticeItems: uniqueValidItems(vocabulary.vocabularyQuiz || [], ["question", "word"]),
    grammarLessons: (lessons.lessons || []).length,
    grade12NoteTopics: (notes.topics || []).length,
    grade12NoteSections,
    readingPassages: (readJson("reading-passages.json").passages || []).length,
    conversationPrompts: uniqueValidItems(conversations, ["prompt"])
  },
  validation: { satEntrance, exam, grammar, selective, analogies, aptitude }
};

const invalidSources = Object.entries(stats.validation).filter(([, value]) => value.invalidRecords.length || value.duplicateIds.length || value.missingExplanations.length);
if (invalidSources.length) {
  console.error(JSON.stringify({ error: "Content integrity checks failed", invalidSources }, null, 2));
  process.exitCode = 1;
} else {
  fs.writeFileSync(path.join(dataDir, "content-stats.json"), `${JSON.stringify(stats, null, 2)}\n`, "utf8");
  console.log(JSON.stringify(stats, null, 2));
}
