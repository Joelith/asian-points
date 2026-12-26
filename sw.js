// One cache per app version. Auth and database requests are never intercepted.
const prefix='asian-points-shell-'
const version=prefix+'family-5'
const files=['./','index.html','family-config.js','cloud.js','scorebook.js','app.js','draw.js','quests.js','sprites.js','fuji.webp','tanuki.webp','bucket.webp','game.css','manifest.webmanifest','icon-192.png','icon-512.png']
const sdk='https://www.gstatic.com/firebasejs/12.6.0/'
const urls=[...files.map(f=>new URL(f,self.registration.scope).href),...['app','auth','database'].map(f=>sdk+'firebase-'+f+'.js')]
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
   const cache=await caches.open(version)
   await cache.addAll(urls.map(url=>new Request(url,{cache:'reload',mode:'cors'})))
   await self.skipWaiting()
 })())
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return
 const url=new URL(event.request.url)
 url.search=''
 if(!urls.includes(url.href))return
 event.respondWith(caches.open(version).then(async cache=>(await cache.match(url.href))||fetch(event.request)))
})
