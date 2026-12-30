const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), "utf8");

test("PWA manifest defines the install contract and both branded icons", () => {
  const manifest = JSON.parse(read("manifest.json"));
  assert.equal(manifest.name, "English Arena");
  assert.equal(manifest.short_name, "English Arena");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "./index.html");
  assert.equal(manifest.scope, "./");
  assert.ok(manifest.icons.some((icon) => icon.sizes === "192x192"));
  assert.ok(manifest.icons.some((icon) => icon.sizes === "512x512"));
  for (const icon of manifest.icons) assert.ok(fs.existsSync(path.join(root, icon.src)));
});

test("all HTML entry points include the manifest and shared PWA runtime", () => {
  const htmlFiles = ["index.html", ...fs.readdirSync(path.join(root, "pages")).filter((file) => file.endsWith(".html")).map((file) => path.join("pages", file))];
  for (const file of htmlFiles) {
    const html = read(file);
    assert.match(html, /rel=["']manifest["']/);
    assert.match(html, /pwa\.js/);
    assert.match(html, /theme-color/);
  }
});

test("service worker has versioned caching, lifecycle updates, and offline navigation fallback", () => {
  const worker = read("service-worker.js");
  assert.match(worker, /english-arena-v\d+/);
  assert.match(worker, /skipWaiting\(\)/);
  assert.match(worker, /clients\.claim\(\)/);
  assert.match(worker, /offline\.html/);
  assert.match(worker, /request\.mode === "navigate"/);
});

test("install runtime mounts a navigation action instead of a floating popup", () => {
  const runtime = read("js/pwa.js");
  const styles = read("css/pwa.css");
  assert.match(runtime, /beforeinstallprompt/);
  assert.match(runtime, /public-home/);
  assert.match(runtime, /storage\?\.getUser/);
  assert.match(runtime, /login-dialog/);
  assert.match(runtime, /\.header-actions/);
  assert.doesNotMatch(runtime, /\.mobile-topbar-right/);
  assert.doesNotMatch(runtime, /pwa-install-banner/);
  assert.doesNotMatch(styles, /position:\s*fixed/);
  assert.match(styles, /max-width:\s*1024px/);
  assert.doesNotMatch(styles, /body\.app-page/);
});
