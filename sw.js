// sw.js -- keeps the Autogyropilot phone panel on the phone (8 Dec 2026).
// The site serves only the loader (index.html), the font and the icon. The
// loader gets the real panel from the autopilot over Bluetooth and puts it
// here in place of itself; the panel then updates itself the same way.
// So: cache first, always. The internet may replace the loader (to fix it)
// but never a panel the autopilot sent. The panel's own PAGE_CACHE is this
// CACHE. Copyright (c) 2026 Victor Maynard. All rights reserved. [Opus 5.5 Extra]
"use strict";
const CACHE = "gyro-panel-1";
const HERE = new URL("./", self.location).pathname;
const FILES = [HERE, HERE + "font.ttf", HERE + "icon.png"];
const isPanel = text => text.includes("const PAGE_VERSION = \"");

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const f of FILES) {
      const kept = await cache.match(f);
      if (kept && (f !== HERE || isPanel(await kept.text()))) continue;
      await cache.add(new Request(f, {cache: "no-store"}));
    }
  })());
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  let path = new URL(e.request.url).pathname;
  if (path === HERE + "index.html") path = HERE;
  if (e.request.method !== "GET" || !FILES.includes(path)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const kept = await cache.match(path);
    if (kept) return kept;
    const r = await fetch(path);
    if (r.ok) await cache.put(path, r.clone());
    return r;
  })());
});
