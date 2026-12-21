// DexCompare's push service worker (DECISIONS.md "Web push alerts"). It only shows the notification the sender (RiftCompare's shared
// push service) sends and opens its link when tapped. No caching, no fetch handler, no tracking of its own: the link carries
// utm_source=push so SiteAnalytics and campaign_buy count the visit and its buy clicks.
self.addEventListener("push", (event) => {
  let d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch (e) {
    d = {};
  }
  const title = String(d.title || "DexCompare").slice(0, 80);
  event.waitUntil(
    self.registration.showNotification(title, {
      body: String(d.body || "").slice(0, 200),
      icon: "/apple-icon.png",
      badge: "/apple-icon.png",
      tag: String(d.tag || "dex-push"),
      data: { url: String(d.url || "/us") },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const raw = (event.notification.data && event.notification.data.url) || "/us";
  const url = new URL(raw, self.location.origin);
  // Only this site's own pages, whatever the payload says.
  if (url.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ("focus" in c && c.url.startsWith(self.location.origin)) return c.navigate(url.href).then((w) => w && w.focus());
      }
      return self.clients.openWindow(url.href);
    }),
  );
});
