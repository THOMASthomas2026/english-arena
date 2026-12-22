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

test("Study Library publishes all five original teacher files", () => {
  assert.equal(studyLibrary.materials.length, 5);
  for (const material of studyLibrary.materials) {
    assert.ok(material.file, `${material.id} should have an original file link`);
    const absoluteFile = path.resolve(root, "pages", material.file);
    assert.ok(fs.existsSync(absoluteFile), `${material.id} file should exist: ${absoluteFile}`);
  }
});
