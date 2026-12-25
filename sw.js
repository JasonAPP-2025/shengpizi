/* 生僻字速查表 · Service Worker（离线缓存） */
"use strict";

var CACHE_VERSION = "spz-cache-v4";
var APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css?v=4",
  "./core.js?v=4",
  "./app.js?v=4",
  "./data.js?v=4",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function (cache) {
      return Promise.all(APP_SHELL.map(function (url) {
        return fetch(new Request(url, { cache: "no-store" })).then(function (res) {
          if (res && res.ok) return cache.put(url, res);
        }).catch(function () {});
      }));
    })
  );
});

// 新版本先处于等待状态，由页面横幅提示后点击「立即更新」再激活
self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (key) { return key !== CACHE_VERSION; })
            .map(function (key) { return caches.delete(key); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 页面导航：网络优先（绕过 HTTP 缓存），离线回退到缓存页面
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req, { cache: "no-store" }).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE_VERSION).then(function (cache) { cache.put("./index.html", copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match("./index.html");
        });
      })
    );
    return;
  }

  // 静态资源：缓存优先并后台更新（stale-while-revalidate），未命中回源并写入缓存
  event.respondWith(
    caches.match(req).then(function (hit) {
      var network = fetch(req, { cache: "no-store" }).then(function (res) {
        if (res && res.ok && res.type === "basic") {
          var copy = res.clone();
          caches.open(CACHE_VERSION).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
