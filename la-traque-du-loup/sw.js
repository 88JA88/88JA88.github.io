'use strict';
const PREFIXE = 'la-traque-du-loup-';
const CACHE = PREFIXE + 'v5';
const FICHIERS = ['./index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FICHIERS);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const noms = await caches.keys();
    await Promise.all(noms.filter(n => n.startsWith(PREFIXE) && n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const reponse = await fetch(req, {cache:'no-store'});
        if (reponse.ok) await cache.put('./index.html', reponse.clone());
        return reponse;
      } catch (_) {
        const sauvegarde = await cache.match('./index.html');
        return sauvegarde || new Response('Le jeu doit être ouvert une première fois avec une connexion.', {status:503, headers:{'Content-Type':'text/plain; charset=utf-8'}});
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const sauvegarde = await cache.match(req, {ignoreSearch:true});
    if (sauvegarde) return sauvegarde;
    return fetch(req);
  })());
});
