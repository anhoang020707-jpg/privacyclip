/* Privacy Clip PWA Service Worker */
const CACHE_VERSION = "privacy-clip-v1";
const APP_CACHE = `${CACHE_VERSION}-app`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE);
    // Cache entries independently so one unavailable URL does not block installation.
    await Promise.allSettled(APP_SHELL.map(url => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith("privacy-clip-") &&
                     key !== APP_CACHE && key !== RUNTIME_CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", event => {
  if (event.data?.type === "GET_CACHE_STATUS") {
    event.waitUntil((async () => {
      const cache = await caches.open(APP_CACHE);
      const cached = await cache.keys();
      const expected = APP_SHELL.length;
      const clientsList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const response = {
        type: "CACHE_STATUS",
        cached: cached.length,
        failed: Math.max(0, expected - cached.length),
        complete: cached.length >= expected
      };
      for (const client of clientsList) client.postMessage(response);
    })());
  }
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never cache API, authentication, or other potentially private requests.
  if (url.pathname.includes("/functions/") ||
      /generativelanguage\.googleapis\.com|supabase\.co|\/api\//i.test(url.href)) return;

  // Navigation: prefer the newest page, fall back to the cached app shell offline.
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok && url.origin === self.location.origin) {
          const cache = await caches.open(APP_CACHE);
          cache.put("./index.html", fresh.clone());
        }
        return fresh;
      } catch {
        const cache = await caches.open(APP_CACHE);
        return (await cache.match(request)) ||
               (await cache.match("./index.html")) ||
               new Response("Privacy Clip đang ngoại tuyến và chưa có bản lưu trang này.", {
                 status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" }
               });
      }
    })());
    return;
  }

  // Same-origin files: cache first. External libraries/fonts: network first, then cache.
  if (url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cache = await caches.open(APP_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && (response.ok || response.type === "opaque")) {
          const runtime = await caches.open(RUNTIME_CACHE);
          runtime.put(request, response.clone());
        }
        return response;
      } catch {
        const runtime = await caches.open(RUNTIME_CACHE);
        return (await runtime.match(request)) ||
               new Response("", { status: 504, statusText: "Offline" });
      }
    })());
    return;
  }

  // Cache external GET assets after first successful use (CDN libraries, fonts, etc.).
  if (["script", "style", "font", "image"].includes(request.destination) ||
      /fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/i.test(url.hostname)) {
    event.respondWith((async () => {
      const cache = await caches.open(RUNTIME_CACHE);
      try {
        const response = await fetch(request);
        if (response && (response.ok || response.type === "opaque")) {
          cache.put(request, response.clone());
        }
        return response;
      } catch {
        return (await cache.match(request)) ||
               new Response("", { status: 504, statusText: "Offline" });
      }
    })());
  }
});
