// Isolate only /on-air/direct/. If workers are blocked, use the bounded Blob reader.
async function prepare(){
 const start=document.getElementById('start')
 const field=document.getElementById('url')
 start.disabled=field.disabled=true
 try{
  if(!('serviceWorker' in navigator))return
  const own=new URL('./isolate.js',location.href).href
  const sw=navigator.serviceWorker
  const reg=await sw.register('./isolate.js',{scope:'./'})
  if(window.crossOriginIsolated||sw.controller?.scriptURL===own)return
  if(!reg.active||reg.active.state!=='activated'){
   await new Promise(resolve=>{
    sw.addEventListener('controllerchange',resolve,{once:true})
    setTimeout(resolve,2200)
   })
  }
  if(sw.controller?.scriptURL===own&&sessionStorage.getItem('air-direct-reloaded')!=='1'){
   sessionStorage.setItem('air-direct-reloaded','1')
   location.reload()
   return true
  }
 }catch{}
}
if(!await prepare()){
 await import('./watch.js')
 document.getElementById('url').disabled=false
}
