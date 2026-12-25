/* The service worker: keeps every file of one version of the game on the phone, so it opens and plays offline.

   tools/dist.mjs writes the published sw.js: it puts the list of files in place of the line below, each with a hash of its content.
   Any change to the game changes this file, which is how a browser sees that there is a new version. The new version is fetched whole
   (only the files that changed) while the old one keeps running, and takes over when the page asks (src/core/pwa.js). */
const FILES = {}; // path: hash
const CACHE = "sorting-game";
const root = new URL("./", self.location).href;
const key = (path) => `${root}${path}?v=${FILES[path]}`;

async function sha(body) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", body));
  return [...h.slice(0, 8)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function fetchFile(cache, path) {
  if (await cache.match(key(path))) return; // unchanged since the version before, or kept by a try that was cut off
  const res = await fetch(key(path), { cache: "no-cache" });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  // just after a release the host can still answer with the old file: then this try fails, and the next one gets the new file
  if ((await sha(await res.clone().arrayBuffer())) !== FILES[path]) throw new Error(`${path} is not the new one yet`);
  await cache.put(key(path), res);
}
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE),
        queue = Object.keys(FILES);
      await Promise.all(
        [...Array(6)].map(async () => {
          while (queue.length) await fetchFile(cache, queue.shift());
        }),
      );
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE),
        wanted = new Set(Object.keys(FILES).map(key));
      for (const req of await cache.keys()) if (!wanted.has(req.url)) await cache.delete(req);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("message", (e) => {
  if (e.data === "take over") self.skipWaiting();
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || !url.href.startsWith(root)) return;
  const path = decodeURIComponent(url.href.slice(root.length).split(/[?#]/)[0]) || "index.html";
  if (!Object.hasOwn(FILES, path)) return;
  e.respondWith(
    (async () => {
      const kept = await (await caches.open(CACHE)).match(key(path));
      return kept || fetch(e.request); // the browser may have cleared it to free space
    })(),
  );
});
