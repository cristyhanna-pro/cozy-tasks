const CACHE_VERSION = 'v1';
const SHELL_CACHE = `cozy-shell-${CACHE_VERSION}`;
const STATIC_CACHE = `cozy-static-${CACHE_VERSION}`;

// Páginas do app shell para pré-cachear
const SHELL_URLS = ['/', '/tasks', '/dashboard'];

// ── INSTALL ──────────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      cache.addAll(SHELL_URLS).catch(() => {})
    )
  );
  self.skipWaiting();
});

// ── ACTIVATE ─────────────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== STATIC_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// ── FETCH ─────────────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Só intercepta GET
  if (request.method !== 'GET') return;

  // Supabase e APIs externas: nunca cachear (autenticado)
  if (
    url.hostname.includes('supabase.co') ||
    // Fetch feito pelo SW cai no connect-src da CSP; o navegador carrega a imagem direto (img-src).
    url.hostname === 'images.unsplash.com' ||
    url.pathname.startsWith('/api/')
  ) return;

  // Assets estáticos (_next/static): cache-first
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            caches.open(STATIC_CACHE).then((c) => c.put(request, res.clone()));
            return res;
          })
      )
    );
    return;
  }

  // Páginas (navigate): network-first, cache fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          caches.open(SHELL_CACHE).then((c) => c.put(request, res.clone()));
          return res;
        })
        .catch(() =>
          caches.match(request).then(
            (cached) => cached || caches.match('/')
          )
        )
    );
    return;
  }

  // Demais recursos: network-first com cache fallback
  event.respondWith(
    fetch(request)
      .then((res) => {
        caches.open(SHELL_CACHE).then((c) => c.put(request, res.clone()));
        return res;
      })
      .catch(() => caches.match(request))
  );
});

// ── PUSH ─────────────────────────────────────────────────────────────
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Cozy Tasks', {
      body: data.body || '',
      icon: '/icon',
      data: { url: data.url || '/estoque' },
    })
  );
});

// ── NOTIFICATION CLICK ───────────────────────────────────────────────
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  // Só abre URLs do próprio app; qualquer outra origem cai em /estoque.
  let url = new URL('/estoque', self.location.origin).href;
  try {
    const target = new URL((event.notification.data && event.notification.data.url) || '/estoque', self.location.origin);
    if (target.origin === self.location.origin) url = target.href;
  } catch {}

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const client = list.find((c) => new URL(c.url).origin === self.location.origin);
      if (!client) return self.clients.openWindow(url);
      return client.focus().then((c) => (c && c.navigate ? c.navigate(url).catch(() => c) : c));
    })
  );
});
