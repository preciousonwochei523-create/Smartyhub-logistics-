/* SmartyHub Logistics service worker: always loads fresh pages from the network, uses the saved copy only when offline. */
const CACHE = "shl-v6";
self.addEventListener("install", (e) => { self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || !r.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(r).then((res) => {
      if (res && res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r).then((m) => m || (r.mode === "navigate" ? caches.match("app.html") : undefined)))
  );
});

/* ---- notifications to the phone's tray (new delivery requests) ---- */
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  try{ if (self.navigator && self.navigator.setAppBadge) self.navigator.setAppBadge(1); }catch(x){}
  e.waitUntil(self.registration.showNotification(d.title || "SmartyHub Logistics", {
    body: d.body || "You have a new request", icon: "assets/icon-192.png", badge: "assets/icon-192.png",
    tag: d.id ? "job-" + d.id : "newjob", renotify: !d.id, vibrate: [300, 150, 300, 150, 300], requireInteraction: true, data: { url: "app.html" },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { if ("focus" in c) return c.focus(); }
    return self.clients.openWindow((e.notification.data && e.notification.data.url) || "app.html");
  }));
});
