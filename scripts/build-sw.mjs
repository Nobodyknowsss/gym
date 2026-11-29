// Runs after `next build`: writes out/sw.js with the full list of exported files,
// so the first visit downloads everything and the app then opens with no internet.
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../out/", import.meta.url));

// .txt files are router payloads for other routes; this app only has "/".
const SKIP = /\.(html|txt|map)$|^sw\.js$/;

const entries = await readdir(OUT, { recursive: true, withFileTypes: true });
const files = entries
  .filter((entry) => entry.isFile())
  .map((entry) =>
    path
      .relative(OUT, path.join(entry.parentPath, entry.name))
      .split(path.sep)
      .join("/"),
  )
  .filter((file) => !SKIP.test(file))
  .sort();

const hash = createHash("sha256");
for (const file of ["index.html", ...files]) {
  hash.update(file).update(await readFile(path.join(OUT, file)));
}

// "/" rather than "/index.html": many hosts redirect the latter, and a
// redirected response cannot be used to answer a page load.
const urls = ["/", ...files.map((file) => encodeURI(`/${file}`))];
const cacheName = `my-gym-${hash.digest("hex").slice(0, 12)}`;

const sw = `const CACHE = ${JSON.stringify(cacheName)};
const URLS = ${JSON.stringify(urls, null, 2)};

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(URLS.map((url) => new Request(url, { cache: "reload" }))),
      )
      // Take over once everything is downloaded, so the next load is the new version
      // without fully closing the app. Nothing loads lazily, so open pages are safe.
      .then(() => self.skipWaiting()),
  );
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

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Every screen is the same page; the query string only picks the view.
  const isPage = request.mode === "navigate";
  if (isPage && url.pathname !== "/") return;

  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.match(isPage ? "/" : request, { ignoreSearch: !isPage && url.pathname !== "/" }),
      )
      .then((cached) => cached || fetch(request)),
  );
});
`;

await writeFile(path.join(OUT, "sw.js"), sw);
console.log(`Offline cache ${cacheName}: ${urls.length} files`);
