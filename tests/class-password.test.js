"use strict";

const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const test = require("node:test");
const validateClassPassword = require("../api/validate-class-password");

const originalPassword = process.env.CLASS_PASSWORD;
const testPassword = randomBytes(24).toString("hex");
let requestNumber = 0;

test.beforeEach(() => {
  process.env.CLASS_PASSWORD = testPassword;
});

test.after(() => {
  if (originalPassword === undefined) {
    delete process.env.CLASS_PASSWORD;
  } else {
    process.env.CLASS_PASSWORD = originalPassword;
  }
});

function invoke({ method = "POST", body, ip } = {}) {
  requestNumber += 1;
  let rawResponse = "";
  const responseHeaders = {};
  const req = {
    method,
    headers: {
      "x-forwarded-for": ip || `192.0.2.${requestNumber}`
    },
    body
  };
  const res = {
    statusCode: 0,
    setHeader(name, value) {
      responseHeaders[name.toLowerCase()] = value;
    },
    end(value) {
      rawResponse = value;
    }
  };

  validateClassPassword(req, res);
  return {
    statusCode: res.statusCode,
    headers: responseHeaders,
    body: JSON.parse(rawResponse)
  };
}

test("accepts the configured password and returns only a success flag", () => {
  const result = invoke({ body: { password: testPassword } });
  assert.equal(result.statusCode, 200);
  assert.deepEqual(result.body, { success: true });
  assert.equal(JSON.stringify(result.body).includes(testPassword), false);
  assert.equal(result.headers["cache-control"], "no-store, max-age=0");
  assert.equal(result.headers["x-content-type-options"], "nosniff");
  assert.equal(result.headers["x-frame-options"], "DENY");
});

test("rejects an incorrect password without returning secret data", () => {
  const result = invoke({ body: { password: "incorrect" } });
  assert.equal(result.statusCode, 401);
  assert.deepEqual(result.body, { success: false });
});

test("fails closed when the environment variable is missing", () => {
  delete process.env.CLASS_PASSWORD;
  const result = invoke({ body: { password: testPassword } });
  assert.equal(result.statusCode, 503);
  assert.deepEqual(result.body, { success: false });
});

test("rejects malformed or missing password input", () => {
  const malformed = invoke({ body: "{invalid-json" });
  const missing = invoke({ body: {} });
  assert.equal(malformed.statusCode, 400);
  assert.equal(missing.statusCode, 400);
  assert.deepEqual(malformed.body, { success: false });
  assert.deepEqual(missing.body, { success: false });
});

test("rejects non-POST requests", () => {
  const result = invoke({ method: "GET" });
  assert.equal(result.statusCode, 405);
  assert.equal(result.headers.allow, "POST");
  assert.deepEqual(result.body, { success: false });
});

test("rate-limits repeated failed attempts from one client", () => {
  const ip = `198.51.100.${randomBytes(4).toString("hex")}`;
  const results = Array.from({ length: 5 }, () =>
    invoke({ body: { password: "incorrect" }, ip })
  );
  assert.deepEqual(results.map((result) => result.statusCode), [401, 401, 401, 401, 429]);
  assert.equal(results[4].headers["retry-after"] > 0, true);
  const blocked = invoke({ body: { password: testPassword }, ip });
  assert.equal(blocked.statusCode, 429);
  assert.deepEqual(blocked.body, { success: false });
});
