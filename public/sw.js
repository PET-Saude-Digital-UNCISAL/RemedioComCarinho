// ============================================================
// Service worker: faz o app abrir mesmo SEM internet.
// Sempre que publicar uma versão nova, aumente o número abaixo
// para os aparelhos baixarem os arquivos novos.
// ============================================================
const VERSAO = 'meus-remedios-v2';
const ESSENCIAIS = ['/', '/index.html', '/manifest.webmanifest', '/icones/icone-192.png', '/icones/icone-512.png',
  '/logos/pet-saude-cor.png', '/logos/pet-saude-branco.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ESSENCIAIS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(nomes => Promise.all(nomes.filter(n => n !== VERSAO).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fonte = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !fonte) return;

  // Páginas: tenta a internet primeiro; sem conexão, usa a cópia salva.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(r => { const copia = r.clone(); caches.open(VERSAO).then(c => c.put('/index.html', copia)); return r; })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Demais arquivos (JS, CSS, ícones, fonte): usa a cópia salva e atualiza em segundo plano.
  e.respondWith(
    caches.match(req).then(salvo => {
      const rede = fetch(req).then(r => {
        if (r.ok || r.type === 'opaque') { const copia = r.clone(); caches.open(VERSAO).then(c => c.put(req, copia)); }
        return r;
      }).catch(() => salvo);
      return salvo || rede;
    })
  );
});

// Ao tocar numa notificação, abre (ou traz para frente) o app.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(abas => {
    if (abas.length) return abas[0].focus();
    return self.clients.openWindow('/');
  }));
});
