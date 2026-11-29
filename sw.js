/* Service worker : permet de jouer sans connexion.
 * « Réseau d'abord, sinon cache » : toujours la dernière version quand il y a du réseau,
 * et le jeu marche hors-ligne. Les photos, elles, sont dans le téléphone (IndexedDB). */
const VERSION = "nadmemorio-v3";
const SHELL = [
  "./",
  "index.html",
  "css/style.css",
  "js/app.js",
  "js/db.js",
  "js/images.js",
  "js/audio.js",
  "manifest.webmanifest",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png",
  "img/logo-bynad.png",
  "audio/tropical-sunset-dub.mp3",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});
