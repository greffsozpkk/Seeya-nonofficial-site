'use strict';
// Only public application files are cached. Personal entries stay in browser storage.
const CACHE="seeya-diary-shell-bc29930c53c9",FILES=["/diary/","/manifest.webmanifest","/images/app/favicon-192.png","/assets/renewal/tokens.css?v=7e2728974c49","/assets/renewal/components.css?v=85787aaca37e","/assets/renewal/layout.css?v=03a069344503","/assets/renewal/diary.css?v=df84534fdf44","/assets/renewal/GowunDodum-Regular.woff2","/assets/renewal/GowunBatang-Regular.woff2","/assets/renewal/NanumPenScript-Regular.woff2","/assets/renewal/Jua-Regular.woff2","/assets/renewal/YeonSung-Regular.woff2","/assets/renewal/Gaegu-Regular.woff2","/assets/renewal/Gaegu-Bold.woff2","/assets/renewal/pages.css?v=b610fdc2d384","/assets/renewal/extra.css?v=18b63bcdb270","/assets/renewal/review.css?v=ba8d592ef74d","/assets/renewal/ui.js?v=0fdf1c1b616f","/assets/renewal/client.js?v=d049b3535341","/assets/renewal/diary-client.js?v=4578f82cef29","/assets/apple-touch-icon.62889f813363.png","/assets/renewal/seeya-archive-logo.svg"];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{for(const file of FILES){const response=await fetch(new Request(file,{cache:'reload'}));if(!response.ok)throw Error('Passport offline preparation failed');await cache.put(file,response);}}
 catch(error){await caches.delete(CACHE);throw error;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('seeya-diary-shell-')&&name!==CACHE)await caches.delete(name);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==self.location.origin)return;
 const document=req.mode==='navigate'&&['/diary/','/diary/index.html','/diary'].includes(u.pathname);
 const asset=FILES.find(file=>new URL(file,self.location.origin).pathname===u.pathname);if(!document&&!asset)return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);if(document){try{const response=await fetch(req);if(response.ok)return response;}catch{}return await cache.match('/diary/')||Response.error();}return await cache.match(asset)||fetch(req);})());
});
// No forced reload, skipWaiting, third-party cache, or personal data transport.
