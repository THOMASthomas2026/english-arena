// Zero-dependency static local dev server for English Arena (Node.js)
const http = require("http");
const fs = require("fs");
const path = require("path");
const validateClassPassword = require("../api/validate-class-password");

const rootDir = path.resolve(__dirname, "..");
const port = Number(process.env.PORT) || 3000;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml"
};

function handleApiRequest(req, res) {
  if ((req.url || "").split("?")[0] !== "/api/validate-class-password") return false;

  if (req.method !== "POST") {
    validateClassPassword(req, res);
    return true;
  }

  const chunks = [];
  let totalBytes = 0;
  req.on("data", (chunk) => {
    totalBytes += chunk.length;
    if (totalBytes <= 4096) chunks.push(chunk);
  });
  req.on("end", () => {
    req.body = Buffer.concat(chunks, Math.min(totalBytes, 4096));
    validateClassPassword(req, res);
  });
  return true;
}

const server = http.createServer((req, res) => {
  if (handleApiRequest(req, res)) return;

  const reqPath = (req.url || "/").split("?")[0];
  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, "");
  let filePath = path.join(rootDir, safePath === "/" || safePath === "\\" ? "index.html" : safePath);

  if (!filePath.startsWith(rootDir)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (!err && stats.isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }

    fs.readFile(filePath, (readErr, data) => {
      if (readErr) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not Found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      res.end(data);
    });
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`English Arena running at http://127.0.0.1:${port}/`);
});
