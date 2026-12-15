const root = self.registration.scope
const prefix = 'last-line@' + root + '#', key = prefix + 'c2abc25bcda0f2c6'
const urlFor = path => new URL(path, root).href
const home = urlFor('index.html')
const core = ["icon-180.png","icon-192.png","icon-512.png","manifest.webmanifest","index.html"].map(urlFor)
const textures = new Map([["./atlas-e6afa63974c2fc82.png",1990406],["./frostGround-85dd8452fc1f9981.jpg",141240],["./paving-0d44b230b5fe07b9.jpg",61988],["./portGround-c8422a58c991bdc1.jpg",132693],["./street-f60a965c668afcca.jpg",97064]].map(([url,size])=>[urlFor(url),size]))
const keepTexture = (cache,url,file) => {
  if (!(file instanceof Blob)||textures.get(url)!==file.size) return
  return cache.put(url,new Response(file,{headers:{
    'Content-Type':url.endsWith('.png')?'image/png':'image/jpeg',
    'X-Last-Line-Texture':'1'
  }}))
}
// The small application contains its own playable images. A missing HD sheet
// must never break offline installation, or activation over the old app.
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(key)
  const stamp = 'data-build="' + key.slice(prefix.length) + '"'
  const valid = async response => response.ok && (await response.clone().text()).includes(stamp)
  // A new visit normally already has a fresh HTTP response for the directory.
  // Never replace an installed version with a stale page during a CDN rollout.
  let response = await fetch(root, {cache:self.registration.active?'reload':'force-cache'})
  if (!(await valid(response))) response = await fetch(home, {cache:'reload'})
  if (!(await valid(response))) throw new Error('Site update still propagating')
  await c.put(home, response)
  await Promise.all(core.filter(u=>u!==home).map(u=>c.add(u).catch(()=>{})))
  await self.skipWaiting()
})()))
self.addEventListener('activate', e => e.waitUntil((async () => {
  // Only reuse immutable, content-named files of the expected size. A
  // previously installed game can now keep its HD maps across a code update,
  // even when the next launch is offline. Optional art must not block play.
  const next=await caches.open(key)
  for (const id of await caches.keys()) {
    if (!id.startsWith(prefix) || id === key) continue
    try {
      const old=await caches.open(id)
      for (const url of textures.keys()) {
        if (await next.match(url)) continue
        const found=await old.match(url)
        if (found && found.ok) await keepTexture(next,url,await found.blob())
      }
    } catch { /* Cache quotas vary. Embedded art stays available. */ }
    await caches.delete(id).catch(()=>{})
  }
  await self.clients.claim()
})()))
// Received and decoded files are passed by the page to avoid a second transfer.
// A stale page cannot inject old textures into a newer installation.
self.addEventListener('message', e => {
  const d=e.data
  if (!d || !textures.has(d.url) || !(d.file instanceof Blob)) return
  e.waitUntil(caches.open(key).then(c=>keepTexture(c,d.url,d.file)).catch(()=>{}))
})
self.addEventListener('fetch', e => {
  if(e.request.method!=='GET'||!e.request.url.startsWith(root))return
  const url=e.request.mode==='navigate'?home:e.request.url.split('?')[0]
  if(!core.includes(url)&&!textures.has(url))return
  // A retry after an unreadable response must bypass the bad cache entry.
  if(textures.has(url)&&new URL(e.request.url).searchParams.has('retry'))return
  e.respondWith(caches.open(key).then(c=>c.match(url)).catch(()=>null).then(r=>r||fetch(e.request)))
})
