const C='veyra18-2';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.add('/')))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||u.pathname==='/api/live-matches')return;
const net=fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(C).then(c=>c.put(r,copy))}return res});e.waitUntil(net.catch(()=>{}));
e.respondWith((async()=>{const hit=await caches.match(r);if(hit&&r.mode!=='navigate')return hit;try{return await net}catch{return hit||(r.mode==='navigate'&&await caches.match('/'))||Response.error()}})())});
