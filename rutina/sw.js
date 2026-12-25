const C='rutina-b050afe5b5',F=['./','atleta-2.js','atleta.json','three.min.js','geist.woff2','saira.woff2','app.webmanifest','icono2-180.png','icono2-192.png','icono2-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('rutina-')&&x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!='GET'||new URL(e.request.url).origin!=location.origin)return;
 e.respondWith(e.request.mode=='navigate'?fetch(e.request).catch(()=>caches.match('./')):caches.open(C).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))});
