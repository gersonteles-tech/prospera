/* Service worker: guarda os arquivos do app para abrir sem internet. */
const VERSAO = 'prospera-v8';
const ARQUIVOS = ['./', './index.html', './styles.css', './calc.js', './data.js', './app.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
/* Abre do cache e atualiza em segundo plano: na próxima abertura vem a versão nova. */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(guardado => {
    const rede = fetch(e.request).then(r => {
      if (r && r.ok) { const copia = r.clone(); caches.open(VERSAO).then(c => c.put(e.request, copia)); }
      return r;
    }).catch(() => guardado);
    return guardado || rede;
  }));
});
