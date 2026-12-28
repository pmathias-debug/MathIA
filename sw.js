const CACHE = "mathia-v2";

const FILES = [
  "./index.html",
  "./manifest.json",
  "./css/style.css",
  "./js/app.js",
  "./js/plugins.js",
  "./plugins/catalog.json",
  "./plugins/calculator.js"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);

    await Promise.all(FILES.map(async file => {
      try {
        await cache.add(new Request(file, { cache: "reload" }));
      } catch (error) {
        console.warn("No se pudo guardar en caché:", file, error);
      }
    }));

    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys
        .filter(key => key.startsWith("mathia-") && key !== CACHE)
        .map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (
    request.method !== "GET" ||
    !request.url.startsWith(self.registration.scope)
  ) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    try {
      const response = await fetch(request);

      if (response.ok) {
        try {
          await cache.put(request, response.clone());
        } catch (error) {
          console.warn("No se pudo actualizar la caché:", error);
        }
      }

      return response;
    } catch {
      const saved = await cache.match(request);
      if (saved) return saved;

      if (request.mode === "navigate") {
        const home = await cache.match("./index.html");
        if (home) return home;
      }

     
     
     
     
     
     
     
     
     
     
      return Response.error();
    }
  })());
});
