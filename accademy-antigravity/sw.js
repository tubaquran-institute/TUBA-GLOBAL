const CACHE_NAME = "tuba-institute-v56";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./supabase-client.js",
  "./auth-utils.js",
  "./syllabus-data.js",
  "./report-utils.js",
  "./student.html",
  "./student-manifest.json",
  "./usthadh.html",
  "./usthadh-manifest.json",
  "./admin.html",
  "./admin-manifest.json",
  "./admin.css",
  "./admin.js",
  "./manifest.json",
  "./assets/logo.png",
  "./assets/course-reading.svg",
  "./assets/course-tajweed.svg",
  "./assets/course-hifz.svg",
  "./assets/course-surahs.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
