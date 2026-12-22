"use strict";

const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const root = path.resolve(__dirname, "..");
const textExtensions = new Set([".html", ".js", ".css", ".json", ".txt", ".md"]);
const ignored = new Set(["node_modules", ".git", ".vercel"]);
const mojibake = new RegExp([
  String.fromCodePoint(0xc3, 0xa2),
  String.fromCodePoint(0xc3, 0xa2, 0xe2, 0x201a, 0xac),
  String.fromCodePoint(0xe2, 0x20ac, 0x2122),
  String.fromCodePoint(0xe2, 0x20ac, 0x201c),
  String.fromCodePoint(0xe2, 0x20ac, 0x201d),
  String.fromCodePoint(0xe2, 0x20ac, 0x2013),
  String.fromCodePoint(0xe2, 0x20ac, 0x2014),
  String.fromCodePoint(0xe2, 0x20ac, 0xa6),
  String.fromCodePoint(0xef, 0xbf, 0xbd),
  String.fromCodePoint(0xfffd)
].join("|"));

function filesIn(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return ignored.has(entry.name) ? [] : filesIn(path.join(directory, entry.name));
    return textExtensions.has(path.extname(entry.name).toLowerCase()) ? [path.join(directory, entry.name)] : [];
  });
}

test("published text assets contain no known mojibake or replacement characters", () => {
  const failures = filesIn(root).flatMap((file) => {
    const content = fs.readFileSync(file, "utf8");
    return mojibake.test(content) ? [path.relative(root, file)] : [];
  });
  assert.deepEqual(failures, []);
});
