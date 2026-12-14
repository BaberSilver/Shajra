// Shajra service worker: makes the app load offline.
// - Pages: network first, so a new version is picked up; cached copy when offline.
// - Everything else (scripts, styles, fonts, icons): cached copy first, refreshed in the background.
// Family data never passes through here - it lives in IndexedDB on the device.
// The build id is stamped in at build time, so every deploy gets a fresh cache and old ones are deleted.
const CACHE = 'shajra-__BUILD_ID__'
const SHELL = ['./', 'manifest.webmanifest', 'icon.svg']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

async function store(request, response) {
  if (response.ok || response.type === 'opaque') {
    const cache = await caches.open(CACHE)
    await cache.put(request, response.clone())
  }
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith('http')) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => store('./', response))
        .catch(() => caches.match('./')),
    )
    return
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const refresh = fetch(request).then((response) => store(request, response))
      return cached ?? refresh
    }),
  )
})
