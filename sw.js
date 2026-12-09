// sw.js -- keeps the autopilot phone panel on the phone (8 Dec 2026).
// The site serves only the loader (index.html), the font and the icon. The
// loader gets the real panel from the autopilot over Bluetooth and puts it
// here in place of itself; the panel then updates itself the same way.
// So: a kept panel always wins; the loader comes from the internet when it
// can (9 Dec), so a fixed loader reaches every phone. Never a panel replaced. The panel's own PAGE_CACHE is this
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
    // A panel the autopilot sent, the font, the icon: always the kept copy
    // (the panel opens with no internet; the autopilot updates it). The
    // loader: the internet's copy whenever there is internet, so a fix to
    // it reaches a phone that kept an old one (9 Dec: Brave kept the old
    // loader, and clearing its data would lose everything else). [Opus 5.5 Extra]
    if (kept && (path !== HERE || isPanel(await kept.clone().text()))) return kept;
    try {
      const r = await fetch(path, {cache: "no-store"});
      if (r.ok) {
        await cache.put(path, r.clone());
        return r;
      }
    } catch (err) { /* no internet: the kept loader, if any */ }
    return kept || fetch(path);
  })());
});
