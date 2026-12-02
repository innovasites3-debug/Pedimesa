self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  const d = e.data.json();
  e.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window' });
    for (const v of ventanas) v.postMessage('nuevo');
    await self.registration.showNotification(d.titulo, {
      body: d.texto,
      tag: `${d.tipo}-${d.id}`,
      icon: '/icono.png',
      requireInteraction: true,
      vibrate: [300, 150, 300],
      actions: [{ action: 'atender', title: 'Atendida' }],
      data: { tipo: d.tipo, id: d.id, creado: Date.now() },
    });
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const { tipo, id } = e.notification.data;
    if (e.action === 'atender') {
      const r = await fetch('/api/atender', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tipo, id }) }).catch(() => null);
      if (r?.ok) return;
    }
    const ventanas = await self.clients.matchAll({ type: 'window' });
    const abierta = ventanas.find((v) => new URL(v.url).pathname.startsWith('/panel'));
    await (abierta ? abierta.focus() : self.clients.openWindow('/panel'));
  })());
});
