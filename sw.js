const root=self.registration.scope
const prefix='last-line@'+root+'#', key=prefix+'3103e8c00d0b77d9'
const assets=["icon-180.png","icon-192.png","icon-512.png","manifest.webmanifest","index.html","graphics.js"].map(f=>new URL(f,root).href)
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(key)
 await c.addAll(assets.map(u=>new Request(u,{cache:'reload'})))
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const id of await caches.keys())if(id.startsWith(prefix)&&id!==key)await caches.delete(id)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(root))return
 const url=e.request.mode==='navigate'?new URL('index.html',root).href:e.request.url.split('?')[0]
 if(!assets.includes(url))return
 e.respondWith(caches.open(key).then(async c=>(await c.match(url))||fetch(e.request)))
})
