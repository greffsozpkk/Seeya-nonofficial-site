'use strict';
// Fallback only: registration failure must not affect the online site.
if('serviceWorker' in navigator&&window.isSecureContext){
 const register=()=>navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).catch(error=>{
  console.warn('[SEEYA] 오프라인 기능 등록 실패', '/sw.js', error.name, error.message);
 });
 if(document.readyState==='complete')register();
 else window.addEventListener('load',register,{once:true});
}
