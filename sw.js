const CACHE="astro-checklist-v6";
const FILES=["./","./index.html","./style.css?v=6","./app.js?v=6","./manifest.webmanifest","./icon-192.png","./icon-512.png"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(file=>new Request(file,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("astro-checklist-")&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 if(event.request.method!=="GET"||new URL(event.request.url).origin!==self.location.origin)return;
 event.respondWith((async()=>{
  try {
   const response=await fetch(event.request,{cache:"no-cache"});
   if(response.ok){
    const cache=await caches.open(CACHE);
    await cache.put(event.request,response.clone());
   }
   return response;
  } catch(error) {
   const cached=await caches.match(event.request);
   if(cached)return cached;
   if(event.request.mode==="navigate"){
    const home=await caches.match("./");
    if(home)return home;
   }
   throw error;
  }
 })());
});
