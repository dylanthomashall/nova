// Nova service worker: shows the encrypted alerts the Mac sends (J-20261211-8bfq). Holds no data beyond the last few alerts, on the phone only.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => {
  let m = {title: "Nova", body: "Something needs a look."};
  try { m = e.data.json(); } catch (_) {}
  m.at = new Date().toISOString();
  e.waitUntil((async () => {
    const c = await caches.open("nova-alerts");
    const r = await c.match("log"); const log = r ? await r.json() : [];
    log.unshift(m); await c.put("log", new Response(JSON.stringify(log.slice(0, 30))));
    await self.registration.showNotification(m.title, {body: m.body, tag: m.tag || m.at, data: m});
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({type: "window"}).then(ws => ws.length ? ws[0].focus() : clients.openWindow("./")));
});
