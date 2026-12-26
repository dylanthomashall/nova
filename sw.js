// Nova service worker: shows the encrypted alerts the Mac sends (J-20261211-8bfq). Holds no data beyond the last few alerts, on the phone only.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
// One at a time: the page takes the same lock when it clears (job J-20261226-o7uj), so an alert landing mid-clear is never lost.
const locked = f => self.navigator.locks ? self.navigator.locks.request("nova-log", f) : f();
self.addEventListener("push", e => {
  let m = {title: "Nova", body: "Something needs a look."};
  try { m = e.data.json(); } catch (_) {}
  m.at = new Date().toISOString();
  e.waitUntil((async () => {
    try {
      await locked(async () => {
        const c = await caches.open("nova-alerts");
        const r = await c.match("log"); const log = r ? await r.json() : [];
        log.unshift(m); await c.put("log", new Response(JSON.stringify(log.slice(0, 30))));
      });
    } catch (_) {}   // the pop-up must still show: iPhone switches off apps that take an alert and show nothing
    try {   // an alert got here, so the Mac has this phone's address: the page can hide its setup box (J-20261226-o7uj)
      const s = await self.registration.pushManager.getSubscription();
      if (s) await (await caches.open("nova-alerts")).put("linked", new Response(s.endpoint));
    } catch (_) {}
    await self.registration.showNotification(m.title, {body: m.body, tag: m.tag || m.at, data: m});
    for (const w of await clients.matchAll({type: "window", includeUncontrolled: true})) w.postMessage("nova-alert");
  })());
});
// Tapping an approval alert opens its approve page (job J-20261215-sv9h, his pick 16/12/2026 "Finish Nova web push").
// Only links on the approvals page's own address are ever opened; anything else opens the Nova app as before.
const APPROVALS = "https://approvals.nova-1a554c.workers.dev/a/";
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const u = (e.notification.data || {}).url || "";
  if (typeof u === "string" && u.startsWith(APPROVALS) && /^[A-Za-z0-9_-]{16,64}$/.test(u.slice(APPROVALS.length))) {
    e.waitUntil(clients.openWindow(u));
    return;
  }
  e.waitUntil(clients.matchAll({type: "window"}).then(ws => ws.length ? ws[0].focus() : clients.openWindow("./")));
});
