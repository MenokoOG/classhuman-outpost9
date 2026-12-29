// The Outpost 9 service worker. scripts/build-service-worker.mjs fills in the
// three values below and writes the result to out/sw.js.
//
// It keeps one copy of every file of the build, each under its path plus the
// hash of its content. A page is always answered from that copy, so the
// course works offline and a visit never mixes files from two builds.
// A new build installs beside the old one and waits. It takes over when the
// reader presses "Reload to update", or when every tab of the course is closed.
const VERSION = "__VERSION__";
const SCOPE = "__SCOPE__";
/** [path, content hash] for every file of the build. */
const PRECACHE = __PRECACHE__;

const CACHE = "outpost9-precache-v1";
const OFFLINE_PATH = `${SCOPE}offline/`;
const REVISIONS = new Map(PRECACHE);
const keyFor = (path) => `${path}?__rev=${REVISIONS.get(path)}`;
const keyOf = (request) => {
  const url = new URL(request.url);
  return url.pathname + url.search;
};

async function fetchFresh(path) {
  const response = await fetch(new Request(path, { cache: "reload", credentials: "same-origin" }));
  if (!response.ok) throw new Error(`sw ${VERSION}: ${path} answered ${response.status}`);
  // A redirected response cannot answer a page load, so keep its body under a plain response.
  return response.redirected ? new Response(await response.blob(), { status: 200, headers: response.headers }) : response;
}

async function install() {
  const cache = await caches.open(CACHE);
  const have = new Set((await cache.keys()).map(keyOf));
  const missing = PRECACHE.map(([path]) => path).filter((path) => !have.has(keyFor(path)));
  for (let start = 0; start < missing.length; start += 8) {
    await Promise.all(missing.slice(start, start + 8).map(async (path) => cache.put(keyFor(path), await fetchFresh(path))));
  }
}

async function activate() {
  const cache = await caches.open(CACHE);
  const wanted = new Set(PRECACHE.map(([path]) => keyFor(path)));
  await Promise.all((await cache.keys()).filter((request) => !wanted.has(keyOf(request))).map((request) => cache.delete(request)));
  await self.clients.claim();
}

async function respond(request, url) {
  const cache = await caches.open(CACHE);
  const path = url.pathname;
  if (REVISIONS.has(path)) {
    const cached = await cache.match(keyFor(path));
    // The page router checks a page with HEAD before it moves there. Answer that from the saved copy too.
    if (cached) return request.method === "HEAD" ? new Response(null, { status: 200, headers: cached.headers }) : cached;
  } else if (request.mode === "navigate" && REVISIONS.has(`${path}/`)) {
    return Response.redirect(`${path}/${url.search}`, 302);
  }
  try {
    return await fetch(request);
  } catch (error) {
    const offline = request.mode === "navigate" ? await cache.match(keyFor(OFFLINE_PATH)) : undefined;
    if (!offline) throw error;
    return new Response(offline.body, { status: 503, statusText: "Offline", headers: offline.headers });
  }
}

self.addEventListener("install", (event) => event.waitUntil(install()));
self.addEventListener("activate", (event) => event.waitUntil(activate()));
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" && request.method !== "HEAD") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  event.respondWith(respond(request, url));
});
