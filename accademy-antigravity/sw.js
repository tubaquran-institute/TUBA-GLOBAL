const CACHE_NAME = "tuba-institute-v57"; // മാറ്റം വരുത്തുമ്പോഴെല്ലാം ഈ നമ്പർ കൂട്ടുക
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

// Network-First: ആദ്യം സെർവറിൽ നിന്ന് പുതിയ ഫയൽ എടുക്കും, ഇന്റർനെറ്റ് ഇല്ലെങ്കിൽ മാത്രം കാഷ് ഉപയോഗിക്കും
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  if (!event.request.url.startsWith(self.location.origin)) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
