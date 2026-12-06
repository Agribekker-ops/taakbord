// Die winkel het geskuif na agribekker-ops.github.io/winkel/. Hierdie sw ruim die ou een op.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('winkel-v')).map(k=>caches.delete(k)))).then(()=>self.registration.unregister()))});
