const OFFLINE_CACHE = "mcf-offline-v1";
const OFFLINE_PAGE = "/hors-connexion.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(OFFLINE_CACHE).then((cache) => cache.add(OFFLINE_PAGE)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith("mcf-offline-") && name !== OFFLINE_CACHE)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).catch(async () =>
    (await caches.match(OFFLINE_PAGE)) || Response.error()
  ));
});

self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data?.json() || {}; } catch { /* Display a generic alert. */ }
  const id = Number.isSafeInteger(payload.incidentId) ? payload.incidentId : null;
  event.waitUntil(self.registration.showNotification("Mapping Crime France", {
    body: typeof payload.body === "string" ? payload.body : "Une nouvelle alerte est disponible.",
    icon: "/app-icons/icon-192.png",
    tag: id === null ? "mcf-alerte" : "mcf-alerte-" + id,
    data: { id },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const id = event.notification.data?.id;
  const target = new URL("/", self.location.origin);
  if (Number.isSafeInteger(id)) target.searchParams.set("incident", String(id));
  target.hash = "carte";
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const app = tabs.find((tab) => new URL(tab.url).origin === target.origin && new URL(tab.url).pathname === "/");
    if (app) {
      try {
        const page = await app.navigate(target.href);
        if (page) return page.focus();
      } catch { /* Open a new app window if this client is no longer available. */ }
    }
    return self.clients.openWindow(target.href);
  })());
});
