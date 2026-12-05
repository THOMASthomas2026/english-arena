const fs = require("fs");
const path = require("path");

const sourcePath =
  process.argv[2] ||
  String.raw`C:\Users\HP\AppData\Roaming\Code\agentSessionData\111df427-5a82-4de4-93c0-7b7a021e3f96\attachments\ad1d7930-4bb6-4911-af63-f0160d21f601\Pasted text #1.txt`;
const outputPath = path.join(__dirname, "..", "data", "conversation-practice.json");

const text = fs.readFileSync(sourcePath, "utf8");
const categoryRegex = /Category\s+(\d+):\s*([^\r\n]+)/g;
const categories = [];
let match;

while ((match = categoryRegex.exec(text))) {
  categories.push({
    number: Number(match[1]),
    name: match[2].trim(),
    index: match.index
  });
}

const items = [];

categories.forEach((category, categoryIndex) => {
  const sectionStart = category.index;
  const sectionEnd =
    categoryIndex + 1 < categories.length
      ? categories[categoryIndex + 1].index
      : text.length;
  const section = text.slice(sectionStart, sectionEnd);
  const dialogueRegex =
    /^(?:\[.*?\]\s*[A-Za-z]+(?:\s+[A-Za-z]+)*:\s*)?(\d+)\.\s*Selam:\s*(.+?)\r?\nBekalu:\s*(.+)$/gm;
  let dialogue;

  while ((dialogue = dialogueRegex.exec(section))) {
    const answers = dialogue[3]
      .split(/\s*\/\s*/)
      .map((answer) => answer.trim())
      .filter(Boolean);

    items.push({
      id: `conversation_${category.number}_${dialogue[1]}`,
      categoryNum: category.number,
      category: category.name,
      number: Number(dialogue[1]),
      question: dialogue[2].trim(),
      answers
    });
  }
});

categories.forEach((category) => {
  category.count = items.filter(
    (item) => item.categoryNum === category.number
  ).length;
  delete category.index;
});

const data = {
  title: "English Conversation Practice",
  source: "Pasted text #1",
  categories,
  items
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
console.log(`${items.length} conversation prompts generated across ${categories.length} categories.`);
