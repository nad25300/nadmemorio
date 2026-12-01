/* Service worker : mode hors-ligne + mise à jour automatique.
 * - Avec du réseau : on vérifie toujours la dernière version en ligne (no-cache).
 * - Sans réseau : on joue avec la dernière version gardée en mémoire.
 * - Les albums (IndexedDB) ne sont JAMAIS touchés : seul le cache des fichiers du jeu est renouvelé.
 * ⚠ Changer VERSION à chaque mise à jour publiée (même numéro que APP_VERSION dans js/app.js). */
const VERSION = "nadmemorio-1.8";
const SHELL = [
  "./",
  "index.html",
  "css/style.css",
  "js/app.js",
  "js/db.js",
  "js/images.js",
  "js/audio.js",
  "js/qr.js",
  "js/puzzle.js",
  "js/zoom.js",
  "js/advent.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png",
  "icons/favicon-64.png",
  "img/logo-bynad.png",
  "img/card-back.webp",
  "img/advent-noel.webp",
  "audio/tropical-sunset-dub.mp3",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(req.url, { cache: "no-cache" })
      .then((res) => {
        if (res.status === 200) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req.url, copy)).catch(() => {}); }
        return res;
      })
      .catch(() => caches.match(req.url, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});
