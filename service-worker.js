const CACHE_NAME = "english-arena-v1";
const OFFLINE_URL = "/offline.html";
const PRECACHE_URLS = [
  "/", "/index.html", OFFLINE_URL, "/manifest.json",
  "/css/tokens.css", "/css/landing.css", "/css/design-system.css", "/css/hero-reference.css", "/css/app.css", "/css/enhancements.css", "/css/library.css", "/css/analogy-practice.css", "/css/pwa.css", "/style.css",
  "/js/storage.js", "/js/login.js", "/js/landing.js", "/js/pwa.js", "/js/data.js", "/js/data-bundle.js", "/js/sound.js", "/js/nav.js",
  "/pages/dashboard.html", "/pages/grammar.html", "/pages/vocabulary.html", "/pages/reading.html", "/pages/conversation.html", "/pages/aptitude.html", "/pages/quiz.html", "/pages/notes.html", "/pages/library.html", "/pages/about.html", "/pages/conversation-library.html",
  "/assets/images/english-arena-mark.svg", "/assets/icons/icon-192.svg", "/assets/icons/icon-512.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then((response) => {
      if (!response.ok) throw new Error(`Navigation failed: ${response.status}`);
      const copy = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      return response;
    }).catch(() => caches.match(request, { ignoreSearch: true }).then((cached) => cached || caches.match(OFFLINE_URL))));
    return;
  }
  event.respondWith(caches.match(request, { ignoreSearch: true }).then((cached) => cached || fetch(request).then((response) => {
    if (response.ok && /\.(?:css|js|json|png|jpg|jpeg|svg|webp|ogg|pdf)$/i.test(new URL(request.url).pathname)) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
    }
    return response;
  }).catch(() => Response.error())));
});
