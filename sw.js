/*
 * Service Worker for Formula Calorie Calculator
 * Provides offline caching so the app works without internet
 * once it has been loaded at least once.
 *
 * Compatible with all browsers that support Service Workers
 * (Chrome 45+, Firefox 44+, Safari 11.1+, Edge 17+).
 * Browsers without SW support (IE) simply ignore this file.
 */

var CACHE_NAME = "formula-calc-v2";

var URLS_TO_CACHE = [
    "./",
    "./index.html",
    "./manifest.json"
];

/* ---------- Install: cache core files ---------- */
self.addEventListener("install", function(event) {
    event.waitUntil(
        caches.open(CACHE_NAME).then(function(cache) {
            return cache.addAll(URLS_TO_CACHE);
        })
    );
    /* Activate new SW immediately */
    self.skipWaiting();
});

/* ---------- Activate: clean up old caches ---------- */
self.addEventListener("activate", function(event) {
    event.waitUntil(
        caches.keys().then(function(names) {
            return Promise.all(
                names.filter(function(name) {
                    return name !== CACHE_NAME;
                }).map(function(name) {
                    return caches["delete"](name);
                })
            );
        })
    );
    /* Take control of all open tabs immediately */
    self.clients.claim();
});

/* ---------- Fetch: serve from cache, fall back to network ---------- */
self.addEventListener("fetch", function(event) {
    event.respondWith(
        caches.match(event.request).then(function(cachedResponse) {
            if (cachedResponse) {
                /* Return cached version, but also update cache in background */
                event.waitUntil(
                    fetch(event.request).then(function(networkResponse) {
                        if (networkResponse && networkResponse.status === 200) {
                            caches.open(CACHE_NAME).then(function(cache) {
                                cache.put(event.request, networkResponse);
                            });
                        }
                    })["catch"](function() {
                        /* Network unavailable - that's fine, we served from cache */
                    })
                );
                return cachedResponse;
            }

            /* Not in cache - fetch from network */
            return fetch(event.request).then(function(networkResponse) {
                /* Cache successful responses for future offline use */
                if (networkResponse && networkResponse.status === 200) {
                    var responseClone = networkResponse.clone();
                    caches.open(CACHE_NAME).then(function(cache) {
                        cache.put(event.request, responseClone);
                    });
                }
                return networkResponse;
            })["catch"](function() {
                /* Network failed and not in cache - return offline fallback */
                return caches.match("./index.html");
            });
        })
    );
});
