const CACHE_NAME="calistenia-pro-v21";const ASSETS=["./","./index.html","./gps.js","./spotify-player.js","./hr-real.js","./pro-features.js","./manifest.json","./icon-192.png","./icon-512.png","./privacidad.html"];self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(ASSETS)));});self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});self.addEventListener("message",e=>{if(e.data==="SKIP_WAITING")self.skipWaiting();});self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(CACHE_NAME).then(c=>c.put(e.request,cp));return r;}).catch(()=>caches.match(e.request)));});




