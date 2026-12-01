const fs = require("fs");
const path = require("path");

const notesA = require("./tutor-notes-a");
const notesB = require("./tutor-notes-b");
const notesC = require("./tutor-notes-c");

const ALL_SPECIFIC_NOTES = { ...notesA, ...notesB, ...notesC };

const dataDir = path.resolve(__dirname, "..", "data");
const docsDir = path.resolve(__dirname, "..", "docs");
const pdf1Path = path.join(dataDir, "questions-exam-pdf1.json");
const pdf2Path = path.join(dataDir, "questions-grammar-pdf2.json");
const flagsPath = path.join(dataDir, "source-flags.json");

const SOURCE_FLAGS = {
  pdf1_015:
    "Printed source key lists A ('the cinema nor'), though standard English uses 'either the cinema or' (Option C) after negative 'hardly ever'.",
  pdf1_051:
    "Printed source key lists C ('skin of your teeth'), whereas 'talking out of the back of your head' (Option B) is the standard idiom for talking nonsense.",
  pdf1_055b:
    "Numbering note: in the original exam booklet, Question 56 is followed by a duplicate number 55 before continuing to 57.",
  pdf1_067:
    "Original booklet lists options A–D only (omitting choice letter E compared to adjacent items).",
  pdf1_076:
    "Original key prints 'Answer: E. has been around since 1952', which corresponds to Option D ('has been around since 1952').",
  pdf1_077:
    "Appears after Passage 3 in the source booklet even though it is a standalone echo-agreement grammar question.",
  pdf1_079:
    "Printed source key states 'B 3,4,2,1,5', while Option B is '4,2,5,3,1' and the chronological picnic sequence is Option D ('2,4,3,5,1')."
};

const TOPIC_RULES = {
  "Degrees of Comparison": "Comparatives ('-er / more ... than') compare two items; superlatives ('the -est / most ...') compare three or more and may be emphasized with 'by far'.",
  "Gerunds and Infinitives": "Prepositions ('of', 'from', 'accustomed to') take V-ing gerunds; verbs like 'decide' take 'to + V1'; 'let/make + object' take bare V1.",
  Tenses: "Match tense to time anchors: future time clauses ('when', 'as soon as') use simple present; 'since + past' takes present perfect; 'by + future date' takes future perfect.",
  "Passive Voice": "Passive uses 'be (matching tense) + V3' when the subject receives the action; causative 'have + object + V3' arranges a service.",
  "Sentence Structure": "Question tags reverse clause polarity; 'So/Neither + aux + S' matches helper verbs; opening participles must share the main subject; negative openers invert aux + S.",
  "Subject-Verb Agreement": "Agree the verb with the true head subject before 'of...' phrases; 'every / neither of' take singular verbs, while 'police' is always plural.",
  Prepositions: "Pair adjectives and verbs with fixed English prepositions ('kind of you', 'relevant to', 'prohibit from + V-ing').",
  "Modal Verbs": "Past deduction/regret uses modal + 'have + V3' ('should have worn', 'needn't have made', 'can't have seen').",
  Quantifiers: "Match countability ('few' plural vs 'a little' uncountable), avoid double negatives after 'without', and pair 'too + adj + to' vs 'adj + enough + to'.",
  Conditionals: "Type 1 uses 'if/unless/so long as + V1'; Type 3 uses 'if + had + V3 -> would have + V3'; past regrets use 'wish + had + V3' or 'high time + V2'.",
  "Reported Speech": "Indirect questions keep Statement Order (Subject + Verb); commands use 'not to + V1'; universal scientific truths stay in simple present.",
  "Relative Clauses": "Use 'whose' for possession, 'who' for people after commas (never 'that'), and 'which' after prepositions ('on which').",
  Articles: "Choose 'a' vs 'an' by opening pronunciation sound (/y/ in 'European' -> 'a'; silent 'h' in 'hour' -> 'an'), and 'to the left/right' in directions."
};

function buildDetails(q) {
  const note = ALL_SPECIFIC_NOTES[q.id];
  if (!note || !note.whyCorrect || !note.whyOthersWrong) {
    throw new Error(`Missing specific tutor explanation for question ID: ${q.id}`);
  }

  let ruleOrConcept = TOPIC_RULES[q.topic] || "";
  if (q.category === "Substitution") {
    ruleOrConcept = "Context Synonym / Idiom Substitution: choose the expression matching both the exact meaning and grammatical role in the sentence.";
  } else if (q.category === "Vocabulary Completion" && q.topic === "Vocabulary") {
    ruleOrConcept = "Contextual Vocabulary & Collocation: match word meaning, phrasal particle, or fixed verb-noun pairing to the sentence clue.";
  } else if (q.category === "Paragraph Coherence") {
    ruleOrConcept = "Paragraph Coherence: start with the topic-introducing sentence (without undefined pronouns), then follow time and logical connectors.";
  } else if (q.category === "Reading Comprehension") {
    ruleOrConcept = "Evidence-Based Comprehension: verify answers directly from the passage text and reject unsupported or exaggerated options.";
  } else if (q.category === "Communicative Activities") {
    ruleOrConcept = "Dialogue Coherence: connect the line before and after the blank using pronoun, tense, and situational cues.";
  } else if (q.category === "Writing" && !ruleOrConcept) {
    ruleOrConcept = "Writing & Usage Principles: match formal letter purpose, essay type definition, or clear word usage to the prompt.";
  }

  const details = {
    whyCorrect: note.whyCorrect,
    ruleOrConcept,
    whyOthersWrong: note.whyOthersWrong
  };

  if (Array.isArray(note.examples) && note.examples.length > 0) {
    details.examples = note.examples;
  }
  if (note.memoryTip) {
    details.memoryTip = note.memoryTip;
  }
  details.isGeneratedNote = true;
  return details;
}

function enrichFile(filePath) {
  const doc = JSON.parse(fs.readFileSync(filePath, "utf8"));
  doc.questions = doc.questions.map((q) => {
    const next = { ...q, explanationDetails: buildDetails(q) };
    if (SOURCE_FLAGS[q.id]) {
      next.sourceFlag = SOURCE_FLAGS[q.id];
    }
    return next;
  });
  fs.writeFileSync(filePath, JSON.stringify(doc, null, 2) + "\n", "utf8");
  return doc.questions;
}

const q1 = enrichFile(pdf1Path);
const q2 = enrichFile(pdf2Path);
const all = [...q1, ...q2];

// Verify zero duplicate whyOthersWrong strings across all 159 questions
const seenWhyOthers = new Set();
let duplicateCount = 0;
all.forEach((q) => {
  const key = q.explanationDetails.whyOthersWrong;
  if (seenWhyOthers.has(key)) duplicateCount += 1;
  seenWhyOthers.add(key);
});
if (duplicateCount > 0) {
  throw new Error(`Found ${duplicateCount} duplicate whyOthersWrong strings!`);
}

// Generate Explanation Coverage Audit Report
const flagsDoc = JSON.parse(fs.readFileSync(flagsPath, "utf8"));
const flaggedItems = all.filter((q) => Boolean(q.sourceFlag));
const questionableKeys = flaggedItems.filter((q) => ["pdf1_015", "pdf1_051", "pdf1_079"].includes(q.id));
const incompleteItems = all.filter(
  (q) => !q.explanationDetails || !q.explanationDetails.whyCorrect || !q.explanationDetails.whyOthersWrong
);

if (!fs.existsSync(docsDir)) fs.mkdirSync(docsDir, { recursive: true });
const reportLines = [
  "# English Arena — Question Bank Explanation Coverage Audit Report",
  "",
  `- **Total Questions Audited**: ${all.length} (${q1.length} Grade 12 Self-Test + ${q2.length} Grade 9–12 Grammar Module)`,
  `- **Questions with Complete Structured Explanations**: ${all.length - incompleteItems.length} / ${all.length}`,
  `- **Questions with Incomplete Explanations**: ${incompleteItems.length}`,
  `- **Questions Flagged for Source Verification**: ${flaggedItems.length} question items (plus ${flagsDoc.flags.length} total PDF-level source notes)`,
  `- **Questions with Questionable / Disputed Printed Keys**: ${questionableKeys.length} (\`pdf1_015\`, \`pdf1_051\`, \`pdf1_079\`)`,
  `- **Duplicate Explanation Check**: 0 duplicate distractor analyses across all ${all.length} questions`,
  "",
  "## Flagged Items Requiring Source Verification",
  ...flaggedItems.map((q) => `- **${q.id}** (${q.category} · #${q.originalQuestionNumber}): ${q.sourceFlag}`),
  ""
];
fs.writeFileSync(path.join(docsDir, "EXPLANATION_AUDIT_REPORT.md"), reportLines.join("\n"), "utf8");

console.log(`Enriched ${q1.length} PDF1 + ${q2.length} PDF2 questions (${all.length} total). Audit report generated.`);
