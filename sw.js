// Service worker — cache offline do app (os laudos ficam no localStorage, não aqui)
const CACHE = 'laudos-v2';
const ASSETS = [
  './','./index.html','./styles.css','./parser.js','./figura.js','./pdf.js','./app.js',
  './vendor/jspdf.umd.min.js','./img/mapa.jpg',
  './manifest.webmanifest','./logo.jpg','./icons/icon-192.png','./icons/icon-512.png'
];
self.addEventListener('install', e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e=>{
  if(e.request.method!=='GET') return;
  e.respondWith(
    caches.match(e.request).then(r=> r || fetch(e.request).then(resp=>{
      const copy=resp.clone(); caches.open(CACHE).then(c=>c.put(e.request,copy)); return resp;
    }).catch(()=>caches.match('./index.html')))
  );
});
