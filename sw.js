const root = self.registration.scope
const prefix = 'last-line@' + root + '#', key = prefix + '64360748487d0798'
const urlFor = path => new URL(path, root).href
const home = urlFor('index.html')
const core = ["icon-180.png","icon-192.png","icon-512.png","manifest.webmanifest","index.html"].map(urlFor)
const textures = ["./atlas-8d3317d3ee75d7ec.png","./frostGround-85dd8452fc1f9981.jpg","./paving-0d44b230b5fe07b9.jpg","./portGround-c8422a58c991bdc1.jpg","./street-f60a965c668afcca.jpg"].map(urlFor)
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
  for (const id of await caches.keys()) if (id.startsWith(prefix) && id !== key) await caches.delete(id)
  await self.clients.claim()
})()))
// Received and decoded files are passed by the page to avoid a second transfer.
// A stale page cannot inject old textures into a newer installation.
self.addEventListener('message', e => {
  const d=e.data
  if (!d || !textures.includes(d.url) || !(d.file instanceof Blob)) return
  e.waitUntil(caches.open(key).then(c=>c.put(d.url,new Response(d.file))).catch(()=>{}))
})
self.addEventListener('fetch', e => {
  if(e.request.method!=='GET'||!e.request.url.startsWith(root))return
  const url=e.request.mode==='navigate'?home:e.request.url.split('?')[0]
  if(!core.includes(url)&&!textures.includes(url))return
  e.respondWith(caches.open(key).then(c=>c.match(url)).catch(()=>null).then(r=>r||fetch(e.request)))
})
