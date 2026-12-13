/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "c8c63756bd7e189437c925d54f7888f6"
  }, {
    "url": "pwa-512x512.png",
    "revision": "f7a181134a7b5159f044d0976ed13d55"
  }, {
    "url": "pwa-192x192.png",
    "revision": "6e8858dafb173050ca1925208b17c1e4"
  }, {
    "url": "index.html",
    "revision": "a035d3a47c70fca08ef8f44ca3d6b9bd"
  }, {
    "url": "icon.svg",
    "revision": "d7ef29ab5239ae8c01a6ca2e76f5374c"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "ef156995137fd5fd78d00ba60c27141c"
  }, {
    "url": "src/assets/images/sacred_dawn_sanctuary_1796574314874.jpg",
    "revision": "62823ae40a7da2fa1cf5b497dcb880a9"
  }, {
    "url": "src/assets/images/meditation_sanctuary_cover_1796574314888.jpg",
    "revision": "ad1be26eaeb7275f2af7dab7f57c16f6"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/index-CVjTikjt.css",
    "revision": null
  }, {
    "url": "assets/index-BgDJGl7f.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "ef156995137fd5fd78d00ba60c27141c"
  }, {
    "url": "icon.svg",
    "revision": "d7ef29ab5239ae8c01a6ca2e76f5374c"
  }, {
    "url": "pwa-192x192.png",
    "revision": "6e8858dafb173050ca1925208b17c1e4"
  }, {
    "url": "pwa-512x512.png",
    "revision": "f7a181134a7b5159f044d0976ed13d55"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "c8c63756bd7e189437c925d54f7888f6"
  }, {
    "url": "manifest.webmanifest",
    "revision": "2bc2caf0236a1ff5218677450cde1171"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
