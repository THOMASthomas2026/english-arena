"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const stats = JSON.parse(fs.readFileSync(path.join(root, "data", "content-stats.json"), "utf8"));
const studyLibrary = JSON.parse(fs.readFileSync(path.join(root, "data", "study-library.json"), "utf8"));

test("verified content inventory contains the published question counts", () => {
  assert.equal(stats.questionBanks.english.records, 604);
  assert.equal(stats.questionBanks.english.uniquePrompts, 604);
  assert.equal(stats.questionBanks.aptitude.records, 100);
  assert.equal(stats.questionBanks.aptitude.uniquePrompts, 100);
  assert.equal(stats.questionBanks.english.sources.verbalAnalogies, 50);
  assert.equal(stats.questionBanks.english.sources.satEntrance, 242);
  assert.equal(stats.questionBanks.english.sources.grade12EnglishPractice, 45);
  assert.equal(stats.questionBanks.english.sources.grade12EnglishScored, 45);
  assert.equal(stats.questionBanks.english.sources.grade12EnglishUnscored, 0);
  assert.equal(stats.resources.conversationPrompts, 61);
});

test("published question banks contain no invalid or duplicate records", () => {
  for (const bank of Object.values(stats.validation)) {
    assert.deepEqual(bank.invalidRecords, []);
    assert.deepEqual(bank.duplicateIds, []);
    assert.deepEqual(bank.missingExplanations, []);
  }
});

test("Study Library publishes five source records and connected learning experiences", () => {
  assert.equal(studyLibrary.materials.length, 5);
  assert.equal(new Set(studyLibrary.materials.map((material) => material.id)).size, 5);
  assert.deepEqual(studyLibrary.materials.map((material) => material.title), [
    "333.pdf",
    "11.pdf",
    "Eng ans SAT Entrance Exam 2015-2017.pdf",
    "160 Basic English conversations.pdf",
    "Basic English for Beginners 2019.pdf"
  ]);
  assert.ok(studyLibrary.materials.every((material) => !material.file && !material.sourceFiles && !material.reader));
  assert.ok(studyLibrary.materials.every((material) => ["exam", "notes", "grammar", "vocabulary", "reading", "conversation", "aptitude"].includes(material.categoryId)));
  assert.equal(studyLibrary.learningPaths.length, 7);
  assert.deepEqual(studyLibrary.learningPaths.map((p) => p.id), ["exam", "notes", "grammar", "vocabulary", "reading", "conversation", "aptitude"]);
  assert.ok(studyLibrary.learningPaths.every((p) => !p.actions && typeof p.actionLabel === "string" && p.actionLabel.length > 0));
});

test("Extracted Entrance & SAT bank contains 242 valid unique questions", () => {
  const sat = JSON.parse(fs.readFileSync(path.join(root, "data", "library-sat-entrance-2015-2017.json"), "utf8"));
  assert.equal(sat.questions.length, 242);
  const ids = new Set();
  for (const q of sat.questions) {
    assert.ok(q.id && !ids.has(q.id), `Duplicate or missing id: ${q.id}`);
    ids.add(q.id);
    assert.ok(typeof q.question === "string" && q.question.length >= 12);
    assert.ok(["A", "B", "C", "D"].includes(q.correctAnswer));
    assert.ok(q.options && ["A", "B", "C", "D"].every((k) => typeof q.options[k] === "string" && q.options[k].length >= 1));
    assert.ok(typeof q.explanation === "string" && q.explanation.length >= 10);
  }
});

test("Grade 12 Notes includes the Reading Comprehension unit", () => {
  const notesHtml = fs.readFileSync(path.join(root, "pages", "notes.html"), "utf8");
  const notesScript = fs.readFileSync(path.join(root, "js", "notes.js"), "utf8");
  assert.match(notesHtml, /js\/data\.js/);
  assert.match(notesScript, /id: "reading-comprehension"/);
  assert.match(notesScript, /data\/reading-passages\.json/);
  assert.match(notesScript, /data-notes-reading-answer/);
});

test("temporarily unavailable review destinations are not exposed in the UI", () => {
  const files = ["pages/dashboard.html", "pages/about.html", "pages/quiz.html", "js/nav.js", "js/dashboard.js"];
  for (const file of files) {
    const content = fs.readFileSync(path.join(root, file), "utf8").replace(/<!--[\s\S]*?-->/g, "");
    assert.doesNotMatch(content, /Mistake Review|Saved Questions|quiz\.html\?mode=(mistakes|bookmarks)/);
  }
});

test("Study Library Notes and Reading sources have real structured content", () => {
  const notes = JSON.parse(fs.readFileSync(path.join(root, "data", "grade12-notes.json"), "utf8"));
  const reading = JSON.parse(fs.readFileSync(path.join(root, "data", "reading-passages.json"), "utf8"));
  assert.equal(notes.topics.length, 17);
  assert.ok(notes.topics.every((topic) => topic.id && topic.unit && topic.intro && Array.isArray(topic.sections) && topic.sections.length > 0));
  assert.equal(reading.passages.length, 3);
  assert.ok(reading.passages.every((passage) => passage.title && passage.text && passage.questionIds.length > 0));
  const libraryScript = fs.readFileSync(path.join(root, "js", "library.js"), "utf8");
  assert.match(libraryScript, /noteTitles/);
  assert.match(libraryScript, /sec\.text/);
  assert.match(libraryScript, /passage\.questionIds/);
  assert.match(libraryScript, /const beginnerAnswers = \[/);
  assert.match(libraryScript, /data-bp-answer/);
  assert.match(libraryScript, /Show answer/);
  assert.doesNotMatch(libraryScript, /\[meaning\]|\[nickname\]|\[teacher's name\]|\[subject\]|\[reason\]/);
  assert.match(libraryScript, /lesson\.grammarRule/);
  assert.match(libraryScript, /lesson\.importantNotes/);
});

test("mathematical content has one shared dynamic typesetting layer", () => {
  const mathRenderer = fs.readFileSync(path.join(root, "js", "math-render.js"), "utf8");
  assert.match(mathRenderer, /mathjax@3\/es5\/tex-mml-chtml\.js/);
  assert.match(mathRenderer, /inlineMath/);
  assert.match(mathRenderer, /displayMath/);
  assert.match(mathRenderer, /typeset: false/);
  assert.match(mathRenderer, /MutationObserver/);
  assert.match(mathRenderer, /\\\\frac/);
  for (const page of ["library.html", "quiz.html", "aptitude.html", "notes.html", "grammar.html", "reading.html"]) {
    const html = fs.readFileSync(path.join(root, "pages", page), "utf8");
    assert.match(html, /math-render\.js/);
  }
});
