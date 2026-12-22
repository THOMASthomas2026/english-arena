const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function createStorageHarness() {
  const values = new Map();
  const document = { documentElement: { attributes: new Map(), setAttribute(name, value) { this.attributes.set(name, value); } } };
  const context = vm.createContext({
    window: {},
    document,
    localStorage: {
      getItem: (key) => values.has(key) ? values.get(key) : null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: (key) => values.delete(key)
    },
    Date,
    JSON,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    console
  });
  vm.runInContext(fs.readFileSync("js/storage.js", "utf8"), context);
  return context.window.EnglishArena.storage;
}

test("reading-size preferences default to normal and persist valid selections", () => {
  const storage = createStorageHarness();
  assert.equal(storage.getReadingSize(), "normal");
  assert.equal(storage.setReadingSize("small"), "small");
  assert.equal(storage.getReadingSize(), "small");
  assert.equal(storage.setReadingSize("invalid"), "normal");
  assert.equal(storage.getReadingSize(), "normal");
});
