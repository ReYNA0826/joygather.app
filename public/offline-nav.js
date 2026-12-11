// Network-first for page loads; falls back to a cached copy, then to /offline.html.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.mode !== "navigate" || req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/~oauth")) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open("jg-pages");
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch {
        return (
          (await cache.match(req)) ||
          (await caches.match("/offline.html", { ignoreSearch: true })) ||
          Response.error()
        );
      }
    })(),
  );
});
