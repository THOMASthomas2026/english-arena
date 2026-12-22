const fs = require("fs");
const path = require("path");

const dataDir = path.resolve(__dirname, "..", "data");
const outPath = path.resolve(__dirname, "..", "js", "data-bundle.js");

const bundle = {
  contentMap: JSON.parse(fs.readFileSync(path.join(dataDir, "content-map.json"), "utf8")),
  sourceFlags: JSON.parse(fs.readFileSync(path.join(dataDir, "source-flags.json"), "utf8")).flags,
  lessons: JSON.parse(fs.readFileSync(path.join(dataDir, "grammar-lessons.json"), "utf8")).lessons,
  reading: JSON.parse(fs.readFileSync(path.join(dataDir, "reading-passages.json"), "utf8")),
  examPdf1: JSON.parse(fs.readFileSync(path.join(dataDir, "questions-exam-pdf1.json"), "utf8")).questions,
  grammarPdf2: JSON.parse(fs.readFileSync(path.join(dataDir, "questions-grammar-pdf2.json"), "utf8")).questions,
  selectiveEnglish: JSON.parse(fs.readFileSync(path.join(dataDir, "questions-selective-english.json"), "utf8")).questions,
  teacherAnalogies: JSON.parse(fs.readFileSync(path.join(dataDir, "grade12-verbal-analogies.json"), "utf8")).questions,
  satEntrance: JSON.parse(fs.readFileSync(path.join(dataDir, "library-sat-entrance-2015-2017.json"), "utf8")).questions,
  vocabulary: JSON.parse(fs.readFileSync(path.join(dataDir, "vocabulary.json"), "utf8"))
};

const output =
  "// Auto-generated fallback bundle from /data/*.json for file:// compatibility\n" +
  "window.EnglishArena = window.EnglishArena || {};\n" +
  "window.EnglishArena.DATA_BUNDLE = " +
  JSON.stringify(bundle) +
  ";\n";

fs.writeFileSync(outPath, output, "utf8");
console.log(
  `Built data-bundle.js: ${bundle.satEntrance.length} SAT + ${bundle.examPdf1.length} PDF1 + ${bundle.grammarPdf2.length} PDF2 + ${bundle.selectiveEnglish.length} selective English + ${bundle.teacherAnalogies.length} analogy questions, ${bundle.lessons.length} lessons, ${bundle.reading.passages.length} passages.`
);
