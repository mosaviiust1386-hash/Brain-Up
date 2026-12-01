const CACHE_NAME = "brain-up-cache-v1";

const APP_FILES = [
  "./",
  "./index.html"
];

const ICON_FILES = [
  "./icon-192.png",
  "./icon-512.png"
];

// نصب و ذخیره فایل‌های اصلی
self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      await cache.addAll(APP_FILES);

      // آیکون‌ها در صورت موجود بودن ذخیره می‌شوند
      for (const icon of ICON_FILES) {
        try {
          await cache.add(icon);
        } catch (error) {
          console.log("Icon not available yet:", icon);
        }
      }

      await self.skipWaiting();
    })()
  );
});

// حذف Cache نسخه‌های قدیمی
self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys.map(key => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );

      await self.clients.claim();
    })()
  );
});

// مدیریت درخواست‌ها
self.addEventListener("fetch", event => {
  const request = event.request;

  // فقط درخواست‌های GET
  if (request.method !== "GET") return;

  // فایل‌های خارجی وارد Cache نمی‌شوند
  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const cachedResponse = await caches.match(request);

      if (cachedResponse) {
        return cachedResponse;
      }

      try {
        const networkResponse = await fetch(request);

        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === "basic"
        ) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, networkResponse.clone());
        }

        return networkResponse;
      } catch (error) {
        // در صورت آفلاین بودن، نسخه Cache شده صفحه اصلی
        const fallback = await caches.match("./index.html");

        if (fallback) {
          return fallback;
        }

        throw error;
      }
    })()
  );
});