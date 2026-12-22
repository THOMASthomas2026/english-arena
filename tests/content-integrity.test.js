"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const stats = JSON.parse(fs.readFileSync(path.join(root, "data", "content-stats.json"), "utf8"));
const studyLibrary = JSON.parse(fs.readFileSync(path.join(root, "data", "study-library.json"), "utf8"));

test("verified content inventory contains the published question counts", () => {
  assert.equal(stats.questionBanks.english.records, 362);
  assert.equal(stats.questionBanks.english.uniquePrompts, 362);
  assert.equal(stats.questionBanks.aptitude.records, 100);
  assert.equal(stats.questionBanks.aptitude.uniquePrompts, 100);
  assert.equal(stats.questionBanks.english.sources.verbalAnalogies, 50);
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
  assert.ok(studyLibrary.materials.every((material) => Array.isArray(material.actions) && material.actions.length > 0));
  assert.ok(studyLibrary.materials.every((material) => !material.file && !material.sourceFiles && !material.reader));
  assert.equal(studyLibrary.learningPaths.length, 7);
  assert.deepEqual(studyLibrary.learningPaths.map((path) => path.id), ["exam", "notes", "grammar", "vocabulary", "reading", "conversation", "aptitude"]);
  assert.ok(studyLibrary.learningPaths.every((path) => path.actions.every((action) => /^[-a-z]+\.html(?:\?|$)/.test(action.href))));
});
