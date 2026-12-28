// One scope for all home screen icons. Only the public shell belongs in Cache Storage.
// The gate commits a bootable page *after* the matching encrypted files are safe.
'use strict'
const root=self.registration.scope
const url=name=>new URL(name,root).href
const prefix='bazaria-static:'+root+'@'
const version=prefix+'0e8e5653c12f94066987e1b2aa54565adb25d2cb672a740491babf127d158127'
const pinned='bazaria-shelf:'+root
const list=["scan.js","install.html","guild.webmanifest","guild-180.png","guild-192.png","guild-512.png","install-dragon.html","dragon.webmanifest","dragon-180.png","dragon-192.png","dragon-512.png","install-lantern.html","lantern.webmanifest","lantern-180.png","lantern-192.png","lantern-512.png","install-voyage.html","voyage.webmanifest","voyage-180.png","voyage-192.png","voyage-512.png","install-kingdom.html","kingdom.webmanifest","kingdom-180.png","kingdom-192.png","kingdom-512.png","install-expo.html","expo.webmanifest","expo-180.png","expo-192.png","expo-512.png","install-kami.html","kami.webmanifest","kami-180.png","kami-192.png","kami-512.png","install-lumiere.html","lumiere.webmanifest","lumiere-180.png","lumiere-192.png","lumiere-512.png","install-neon.html","neon.webmanifest","neon-180.png","neon-192.png","neon-512.png","install-academy.html","academy.webmanifest","academy-180.png","academy-192.png","academy-512.png","install-union.html","union.webmanifest","union-180.png","union-192.png","union-512.png","install-koma.html","koma.webmanifest","koma-180.png","koma-192.png","koma-512.png","install-regalia.html","regalia.webmanifest","regalia-180.png","regalia-192.png","regalia-512.png","install-oath.html","oath.webmanifest","oath-180.png","oath-192.png","oath-512.png","install-skykeep.html","skykeep.webmanifest","skykeep-180.png","skykeep-192.png","skykeep-512.png","install-nightfair.html","nightfair.webmanifest","nightfair-180.png","nightfair-192.png","nightfair-512.png","install-moonfox.html","moonfox.webmanifest","moonfox-180.png","moonfox-192.png","moonfox-512.png","install-codex.html","codex.webmanifest","codex-180.png","codex-192.png","codex-512.png"].map(url)
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 // Preload the install screens and small thumbnails. Large launcher artwork
 // is fetched on demand for the selected theme, not for every world.
 // The launch page also requests its 192px favicon when offline.
 const essentials=list.filter(path=>path===url('guild-192.png')||!/-512\.png$|-192\.png$/.test(path))
 await cache.addAll(essentials.map(path=>new Request(path,{cache:'reload',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim()
 const names=await caches.keys()
 await Promise.all(names.filter(n=>n.startsWith(prefix)&&n!==version).map(n=>caches.delete(n)))
})()))
// WebKit can release a page-owned Cache entry when the last tab closes.
// Keep the public entry with its matching shelf, independent of the HTTP cache.
function localEntry(){
 return new Promise(resolve=>{
  const req=indexedDB.open('two-books-c548378b0da4b0f807722d18-sealed',1)
  req.onupgradeneeded=()=>req.transaction.abort()
  req.onblocked=req.onerror=()=>resolve(null)
  req.onsuccess=()=>{
   const db=req.result
   const read=db.transaction('chunks').objectStore('chunks').get('pwa-shell')
   read.onerror=()=>resolve(null)
   read.onsuccess=()=>{
    const item=read.result
    if(!item?.html?.includes('data-bazaria="'+item.edition+'"'))return resolve(null)
    resolve(new Response(item.html,{headers:{'Content-Type':'text/html; charset=utf-8','X-Bazaria-Edition':item.edition,'Referrer-Policy':'no-referrer','Cache-Control':'no-store'}}))
   }
   db.close()
  }
 })
}
async function launch(savedOnly){
 const saved=await localEntry().catch(()=>null)||await caches.open(pinned).then(cache=>cache.match(root)).catch(()=>null)
 if(saved&&(savedOnly||self.navigator.onLine===false))return saved
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),saved?3000:30000)
 try{
  const current=await fetch(root,{cache:'no-cache',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:ctl.signal})
  if(current.ok&&current.headers.get('content-type')?.includes('text/html')){
   const bytes=await current.arrayBuffer()
   if(new TextDecoder().decode(bytes).includes('data-bazaria=')){
    return new Response(bytes,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}})
   }
  }
 }catch{}finally{clearTimeout(timer)}
 return saved||new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>バザリア</title><main style="padding:10%;line-height:2">この端末にゲームがまだ保存されていません。通信できる場所で開き直してください。<br><a href="./">もう一度開く</a></main>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}})
}
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET')return
 const u=new URL(req.url);u.hash=''
 if(u.searchParams.get('gallery')==='2')u.searchParams.delete('gallery')
 const exact=u.href
 const savedOnly=u.searchParams.get('saved')==='1'
 u.search=''
 if(req.mode==='navigate'&&(u.href===root||u.href===url('index.html'))){
  event.respondWith(launch(savedOnly))
 }else if(list.includes(exact)){
  event.respondWith((async()=>{
   const cache=await caches.open(version)
   const saved=await cache.match(exact)
   const pick=exact.endsWith('.html')
   if(saved&&(!pick||self.navigator.onLine===false))return saved
   try{
    const current=await fetch(req,{cache:pick?'no-cache':'default'})
    if(!current.ok)return saved||current
    if(!pick&&!saved)await cache.put(exact,current.clone()).catch(()=>{})
    return current
   }catch{return saved||Response.error()}
  })())
 }
 // The gate already authenticates and stores ciphertext. Do not copy it here.
})
