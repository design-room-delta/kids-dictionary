// オフラインで つかうための プログラム。
// VERSION と FILES は tools/build_sw.py が 書きかえる。手で なおさない。
const VERSION = '723346d92aa2';
const FILES = [
  "./",
  "audio/pick.m4a",
  "audio/start.m4a",
  "css/style.css",
  "data/kanji.json",
  "fonts/zen-maru-gothic.woff2",
  "icons/icon-192.png",
  "icons/icon-48.png",
  "icons/icon-512.png",
  "icons/icon-apple-180.png",
  "icons/icon-maskable-512.png",
  "index.html",
  "js/app.js",
  "js/browse.js",
  "js/dom.js",
  "js/kana.js",
  "js/recognizer.js",
  "js/sound.js",
  "js/steady.js",
  "js/stroke-order.js",
  "js/voice.js",
  "licenses/font-ofl.txt",
  "manifest.webmanifest",
];

// GitHub Pages では ほかのページと 保存場所を 共有するので、自分の名前が つくものだけ あつかう。
const PREFIX = 'kanji-jiten-';
const CACHE = PREFIX + VERSION;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(event.request, { ignoreSearch: true }))
      .then((saved) => saved || fetch(event.request)),
  );
});
