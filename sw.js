const CACHE_NAME = "santa-forca-shell-v306";
const PRECACHE = ["./", "./index.html", "./styles.css", "./app.js", "./enhancements.js", "./ui-v2.js", "./ui-v2.css", "./brand.svg", "./hero-banner.svg", "./santa-forca-dunk-crest.png", "./santa-forca-app-icon.png", "./manifest.webmanifest", "./modules-v21.js", "./santa-forca-paraiba-crest.png", "./supabase-config.js", "./auth-supabase.js", "./sf-data-supabase.js", "./sf-cloud-app.js", "./theme-customizer.js", "./MIGRACAO-2.2.1-TABELAS-AUSENTES.sql", "./MIGRACAO-2.2.6-PERFIS-BIBLIOTECA.sql", "./MIGRACAO-3.0.sql", "./AUTHENTICATION_SETUP.md"];
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(PRECACHE);
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const isNavigation = request.mode === "navigate" || request.destination === "document";
  if (isNavigation) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        if (fresh.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put("./index.html", fresh.clone());
        }
        return fresh;
      } catch {
        return (await caches.match(request)) || (await caches.match("./index.html")) || Response.error();
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const fresh = await fetch(request);
      if (fresh.ok && ["style", "script", "image", "font"].includes(request.destination)) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, fresh.clone());
      }
      return fresh;
    } catch {
      return Response.error();
    }
  })());
});
