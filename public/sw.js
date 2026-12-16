/* global importScripts, caches */
importScripts('./precache.js')

const prefix = 'conceptlab-offline-'
const cacheName = prefix + self.CONCEPTLAB_PRECACHE.version
const shellURL = new URL('index.html', self.registration.scope).href
const assets = new Set(self.CONCEPTLAB_PRECACHE.files.map(file => new URL(file,self.registration.scope).href))

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...assets])))
})

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(names => Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName).map(name => caches.delete(name))))
    .then(() => self.clients.claim()))
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => (await caches.match(shellURL,{ cacheName })) ?? Response.error()))
  } else if (assets.has(request.url)) {
    event.respondWith(caches.match(request,{ cacheName, ignoreVary: true }).then(response => response ?? fetch(request)))
  }
})
