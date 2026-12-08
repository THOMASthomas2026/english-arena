const fs = require("node:fs");
const path = require("node:path");

const outputPath = path.join(__dirname, "..", "data", "aptitude-original-questions.json");
const questions = [];

function formatNumber(value) {
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toFixed(2)));
}

function seededShuffle(items, seed) {
  const result = [...items];
  let state = seed;
  for (let index = result.length - 1; index > 0; index -= 1) {
    state = (state * 48271) % 2147483647;
    const swapIndex = state % (index + 1);
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function addQuestion(topic, id, question, correct, distractors, explanation) {
  const values = [];
  [correct, ...distractors].forEach((value) => {
    const normalized = String(value);
    if (!values.includes(normalized)) values.push(normalized);
  });
  let offset = 1;
  while (values.length < 4) {
    if (!Number.isFinite(Number(correct))) throw new Error(`Question ${id} has duplicate non-numeric choices.`);
    const fallback = formatNumber(Number(correct) + offset);
    if (!values.includes(fallback)) values.push(fallback);
    offset += 1;
  }
  if (values.length !== 4) throw new Error(`Question ${id} must have four distinct choices.`);

  const ordered = seededShuffle(values, questions.length + 37);
  const correctAnswer = "ABCD"[ordered.indexOf(String(correct))];
  questions.push({
    id,
    category: topic,
    topic,
    question,
    options: Object.fromEntries(ordered.map((value, index) => ["ABCD"[index], value])),
    correctAnswer,
    explanation,
    source: "English Arena original practice set",
    page: "Original"
  });
}

const quantitativeProblems = [
  ["Evaluate (3/4)(48 - 2^3) + 7^2.", 79, "Evaluate the exponent first: 2^3 = 8 and 7^2 = 49. Then (3/4)(40) + 49 = 30 + 49 = 79."],
  ["Evaluate [(5^2 - 3^2)/(5 - 3)] x 4 - 7.", 25, "Use the difference of squares: (25 - 9)/(5 - 3) = 16/2 = 8. Then 8 x 4 - 7 = 25."],
  ["Evaluate sqrt(144) + 3(5^2 - 4^2).", 39, "sqrt(144) = 12 and 5^2 - 4^2 = 25 - 16 = 9. Therefore 12 + 3 x 9 = 39."],
  ["Evaluate (2/3 of 180) - (15% of 240).", 84, "Two-thirds of 180 is 120; 15% of 240 is 36. Subtract: 120 - 36 = 84."],
  ["Evaluate [(7 + 5)^2 - 4^2] / 8.", 16, "Calculate inside the brackets: 12^2 - 16 = 144 - 16 = 128. Divide by 8 to get 16."],
  ["Evaluate 2.5 x 36 - (3/4) x 48.", 54, "2.5 x 36 = 90 and three-quarters of 48 is 36. The difference is 90 - 36 = 54."],
  ["Evaluate [(11^2 - 7^2)/(11 - 7)] + 2^3.", 26, "Factor the difference of squares: (11^2 - 7^2)/(11 - 7) = 11 + 7 = 18. Add 2^3 = 8 to get 26."],
  ["Evaluate (5/6) x 144 + 18^2 / 9.", 156, "Five-sixths of 144 is 120. Also 18^2 / 9 = 324 / 9 = 36. The total is 156."],
  ["Evaluate 2^3(15 - 9) - 5^2.", 23, "Evaluate powers and brackets first: 8 x 6 - 25 = 48 - 25 = 23."],
  ["Evaluate 40% of 375 + (3/5) of 250 - 125.", 175, "40% of 375 is 150 and three-fifths of 250 is 150. Then 150 + 150 - 125 = 175."]
];
quantitativeProblems.forEach(([question, answer, explanation], index) => {
  addQuestion("Quantitative Reasoning", `orig-quant-${String(index + 1).padStart(2, "0")}`, question, answer, [answer + 7, answer - 9, answer * 2], explanation);
});

const percentageProblems = [
  [1200, 15, 8], [1450, 12, 6], [960, 25, 10], [1750, 18, 5], [2400, 22, 7],
  [1320, 16, 9], [2800, 30, 5], [1850, 14, 12], [3200, 27, 8], [2250, 20, 6]
];
percentageProblems.forEach(([price, discountRate, taxRate], index) => {
  const discounted = price * (1 - discountRate / 100);
  const answer = Number((discounted * (1 + taxRate / 100)).toFixed(2));
  addQuestion(
    "Percentages",
    `orig-percent-${String(index + 1).padStart(2, "0")}`,
    `A device costs $${price}. A ${discountRate}% discount is applied, then ${taxRate}% sales tax is added to the discounted price. What is the final price?`,
    `$${formatNumber(answer)}`,
    [`$${formatNumber(price * (1 + (taxRate - discountRate) / 100))}`, `$${formatNumber(price - (price * discountRate / 100) + taxRate)}`, `$${formatNumber(price * (1 - (discountRate + taxRate) / 100))}`],
    `Apply the discount first: $${price} x (1 - ${discountRate}/100) = $${formatNumber(discounted)}. Then apply tax to that amount: $${formatNumber(discounted)} x (1 + ${taxRate}/100) = $${formatNumber(answer)}. The percentage changes are successive, not additive.`
  );
});

const linkedRatioProblems = [
  [3, 5, 2, 7, 20], [2, 7, 3, 5, 18], [4, 9, 3, 8, 12], [5, 8, 4, 7, 15], [3, 4, 5, 6, 14],
  [7, 9, 3, 8, 10], [5, 6, 4, 9, 11], [2, 5, 4, 7, 16], [6, 7, 5, 8, 9], [4, 11, 3, 7, 13]
];
linkedRatioProblems.forEach(([a, b, nextB, c, unit], index) => {
  const commonB = b * nextB;
  const aParts = a * nextB;
  const cParts = c * b;
  const total = (aParts + commonB + cParts) * unit;
  const answer = commonB * unit;
  addQuestion(
    "Ratio and Proportion",
    `orig-ratio-${String(index + 1).padStart(2, "0")}`,
    `Three quantities A, B, and C satisfy A:B = ${a}:${b} and B:C = ${nextB}:${c}. If A + B + C = ${total}, what is B?`,
    answer,
    [aParts * unit, cParts * unit, total - answer],
    `Make the two B parts equal. Multiplying A:B = ${a}:${b} by ${nextB} gives ${aParts}:${commonB}; multiplying B:C = ${nextB}:${c} by ${b} gives ${commonB}:${cParts}. Thus A:B:C = ${aParts}:${commonB}:${cParts}, or ${aParts + commonB + cParts} total parts. Each part is ${unit}, so B = ${commonB} x ${unit} = ${answer}.`
  );
});

const algebraProblems = [
  [4, 2, 6, 3, 5, 7], [5, 3, 4, 4, 2, -3], [3, 7, 8, 2, 4, 11], [6, 1, 5, 5, 3, 8], [7, 4, 9, 4, 6, -5],
  [5, 8, 3, 3, 7, 12], [8, 2, 11, 5, 9, 6], [4, 9, 7, 3, 2, -8], [9, 5, 12, 6, 4, 15], [7, 3, 10, 4, 8, 2]
];
algebraProblems.forEach(([a, m, c, b, n, answer], index) => {
  const k = a * (3 * answer + m) - c - b * (2 * answer - n);
  const xCoefficient = 3 * a - 2 * b;
  const leftConstant = a * m - c;
  const rightConstant = -b * n + k;
  addQuestion(
    "Algebra",
    `orig-algebra-${String(index + 1).padStart(2, "0")}`,
    `Solve for x: ${a}(3x + ${m}) - ${c} = ${b}(2x - ${n}) + ${k}.`,
    answer,
    [answer - 2, answer + 1, answer + 4],
    `Expand both sides: ${3 * a}x + ${leftConstant} = ${2 * b}x + ${rightConstant}. Collect x terms: (${xCoefficient})x = ${rightConstant - leftConstant}. Divide by ${xCoefficient}: x = ${answer}.`
  );
});

const advancedPatterns = [
  [[2, 6, 12, 20, 30], 42, "The terms are n(n + 1): 1 x 2, 2 x 3, 3 x 4, 4 x 5, 5 x 6. The next is 6 x 7 = 42."],
  [[1, 4, 13, 40, 121], 364, "Each term is multiplied by 3 and then 1 is added: 121 x 3 + 1 = 364."],
  [[5, 9, 17, 33, 65], 129, "The differences are 4, 8, 16, and 32; each doubles. The next difference is 64, so 65 + 64 = 129."],
  [[2, 3, 5, 9, 17], 33, "The differences are 1, 2, 4, and 8. Double the difference again: 16; then 17 + 16 = 33."],
  [[1, 2, 6, 24, 120], 720, "These are factorials: 1!, 2!, 3!, 4!, and 5!. The next term is 6! = 720."],
  [[4, 9, 19, 39, 79], 159, "Each term is doubled and then 1 is added: 79 x 2 + 1 = 159."],
  [[1, 8, 27, 64], 125, "The terms are consecutive cubes: 1^3, 2^3, 3^3, and 4^3. The next is 5^3 = 125."],
  [[7, 10, 16, 28, 52], 100, "The differences are 3, 6, 12, and 24. The next difference is 48, giving 52 + 48 = 100."],
  [[3, 8, 15, 24, 35], 48, "The terms follow n^2 - 1: 2^2 - 1 through 6^2 - 1. The next is 7^2 - 1 = 48."],
  [[2, 5, 11, 23, 47], 95, "Each term is doubled and then 1 is added: 47 x 2 + 1 = 95."]
];
advancedPatterns.forEach(([sequence, answer, explanation], index) => {
  const choices = [sequence[sequence.length - 1], answer + 11, answer - 6];
  addQuestion(
    "Number Patterns",
    `orig-pattern-${String(index + 1).padStart(2, "0")}`,
    `What is the next term? ${sequence.join(", ")}, ...`,
    answer,
    choices,
    explanation
  );
});

const combinedAverageProblems = [
  [18, 64, 22, 82], [24, 71, 16, 86], [35, 68, 25, 84], [28, 73, 32, 88], [45, 62, 15, 92],
  [27, 76, 33, 85], [16, 69, 24, 89], [42, 74, 18, 91], [30, 67, 20, 87], [55, 72, 25, 96]
];
combinedAverageProblems.forEach(([countA, meanA, countB, meanB], index) => {
  const totalCount = countA + countB;
  const answer = Number(((countA * meanA + countB * meanB) / totalCount).toFixed(2));
  addQuestion(
    "Data Interpretation",
    `orig-data-${String(index + 1).padStart(2, "0")}`,
    `Class A has ${countA} students with a mean score of ${meanA}. Class B has ${countB} students with a mean score of ${meanB}. What is the mean score for all students combined?`,
    formatNumber(answer),
    [meanA, meanB, formatNumber((meanA + meanB) / 2)],
    `A combined mean must be weighted by the number of students: (${countA} x ${meanA} + ${countB} x ${meanB}) / (${countA} + ${countB}) = ${formatNumber((countA * meanA + countB * meanB) / totalCount)}.`
  );
});

const catchUpProblems = [
  [24, 72, 48], [35, 80, 66], [42, 90, 69], [54, 96, 72], [48, 84, 60],
  [45, 75, 60], [63, 105, 84], [56, 88, 60], [36, 102, 78], [70, 100, 72]
];
catchUpProblems.forEach(([gap, fasterSpeed, slowerSpeed], index) => {
  const relativeSpeed = fasterSpeed - slowerSpeed;
  const minutes = (gap / relativeSpeed) * 60;
  addQuestion(
    "Speed, Time and Distance",
    `orig-rate-${String(index + 1).padStart(2, "0")}`,
    `Two cyclists travel in the same direction. The faster cyclist rides at ${fasterSpeed} km/h and is ${gap} km behind a cyclist riding at ${slowerSpeed} km/h. How many minutes will it take to catch up?`,
    `${formatNumber(minutes)} minutes`,
    [`${formatNumber(minutes + 20)} minutes`, `${formatNumber(minutes / 2)} minutes`, `${formatNumber(minutes + 60)} minutes`],
    `Use relative speed, not the sum of the speeds: ${fasterSpeed} - ${slowerSpeed} = ${relativeSpeed} km/h. Catch-up time = gap / relative speed = ${gap} / ${relativeSpeed} = ${formatNumber(minutes / 60)} hours = ${formatNumber(minutes)} minutes.`
  );
});

const advancedGeometryProblems = [
  ["A right triangle has legs of 9 cm and 40 cm. Find the hypotenuse.", "41 cm", ["31 cm", "39 cm", "49 cm"], "By Pythagoras, c^2 = 9^2 + 40^2 = 81 + 1600 = 1681. Therefore c = 41 cm."],
  ["A right triangle has hypotenuse 25 cm and one leg 7 cm. Find the other leg.", "24 cm", ["18 cm", "26 cm", "32 cm"], "The missing leg squared is 25^2 - 7^2 = 625 - 49 = 576. Its length is sqrt(576) = 24 cm."],
  ["A triangle has base 18 cm and perpendicular height 13 cm. Find its area.", "117 cm2", ["234 cm2", "62 cm2", "108 cm2"], "Area = (1/2) x base x height = (1/2) x 18 x 13 = 117 cm2."],
  ["A square has diagonal 10sqrt(2) cm. Find its area.", "100 cm2", ["50 cm2", "200 cm2", "25 cm2"], "For a square, diagonal squared = 2 x side squared. Thus area = side squared = diagonal squared / 2 = (200)/2 = 100 cm2."],
  ["A rectangle has diagonal 25 cm and width 7 cm. Find its area.", "168 cm2", ["175 cm2", "84 cm2", "336 cm2"], "By Pythagoras, length squared = 25^2 - 7^2 = 576, so length = 24 cm. Area = 24 x 7 = 168 cm2."],
  ["A cylinder has radius 7 cm and height 10 cm. Find its volume in terms of pi.", "490pi cm3", ["140pi cm3", "98pi cm3", "700pi cm3"], "Volume = pi r^2 h = pi x 7^2 x 10 = 490pi cm3."],
  ["What is the sum of the interior angles of a 12-sided polygon?", "1800 degrees", ["1620 degrees", "1980 degrees", "2160 degrees"], "The interior angle sum is (n - 2) x 180 degrees. For n = 12: 10 x 180 = 1800 degrees."],
  ["A trapezoid has parallel sides 12 cm and 21 cm, and height 8 cm. Find its area.", "132 cm2", ["264 cm2", "120 cm2", "96 cm2"], "Area = (1/2)(sum of parallel sides)(height) = (1/2)(12 + 21)(8) = 132 cm2."],
  ["A circle has radius 10 cm. What is its circumference in terms of pi?", "20pi cm", ["100pi cm", "10pi cm", "40pi cm"], "Circumference = 2pi r = 2pi x 10 = 20pi cm."],
  ["Two similar triangles have side lengths in the ratio 3:5. The smaller triangle has area 54 cm2. Find the larger area.", "150 cm2", ["90 cm2", "270 cm2", "250 cm2"], "Areas of similar figures scale by the square of the side ratio. The area scale is (5/3)^2 = 25/9, so 54 x 25/9 = 150 cm2."]
];
advancedGeometryProblems.forEach(([question, answer, distractors, explanation], index) => {
  addQuestion("Geometry and Measurement", `orig-geometry-${String(index + 1).padStart(2, "0")}`, question, answer, distractors, explanation);
});

function gcd(a, b) {
  return b ? gcd(b, a % b) : a;
}

function fraction(numerator, denominator) {
  const divisor = gcd(numerator, denominator);
  return `${numerator / divisor}/${denominator / divisor}`;
}

function fractionDistractors(answer, candidates) {
  const choices = [...new Set(candidates.filter((choice) => choice !== answer))];
  for (let denominator = 2; choices.length < 3; denominator += 1) {
    for (let numerator = 1; numerator < denominator && choices.length < 3; numerator += 1) {
      const choice = fraction(numerator, denominator);
      if (choice !== answer && !choices.includes(choice)) choices.push(choice);
    }
  }
  return choices.slice(0, 3);
}

const withoutReplacementProblems = [
  [5, 7, "both-red"], [6, 9, "one-each"], [8, 5, "at-least-one-red"], [4, 8, "both-red"], [7, 6, "one-each"],
  [9, 4, "at-least-one-red"], [5, 10, "both-red"], [8, 7, "one-each"], [6, 5, "at-least-one-red"], [10, 8, "both-red"]
];
withoutReplacementProblems.forEach(([red, blue, event], index) => {
  const total = red + blue;
  let numerator;
  let denominator = total * (total - 1);
  let eventText;
  if (event === "both-red") {
    numerator = red * (red - 1);
    eventText = "both counters are red";
  } else if (event === "one-each") {
    numerator = 2 * red * blue;
    eventText = "one counter is red and the other is blue";
  } else {
    numerator = denominator - blue * (blue - 1);
    eventText = "at least one counter is red";
  }
  const answer = fraction(numerator, denominator);
  addQuestion(
    "Probability",
    `orig-probability-${String(index + 1).padStart(2, "0")}`,
    `A bag contains ${red} red and ${blue} blue counters. Two counters are drawn without replacement. What is the probability that ${eventText}?`,
    answer,
    fractionDistractors(answer, [fraction(red, total), fraction(blue, total), fraction(red * red, total * total)]),
    event === "both-red"
      ? `Because there is no replacement, the probabilities change: P = (${red}/${total}) x (${red - 1}/${total - 1}) = ${numerator}/${denominator} = ${answer}.`
      : event === "one-each"
        ? `There are two possible orders (red then blue, or blue then red): P = 2 x (${red}/${total}) x (${blue}/${total - 1}) = ${numerator}/${denominator} = ${answer}.`
        : `Use the complement. P(at least one red) = 1 - P(both blue) = 1 - (${blue}/${total}) x (${blue - 1}/${total - 1}) = ${numerator}/${denominator} = ${answer}.`
  );
});

const namePool = ["Ava", "Bekele", "Chala", "Desta", "Eden", "Fikru", "Genet", "Hana", "Isaac", "Jemal"];
for (let index = 0; index < 10; index += 1) {
  const names = Array.from({ length: 5 }, (_, offset) => namePool[(index + offset) % namePool.length]);
  const order = [names[3], names[1], names[4], names[0], names[2]];
  const [leftmost, second, middle, fourth, rightmost] = order;
  const choices = seededShuffle(order, index + 91);
  addQuestion(
    "Logical Reasoning",
    `orig-logic-${String(index + 1).padStart(2, "0")}`,
    `${leftmost}, ${second}, ${middle}, ${fourth}, and ${rightmost} sit in a row. ${leftmost} is left of ${second}; ${second} is left of ${middle}; ${middle} is left of ${fourth}; and ${fourth} is left of ${rightmost}. Who is at the far left?`,
    leftmost,
    choices.filter((name) => name !== leftmost).slice(0, 3),
    `The clues form the order ${order.join(" < ")} from left to right. Therefore ${leftmost} is at the far left.`
  );
}

if (questions.length !== 100) throw new Error(`Expected 100 questions; generated ${questions.length}.`);
if (new Set(questions.map((question) => question.id)).size !== questions.length) {
  throw new Error("Generated question IDs are not unique.");
}

fs.writeFileSync(outputPath, `${JSON.stringify({ questions }, null, 2)}\n`, "utf8");
console.log(`Generated ${questions.length} original Aptitude questions at ${outputPath}.`);
