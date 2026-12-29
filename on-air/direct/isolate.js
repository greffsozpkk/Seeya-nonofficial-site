// GitHub Pages does not set isolation headers. Only wrap this test's own page
// and decoder worker, without intercepting any MEGA requests or storing data.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return
 if(request.mode!=='navigate'&&request.destination!=='worker')return
 event.respondWith((async()=>{
  const response=await fetch(request)
  if(!response.ok||response.redirected)return response
  const headers=new Headers(response.headers)
  headers.set('Cross-Origin-Opener-Policy','same-origin')
  headers.set('Cross-Origin-Embedder-Policy','require-corp')
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers})
 })())
})
