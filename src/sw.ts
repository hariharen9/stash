/// <reference lib="webworker" />
import { cleanupOutdatedCaches, precacheAndRoute } from "workbox-precaching";
import { registerRoute, NavigationRoute } from "workbox-routing";
import { createHandlerBoundToURL } from "workbox-precaching";
import { openDB } from "idb";

declare let self: ServiceWorkerGlobalScope;

const manifest = self.__WB_MANIFEST;
cleanupOutdatedCaches();
precacheAndRoute(manifest);

// SPA navigation fallback (only when index.html is precached, e.g. production builds)
if (
  manifest.some((entry) => {
    const url = typeof entry === "string" ? entry : entry.url;
    return url === "/index.html" || url === "index.html";
  })
) {
  const handler = createHandlerBoundToURL("/index.html");
  const navigationRoute = new NavigationRoute(handler, {
    denylist: [/^\/share$/, /^\/robots\.txt$/, /^\/sitemap\.xml$/],
  });
  registerRoute(navigationRoute);
}

const DB_NAME = "stash-offline-v1";
const DB_VERSION = 1;

async function storeSharePayload(payload: {
  id: string;
  title?: string;
  text?: string;
  url?: string;
  file?: File | Blob;
  createdAt: number;
}): Promise<void> {
  const db = await openDB(DB_NAME, DB_VERSION, {
    upgrade(upgradeDb) {
      if (!upgradeDb.objectStoreNames.contains("queue")) {
        upgradeDb.createObjectStore("queue", { keyPath: "localId" });
      }
      if (!upgradeDb.objectStoreNames.contains("cache")) {
        upgradeDb.createObjectStore("cache", { keyPath: "id" });
      }
      if (!upgradeDb.objectStoreNames.contains("shares")) {
        upgradeDb.createObjectStore("shares", { keyPath: "id" });
      }
    },
  });
  await db.put("shares", payload);
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === "POST" && url.pathname === "/share") {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const title = formData.get("title");
          const text = formData.get("text");
          const sharedUrl = formData.get("url");
          const media = formData.get("media");

          await storeSharePayload({
            id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            title: typeof title === "string" ? title : undefined,
            text: typeof text === "string" ? text : undefined,
            url: typeof sharedUrl === "string" ? sharedUrl : undefined,
            file: media instanceof File && media.size > 0 ? media : undefined,
            createdAt: Date.now(),
          });
        } catch {
          // Ignore malformed share payloads and still redirect to the app
        }
        return Response.redirect("/?shared=1", 303);
      })(),
    );
  }
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
