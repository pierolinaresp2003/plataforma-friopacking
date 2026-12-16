// App instalable (30.09.2026, Piero: "¿cómo se podría volver esto un aplicativo tal cual?").
// Primero la red, para que siempre se vea lo último publicado (index.html); si no hay
// señal, se abre la última copia guardada en el celular. Solo archivos de este mismo sitio: lo que va a
// GitHub (Guardar y compartir) y a Google no pasa por aquí.
// v5 (20.10.2026): los datos ya no están en este sitio sino en Supabase (privado); al activarse se borra la copia
// vieja que guardaba data.json.gz.
const CACHE = 'friopacking-v10';   // v10 (16.12.2026): la página carga app.min.js   // v9 (26.11.2026): el código de la app pasó a app.js   // v8 (11.11.2026): nueva publicación para destrabar GitHub Pages (deploy de v334 en cola) y renovar la copia guardada
self.addEventListener('install', function(e){
  self.skipWaiting();
  // La primera vez se guarda la página misma, para que abra aunque luego no haya señal.
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(['./', 'index.html', 'app.min.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']); }).catch(function(){}));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e){
  const req = e.request, url = new URL(req.url);
  if(req.method !== 'GET' || url.origin !== self.location.origin) return;
  if(/\.mp4$/.test(url.pathname)) return;   // el video de ayuda (09.11.2026) va directo por la red: el navegador lo pide por partes
  // Se guarda sin el "?_=hora" con que se pide data.json.gz: una sola copia por archivo, no una por visita.
  const clave = url.origin + url.pathname;
  // La página y los datos se piden siempre revalidando con el servidor (14.10.2026): sin esto el navegador podía
  // mostrar hasta 10 min la versión anterior aunque ya estuviera publicada la nueva.
  const fresco = req.mode === 'navigate' || /\.(html|json|gz|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/');
  e.respondWith(fetch(fresco ? new Request(req, { cache:'no-cache' }) : req).then(function(res){
    if(res && res.ok){ const copia = res.clone(); caches.open(CACHE).then(function(c){ return c.put(clave, copia); }); }
    return res;
  }).catch(function(){
    return caches.match(clave).then(function(r){
      if(r) return r;
      return req.mode === 'navigate' ? caches.match(new URL('./index.html', self.registration.scope).href).then(function(x){ return x || caches.match(self.registration.scope); }) : Response.error();
    });
  }));
});
