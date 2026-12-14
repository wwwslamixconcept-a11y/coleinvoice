/* Cache only the generic offline notice. Never cache invoices, auth or API responses. */
const CACHE = 'coleinvoice-offline-v4';
const OFFLINE = '/offline.html';

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.add(OFFLINE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key =>
          (key.startsWith('swiftinvoice-offline-') || key.startsWith('coleinvoice-offline-')) && key !== CACHE
        ).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(OFFLINE)) || new Response(
      'You are offline. Reconnect to open ColeInvoice.',
      { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  }));
});

self.addEventListener('push', event => {
  let id = 'payment';
  try { id = String(event.data.json().id || id); } catch (_) {}
  event.waitUntil(self.registration.showNotification('ColeInvoice Admin', {
    body: 'New subscription payment proof submitted. Sign in to review.',
    icon: '/icons/icon-192.png', tag: 'coleinvoice-payment-' + id,
    silent: false,
    vibrate: [250, 150, 250],
    requireInteraction: true,
    data: { url: '/admin' }
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/admin'));
});
