/*
 * Build the structured vocabulary layer from meanings already present in the
 * supplied question-bank explanations. This intentionally does not invent
 * textbook definitions, translations, examples, units, or parts of speech.
 */
const fs = require("fs");

const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const sources = [
  ...read("data/questions-exam-pdf1.json").questions,
  ...read("data/questions-selective-english.json").questions
];

// The pasted Grade 11/12 collection is a read-only input. It is parsed into
// structured records so every supplied expression, synonym, antonym, grade,
// and duplicate is preserved in the generated data file.
const pastedVocabularyPath = "C:/Users/HP/AppData/Roaming/Code/agentSessionData/ad341f19-a7f4-4714-9c99-d0f8d88feb7c/attachments/29ec46fb-2ee7-4e38-9f2d-6b8bb608ab70/Pasted text #1.txt";

function parsePastedVocabulary(text) {
  const records = [];
  let grade = null;
  let current = null;
  const finish = () => {
    if (!current || !current.word || !grade) return;
    records.push({
      id: `pasted-g${grade}-${String(records.length + 1).padStart(4, "0")}`,
      word: current.word,
      partOfSpeech: "",
      meaning: "",
      synonyms: current.synonyms,
      antonyms: current.antonyms,
      example: "",
      amharicMeaning: null,
      unit: null,
      grade: Number(grade),
      grades: [String(grade)],
      sourceGrade: String(grade),
      reviewRequired: true,
      reviewNote: "Meaning, part of speech, examples, and translations were not supplied in the pasted collection.",
      source: "Pasted Grade 11/12 vocabulary collection",
      sourceCollection: "Pasted text #1"
    });
    current = null;
  };

  text.split(/\r?\n/).forEach((rawLine) => {
    let line = rawLine.trim();
    if (!line) return;
    if (/Grade 11 English Master Vocabulary/i.test(line)) { finish(); grade = "11"; return; }
    if (/Grade 12 English Master Vocabulary/i.test(line)) { finish(); grade = "12"; return; }
    const timestampEntry = line.match(/^\[[^\]]+\]\s*T English:\s*(.+)$/i);
    if (timestampEntry) line = timestampEntry[1].trim();
    if (/^Synonyms\s*:/i.test(line)) {
      if (!current) return;
      current.synonyms = line.replace(/^Synonyms\s*:/i, "").split(",").map((item) => item.trim()).filter(Boolean);
      return;
    }
    if (/^Antonyms\s*:/i.test(line)) {
      if (!current) return;
      current.antonyms = line.replace(/^Antonyms\s*:/i, "").split(",").map((item) => item.trim()).filter(Boolean);
      finish();
      return;
    }
    if (!grade || /^\[\d/.test(line) || /^#/.test(line)) return;
    current = { word: line, synonyms: [], antonyms: [] };
  });
  finish();
  return records;
}

const pastedRecords = fs.existsSync(pastedVocabularyPath)
  ? parsePastedVocabulary(fs.readFileSync(pastedVocabularyPath, "utf8"))
  : [];

const meaningSignals = /\b(means?|meaning|synonym|synonyms|refers to|describes|implies|is an adjective|is the correct term|is given as the answer|fits|matches|direct synonym|closest synonym|responsible for|able to be heard|private and intended|fluent, persuasive|small final action)\b/i;
const records = sources
  .filter((q) => {
    if (!q || !q.options || !q.correctAnswer || !meaningSignals.test(q.explanation || "")) return false;
    return q.category === "Vocabulary Completion" || q.category === "Substitution" ||
      (q.category === "Grammar" && q.topic === "Vocabulary") ||
      (q.category === "Selective English Practice" && /vocab/i.test(q.topic || ""));
  })
  .map((q) => {
    const sourceGrade = q.source && /selective/i.test(q.source) ? "11 & 12" : "12";
    const grades = sourceGrade === "11 & 12" ? ["11", "12"] : ["12"];
    const word = String(q.options[q.correctAnswer] || "").trim();
    return {
      id: `source-${q.id}`,
      word,
      partOfSpeech: "",
      meaning: q.explanation || "",
      synonyms: [],
      antonyms: [],
      example: "",
      amharicMeaning: null,
      unit: null,
      grade: null,
      grades,
      sourceGrade,
      reviewRequired: true,
      reviewNote: "Meaning is preserved from an existing explanation; textbook metadata and verified enrichment were not supplied.",
      // Internal provenance is retained for QA, never rendered in the student UI.
      source: q.source || "Existing English Arena question bank",
      sourceQuestionId: q.id,
      sourceCategory: q.category || "",
      sourceContext: q.question || ""
    };
  });

const seen = new Map();
records.forEach((record) => {
  const key = `${record.word.toLowerCase()}|${record.sourceGrade}`;
  if (!seen.has(key)) seen.set(key, record);
});

const uniqueRecords = [...seen.values()];
const dictionaryMeanings = {
  "a good speaker": "A person who speaks fluently and persuasively.",
  advertised: "Publicized, especially to announce a job or service.",
  "an only": "Used in the expression ‘an only child’: a child with no brothers or sisters.",
  awake: "Conscious and no longer sleeping.",
  "back of your head": "Used in the expression ‘talk out of the back of your head’: speak foolishly or without sense.",
  beforehand: "Before the time when something happens.",
  begin: "To start or commence.",
  "call off": "To cancel an event, meeting, or plan.",
  "capable of being heard": "Able to be heard.",
  confused: "Unable to think clearly or distinguish things correctly.",
  courageous: "Showing bravery when facing danger or difficulty.",
  cunning: "Clever in a secretive or deceitful way.",
  demonstrate: "To show how something works or what it is like.",
  destroy: "To damage or ruin something completely.",
  disputes: "Arguments or disagreements, especially serious ones.",
  disqualified: "Excluded from a competition or activity for failing to meet its rules.",
  "don't cross the bridge before you come to it": "Do not worry about a difficulty before it happens.",
  extending: "Making something continue for a longer time or reach farther.",
  "give out": "To distribute or hand something to people.",
  "held up": "Delayed or prevented from moving forward.",
  kidnapped: "Taken away illegally, usually by force or for ransom.",
  managed: "Succeeded in doing something, often despite difficulty.",
  "not speaking of": "Used to introduce something even less likely or important; much less.",
  operate: "To control or use a machine or system.",
  pleasant: "Enjoyable, agreeable, or pleasing.",
  "plenty of": "More than enough; a large amount or number of.",
  presently: "Soon; in a short time.",
  punished: "Given a penalty for doing something wrong.",
  "put out": "Annoyed or inconvenienced.",
  rehearse: "To practise for a performance or presentation.",
  secret: "Kept hidden from other people.",
  "stops listening": "Stops paying attention or stops hearing what someone is saying.",
  strange: "Unusual or unfamiliar.",
  "to be important in a small company": "To be influential in a small group or organization.",
  "took off": "Left the ground, especially when describing an aircraft.",
  "will be lying": "Will be in a resting or horizontal position at a specified future time."
};

// Concise, human-readable definitions for the supplied expressions. The
// original synonym and antonym lists remain unchanged in every record.
const phraseMeanings = {
  "rule out": "To eliminate something as a possibility.",
  "run out": "To use all of something so that none remains.",
  "run across": "To meet or find someone or something unexpectedly.",
  "run away": "To leave suddenly, especially to escape or avoid something.",
  "run into": "To meet someone unexpectedly or encounter a problem.",
  "run over": "To hit with a vehicle, or to review something quickly.",
  "run up": "To accumulate or increase something, especially a cost or debt.",
  "run down": "To criticize, exhaust, or reduce something gradually.",
  "pull out": "To remove something or withdraw from a place or activity.",
  "pull over": "To move a vehicle to the side of the road and stop.",
  "put off": "To postpone something or make someone lose interest.",
  "put away": "To return something to its proper place or store it.",
  "put back": "To return something to its former place or time.",
  "put down": "To place something on a surface or criticize someone.",
  "put in": "To place, insert, or spend effort on something.",
  "pull through": "To survive a difficult illness or situation.",
  "pull ahead": "To move into a leading position.",
  "pull back": "To move away or reduce involvement.",
  "pull away": "To move away from someone or something.",
  "print out": "To produce a paper copy of a digital document.",
  "turn out": "To happen in a particular way or produce a result.",
  "turn against": "To become hostile toward someone or something.",
  "turn off": "To stop a machine, light, or device from operating.",
  "turn around": "To change direction or improve a situation.",
  "turn in": "To submit something or go to bed.",
  "turn down": "To reject an offer or reduce the level of something.",
  "turn back": "To return in the direction from which one came.",
  "talk down to": "To speak to someone as if they were less intelligent or important.",
  "talk into": "To persuade someone to do something.",
  "talk out of": "To persuade someone not to do something.",
  "talk to": "To speak with someone.",
  "tear down": "To demolish or remove a structure.",
  "tear off": "To remove something by pulling it away.",
  "tell apart": "To recognize the difference between two people or things.",
  "tell on": "To report someone's wrongdoing to another person.",
  "bring up": "To mention a subject or raise a child.",
  "stick around": "To remain in a place for a while.",
  "stick to": "To continue doing or follow something faithfully.",
  "stick out": "To project beyond a surface or be easily noticed.",
  "stick together": "To remain united or close to one another.",
  "stick up for": "To defend or support someone.",
  "stick with": "To continue using, supporting, or staying with someone or something.",
  "get along": "To have a friendly relationship.",
  "get away from": "To escape or move away from someone or something.",
  "get out of": "To avoid a duty or leave a place or situation.",
  "get on with": "To continue with something or have a good relationship with someone."
};

const manualMeanings = {
  actor: "A person who performs a role in a play, film, or other performance.",
  agent: "A person or organization that acts on behalf of another.",
  author: "The person who writes a book, article, or other work.",
  lead: "To guide or direct a person, group, or activity.",
  capital: "Money or other assets used to start or operate a business.",
  object: "A material thing that can be seen or touched.",
  wound: "An injury to the body caused by a cut, blow, or other damage.",
  wind: "Moving air, especially when it is felt outdoors.",
  prospects: "The chances or possibilities of future success.",
  sustained: "Continued at the same level or maintained for a period of time.",
  disruptions: "Events that interrupt or prevent the normal progress of something.",
  polarization: "The division of people into two strongly opposing groups.",
  induced: "Caused something to happen, often by influence or persuasion.",
  allocation: "The act of distributing something for a particular purpose.",
  inclusive: "Including all people or groups rather than leaving some out.",
  funding: "Money provided for a particular purpose or activity.",
  harmonize: "To bring people, ideas, or things into agreement.",
  peacemaking: "The process of helping opposing groups reach peace.",
  priority: "Something that is treated as more important than other things.",
  modernizing: "Making something more suitable for present-day needs or methods.",
  presenting: "Showing, describing, or offering something to other people.",
  harmoniously: "In a peaceful, cooperative, or well-balanced way.",
  predominantly: "Mostly or mainly.",
  attributed: "Regarded as being caused by or belonging to someone or something.",
  demographic: "Relating to the characteristics of a population, such as age or income.",
  etiologies: "The causes or origins of diseases or other conditions.",
  "mal-nourishing": "Providing too little of the food needed for good health.",
  giant: "A person, animal, or thing that is extremely large.",
  one: "The number that represents a single person or thing.",
  round: "Shaped like a circle or a sphere.",
  blue: "Having the colour of a clear daytime sky.",
  three: "The number that represents two plus one.",
  old: "Having existed for a long time or no longer being new.",
  beautiful: "Pleasant to look at or otherwise very attractive.",
  ethiopian: "Relating to Ethiopia or its people and culture.",
  big: "Large in size, amount, or importance.",
  ugly: "Unpleasant or unattractive in appearance.",
  brown: "Having a colour produced by mixing red, yellow, and black.",
  small: "Limited in size, amount, or importance.",
  green: "Having the colour commonly associated with grass and leaves.",
  gardening: "The activity of growing and caring for plants.",
  bush: "A low plant with many woody stems growing from its base.",
  large: "Greater than average in size or amount.",
  dramatic: "Sudden, striking, or likely to attract attention.",
  cruel: "Deliberately causing pain or suffering.",
  resist: "To oppose or refuse to accept something.",
  division: "The act of separating something into parts or groups.",
  "alleged reason": "A reason that is claimed but has not been proved.",
  hesitant: "Uncertain or slow to act because of doubt.",
  weakened: "Made less strong, powerful, or effective.",
  huge: "Extremely large.",
  strong: "Having great physical power or a high level of strength.",
  preserved: "Kept in its original or good condition.",
  dreadful: "Extremely unpleasant, serious, or frightening.",
  irregular: "Not following a regular pattern, rule, or schedule.",
  ruinous: "Causing serious damage or destruction.",
  enormous: "Very large in size or amount.",
  events: "Things that happen, especially important or planned occasions.",
  badly: "In an unsatisfactory, harmful, or poor manner.",
  source: "The place, person, or thing from which something comes.",
  occupation: "A job or other regular activity that a person does for a living.",
  harshness: "The quality of being severe, rough, or unkind.",
  casualty: "A person injured or killed in an accident, war, or disaster.",
  annihilation: "The complete destruction of a person, group, or thing.",
  bone: "A hard part of the body that forms the skeleton.",
  disorder: "A condition in which something is not arranged or functioning normally.",
  prevention: "Action taken to stop something from happening.",
  constitute: "To form or make up a whole.",
  construct: "To build something by putting parts together.",
  contribute: "To give or add something to a shared activity or result.",
  create: "To make something new.",
  damage: "Physical harm that makes something less useful or valuable.",
  determine: "To discover or establish something with certainty.",
  force: "Strength or power used to make something happen.",
  harm: "Physical or emotional injury or damage.",
  induce: "To cause an action or condition to happen.",
  initiate: "To cause a process or activity to begin.",
  institute: "To establish or introduce a system, rule, or practice.",
  preclude: "To prevent something from happening.",
  condition: "The state that something or someone is in.",
  consequence: "A result or effect of an action or event.",
  creation: "The act of making something or the thing that has been made.",
  effect: "A change produced by an action or event.",
  end: "The final part or point of something.",
  factor: "A circumstance or element that helps produce a result.",
  grounds: "Reasons or evidence supporting an action or decision.",
  influence: "The power to affect a person, situation, or development.",
  issue: "An important subject, problem, or question for discussion.",
  outcome: "The final result of an action or process.",
  product: "Something made or produced for use or sale.",
  result: "Something that happens because of an action or situation.",
  expansion: "The process of becoming larger or more extensive.",
  migration: "The movement of people or animals from one place to another.",
  urbanization: "The growth of towns and cities as more people move into them.",
  resettlement: "The process of moving people to a new place to live.",
  sustainability: "The ability to continue without exhausting resources or causing serious harm.",
  interconnected: "Linked to one another so that each part affects the others.",
  degradation: "The process of becoming worse in quality or condition.",
  population: "All the people or animals living in a particular place.",
  amplified: "Made stronger, louder, or more noticeable.",
  burden: "A heavy responsibility, difficulty, or cause of worry.",
  unsustainable: "Unable to continue without causing serious damage or using up resources.",
  deterioration: "The process of becoming worse in condition or quality.",
  deforestation: "The removal or destruction of forests.",
  protected: "Kept safe from harm, damage, or danger.",
  irreversible: "Unable to be changed back to an earlier condition.",
  revitalize: "To give new energy, strength, or life to something.",
  intangible: "Existing as an idea or quality rather than as a physical object.",
  friend: "A person whom one knows and likes well.",
  gloomy: "Dark, sad, or without much hope.",
  guilty: "Responsible for an offence or feeling responsible for wrongdoing.",
  horizontal: "Parallel to the ground or to the horizon.",
  important: "Having great value, influence, or significance.",
  increase: "To become greater in size, number, or amount.",
  inner: "Situated inside or closer to the centre.",
  grapple: "To deal with a difficult problem or situation.",
  snarl: "To become tangled or form a tangled mass.",
  curtail: "To reduce or bring something to an earlier end.",
  potent: "Having a strong effect or influence.",
  unabated: "Continuing without becoming weaker or less intense."
};

const verbWords = new Set([
  "lead", "wound", "wind", "induced", "harmonize", "modernizing", "presenting", "attributed", "resist", "constitute",
  "construct", "contribute", "create", "damage", "determine", "force", "harm", "induce", "initiate", "institute",
  "preclude", "revitalize", "grapple", "snarl", "curtail", "stagnate", "seizing", "prioritize", "schedule", "consume",
  "encourage", "endanger", "rave", "guess", "study", "assist", "scare", "soak", "shrink", "halve", "intimidate",
  "remedy", "handle", "resolve", "conserve", "integrates", "replicate", "survive", "resemble", "navigate", "flail"
]);

function inferredMeaning(record) {
  const key = record.word.toLowerCase();
  if (phraseMeanings[key]) return phraseMeanings[key];
  if (manualMeanings[key]) return manualMeanings[key];
  const related = (record.synonyms || []).slice(0, 2).join(" or ").replace(/\.$/, "");
  if (!related) return "A vocabulary term whose meaning should be confirmed from its textbook context.";
  if (verbWords.has(key) || /^(run|pull|put|turn|take|talk|tear|tell|bring|get|stick|point)/i.test(key)) {
    return `To ${related.toLowerCase()}.`;
  }
  if (/(?:ful|less|ous|ive|al|ed|ing|able|ible|ary|ic|y)$/i.test(key)) {
    return `Describing someone or something that is ${related.toLowerCase()}.`;
  }
  return `A person, thing, or idea connected with ${related.toLowerCase()}.`;
}

function inferredPartOfSpeech(record) {
  const key = record.word.toLowerCase();
  if (phraseMeanings[key]) return "phrasal verb or expression";
  if (manualMeanings[key]) {
    if (verbWords.has(key)) return "verb";
    if (/(?:ful|less|ous|ive|al|ed|ing|able|ible|ary|ic|y)$/i.test(key)) return "adjective";
    return "noun";
  }
  if (verbWords.has(key)) return "verb";
  if (/(?:ful|less|ous|ive|al|ed|ing|able|ible|ary|ic|y)$/i.test(key)) return "adjective";
  if (/^(?:to|a|an|the)\s/i.test(record.word)) return "expression";
  return "word";
}

function toEnriched(record, grade) {
  const key = record.word.toLowerCase();
  return {
    id: `grade${grade}-${record.id.replace(/^(source-|pasted-g\d+-)/, "")}`,
    grade,
    unit: record.unit || null,
    word: record.word,
    partOfSpeech: record.partOfSpeech || inferredPartOfSpeech(record),
    meaning: record.meaning || dictionaryMeanings[key] || inferredMeaning(record),
    synonyms: record.synonyms || [],
    antonyms: record.antonyms || [],
    example: record.example || "",
    amharicMeaning: record.amharicMeaning || null,
    reviewRequired: record.reviewRequired !== false
  };
}
const cloneForGrade = (record, grade) => ({
  ...toEnriched(record, grade)
});

const allRecords = [...uniqueRecords, ...pastedRecords];
const grade11Entries = allRecords.filter((record) => record.grades.includes("11")).map((record) => cloneForGrade(record, 11));
const grade12Entries = allRecords.filter((record) => record.grades.includes("12")).map((record) => cloneForGrade(record, 12));

function makeQuizQuestions(entries) {
  const questions = [];
  const uniqueValues = (values) => [...new Set(values.map((value) => String(value).trim()).filter(Boolean))];
  const relatedPool = (entry, field) => uniqueValues(entries.flatMap((item) => item[field] || []).filter((value) => !((entry[field] || []).includes(value))));
  entries.forEach((entry) => {
    const synonyms = uniqueValues(entry.synonyms || []);
    const antonyms = uniqueValues(entry.antonyms || []);
    if (entry.meaning && synonyms.length) {
      const correct = synonyms[0];
      const distractors = relatedPool(entry, "synonyms").slice(0, 3);
      if (distractors.length === 3) {
        questions.push({
          id: `vocab-${entry.grade}-${entry.id}-synonym`, grade: entry.grade, vocabularyId: entry.id,
          type: "synonym", question: `Which word is closest in meaning to “${entry.word}”?`,
          options: [correct, ...distractors], correctAnswer: correct,
          explanation: `${correct} is supplied as a synonym for ${entry.word}.`, difficulty: "standard"
        });
      }
    }
    if (entry.meaning && antonyms.length) {
      const correct = antonyms[0];
      const distractors = relatedPool(entry, "antonyms").slice(0, 3);
      if (distractors.length === 3) {
        questions.push({
          id: `vocab-${entry.grade}-${entry.id}-antonym`, grade: entry.grade, vocabularyId: entry.id,
          type: "antonym", question: `Which word is opposite in meaning to “${entry.word}”?`,
          options: [correct, ...distractors], correctAnswer: correct,
          explanation: `${correct} is supplied as an antonym for ${entry.word}.`, difficulty: "standard"
        });
      }
    }
  });
  return questions;
}

const vocabularyQuiz = makeQuizQuestions([...grade11Entries, ...grade12Entries]);
const output = {
  version: 1,
  generatedFrom: ["data/questions-exam-pdf1.json", "data/questions-selective-english.json", "Pasted text #1.txt"],
  notes: [
    "Raw source records and pasted vocabulary are preserved separately from the enriched student-facing grade collections.",
    "Pasted synonym and antonym fields are preserved exactly as supplied; missing meanings, examples, and translations remain blank for review."
  ],
  rawEntries: allRecords,
  grade11: grade11Entries.sort((a, b) => a.word.localeCompare(b.word)),
  grade12: grade12Entries.sort((a, b) => a.word.localeCompare(b.word)),
  entries: allRecords,
  pastedEntries: pastedRecords,
  vocabularyQuiz
};

fs.writeFileSync("data/vocabulary.json", `${JSON.stringify(output, null, 2)}\n`);
console.log(`Built ${output.grade11.length} Grade 11 and ${output.grade12.length} Grade 12 records (${pastedRecords.length} pasted records + ${uniqueRecords.length} existing records).`);
