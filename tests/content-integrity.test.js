"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const stats = JSON.parse(fs.readFileSync(path.join(root, "data", "content-stats.json"), "utf8"));
const studyLibrary = JSON.parse(fs.readFileSync(path.join(root, "data", "study-library.json"), "utf8"));

test("verified content inventory contains the published question counts", () => {
  assert.equal(stats.questionBanks.english.records, 356);
  assert.equal(stats.questionBanks.english.uniquePrompts, 356);
  assert.equal(stats.questionBanks.aptitude.records, 100);
  assert.equal(stats.questionBanks.aptitude.uniquePrompts, 100);
  assert.equal(stats.questionBanks.english.sources.verbalAnalogies, 50);
  assert.equal(stats.questionBanks.english.sources.grade12EnglishPractice, 45);
  assert.equal(stats.questionBanks.english.sources.grade12EnglishScored, 39);
  assert.equal(stats.questionBanks.english.sources.grade12EnglishUnscored, 6);
  assert.equal(stats.resources.conversationPrompts, 61);
});

test("published question banks contain no invalid or duplicate records", () => {
  for (const bank of Object.values(stats.validation)) {
    assert.deepEqual(bank.invalidRecords, []);
    assert.deepEqual(bank.duplicateIds, []);
    assert.deepEqual(bank.missingExplanations, []);
  }
});

test("Study Library publishes exactly the five supplied PDF resources", () => {
  assert.equal(studyLibrary.materials.length, 5);
  assert.equal(new Set(studyLibrary.materials.map((material) => material.id)).size, 5);
  assert.deepEqual(studyLibrary.materials.map((material) => material.title), [
    "22.pdf",
    "11.pdf",
    "160 Basic English conversations.pdf",
    "Basic English for Beginners 2019.pdf",
    "Eng ans SAT Entrance Exam 2015-2017.pdf"
  ]);
  assert.ok(studyLibrary.materials.every((material) => material.format === "PDF"));
  const sourceLabels = studyLibrary.materials
    .flatMap((material) => material.sourceFiles || [])
    .map((source) => source.label);
  for (const filename of [
    "22.pdf",
    "11.pdf",
    "160 Basic English conversations.pdf",
    "Eng ans SAT Entrance Exam 2015-2017.pdf",
    "Basic English for Beginners 2019.pdf"
  ]) {
    assert.ok(sourceLabels.some((label) => label.includes(filename)), `${filename} should be represented in the library`);
  }
  for (const material of studyLibrary.materials) {
    assert.ok(material.file, `${material.id} should have an original file link`);
    const absoluteFile = path.resolve(root, "pages", material.file);
    assert.ok(fs.existsSync(absoluteFile), `${material.id} file should exist: ${absoluteFile}`);
    for (const source of material.sourceFiles || []) {
      assert.ok(fs.existsSync(path.resolve(root, "pages", source.file)), `${source.label} should exist`);
    }
  }
});
