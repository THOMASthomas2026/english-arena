"use strict";

const { createHash, timingSafeEqual } = require("node:crypto");

const MAX_FAILED_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_TRACKED_CLIENTS = 5000;
const MAX_REQUEST_BYTES = 4096;
const MAX_PASSWORD_LENGTH = 256;
const failedAttemptsByClient = new Map();

function sendResult(res, statusCode, success, headers) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  Object.entries(headers || {}).forEach(([name, value]) => res.setHeader(name, value));
  res.end(JSON.stringify({ success }));
}

function getClientKey(req) {
  const headers = req.headers || {};
  const forwarded = headers["x-forwarded-for"];
  const forwardedAddress = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const address =
    (typeof forwardedAddress === "string" && forwardedAddress.split(",")[0].trim()) ||
    (req.socket && req.socket.remoteAddress) ||
    "unknown";
  return createHash("sha256").update(address).digest("hex");
}

function getActiveAttemptRecord(clientKey, now) {
  const record = failedAttemptsByClient.get(clientKey);
  if (!record) return null;
  if (record.resetAt <= now) {
    failedAttemptsByClient.delete(clientKey);
    return null;
  }
  return record;
}

function recordFailedAttempt(clientKey, now) {
  let record = getActiveAttemptRecord(clientKey, now);
  if (!record) {
    if (failedAttemptsByClient.size >= MAX_TRACKED_CLIENTS) {
      failedAttemptsByClient.forEach((entry, key) => {
        if (entry.resetAt <= now) failedAttemptsByClient.delete(key);
      });
      if (failedAttemptsByClient.size >= MAX_TRACKED_CLIENTS) {
        const oldestKey = failedAttemptsByClient.keys().next().value;
        if (oldestKey !== undefined) failedAttemptsByClient.delete(oldestKey);
      }
    }
    record = { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
  }
  record.count += 1;
  failedAttemptsByClient.set(clientKey, record);
  return record;
}

function parseBody(rawBody) {
  if (Buffer.isBuffer(rawBody)) rawBody = rawBody.toString("utf8");
  if (typeof rawBody === "string") {
    try {
      rawBody = JSON.parse(rawBody);
    } catch (error) {
      return null;
    }
  }
  return rawBody && typeof rawBody === "object" && !Array.isArray(rawBody) ? rawBody : null;
}

module.exports = function validateClassPassword(req, res) {
  if (req.method !== "POST") {
    return sendResult(res, 405, false, { Allow: "POST" });
  }

  const expectedPassword = process.env.CLASS_PASSWORD;
  if (
    typeof expectedPassword !== "string" ||
    expectedPassword.length === 0 ||
    expectedPassword.length > MAX_PASSWORD_LENGTH
  ) {
    return sendResult(res, 503, false);
  }

  const headers = req.headers || {};
  const contentLength = Number(headers["content-length"]);
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return sendResult(res, 413, false);
  }

  const now = Date.now();
  const clientKey = getClientKey(req);
  const existingRecord = getActiveAttemptRecord(clientKey, now);
  if (existingRecord && existingRecord.count >= MAX_FAILED_ATTEMPTS) {
    const retryAfter = Math.max(1, Math.ceil((existingRecord.resetAt - now) / 1000));
    return sendResult(res, 429, false, { "Retry-After": String(retryAfter) });
  }

  const body = parseBody(req.body);
  if (
    !body ||
    !Object.prototype.hasOwnProperty.call(body, "password") ||
    typeof body.password !== "string" ||
    body.password.length === 0 ||
    body.password.length > MAX_PASSWORD_LENGTH
  ) {
    return sendResult(res, 400, false);
  }

  const submittedBuffer = Buffer.from(body.password, "utf8");
  const expectedBuffer = Buffer.from(expectedPassword, "utf8");
  const matches =
    submittedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(submittedBuffer, expectedBuffer);

  if (matches) {
    failedAttemptsByClient.delete(clientKey);
    return sendResult(res, 200, true);
  }

  const failureRecord = recordFailedAttempt(clientKey, now);
  if (failureRecord.count >= MAX_FAILED_ATTEMPTS) {
    const retryAfter = Math.max(1, Math.ceil((failureRecord.resetAt - now) / 1000));
    return sendResult(res, 429, false, { "Retry-After": String(retryAfter) });
  }
  return sendResult(res, 401, false);
};
