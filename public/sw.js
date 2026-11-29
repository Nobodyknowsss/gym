// Makes the app open with no internet. This is a plain file in public/ on purpose:
// hosts can collect the site before any after-build script runs, so a generated
// file may never be published.

const CACHE = "my-gym-offline-1";
const PAGE = "/";
const EXTRAS = [
  "/manifest.webmanifest",
  "/apple-icon.png",
  "/icon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
];

/** Every built file the page uses. Their names change whenever their content does. */
function assetsIn(html) {
  return [...new Set(html.match(/\/_next\/static\/[\w./~%-]+\.\w+/g) ?? [])];
}

async function download(cache, url, init) {
  const response = await fetch(url, init);
  if (!response.ok || response.redirected) {
    throw new Error(`Could not save ${url} (${response.status})`);
  }
  await cache.put(url, response);
}

/** Saves the current version of the app. The page goes in last, once its files are there. */
async function update() {
  const cache = await caches.open(CACHE);
  const response = await fetch(PAGE, { cache: "reload" });
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || response.redirected || !type.includes("text/html")) {
    throw new Error(`Could not save the app (${response.status})`);
  }

  const html = await response.clone().text();
  const assets = assetsIn(html);
  if (assets.length === 0) throw new Error("The page has no app files");

  const previous = await cache.match(PAGE);
  const previousHtml = previous ? await previous.text() : "";

  await Promise.all(
    assets.map(async (url) => {
      if (!(await cache.match(url))) await download(cache, url);
    }),
  );
  await Promise.allSettled(
    EXTRAS.map(async (url) => {
      // Icons keep their names, so refresh them whenever there is a new version.
      if (html !== previousHtml || !(await cache.match(url))) {
        await download(cache, url, { cache: "no-cache" });
      }
    }),
  );
  if (html === previousHtml) return;
  await cache.put(PAGE, response);

  // Keep the files of the version before this one: it may still be on screen.
  const keep = new Set([...assets, ...assetsIn(previousHtml)]);
  for (const request of await cache.keys()) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/_next/static/") && !keep.has(pathname)) {
      await cache.delete(request);
    }
  }
}

async function page(request) {
  const cached = await (await caches.open(CACHE)).match(PAGE);
  return cached ?? fetch(request);
}

async function file(request, { pathname }) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(pathname);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && !response.redirected && pathname.startsWith("/_next/static/")) {
    await cache.put(pathname, response.clone()).catch(() => undefined);
  }
  return response;
}

self.addEventListener("install", (event) => {
  event.waitUntil(update().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("my-gym-") && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Tapping the timer notification opens the app.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(([open]) => (open ? open.focus() : self.clients.openWindow("/"))),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    // Every screen is the same page; the query string only picks the view.
    if (url.pathname !== PAGE) return;
    // Open the saved copy right away, then fetch a newer one for next time.
    event.respondWith(page(request));
    event.waitUntil(update().catch(() => undefined));
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || EXTRAS.includes(url.pathname)) {
    event.respondWith(file(request, url));
  }
});
