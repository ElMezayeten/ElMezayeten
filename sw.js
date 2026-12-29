// Offline support. Pages and code: newest from the internet, saved copy when offline.
// Pictures: saved copy first, so each one is downloaded once.
const APP = "app-v1", MEDIA = "media-v1";
const SHELL = ["./", "./manifest.json", "./icon-192.png",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || req.headers.has("range") || url.searchParams.has("download")) return;
  if (url.pathname.includes("/storage/v1/object/public/")) {
    if (/\.(mp4|mov|webm|m4v)$/i.test(url.pathname)) return; // videos need internet
    e.respondWith(caches.open(MEDIA).then(async c => {
      const saved = await c.match(req.url);
      if (saved) return saved;
      const res = await fetch(req.url, { mode: "cors" });
      if (res.ok) c.put(req.url, res.clone());
      return res;
    }));
  } else if (url.origin === location.origin || /jsdelivr|fonts\.(googleapis|gstatic)/.test(url.host)) {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      if (res.ok || res.type === "opaque") caches.open(APP).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: req.mode === "navigate" })));
  }
});
